# Instalación (Fedora) — cada paso que modifica el equipo requiere autorización del autor

Los comandos de abajo **no se han validado** en el equipo del autor; ejecutarlos uno a uno y reportar errores.

## 0. Antes de instalar nada (solo lectura)
```bash
bash scripts/host_audit.sh | tee host_audit.txt
```
Si se aceptó por error algún paquete NVIDIA: `rpm -q xorg-x11-drv-nvidia-cuda` (no se necesita en un equipo sin GPU NVIDIA).

## 1. Sistema operativo
Fedora 39 está fuera de soporte desde 2024-11-26. Recomendado: actualizar o reinstalar una versión vigente, con respaldo previo. **Decisión del autor.**

## 2. Podman, Python y dependencias
Podman viene en Fedora. `python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt && python3 -m pytest -q` (esperado: todas las pruebas pasan).

## 3. Ollama y modelo (necesita red, una sola vez)
Instalar Ollama con el método oficial de su sitio, descargar `ollama pull qwen3:4b` (≈ 2.5 GB) y medir: `python3 scripts/bench_ollama.py qwen3:4b`. Guardar la salida: define cuántas corridas son realistas.

## 4. Primera corrida real
`python3 orchestrator/experiment_manager.py experiments/TWO-001/config.yaml --backend ollama`

## 5. Aislamiento
Solo después de lo anterior (fase H). No se afirma aislamiento hasta pasar las pruebas descritas en `SECURITY.md`.
