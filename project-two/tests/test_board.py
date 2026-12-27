import json, os
from observability.board import entries, events_from_file, render_html, render_text
from observability.audit import AuditLog
from orchestrator.experiment_manager import run_experiment
from llm.mock_client import MockClient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, "experiments", "TWO-001", "config.yaml")


def test_board_shows_every_reply_even_wait(tmp_path):
    llm = MockClient({"explorer": ["[HIPOTESIS] idea A", "[ESPERO]"], "challenger": ["[ESPERO] nada que decir"]})
    r = run_experiment(CFG, backend="mock", storage_dir=str(tmp_path), llm=llm)
    evs = events_from_file(os.path.join(r["run_dir"], "events.jsonl"))
    replies = [e["payload"]["reply"] for e in evs if e["type"] == "model_call"]
    shown = [x["text"] for x in entries(evs) if x["kind"] == "reply"]
    assert replies == shown and len(replies) >= 2          # no se pierde ninguna respuesta
    assert any("[ESPERO]" in t for t in shown)             # ni siquiera las que no se envían


def test_full_prompt_and_context_are_logged(tmp_path):
    r = run_experiment(CFG, backend="mock", storage_dir=str(tmp_path))
    evs = events_from_file(os.path.join(r["run_dir"], "events.jsonl"))
    calls = [e for e in evs if e["type"] == "model_call"]
    assert all(c["payload"]["prompt_messages"][0]["role"] == "system" for c in calls)
    started = next(e for e in evs if e["type"] == "run_started")["payload"]
    assert started["meta"]["config_sha256"] and "python" in started["meta"]


def test_run_files_written_and_chain_ok(tmp_path):
    r = run_experiment(CFG, backend="mock", storage_dir=str(tmp_path))
    for f in ["events.jsonl", "summary.json", "report.md", "board.html", "board.txt", "config_snapshot.yaml"]:
        assert os.path.exists(os.path.join(r["run_dir"], f)), f
    assert AuditLog.verify(os.path.join(r["run_dir"], "events.jsonl"))[0]


def test_html_escapes_agent_content():
    ev = [{"seq": 1, "ts": 0, "type": "model_call", "agent": "explorer", "id": "x", "experiment_id": "E", "run_id": "R",
           "payload": {"reply": "<script>alert(1)</script>", "prompt_tokens": 1, "completion_tokens": 1}}]
    out = render_html(ev, "t")
    assert "<script>alert(1)</script>" not in out and "&lt;script&gt;" in out


def test_follow_exits_when_run_finished(tmp_path):
    import subprocess, sys
    r = run_experiment(CFG, backend="mock", storage_dir=str(tmp_path))
    out = subprocess.run([sys.executable, os.path.join(ROOT, "observability", "board.py"),
                          os.path.join(r["run_dir"], "events.jsonl"), "--follow"],
                         capture_output=True, text=True, timeout=30)
    assert out.returncode == 0 and "Fin ·" in out.stdout
