# Operación
- **Correr:** `python3 orchestrator/experiment_manager.py <config.yaml> --backend ollama [--condition explorer|explorer+challenger]`.
- **Parar:** `bash scripts/stop.sh` (crea `storage/STOP`). Se detecta antes de cada llamada al modelo; no interrumpe una llamada en curso. Borrar `storage/STOP` antes de la siguiente corrida.
- **Resultados:** `storage/runs/<run_id>/` con `events.jsonl` (cadena de hashes), `summary.json` y `report.md`; base `storage/two.db` (eventos y corridas).
- **Verificar integridad:** `python3 scripts/verify_audit.py storage/runs/<run_id>/events.jsonl`.
- **Los informes de corridas con `--backend mock` no son resultados:** vienen marcados como SIMULADO.
