import json, os, sys, time
from dashboard import data as D
from orchestrator.experiment_manager import run_experiment
from llm.mock_client import MockClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, "experiments", "TWO-001", "config.yaml")


def mk(tmp_path, **kw):
    return run_experiment(CFG, backend="mock", storage_dir=str(tmp_path), **kw)


def test_list_and_stats(tmp_path):
    r = mk(tmp_path)
    runs = D.list_runs(str(tmp_path))
    assert runs and runs[0]["run_id"] == r["run_id"] and not runs[0]["running"]
    evs = D.events_from_file(runs[0]["path"])
    s = D.run_stats(evs)
    assert s["tokens_total"] == r["resources"]["tokens_total"] and s["stop_reason"] == r["stop_reason"]
    assert set(s["tokens_by_agent"]) == {"explorer", "challenger"} and s["declared"]["disagreement"]


def test_timeline_and_compare_and_export(tmp_path):
    a = mk(tmp_path); b = mk(tmp_path, condition="explorer")
    evs = D.events_from_file(os.path.join(a["run_dir"], "events.jsonl"))
    assert any(t["type"] == "declared_disagreement" for t in D.timeline(evs))
    rows = D.compare_runs(str(tmp_path), [a["run_id"], b["run_id"]])
    assert [r["agentes"] for r in rows] == [2, 1] and all(r["auditoría_íntegra"] for r in rows)
    D.save_conclusion(str(tmp_path), a["run_id"], "conclusión de prueba")
    md = D.export_markdown(str(tmp_path), a["run_id"])
    assert "conclusión de prueba" in md and "Conversación" in md
    assert json.loads(D.export_json(str(tmp_path), a["run_id"]))["stats"]["messages"] >= 1


def test_running_run_detected(tmp_path):
    r = mk(tmp_path)
    p = os.path.join(r["run_dir"], "events.jsonl")
    lines = open(p, encoding="utf-8").read().splitlines()
    open(p, "w", encoding="utf-8").write("\n".join(lines[:5]) + "\n")      # corrida "cortada": sin run_finished
    assert D.list_runs(str(tmp_path))[0]["running"] is True


def test_stop_file(tmp_path):
    D.request_stop(str(tmp_path)); assert os.path.exists(tmp_path / "STOP")
    D.clear_stop(str(tmp_path)); assert not os.path.exists(tmp_path / "STOP")


def test_launch_run_via_dashboard_writes_run(tmp_path):
    proc = D.launch_run(CFG, "mock", "explorer+challenger", {"autonomy_level": 1, "budgets": {"max_tool_uses": 3, "max_files": 1}},
                        problem="Problema de prueba del dashboard", storage=str(tmp_path))
    assert proc.wait(timeout=60) == 0
    runs = D.list_runs(str(tmp_path))
    assert runs and not runs[0]["running"]
    evs = D.events_from_file(runs[0]["path"])
    start = next(e for e in evs if e["type"] == "run_started")["payload"]
    assert start["level"] == 1 and start["budgets"]["max_tool_uses"] == 3


def test_streamlit_app_renders_without_exceptions(tmp_path, monkeypatch):
    from streamlit.testing.v1 import AppTest
    mk(tmp_path); mk(tmp_path, condition="explorer")
    monkeypatch.setenv("TWO_STORAGE", str(tmp_path))
    at = AppTest.from_file(os.path.join(ROOT, "dashboard", "app.py"), default_timeout=60).run()
    assert not at.exception, [e.value for e in at.exception]
    assert [t.label for t in at.tabs] == ["Experiments", "Live Monitor", "Timeline", "Analytics", "Research Journal"]
    assert at.title[0].value == "TWO Control Center"
