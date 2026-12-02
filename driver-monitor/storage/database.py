"""SQLite local: solo eventos y métricas numéricas. NUNCA guarda video.

La captura (imagen) ante evento crítico existe solo como ruta opcional en la
columna ``snapshot_path`` y está DESACTIVADA por defecto (StorageSettings).
"""
from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from typing import Dict, List, Optional

SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp     TEXT    NOT NULL,   -- ISO 8601 UTC
    event_type    TEXT    NOT NULL,
    risk_score    REAL,
    ear           REAL,
    perclos       REAL,
    mar           REAL,
    head_yaw      REAL,
    head_pitch    REAL,
    head_roll     REAL,
    duration      REAL,               -- segundos
    snapshot_path TEXT                -- NULL salvo que se active la captura en evento crítico
);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp);
"""

COLUMNS = ["id", "timestamp", "event_type", "risk_score", "ear", "perclos", "mar",
           "head_yaw", "head_pitch", "head_roll", "duration", "snapshot_path"]


class EventDatabase:
    def __init__(self, path: str = "driver_monitor.db", check_same_thread: bool = True) -> None:
        # Streamlit ejecuta cada rerun en un hilo distinto: la app usa check_same_thread=False
        # (un solo escritor a la vez, ya que los reruns de una sesión no se solapan).
        self.path = path
        self._conn = sqlite3.connect(path, check_same_thread=check_same_thread)
        self._conn.row_factory = sqlite3.Row
        self._conn.executescript(SCHEMA)
        self._conn.commit()

    def log_event(self, event_type: str, *, risk_score: Optional[float] = None,
                  ear: Optional[float] = None, perclos: Optional[float] = None,
                  mar: Optional[float] = None, head_yaw: Optional[float] = None,
                  head_pitch: Optional[float] = None, head_roll: Optional[float] = None,
                  duration: Optional[float] = None, snapshot_path: Optional[str] = None,
                  timestamp: Optional[datetime] = None) -> int:
        ts = (timestamp or datetime.now(timezone.utc)).astimezone(timezone.utc).isoformat()
        cur = self._conn.execute(
            "INSERT INTO events (timestamp, event_type, risk_score, ear, perclos, mar, head_yaw, "
            "head_pitch, head_roll, duration, snapshot_path) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
            (ts, event_type, risk_score, ear, perclos, mar, head_yaw, head_pitch, head_roll,
             duration, snapshot_path))
        self._conn.commit()
        return int(cur.lastrowid)

    def log_monitor_event(self, e, snapshot_path: Optional[str] = None) -> int:
        """Guarda un ``risk.monitor.Event``."""
        return self.log_event(e.event_type, risk_score=e.risk_score, ear=e.ear, perclos=e.perclos,
                              mar=e.mar, head_yaw=e.head_yaw, head_pitch=e.head_pitch,
                              head_roll=e.head_roll, duration=e.duration,
                              snapshot_path=snapshot_path)

    def recent_events(self, limit: int = 50) -> List[Dict]:
        rows = self._conn.execute("SELECT * FROM events ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        return [dict(r) for r in rows]

    def count(self) -> int:
        return int(self._conn.execute("SELECT COUNT(*) FROM events").fetchone()[0])

    def clear(self) -> None:
        self._conn.execute("DELETE FROM events")
        self._conn.commit()

    def close(self) -> None:
        self._conn.close()

    def __enter__(self) -> "EventDatabase":
        return self

    def __exit__(self, *exc) -> None:
        self.close()
