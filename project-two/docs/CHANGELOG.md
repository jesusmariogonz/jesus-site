# Changelog
## 0.2.0 — 2026-12-25
- Memoria privada y compartida y documentos (nivel 1), con registro completo, snapshot con hash y visibles en el tablero.
- **Corregido:** el contenido que un agente escribía en su memoria se reenviaba al otro agente dentro del mensaje (fuga); ahora se retira del canal.
- TWO Control Center (Streamlit): Experiments, Live Monitor, Timeline, Analytics, Research Journal. Streamlit 1.69.0 fijado.
- 90 pruebas.

## 0.1.1 — 2026-12-25
- Cada llamada al modelo guarda el contexto completo y la respuesta completa (antes, las respuestas `[ESPERO]` no quedaban con texto).
- `run_started` guarda hash de la configuración, commit, versión de Python y datos del modelo.
- Tablero de solo lectura (`board.py`, `board.html`, `board.txt`) y bitácora (`BITACORA.md`, `scripts/bitacora.py`).
- 75 pruebas.

## 0.1.0 — 2026-12-25
- Esqueleto del repositorio, agentes Explorer y Challenger, broker, planificador, límites, guardia de políticas (niveles 0–3), auditoría con cadena de hashes (JSONL + SQLite), parada externa por archivo, cliente de Ollama y cliente simulado.
- TWO-001 preparado en nivel 0; solo corrido con el modelo simulado.
- 70 pruebas automáticas.
- Pendiente: modelo real, aislamiento en contenedores, dashboard, evaluación independiente.
