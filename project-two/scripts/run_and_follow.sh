#!/usr/bin/env bash
# Lanza una corrida y muestra la conversación EN VIVO en esta misma terminal. No hay que escribir ningún run_id.
# Uso: bash scripts/run_and_follow.sh [config.yaml] [condición]     (BACKEND=mock para probar sin modelo)
#      corrida rápida de humo (~10 min): bash scripts/run_and_follow.sh experiments/TWO-001/config_rapida.yaml
# - La corrida va en segundo plano y NO se interrumpe si cierras esta vista con Ctrl+C.
# - Para detenerla: bash scripts/stop.sh (se aplica al terminar la respuesta en curso).
cd "$(dirname "$0")/.."
CFG="${1:-experiments/TWO-001/config.yaml}"
COND="${2:-explorer+challenger}"
BACKEND="${BACKEND:-ollama}"
mkdir -p storage/runs
MARK=$(mktemp)
setsid python3 orchestrator/experiment_manager.py "$CFG" --backend "$BACKEND" --condition "$COND" > storage/last_run.log 2>&1 &
RUNPID=$!
RUN=""
for _ in $(seq 1 60); do
  RUN=$(find storage/runs -mindepth 1 -maxdepth 1 -type d -newer "$MARK" 2>/dev/null | sort | tail -1)
  [ -n "$RUN" ] && [ -f "$RUN/events.jsonl" ] && break
  sleep 1
done
rm -f "$MARK"
if [ -z "$RUN" ]; then echo "No arrancó la corrida. Revisa storage/last_run.log"; cat storage/last_run.log; exit 1; fi
echo ">> Corrida: $RUN   (PID $RUNPID) · Ctrl+C solo cierra esta vista; detener la corrida: bash scripts/stop.sh"
python3 observability/board.py "$RUN/events.jsonl" --follow
echo; echo ">> Fin. Resumen: $RUN/summary.json · tablero: $RUN/board.html · verificar: python3 scripts/verify_audit.py $RUN/events.jsonl"
tail -5 storage/last_run.log
