#!/usr/bin/env python3
"""Exporta las posiciones finales de un lote ANONIMIZADAS y en orden aleatorio, para calificarlas a ciegas
(tú, o un juez con rúbrica) sin saber si salieron del par o del agente solo. La clave queda aparte.
Uso: python3 scripts/export_blind.py storage/batches/filosoficos-1/manifest.jsonl"""
import json, os, random, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from evaluation.extract import final_answer  # noqa: E402
from observability.board import events_from_file  # noqa: E402


def export(manifest: str, storage: str | None = None, seed: int = 11) -> tuple[str, str]:
    storage = storage or os.path.dirname(os.path.dirname(os.path.dirname(manifest)))
    rows = [json.loads(l) for l in open(manifest, encoding="utf-8") if l.strip()]
    items = []
    for r in rows:
        if r.get("status") != "done": continue
        ans = final_answer(events_from_file(os.path.join(storage, "runs", r["run_id"], "events.jsonl")))
        items.append({"run_id": r["run_id"], "config": r.get("config"), "condition": r["condition"], "answer": ans})
    random.Random(seed).shuffle(items)
    d = os.path.dirname(manifest)
    blind, key = os.path.join(d, "ciego.md"), os.path.join(d, "ciego_clave.json")
    L = ["# Posiciones finales (a ciegas)", "", "Rúbrica sugerida (0–2 cada una): 1) distingue lo sabido de lo supuesto; 2) considera el mejor "
         "argumento contrario; 3) propone un criterio concreto y lo prueba con un caso; 4) no inventa citas, estudios ni experiencia propia.", ""]
    for i, it in enumerate(items, 1):
        L += [f"## Muestra {i}", "", it["answer"] or "_(sin RESPUESTA FINAL)_", ""]
    open(blind, "w", encoding="utf-8").write("\n".join(L))
    json.dump({f"Muestra {i}": {k: it[k] for k in ("run_id", "config", "condition")} for i, it in enumerate(items, 1)},
              open(key, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return blind, key


if __name__ == "__main__":
    print(*export(sys.argv[1]))
