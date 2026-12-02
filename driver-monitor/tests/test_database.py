import sqlite3
from datetime import datetime, timezone

import pytest

from storage.database import COLUMNS, EventDatabase


@pytest.fixture
def db(tmp_path):
    d = EventDatabase(str(tmp_path / "driver_monitor.db"))
    yield d
    d.close()


def test_schema_has_required_columns(db):
    cols = [r[1] for r in sqlite3.connect(db.path).execute("PRAGMA table_info(events)")]
    for needed in ("timestamp", "event_type", "risk_score", "ear", "perclos", "mar",
                   "head_yaw", "head_pitch", "head_roll", "duration"):
        assert needed in cols
    assert cols == COLUMNS


def test_no_video_or_image_blob_columns(db):
    types = {r[1]: r[2] for r in sqlite3.connect(db.path).execute("PRAGMA table_info(events)")}
    assert "BLOB" not in types.values()


def test_log_and_read_back(db):
    ts = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)
    db.log_event("PROLONGED_EYE_CLOSURE", risk_score=87.5, ear=0.12, perclos=0.38, mar=0.4,
                 head_yaw=28, head_pitch=11, head_roll=1, duration=2.4, timestamp=ts)
    (row,) = db.recent_events()
    assert row["event_type"] == "PROLONGED_EYE_CLOSURE" and row["duration"] == 2.4
    assert row["timestamp"].startswith("2026-12-01T12:00") and row["snapshot_path"] is None


def test_recent_events_order_limit_count_clear(db):
    for i in range(5):
        db.log_event("YAWN", duration=float(i))
    assert db.count() == 5 and [r["duration"] for r in db.recent_events(2)] == [4.0, 3.0]
    db.clear()
    assert db.count() == 0


def test_persists_across_connections(tmp_path):
    p = str(tmp_path / "x.db")
    with EventDatabase(p) as d:
        d.log_event("YAWN")
    with EventDatabase(p) as d:
        assert d.count() == 1


def test_snapshots_disabled_by_default():
    from config.settings import DEFAULT_SETTINGS
    assert DEFAULT_SETTINGS.storage.save_critical_snapshots is False
