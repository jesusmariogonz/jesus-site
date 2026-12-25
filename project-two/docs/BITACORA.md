# Bitácora de PROJECT TWO

Registro fechado de cada paso: qué se hizo, con qué comandos, qué pasó, qué falló y dónde está la evidencia. **Se anota también lo que salió mal.** Nuevas entradas: `python3 scripts/bitacora.py "FASE" "texto" --evidence archivo`. Cada corrida, además, se documenta sola en `storage/runs/<run_id>/` (ver `OPERATIONS.md`).

### 2026-12-22 · Registro del proyecto
Se guardó el prompt original en `docs/proyectos/project-two-instrucciones.md` (repo del sitio) y se anunció como "Próximamente".

### 2026-12-24 · FASE A — Diagnóstico del equipo
Datos entregados por el autor: Fedora 39, Intel Core i5-8365U (4 núcleos / 8 hilos, VT-x), 7.6 GiB de RAM (4.5 GiB disponibles con el escritorio abierto), 7.6 GiB de swap, Intel UHD 620, 200 GB de disco (dato verbal).
- **Incompleto:** el comando se interrumpió con una pregunta de instalación y no llegaron `df -h /` ni las versiones de `python3`, `podman` y `docker`. Pendiente de repetir con `scripts/host_audit.sh`.
- **Incidente:** el autor respondió "y" a la instalación sugerida de `xorg-x11-drv-nvidia-cuda`; el equipo no tiene GPU NVIDIA (no hace falta). Pendiente de comprobar con `rpm -q xorg-x11-drv-nvidia-cuda`.
- **Hallazgo verificado:** Fedora 39 terminó su soporte el 2024-11-26 (endoflife.date, consultado 2026-12-24).

### 2026-12-24 · FASE B — Diseño según el hardware
Modelo elegido: `qwen3:4b` (2.5 GB, Apache 2.0 según su página). Tamaños y licencias leídos de las páginas de ollama.com/library el 2026-12-25. Ver `MODEL_SELECTION.md`. Velocidad y RAM reales: **sin medir**.

### 2026-12-25 · FASES E, F y G (primera versión) — Agentes, orquestador, auditoría
Implementados agentes, broker, planificador, límites, guardia de políticas, auditoría con cadena de hashes, parada externa y clientes del modelo (real y simulado). 70 pruebas pasaron.
- **Error encontrado y corregido:** la condición de un solo agente fallaba (`StopIteration`) porque el motor buscaba un interlocutor inexistente. Se resolvió con una instrucción neutra de auto-revisión (`SELF_CONTINUE`) y una prueba. **Es una decisión de diseño que condiciona la comparación y espera confirmación del autor.**

### 2026-12-25 · Tablero y registro completo
Petición del autor: poder leer todo lo que los agentes se comunican y documentar cada paso.
- **Hueco encontrado en mi propia versión previa:** una respuesta `[ESPERO]` (que no se envía a nadie) no quedaba registrada con su texto, y el contexto exacto entregado al modelo no se guardaba. Se corrigió: cada llamada guarda ahora el contexto completo y la respuesta completa, y cada corrida guarda su configuración, el hash de la configuración, el commit del código y la versión de Python.
- Se agregó el tablero de solo lectura (`observability/board.py`) y se generan `board.html` y `board.txt` por corrida. 74 pruebas pasan (incluyen que ninguna respuesta se pierde y que el HTML escapa el contenido de los agentes).
- **Límite:** el tablero muestra lo que los agentes dijeron y las acciones del sistema; no "pensamientos internos".

### 2026-12-25 · Memoria compartida registrada y dashboard en vivo
Petición del autor: asegurar que una futura memoria compartida quede registrada y que el panel en vivo de Streamlit exista.
- **Implementado:** acciones de memoria/documentos solicitadas por los agentes, ejecutadas solo por el orquestador, con guardia, presupuesto y registro completo; snapshot de memoria con hash; TWO Control Center con las cinco pestañas pedidas.
- **Error encontrado por las pruebas y corregido (fuga):** al escribir en su memoria, el agente enviaba además ese contenido al otro agente, dentro del mensaje reenviado. Se corrigió con `strip_actions` y se agregó una prueba de que el contenido solo llega por lectura explícita. 90 pruebas pasan.
- **Verificación visual:** el dashboard se abrió en un navegador (Chromium, Playwright) con corridas simuladas: sin errores de página; Live Monitor, línea de tiempo y analítica muestran los datos. No se ha visto con un modelo real.
- **Límites:** los niveles 2 y 3 siguen sin ejecutores de herramientas; las métricas de calidad siguen pendientes.

### 2026-12-25 · FASE C/D — Autorización de instalar y límite del asistente
El autor autorizó instalar. **El asistente no tiene acceso al equipo del autor** (la sesión no tiene ninguna computadora conectada), por lo que no se ejecutó nada allí. Se escribió una guía paso a paso (`INSTALLATION.md`): el autor corre cada comando y pega la salida. Las instrucciones oficiales de Ollama se consultaron en `docs/linux.mdx` de su repositorio el 2026-12-25; la variante sin permisos de administrador es adaptación nuestra, sin probar. La actualización de Fedora se separó como decisión aparte.

### 2026-12-25 · FASE C — Primer intento de instalación: errores de `dnf` en Fedora 39
El autor corrió `sudo dnf install -y git zstd`. Salida (parcial, pegada por el autor): `rpmfusion-nonfree-nvidia-driver` falló con 404 en su metalink de Fedora 39 y fue descartado; el repositorio COPR de PyCharm también se descartó; `git` ya estaba instalado (2.47.0); **`zstd`: "No hay coincidencias"**, y la transacción terminó en error (no se instaló nada).
- **Causa probable (no verificada):** Fedora 39 terminó su soporte el 2024-11-26 y sus repositorios ya no están en las rutas habituales.
- **Respuesta:** no se tocan los repositorios del sistema. Se agregó `scripts/extract_zst.py` (extrae `.tar.zst` con Python, sin `zstd` ni sudo, extracción segura) con 2 pruebas (conserva el bit ejecutable; rechaza rutas fuera de la carpeta). 92 pruebas pasan. Pendiente: que el autor compruebe `rpm -q zstd` y `rpm -q xorg-x11-drv-nvidia-cuda`.

### 2026-12-25 · FASE C — Entorno y paquete de Ollama (en el equipo del autor)
Salida pegada por el autor, en su laptop:
- **Pruebas:** `92 passed in 6.78s` con **Python 3.12.7** (la versión de Fedora 39): queda verificado que el código corre ahí, no solo en 3.13.
- **Auditoría del equipo (`host_audit.sh`):** kernel 6.11.9-100.fc39; i5-8365U (4 núcleos, 8 hilos, hasta 4.1 GHz, AVX2 sí, VT-x); RAM 7.6 GiB (2.5 usados, **5.0 GiB disponibles** en ese momento); zram de 7.6 GiB como swap; Intel UHD 620, sin NVIDIA; disco 237 GB, **154 GB libres**; en corriente (AC online); **SELinux Enforcing**; Python 3.12.7, **Podman 4.9.4**, git 2.47.0; sin Docker.
- **Ollama:** `extract_zst.py` extrajo 80 entradas en `~/two-lab/ollama`; `ollama -v` reportó cliente **0.40.26** y el aviso esperado de que aún no hay servidor corriendo.
- **Pendiente:** arrancar el servidor, descargar `qwen3:4b` y medir velocidad y memoria reales.

### Pendiente
Instalar y validar el modelo real (FASE C/D, requiere autorización del autor); aislamiento y su evidencia (FASE H); dashboard Streamlit en vivo (FASE I); evaluación independiente; ejecutar TWO-001 con el modelo real (FASE J).
