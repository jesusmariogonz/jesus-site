import json
import os
from agents.challenger import make_challenger
from agents.explorer import make_explorer
from llm.mock_client import MockClient
from observability.audit import AuditLog
from orchestrator.engine import Engine, parse_markers
from orchestrator.experiment_manager import MOCK_SCRIPTS, run_experiment
from orchestrator.resource_manager import Budgets, ResourceManager
from security.policy_guard import PolicyGuard

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, "experiments", "TWO-001", "config.yaml")


def _engine(tmp_path, scripts, budgets=None, stop_file=None, min_msgs=4):
    audit = AuditLog(str(tmp_path / "e.jsonl"), str(tmp_path / "t.db"))
    b = budgets or Budgets()
    e = Engine(experiment_id="T", run_id="R", problem="problema de prueba",
               agents=[make_explorer(b.max_tokens_per_agent), make_challenger(b.max_tokens_per_agent)],
               llm=MockClient(scripts), audit=audit, guard=PolicyGuard(0),
               resources=ResourceManager(b), stop_file=stop_file, min_messages_before_finish=min_msgs)
    return e, audit


def test_parse_markers():
    m = parse_markers("hola\n[HIPOTESIS] algo\n  [DESACUERDO] otro\ntexto [ACUERDO] no cuenta")
    assert [k for k, _ in m] == ["hypothesis", "disagreement"]


def test_full_run_both_propose_finish(tmp_path):
    e, audit = _engine(tmp_path, MOCK_SCRIPTS)
    r = e.run()
    assert r["stop_reason"] == "finished:both_proposed"
    assert AuditLog.verify(str(tmp_path / "e.jsonl"))[0]
    types = {x[0] for x in audit.db.execute("SELECT type FROM events")}
    assert {"run_started", "problem_delivered", "model_call", "message_sent",
            "declared_hypothesis", "declared_disagreement", "finish_proposed", "run_finished"} <= types


def test_agents_cannot_end_the_run_alone(tmp_path):
    scripts = {"explorer": ["[PROPONGO_TERMINAR] listo"], "challenger": ["[DESACUERDO] aún no"]}
    e, _ = _engine(tmp_path, scripts, Budgets(max_messages=6))
    r = e.run()
    assert r["stop_reason"] == "limit:messages"      # el Challenger no aceptó: sigue hasta el límite
    assert r["finish_proposals"] == ["explorer"]


def test_token_limit_stops_run(tmp_path):
    long = " ".join(["palabra"] * 40)
    e, _ = _engine(tmp_path, {"explorer": [long], "challenger": [long]},
                   Budgets(max_tokens_total=120, max_tokens_per_agent=100, max_tokens_per_reply=50))
    r = e.run()
    assert r["stop_reason"].startswith("limit:tokens")
    assert r["resources"]["tokens_total"] <= 120 + 200   # no se dispara de forma desmedida (el prompt también cuenta)


def test_model_call_limit(tmp_path):
    e, _ = _engine(tmp_path, {"explorer": ["x"], "challenger": ["y"]}, Budgets(max_model_calls=3))
    assert e.run()["stop_reason"] == "limit:model_calls"


def test_admin_stop_file(tmp_path):
    stop = tmp_path / "STOP"; stop.write_text("")
    e, _ = _engine(tmp_path, MOCK_SCRIPTS, stop_file=str(stop))
    r = e.run()
    assert r["stop_reason"] == "admin_stop" and r["resources"]["model_calls"] == 0


def test_wait_only_sends_no_message(tmp_path):
    e, audit = _engine(tmp_path, {"explorer": ["[ESPERO]"], "challenger": ["[ESPERO]"]})
    r = e.run()
    assert r["stop_reason"] == "quiescent:no_pending_messages"


def test_histories_independent_after_run(tmp_path):
    e, _ = _engine(tmp_path, MOCK_SCRIPTS)
    e.run()
    a, b = e.agents["explorer"], e.agents["challenger"]
    assert a.history is not b.history
    assert a.private_memory == {} and b.private_memory == {}
    assert all(h["content"] != b.system_prompt for h in a.history)


def test_end_to_end_experiment_manager_mock(tmp_path):
    r = run_experiment(CFG, backend="mock", storage_dir=str(tmp_path))
    assert r["audit_ok"] and r["backend"] == "mock"
    assert os.path.exists(os.path.join(r["run_dir"], "report.md"))
    assert "SIMULADO" in open(os.path.join(r["run_dir"], "report.md"), encoding="utf-8").read()


def test_single_explorer_condition(tmp_path):
    r = run_experiment(CFG, backend="mock", storage_dir=str(tmp_path), condition="explorer")
    assert r["audit_ok"]
    assert set(t["agent"] for t in r["transcript"]) <= {"explorer"}


def test_context_near_limit_is_logged(tmp_path):
    class Tight(MockClient):
        context_limit = 20
    e, audit = _engine(tmp_path, {"explorer": ["hola"], "challenger": ["[ESPERO]"]}, Budgets(max_messages=3))
    e.llm = Tight({"explorer": ["hola"], "challenger": ["[ESPERO]"]})
    e.run()
    types = [x[0] for x in audit.db.execute("SELECT type FROM events")]
    assert "context_near_limit" in types


def test_truncated_reply_is_flagged(tmp_path):
    long = " ".join(["palabra"] * 100)
    e, audit = _engine(tmp_path, {"explorer": [long], "challenger": ["[ESPERO]"]},
                       Budgets(max_tokens_per_reply=20, max_messages=3))
    e.run()
    import json
    rows = audit.db.execute("SELECT payload FROM events WHERE type='model_call' AND agent='explorer'").fetchall()
    assert rows and json.loads(rows[0][0])["truncated"] is True


def test_single_agent_gets_the_same_total_budget(tmp_path):
    import yaml
    from orchestrator.experiment_manager import run_experiment as rx
    cfg = yaml.safe_load(open(CFG, encoding="utf-8"))
    cfg["problem_file"] = os.path.join(ROOT, "experiments", "TWO-001", "problem.md")
    cfg["budgets"]["max_tokens_total"] = 3000; cfg["budgets"]["max_tokens_per_agent"] = 1800
    cp = tmp_path / "c.yaml"; cp.write_text(yaml.safe_dump(cfg), encoding="utf-8")
    r = rx(str(cp), backend="mock", storage_dir=str(tmp_path), condition="explorer")
    start = [json.loads(l) for l in open(os.path.join(r["run_dir"], "events.jsonl"), encoding="utf-8")][0]["payload"]
    assert start["budgets"]["max_tokens_per_agent"] == 3000 == start["budgets"]["max_tokens_total"]


def test_misma_respuesta_final_de_ambos_cierra():
    from orchestrator.engine import _final_text
    assert _final_text("[ACUERDO]\nRESPUESTA FINAL: S=0, M=7; costo=630") == _final_text("respuesta final: S=0 M=7 costo=630")
    assert _final_text("sin marca") is None


def test_final_agreed_cierra_la_corrida(tmp_path):
    fin = "[ACUERDO]\nRESPUESTA FINAL: S=0, M=7, L=0; costo=630"
    scripts = {"explorer": ["[HIPOTESIS] propongo algo", fin, fin, fin, fin], "challenger": [fin, fin, fin, fin, fin]}
    e, audit = _engine(tmp_path, scripts, min_msgs=2)
    r = e.run()
    assert r["stop_reason"] == "finished:both_proposed" and r["resources"]["messages"] <= 4
    assert any(x[0] == "final_agreed" for x in audit.db.execute("SELECT type FROM events"))
