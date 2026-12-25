"""Auditoría con cadena de hashes (JSONL + SQLite).

Solo el orquestador escribe aquí. Cada evento enlaza con el hash del anterior;
si alguien edita, borra o reordena una línea del JSONL, `verify()` lo detecta.
Límite honesto: una cadena de hashes DETECTA la alteración, no la impide, y
quien reescriba TODA la cadena desde el principio no se detecta sin un ancla
externa (por ejemplo, guardar el último hash fuera de este equipo).
"""
import hashlib
import json
import os
import sqlite3
import time
import uuid

GENESIS = "0" * 64


def _canon(d: dict) -> str:
    return json.dumps(d, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def _hash(prev: str, body: dict) -> str:
    return hashlib.sha256((prev + _canon(body)).encode("utf-8")).hexdigest()


class AuditLog:
    def __init__(self, jsonl_path: str, db_path: str):
        self.jsonl_path = jsonl_path
        self.db_path = db_path
        os.makedirs(os.path.dirname(jsonl_path) or ".", exist_ok=True)
        os.makedirs(os.path.dirname(db_path) or ".", exist_ok=True)
        self.db = sqlite3.connect(db_path)
        self.db.execute("""CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY, seq INTEGER, ts REAL, experiment_id TEXT, run_id TEXT,
            type TEXT, agent TEXT, payload TEXT, prev_hash TEXT, hash TEXT)""")
        self.db.execute("""CREATE TABLE IF NOT EXISTS runs (
            run_id TEXT PRIMARY KEY, experiment_id TEXT, started REAL, ended REAL,
            status TEXT, stop_reason TEXT, config TEXT)""")
        self.db.commit()
        self._seq, self._last = self._load_tail()

    def _load_tail(self):
        if not os.path.exists(self.jsonl_path):
            return 0, GENESIS
        seq, last = 0, GENESIS
        with open(self.jsonl_path, encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    e = json.loads(line)
                    seq, last = e["seq"], e["hash"]
        return seq, last

    def append(self, experiment_id, run_id, type_, agent=None, payload=None, ts=None) -> dict:
        self._seq += 1
        body = {"id": str(uuid.uuid4()), "seq": self._seq, "ts": ts if ts is not None else time.time(),
                "experiment_id": experiment_id, "run_id": run_id, "type": type_,
                "agent": agent, "payload": payload or {}, "prev_hash": self._last}
        h = _hash(self._last, body)
        event = {**body, "hash": h}
        with open(self.jsonl_path, "a", encoding="utf-8") as f:
            f.write(_canon(event) + "\n")
            f.flush()
            os.fsync(f.fileno())
        self.db.execute("INSERT INTO events VALUES (?,?,?,?,?,?,?,?,?,?)",
                        (event["id"], event["seq"], event["ts"], experiment_id, run_id, type_,
                         agent, json.dumps(event["payload"], ensure_ascii=False), event["prev_hash"], h))
        self.db.commit()
        self._last = h
        return event

    def start_run(self, run_id, experiment_id, config: dict):
        self.db.execute("INSERT INTO runs VALUES (?,?,?,?,?,?,?)",
                        (run_id, experiment_id, time.time(), None, "running", None,
                         json.dumps(config, ensure_ascii=False, default=str)))
        self.db.commit()

    def end_run(self, run_id, status, stop_reason):
        self.db.execute("UPDATE runs SET ended=?, status=?, stop_reason=? WHERE run_id=?",
                        (time.time(), status, stop_reason, run_id))
        self.db.commit()

    def last_hash(self) -> str:
        return self._last

    @staticmethod
    def verify(jsonl_path: str):
        """Devuelve (ok, detalle). Detecta edición, borrado, inserción y reordenamiento."""
        prev, expected_seq = GENESIS, 1
        with open(jsonl_path, encoding="utf-8") as f:
            for n, line in enumerate(f, 1):
                if not line.strip():
                    continue
                e = json.loads(line)
                h = e.pop("hash")
                if e["prev_hash"] != prev:
                    return False, f"línea {n}: la cadena no enlaza con el evento anterior"
                if e["seq"] != expected_seq:
                    return False, f"línea {n}: secuencia {e['seq']}, se esperaba {expected_seq}"
                if _hash(prev, e) != h:
                    return False, f"línea {n}: el contenido no coincide con su hash"
                prev, expected_seq = h, expected_seq + 1
        return True, f"{expected_seq - 1} eventos verificados"
