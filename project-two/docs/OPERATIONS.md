# Operación
- **Correr:** `python3 orchestrator/experiment_manager.py <config.yaml> --backend ollama [--condition explorer|explorer+challenger]`.
- **Parar:** `bash scripts/stop.sh` (crea `storage/STOP`). Se detecta antes de cada llamada al modelo; no interrumpe una llamada en curso. Borrar `storage/STOP` antes de la siguiente corrida.
- **Resultados:** `storage/runs/<run_id>/` con `events.jsonl` (cadena de hashes), `summary.json` y `report.md`; base `storage/two.db` (eventos y corridas).
- **Verificar integridad:** `python3 scripts/verify_audit.py storage/runs/<run_id>/events.jsonl`.
- **Los informes de corridas con `--backend mock` no son resultados:** vienen marcados como SIMULADO.

## Lanzar y ver en vivo con un solo comando
`bash scripts/run_and_follow.sh` (usa TWO-001 y el modelo local; `BACKEND=mock` para probar sin modelo). La corrida va en segundo plano; Ctrl+C cierra solo la vista; el seguimiento termina solo cuando la corrida acaba. No hay que escribir ningún `run_id`.

## Dashboard (TWO Control Center)
`streamlit run dashboard/app.py` (escucha solo en 127.0.0.1; telemetría de Streamlit desactivada en `.streamlit/config.toml`). Es la interfaz del **administrador**: crear y lanzar experimentos, detener (STOP), ver la conversación en vivo (se actualiza cada 2 s), línea de tiempo, analítica comparativa y diario con exportación a Markdown y JSON. Las etiquetas de la línea de tiempo son autodeclaradas por los agentes.

## Leer todo lo que dicen los agentes (tablero de solo lectura)
- **En vivo, en la terminal:** `python3 observability/board.py storage/runs/<run_id>/events.jsonl --follow` (en otra terminal mientras corre).
- **Después de la corrida:** abrir `storage/runs/<run_id>/board.html` en el navegador (o `board.txt`). Muestra cada mensaje del orquestador y **cada respuesta de cada agente**, también las que no se envían, con tokens y hora, y si la cadena de auditoría sigue íntegra.
- **Qué NO muestra:** pensamientos internos del modelo. Solo lo que dijeron y las acciones verificables del sistema.

## Qué se documenta solo en cada corrida (`storage/runs/<run_id>/`)
`events.jsonl` (todo, encadenado con hashes, incluido el contexto exacto enviado al modelo en cada llamada) · `summary.json` · `report.md` · `board.html` / `board.txt` · `config_snapshot.yaml`. El evento `run_started` guarda el hash de la configuración, el commit del código, la versión de Python y, con Ollama, la versión y la huella (digest) del modelo.

## Bitácora de pasos
`docs/BITACORA.md` (con `scripts/bitacora.py`): qué se hizo, comandos, resultados, errores y evidencia con su hash.
