#!/usr/bin/env bash
# Arranca el servidor de Ollama del laboratorio con una configuración FIJA y registrada.
# Solo escucha en 127.0.0.1. Ctrl+C para detenerlo. Uso: bash scripts/start_ollama.sh
set -e
export OLLAMA_HOST=127.0.0.1:11434
export OLLAMA_MODELS="${OLLAMA_MODELS:-$HOME/two-lab/models}"
export OLLAMA_NO_CLOUD=1        # defensa adicional: sin funciones de nube. El aislamiento real es la red (SECURITY.md). Efecto exacto: por verificar.
export OLLAMA_NUM_PARALLEL=1    # una solicitud a la vez: menos memoria y comportamiento reproducible
export OLLAMA_KEEP_ALIVE=30m    # mantiene el modelo cargado entre llamadas
# Se deja SIN activar la GPU integrada (OLLAMA_IGPU_ENABLE): Ollama la descarta por defecto; probarla sería un experimento aparte.
exec "${OLLAMA_BIN:-$HOME/two-lab/ollama/bin/ollama}" serve
