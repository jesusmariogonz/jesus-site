# PROJECT TWO — Local Multi-Agent Research Laboratory

*Two agents. One objective. No predetermined collaboration.*

Laboratorio local para estudiar cómo dos agentes con **el mismo modelo** pero distinto rol, contexto y memoria resuelven un problema común: Explorer (explora, propone) y Challenger (cuestiona, pide evidencia).

## Estado (2026-12-25) — léelo antes de confiar en nada

| Pieza | Estado |
|---|---|
| Orquestador, broker, planificador, límites, guardia de políticas, auditoría con hashes, tablero de lectura | **Implementado y probado** (90 pruebas, `pytest`) usando un modelo **simulado** |
| Cliente de Ollama | Implementado; probado solo contra una respuesta simulada. **No probado con un modelo real** |
| Modelo local (`qwen3:4b`) | **No instalado ni validado**: requiere el equipo del autor (ver `docs/INSTALLATION.md`) |
| Aislamiento de red / contenedores sin privilegios | **Solo diseñado** (ver `docs/SECURITY.md`). Sin pruebas todavía |
| Dashboard Streamlit (TWO Control Center: Experiments, Live Monitor, Timeline, Analytics, Research Journal) | **Implementado y probado** (render sin errores con AppTest y revisado en navegador, con corridas simuladas). Lanzar con `streamlit run dashboard/app.py` |
| Memoria compartida y privada, documentos (nivel 1) | **Implementado y probado** con modelo simulado: toda lectura/escritura queda registrada, visible en el tablero y en un snapshot con hash |
| Evaluación independiente (calidad, complementariedad…), comparación 1 agente vs 2 | Pendiente (protocolo en `docs/EXPERIMENT_PROTOCOL.md`) |
| TWO-001 | Preparado en nivel 0; **solo se ha corrido con el modelo simulado** (no son resultados) |

## Uso rápido (sin modelo, para verificar la instalación)

```bash
pip install -r requirements.txt
python3 -m pytest -q
python3 orchestrator/experiment_manager.py experiments/TWO-001/config.yaml --backend mock
python3 scripts/verify_audit.py storage/runs/<run_id>/events.jsonl
```

Con Ollama y el modelo ya descargados: `--backend ollama` (ver `docs/INSTALLATION.md` y `docs/OPERATIONS.md`).

## Mapa
`agents/` agentes y prompts · `orchestrator/` motor, planificador, broker, límites · `security/` guardia de políticas · `observability/` auditoría · `llm/` clientes del modelo · `experiments/` experimentos · `scripts/` auditoría del equipo, benchmark, parada · `tests/` · `docs/`.

Bitácora de cada paso: `docs/BITACORA.md`. Tablero de lectura: `observability/board.py`. Documentos: ARCHITECTURE, SECURITY, MODEL_SELECTION, INSTALLATION, OPERATIONS, EXPERIMENT_PROTOCOL, METRICS, CHANGELOG. El conjunto de problemas propuesto está en `docs/proyectos/project-two-problemas.md` del repositorio del sitio.
