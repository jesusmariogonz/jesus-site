#!/usr/bin/env bash
# Parada externa del administrador: el orquestador la detecta antes de CADA llamada al modelo.
# Límite honesto: no interrumpe una llamada al modelo que ya esté en curso; la ejecución termina al volver esa llamada.
touch "$(dirname "$0")/../storage/STOP" && echo "STOP creado: la ejecución se detendrá en cuanto termine la llamada actual."
