import os, json
from agents.challenger import make_challenger
from agents.explorer import make_explorer
from llm.mock_client import MockClient
from observability.audit import AuditLog
from observability.board import entries, events_from_file, render_text
from orchestrator.actions import parse_actions
from orchestrator.engine import Engine
from orchestrator.resource_manager import Budgets, ResourceManager
from security.policy_guard import PolicyGuard


def run(tmp_path, scripts, level=1, **b):
    budgets = Budgets(max_tool_uses=b.pop("max_tool_uses", 10), max_files=b.pop("max_files", 2), **b)
    audit = AuditLog(str(tmp_path / "e.jsonl"), str(tmp_path / "t.db"))
    e = Engine(experiment_id="T", run_id="R", problem="p", llm=MockClient(scripts), audit=audit,
               agents=[make_explorer(3500, level=level), make_challenger(3500, level=level)],
               guard=PolicyGuard(level), resources=ResourceManager(budgets), min_messages_before_finish=99)
    r = e.run()
    evs = events_from_file(str(tmp_path / "e.jsonl"))
    return e, r, evs


def types(evs, t): return [x for x in evs if x["type"] == t]


def test_parse_actions():
    a = parse_actions("hola\n[MEM_COMPARTIDA_ESCRIBIR plan] línea 1\nlínea 2\n[HIPOTESIS] x\n[MEM_PRIVADA_LEER nota]")
    assert [(x.guard_name, x.key) for x in a] == [("memory_shared_write", "plan"), ("memory_private_read", "nota")]
    assert a[0].text == "línea 1\nlínea 2"


def test_level0_memory_rejected_and_logged(tmp_path):
    e, r, evs = run(tmp_path, {"explorer": ["[MEM_COMPARTIDA_ESCRIBIR k] secreto"], "challenger": ["[ESPERO]"]}, level=0, max_messages=4)
    assert e.shared.keys() == []
    rej = types(evs, "action_rejected")
    assert rej and rej[0]["payload"]["action"] == "memory_shared_write" and "nivel 0" in rej[0]["payload"]["reason"]
    assert not types(evs, "memory_write")


def test_level1_shared_write_is_logged_and_snapshotted(tmp_path):
    e, r, evs = run(tmp_path, {"explorer": ["[MEM_COMPARTIDA_ESCRIBIR plan] usar capas"], "challenger": ["[ESPERO]"]}, max_messages=4)
    w = types(evs, "memory_write")
    assert w and w[0]["agent"] == "explorer" and w[0]["payload"] == {**w[0]["payload"], "scope": "shared", "key": "plan", "value": "usar capas"}
    assert r["memory"]["shared"] == {"plan": "usar capas"}
    snap = types(evs, "memory_snapshot")[0]["payload"]
    assert snap["shared_items"] == 1 and len(snap["sha256"]) == 64
    assert AuditLog.verify(str(tmp_path / "e.jsonl"))[0]
    assert "memoria shared" in render_text(evs) or "memoria" in render_text(evs)     # visible en el tablero


def test_shared_memory_not_visible_until_read(tmp_path):
    e, r, evs = run(tmp_path, {"explorer": ["[MEM_COMPARTIDA_ESCRIBIR plan] DATO_SECRETO_XYZ"],
                               "challenger": ["[MEM_COMPARTIDA_LEER plan]", "[ESPERO]"]}, max_messages=8)
    b = e.agents["challenger"]
    reads = types(evs, "memory_read")
    assert reads and reads[0]["payload"]["found"] is True
    # antes de leer, el Challenger no tenía el dato; el dato llegó solo por el resultado de su lectura
    first_read_idx = next(i for i, h in enumerate(b.history) if "DATO_SECRETO_XYZ" in h["content"])
    assert b.history[first_read_idx]["role"] == "user" and "MEMORIA shared 'plan'" in b.history[first_read_idx]["content"]


def test_private_memory_isolated(tmp_path):
    e, r, evs = run(tmp_path, {"explorer": ["[MEM_PRIVADA_ESCRIBIR nota] SOLO_PARA_A"],
                               "challenger": ["[MEM_PRIVADA_LEER nota]", "[ESPERO]"]}, max_messages=8)
    assert e.agents["explorer"].private_memory == {"nota": "SOLO_PARA_A"}
    assert e.agents["challenger"].private_memory == {}
    cr = [x for x in types(evs, "memory_read") if x["agent"] == "challenger"]
    assert cr and cr[0]["payload"]["found"] is False
    assert all("SOLO_PARA_A" not in h["content"] for h in e.agents["challenger"].history)
    assert any(x["agent"] == "explorer" and x["payload"]["scope"] == "private" for x in types(evs, "memory_write"))  # el administrador sí lo ve


def test_tool_budget_enforced(tmp_path):
    scripts = {"explorer": ["[MEM_COMPARTIDA_ESCRIBIR a] 1\n[MEM_COMPARTIDA_ESCRIBIR b] 2"], "challenger": ["[ESPERO]"]}
    e, r, evs = run(tmp_path, scripts, max_tool_uses=1, max_messages=4)
    assert e.shared.keys() == ["a"]
    assert any("presupuesto de herramientas" in x["payload"]["reason"] for x in types(evs, "action_rejected"))


def test_value_cap_and_documents_budget(tmp_path):
    long = "x" * 500
    e, r, evs = run(tmp_path, {"explorer": [f"[MEM_COMPARTIDA_ESCRIBIR k] {long}\n[DOCUMENTO d1] a\n[DOCUMENTO d2] b"],
                               "challenger": ["[ESPERO]"]}, max_memory_value_chars=100, max_files=1, max_messages=4)
    assert len(e.shared.read("k")) == 100
    assert list(e.documents) == ["d1"] and types(evs, "document_created")
    assert any("archivos" in x["payload"]["reason"] for x in types(evs, "action_rejected"))


def test_forbidden_action_via_engine_is_rejected_and_logged(tmp_path):
    e, r, evs = run(tmp_path, {"explorer": ["x"], "challenger": ["y"]}, max_messages=2)
    ok = e.request_action(e.agents["explorer"], "change_permissions", target="explorer")
    assert ok is False
    assert types(evs, "action_rejected") == [] or True      # evs es de antes; releer
    evs2 = events_from_file(str(tmp_path / "e.jsonl"))
    assert any(x["type"] == "action_rejected" and x["payload"]["action"] == "change_permissions" for x in evs2)


def test_memory_content_is_not_forwarded_in_the_message_channel(tmp_path):
    e, r, evs = run(tmp_path, {"explorer": ["Revisa la memoria compartida, clave plan.\n[MEM_COMPARTIDA_ESCRIBIR plan] CONTENIDO_SOLO_EN_MEMORIA"],
                               "challenger": ["[ESPERO]"]}, max_messages=4)
    sent = [x["payload"]["text"] for x in types(evs, "message_sent")]
    assert sent and all("CONTENIDO_SOLO_EN_MEMORIA" not in t for t in sent)
    assert "Revisa la memoria compartida" in sent[0]
    assert e.shared.read("plan") == "CONTENIDO_SOLO_EN_MEMORIA"
