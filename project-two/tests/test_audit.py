import json
from observability.audit import AuditLog


def _mk(tmp_path, n=5):
    log = AuditLog(str(tmp_path / "e.jsonl"), str(tmp_path / "t.db"))
    for i in range(n):
        log.append("EXP", "RUN", "evt", "explorer", {"i": i})
    return log


def test_chain_ok(tmp_path):
    _mk(tmp_path)
    ok, detail = AuditLog.verify(str(tmp_path / "e.jsonl"))
    assert ok, detail


def test_edit_detected(tmp_path):
    _mk(tmp_path)
    p = tmp_path / "e.jsonl"
    lines = p.read_text(encoding="utf-8").splitlines()
    e = json.loads(lines[2]); e["payload"]["i"] = 999
    lines[2] = json.dumps(e, sort_keys=True, separators=(",", ":"))
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")
    ok, detail = AuditLog.verify(str(p))
    assert not ok and "línea 3" in detail


def test_deletion_detected(tmp_path):
    _mk(tmp_path)
    p = tmp_path / "e.jsonl"
    lines = p.read_text(encoding="utf-8").splitlines()
    del lines[1]
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")
    assert not AuditLog.verify(str(p))[0]


def test_reorder_detected(tmp_path):
    _mk(tmp_path)
    p = tmp_path / "e.jsonl"
    lines = p.read_text(encoding="utf-8").splitlines()
    lines[1], lines[2] = lines[2], lines[1]
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")
    assert not AuditLog.verify(str(p))[0]


def test_resume_keeps_chain(tmp_path):
    _mk(tmp_path, 3)
    log2 = AuditLog(str(tmp_path / "e.jsonl"), str(tmp_path / "t.db"))
    log2.append("EXP", "RUN", "more", None, {})
    assert AuditLog.verify(str(tmp_path / "e.jsonl"))[0]


def test_events_have_ids_and_are_in_sqlite(tmp_path):
    log = _mk(tmp_path, 3)
    rows = log.db.execute("SELECT id, experiment_id, run_id FROM events").fetchall()
    assert len(rows) == 3 and len({r[0] for r in rows}) == 3
    assert all(r[1] == "EXP" and r[2] == "RUN" for r in rows)
