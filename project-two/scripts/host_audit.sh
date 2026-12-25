#!/usr/bin/env bash
# Auditoría de SOLO LECTURA del equipo para PROJECT TWO. No instala ni modifica nada.
# No incluye nombre de usuario ni de equipo. Uso: bash scripts/host_audit.sh | tee host_audit.txt
echo "== SO ==";           grep -E '^(NAME|VERSION)=' /etc/os-release; uname -r
echo "== CPU ==";          lscpu | grep -E 'Model name|^CPU\(s\)|Thread|Core|Virtualization|MHz'
echo "== AVX2 ==";         (lscpu | grep -qi avx2 && echo "avx2: sí") || echo "avx2: no detectado"
echo "== RAM ==";          free -h
echo "== GPU ==";          lspci 2>/dev/null | grep -i -E 'vga|3d|display'
echo "== NVIDIA ==";       (command -v nvidia-smi >/dev/null && nvidia-smi -L) || echo "nvidia-smi no instalado (esperado si no hay GPU NVIDIA)"
echo "== Disco ==";        df -h / /home 2>/dev/null
echo "== Herramientas =="; for t in python3 podman docker ollama git; do printf '%s: ' "$t"; ( "$t" --version 2>/dev/null | head -1 ) || echo "no instalado"; done
echo "== Corriente ==";    for f in /sys/class/power_supply/*/online; do [ -e "$f" ] && echo "$f: $(cat $f)"; done
echo "== SELinux ==";      (command -v getenforce >/dev/null && getenforce) || echo "n/d"
echo "== Zram/Swap ==";    swapon --show 2>/dev/null
