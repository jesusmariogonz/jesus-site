#!/usr/bin/env bash
# Terminal 3: sigue EN VIVO todas las corridas de un lote, una tras otra, sin escribir ningún run_id.
# Uso: bash scripts/seguir_lote.sh <batch_id>      (ej.: bash scripts/seguir_lote.sh piloto-tecnico-2)
# Ctrl+C solo cierra esta vista; el lote (terminal 2) sigue corriendo.
cd "$(dirname "$0")/.."
ID="${1:?Uso: bash scripts/seguir_lote.sh <batch_id>}"
ST="${TWO_STORAGE:-storage}"
MARK=$(mktemp); trap 'rm -f "$MARK"' EXIT
SEEN=" "
echo ">> Esperando/siguiendo corridas del lote '$ID' (se cierra solo al terminar el lote)…"
while true; do
  RUN=$(ls -1t "$ST/runs" 2>/dev/null | head -1)
  if [ -n "$RUN" ] && [ -f "$ST/runs/$RUN/events.jsonl" ] && [[ "$SEEN" != *" $RUN "* ]]; then
    SEEN="$SEEN$RUN "
    echo; echo "================ CORRIDA $RUN ================"
    python3 observability/board.py "$ST/runs/$RUN/events.jsonl" --follow
    continue
  fi
  if [ -f "$ST/batches/$ID/batch_summary.json" ] && [ "$ST/batches/$ID/batch_summary.json" -nt "$MARK" ]; then
    echo; echo ">> FIN DEL LOTE: $(cat "$ST/batches/$ID/batch_summary.json" | tr -d '\n ')"; break
  fi
  sleep 5
done
