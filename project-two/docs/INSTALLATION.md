# Instalación en el equipo del autor (Fedora) — guía paso a paso

**Autorización del autor (2026-12-25):** "Autorizo instalar" (Ollama, modelo `qwen3:4b` y, por separado, la actualización de Fedora).
**Quién ejecuta:** el asistente no tiene acceso al equipo del autor (no hay computadora conectada a la sesión), así que **cada comando lo corre el autor y pega la salida**. Nada de lo de abajo se ha probado en ese equipo: si un paso falla, se detiene ahí y se documenta en `BITACORA.md`.

## 0. Antes de empezar (lectura)
```bash
rpm -q xorg-x11-drv-nvidia-cuda          # si aparece instalado: avisar; el equipo no tiene GPU NVIDIA
command -v git python3 zstd              # zstd puede faltar: NO lo instales con dnf (ver nota); usamos un script
```
**Nota (2026-12-25):** en Fedora 39 `dnf` ya no funciona bien: el repositorio `rpmfusion-nonfree-nvidia-driver` responde 404 y `dnf install zstd` dijo "No hay coincidencias". Es consecuencia de que Fedora 39 terminó su soporte; **no se arregla tocando repositorios a ciegas**. Por eso la instalación de abajo evita `dnf`. (Esto es un motivo más para reinstalar una versión vigente.)

## 1. Obtener el laboratorio y verificar el código (no toca el sistema)
```bash
mkdir -p ~/two-lab && cd ~/two-lab
git clone --depth 1 --filter=blob:none --sparse https://github.com/jesusmariogonz/jesus-site.git
cd jesus-site && git sparse-checkout set project-two && cd project-two
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python3 -m pytest -q                      # esperado: 92 passed (verificado en Python 3.13 y en Python 3.12.7 en el equipo del autor)
bash scripts/host_audit.sh | tee host_audit.txt
```

## 2. Ollama sin permisos de administrador (variante recomendada: reversible, sin servicio permanente)
Fuente oficial: `docs/linux.mdx` del repositorio de Ollama (consultada el 2026-12-25) indica `curl -fsSL https://ollama.com/install.sh | sh` o la instalación manual del paquete `ollama-linux-amd64.tar.zst` en `/usr`. **La variante de abajo, en tu carpeta personal, es una adaptación nuestra, sin probar**: si no arranca, usar la instalación oficial.
```bash
mkdir -p ~/two-lab/ollama ~/two-lab/models
# Sin el programa zstd ni sudo: extrae con Python (usa la biblioteca zstandard del entorno del paso 1).
python3 scripts/extract_zst.py https://ollama.com/download/ollama-linux-amd64.tar.zst ~/two-lab/ollama
# (si ya tienes zstd: curl -fsSL https://ollama.com/download/ollama-linux-amd64.tar.zst | tar --zstd -x -C ~/two-lab/ollama)
~/two-lab/ollama/bin/ollama -v
```
Terminal 1 (servidor, solo en 127.0.0.1; configuración fija con el script del laboratorio):
```bash
bash scripts/start_ollama.sh
```
(Equivale a `OLLAMA_MODELS=~/two-lab/models ~/two-lab/ollama/bin/ollama serve` más `OLLAMA_NO_CLOUD=1`, `OLLAMA_NUM_PARALLEL=1` y `OLLAMA_KEEP_ALIVE=30m`. Primer arranque observado en el equipo del autor: Ollama 0.40.26, escucha en 127.0.0.1:11434, **descarta la GPU integrada** y usa solo CPU con 4.7 GiB disponibles y contexto por defecto de 4096.)

Terminal 2 (descarga el modelo, ≈ 2.5 GB; es lo único que necesita Internet):
```bash
~/two-lab/ollama/bin/ollama pull qwen3:4b-instruct-2507-q4_K_M   # NO qwen3:4b: esa etiqueta es la variante que siempre razona
~/two-lab/ollama/bin/ollama list
```
Desinstalar: borrar `~/two-lab/ollama` y `~/two-lab/models`.

## 3. Medir (decide el tamaño del experimento)
Con el servidor encendido, en `project-two` con el entorno activado:
```bash
python3 scripts/bench_ollama.py qwen3:4b-instruct-2507-q4_K_M | tee bench.txt
free -h
```
Pegar `bench.txt` y `free -h`. Con la velocidad real se fija cuántas corridas son viables.

## 4. Primera corrida real de TWO-001 (solo después de ver la medición)
Forma simple (lanza y muestra la conversación en vivo en la misma terminal): `bash scripts/run_and_follow.sh`. Lo de abajo es la forma manual.

```bash
python3 orchestrator/experiment_manager.py experiments/TWO-001/config.yaml --backend ollama
python3 observability/board.py storage/runs/<run_id>/events.jsonl --follow    # en otra terminal
bash scripts/stop.sh                                                          # si hay que detenerla
```
Si Ollama rechaza el parámetro `think`, anotarlo: el cliente lo envía como `false`.

## 5. Actualizar Fedora (decisión separada; no bloquea el paso 3)
Fedora 39 terminó su soporte el 2024-11-26. Saltar de 39 a una versión vigente no es una sola actualización (`dnf system-upgrade` avanza por versiones y los repositorios de una versión terminada se mueven a archivos). La opción más limpia es una **instalación nueva** con respaldo previo. Es necesaria antes de afirmar aislamiento (fase H), no para medir el modelo; si se hace después, hay que repetir la medición del paso 3.

## 6. Aislamiento
Solo después de lo anterior (fase H). No se afirma aislamiento hasta pasar las pruebas descritas en `SECURITY.md`.
