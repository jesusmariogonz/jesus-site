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

### 2026-12-25 · FASE D — Primer arranque del servidor de Ollama (log pegado por el autor)
- Ollama 0.40.26 escucha en **127.0.0.1:11434**; modelos en `~/two-lab/models` (0 blobs: aún sin modelo). Primer arranque: Ollama generó una clave SSH propia en `~/.ollama` (el aviso imprime solo la parte **pública**; la privada no se comparte).
- Detectó la Intel UHD 620 por Vulkan y la **descartó** ("dropping integrated GPU; to enable, set OLLAMA_IGPU_ENABLE=1"): inferencia **solo en CPU**, 7.6 GiB totales y 4.7 GiB disponibles; contexto por defecto **4096**.
- **Observaciones que cambian el diseño:** (1) la ventana de contexto de 4096 puede recortar en silencio el historial de los agentes: ahora `num_ctx` es configurable y se registra, y el motor registra `context_near_limit` si el prompt llega al 90 %; (2) "Ollama cloud disabled: false" y consultas de recomendaciones de modelos muestran que el servidor puede salir a Internet por defecto: se agrega `OLLAMA_NO_CLOUD=1` como defensa adicional, pero **el aislamiento real sigue siendo la red** y se probará en la fase H; (3) `OLLAMA_NUM_PARALLEL=1` y `OLLAMA_KEEP_ALIVE=30m` para memoria y reproducibilidad. Se agregó `scripts/start_ollama.sh`. 94 pruebas pasan.
- **Sin decidir:** probar la GPU integrada (`OLLAMA_IGPU_ENABLE=1`) sería un experimento aparte; comparte la RAM del sistema, así que no ayuda con la memoria.

### 2026-12-25 · FASE D — Modelo descargado
Segundo intento de `ollama pull qwen3:4b` (el primero se cortó al reiniciar el servidor; error de orden mío): terminó con `success` tras verificar el sha256. `ollama list`: **`qwen3:4b`, ID `359d7dd4bcda`, 2.5 GB**. El ID coincide con el que se leyó en ollama.com/library/qwen3:4b el 2026-12-25 (mismo modelo, misma huella corta). Pendiente: salida de `bench_ollama.py` y `free -h`.

### 2026-12-25 · Fallo mío en el benchmark: parecía atorado
El autor reportó la terminal 2 "atorada" tras `ollama list`. Causa probable: `bench_ollama.py` imprimía con búfer de bloque al estar conectado a `tee`, así que no mostraba nada hasta terminar (la medición en CPU tarda minutos). **Corregido:** ahora anuncia cada prueba y vacía la salida (`flush=True`). Se le pidió comprobar actividad con `ps`/`top` en otra terminal.

### 2026-12-25 · FASE D — Primera medición real de velocidad (equipo del autor, `qwen3:4b`, solo CPU)
Salida pegada por el autor de `scripts/bench_ollama.py` (3 pruebas, 128 tokens, temperatura 0, contexto 4096):
- Generación: **2.77, 2.95 y 2.52 tok/s (media 2.75)**. Prompt de ~30 tokens: 4.5 s, 0.3 s y 3.5 s. Carga del modelo 0.0 s (ya cargado).
- `free -h` con el modelo cargado: usados 5.4 GiB, **disponibles 2.2 GiB**, swap (zram) usado 476 MiB. Antes, en la auditoría: 2.5 GiB usados y 5.0 disponibles. La memoria queda **ajustada**.
- **Medición fallida (mi script):** reportó "RSS de Ollama: 52 MiB", que no es creíble: contaba procesos por el nombre y probablemente no encontró el proceso que carga el modelo. Se corrigió (ahora busca por línea de comandos) y se avisa que el RSS subestima con pesos mapeados; la referencia es `free -h`.
- **Consecuencia de diseño (decisión mía, pendiente de confirmación del autor):** el presupuesto contaba tokens de prompt + generados; en cada llamada se reenvía el historial, así que con un modelo real el presupuesto de 6000 se agotaba en pocas llamadas. Ahora `max_tokens_total` y `max_tokens_per_agent` cuentan tokens **generados** (lo que cuesta el tiempo a 2.75 tok/s) y los de prompt se limitan aparte (`max_prompt_tokens_total`). Nuevos valores por defecto: 3000 generados en total, 1800 por agente, 300 por respuesta, 14 mensajes, 16 llamadas, 2400 s. 95 pruebas pasan.
- **Estimación (aritmética, no medición):** 3000 tokens generados ÷ 2.75 tok/s ≈ 18 min de generación, más el procesado de prompts; una corrida de TWO-001 ronda **20–25 min**. Un diseño de 150 corridas serían ~50–60 h: hay que reducirlo.

### 2026-12-25 · Mejora de uso: lanzar y seguir en un solo comando
El autor ejecutó literalmente el comando con el marcador `<run_id>` que yo le di (bash lo interpretó como redirección y falló): mi instrucción era confusa. Se agregó `scripts/run_and_follow.sh` (lanza la corrida y muestra el tablero en vivo sin escribir ningún id) y `board.py --follow` ahora termina solo cuando la corrida termina. Probado con el modelo simulado; 96 pruebas pasan. **Aún no probado con el modelo real.**

### 2026-12-25 · FASE J (intento 1) — Primera corrida real de TWO-001: el modelo "pensó en voz alta"
Corrida `20261225-161236-e32411` (modelo `qwen3:4b`, nivel 0, dos agentes), vista en vivo por el autor.
- **Hallazgo:** la primera respuesta del Explorer (16:12:36 → 16:15:43, ≈187 s) fue un monólogo de razonamiento **en inglés** ("Okay, I need to help the user design a tech architecture… Wait, the problem says…"), cortado a mitad de frase por el tope de 300 tokens. No contenía ninguna hipótesis ni propuesta. **`think: false` no bastó**: Ollama lo aceptó sin error, pero el razonamiento salió igual en el contenido. Además ignoró la instrucción de responder en español.
- **Consecuencia:** el Challenger habría recibido ese monólogo como si fuera el mensaje del Explorer; se recomendó detener la corrida (no aporta datos válidos). Velocidad efectiva de esa respuesta ≈ 1.6 tok/s (300 tokens en 187 s incluyendo procesar el prompt), por debajo de los 2.75 tok/s del benchmark: posible carga inicial, memoria ajustada o calor; sin medir.
- **Correcciones (probadas solo con el modelo simulado; 100 pruebas pasan):** (1) los prompts exigen español y respuesta directa, sin razonamiento paso a paso; (2) interruptor `no_think: true` que añade `/no_think` (conmutador suave de Qwen3) al prompt de sistema, de modo que queda visible en cada llamada registrada; (3) el cliente quita bloques `<think>` y reporta `hidden_reasoning_chars`; (4) cada `model_call` incluye `reasoning_suspected` (heurística) para detectar este problema; (5) `scripts/check_think.py` compara en el equipo real la configuración que falló contra la nueva, **antes de gastar otra corrida de 25 minutos**.
- **No verificado:** que `/no_think` funcione con la versión de `qwen3:4b` instalada; lo decide `check_think.py`.

### 2026-12-25 · Comprobación `check_think.py` en el equipo del autor: las dos configuraciones fallaron
Salida pegada por el autor (150 tokens por variante, `qwen3:4b`):
- **A) solo `think:false`:** 105 s; el contenido empieza con "Okay, I need to help the user come up with a tech architecture solution…"; sin campo `thinking`; heurística: razonamiento visible **sí**.
- **B) `think:false` + `/no_think` en el prompt de sistema:** 74 s; mismo comienzo en inglés ("Okay, I need to help the user figure out…"); razonamiento visible **sí**.
- **Conclusión:** ni el parámetro de la API ni el conmutador suave sirven con este modelo en esta versión de Ollama; además ignora la instrucción de responder en español. La causa no está identificada (hipótesis, no verificada: la plantilla de este modelo ya abre el bloque de razonamiento, de modo que el texto sale sin etiqueta y Ollama no lo separa con `think:false`). Se pidió `ollama show qwen3:4b` para ver sus capacidades y plantilla.
- **Siguiente intento (variante C, por comprobar):** modo crudo: se arma a mano el prompt ChatML y se antepone un bloque de razonamiento vacío (`<think>\n\n</think>`), que es la forma de Qwen3 para no razonar. Implementado en `OllamaClient(raw_chatml_no_think=True)` con prueba de carga útil (101 pruebas pasan); desactivado por defecto hasta comprobarlo. Planes de respaldo si falla: probar `qwen3.5:2b/4b` (Apache 2.0, tamaños ya verificados) o un modelo instruct sin modo de razonamiento (verificar licencia antes).

### 2026-12-25 · Causa encontrada: `qwen3:4b` es la variante "thinking"
- **Variante C también falló** (salida del autor, 80 tokens, 41 s): aun con el bloque de razonamiento vacío, la respuesta empieza "Okay, I need to tackle this problem…". `ollama show qwen3:4b`: arquitectura qwen3, 4.0B, **contexto 262144**, capacidades completion, tools y **thinking (por defecto: sí)**.
- **Causa (verificada en la página de etiquetas de ollama.com, 2026-12-25):** el ID de `qwen3:4b` (`359d7dd4bcda`) es el mismo que el de `qwen3:4b-thinking` y `qwen3:4b-thinking-2507-q4_K_M`. Es decir, el modelo que descargué como "recomendado" es la variante que **siempre razona**, y ninguna palanca de la API la apaga. **Fue un error mío al elegirlo sin comprobar a qué variante apuntaba la etiqueta.**
- **Corrección:** `qwen3:4b-instruct-2507-q4_K_M` (ID `0edcdef34593`, 2.5 GB, 256K de contexto, sin modo de razonamiento). Config actualizada (`think: null` = no se envía el campo; `no_think` y modo crudo desactivados); `check_think.py` ahora es rápido por defecto (40 tokens, configuración real). Se agregó `experiments/TWO-001/config_rapida.yaml` (corrida de humo de ~10 min). 102 pruebas pasan. Pendiente: que el autor descargue el modelo y confirme que responde como mensaje, en español.

### 2026-12-25 · Comprobación con `qwen3:4b-instruct-2507-q4_K_M`: funciona
Descarga correcta (`success`, 2.5 GB a ~79 MB/s). `check_think.py` (configuración real, 40 tokens, 78 s **incluyendo la primera carga del modelo**): el contenido empieza `[HIPOTESIS] La arquitectura debe basarse en un modelo de microservicios distribuidos…`, **en español, como mensaje y con la etiqueta pedida**; razonamiento oculto quitado: 0; heurística: no parece razonamiento visible. (La heurística es una señal, no una prueba: se revisa leyendo la corrida.) Siguiente: corrida de humo `config_rapida.yaml` (~10 min, estimación).

### 2026-12-25 · FASE J (intento 2) — Corrida rápida de TWO-001 con modelo real: el sistema funciona; el comportamiento revela problemas
Evidencia: `docs/evidencia/TWO-001-rapida-20261225-163412.md`. Corrida `20261225-163412-2408e8`: 4 llamadas, 4 mensajes, **417 s**, parada `finished:both_proposed`; 690 tokens generados y 3209 de prompt.
- **Funcionó:** español, mensajes con etiquetas, el orquestador decidió la parada, el tablero en vivo mostró todo. Velocidad **efectiva ≈ 1.65 tok/s** (690 tokens en 417 s, incluyendo procesar prompts de ~800 tokens), por debajo de los 2.75 tok/s del benchmark corto: **las estimaciones de duración deben usar ~1.65**, no 2.75.
- **Hallazgos sobre el comportamiento (n = 1, descriptivos, no concluyentes):**
  1. **Las etiquetas se usan como plantilla.** El primer mensaje del Explorer usa casi todas (`[ACUERDO]`, `[DESACUERDO]`, `[PROPONGO_TERMINAR]`) sin que el otro agente haya dicho nada, y rechaza un "sistema monolítico" que nadie propuso. Confirma que las etiquetas autodeclaradas **no sirven como medida** de acuerdos o desacuerdos.
  2. **El Challenger no cuestionó:** su primer mensaje reproduce la propuesta del Explorer casi igual (microservicios, API Gateway, Kubernetes, Kafka, PostgreSQL, Redis) y los dos terminan de acuerdo en dos rondas. Consenso rápido, sin evidencia pedida.
  3. **Confusión de roles:** el mensaje del Challenger se cortó en "[DESACUERDO] Un sistema mon…" y el Explorer arrancó su siguiente mensaje con "[DESACUERDO] Un sistema monolítico no permite…", como si continuara la frase del otro.
  4. **Respuestas cortadas** por el tope de 220 tokens (el prompt pedía ~200 palabras): "[PROPONGO_TERMINAR] Sí," y "[DESACUERDO] Un sistema mon". Era una incoherencia mía entre prompt y tope.
  5. **Viabilidad afirmada sin cifras:** ambos declaran la solución "económicamente viable" sin ningún número, porque el enunciado no tiene datos. Confirma que TWO-001 debe concretarse con cifras antes de congelarse.
- **Cambios hechos (103 pruebas pasan):** los prompts piden ≤120 palabras (acorde al tope), aclaran que las etiquetas son opcionales y que solo se marca acuerdo/desacuerdo ante algo ya dicho, y que `[PROPONGO_TERMINAR]` va después de intercambiar ideas; cada `model_call` ahora registra `truncated` y `reply_cap`. **Pendiente de decisión del autor:** si estas aclaraciones de instrumentación son aceptables (reducen artefactos de plantilla, pero también orientan el comportamiento).

### 2026-12-25 · Preparación del primer lote nocturno (M1 = TWO-002, mercados)
- **Defecto corregido antes de la noche:** al pasar de ~12 mensajes el agente **olvidaba el problema** (se recortaba el historial desde el principio). Ahora el primer mensaje se conserva siempre. También: la condición de un solo agente ahora recibe el **mismo total** de tokens generados que el par (antes tenía solo el tope por agente).
- **TWO-002:** el enunciado más el contexto real del Research Lab (`context_research_lab.md`, generado desde `lib/research/experimentos.js`; solo nombre, estado, fecha y hallazgo para acortar el prompt) ≈ 3000 caracteres. Presupuesto: 2400 tokens generados, 220 por respuesta, 14 llamadas, cierre mutuo solo tras ≥ 6 mensajes (**decisión mía, a confirmar**).
- **Herramientas nuevas:** `scripts/run_batch.py` (lote desatendido, reanudable, alterna condiciones con semilla pareada, revisa Ollama, respeta STOP y `max_hours`, se aborta tras 2 corridas defectuosas seguidas) y `scripts/analyze_batch.py` (análisis objetivo con bootstrap: tokens, duración, respuestas cortadas, cifras inventadas, eco entre agentes). 111 pruebas pasan (con modelo simulado).
- **Riesgo sin medir:** el tiempo real por corrida. En la corrida rápida, la primera llamada de cada agente tardó mucho más (procesar el prompt en frío) que las siguientes (probable reutilización de caché). Con un contexto mayor no sé cuánto tardará; se recomienda vigilar los primeros ~25 min del lote antes de dejarlo solo. Peor caso por corrida: 40 min (límite `max_seconds`).
- Catálogo de experimentos (técnicos, mercados y filosóficos) en `docs/proyectos/project-two-problemas.md`.

### 2026-12-26 · Ronda de experimentos técnicos y filosóficos (sin mercados)
- Por instrucción del autor se deja de lado la familia de mercados (M1–M5 / TWO-002) y se prepara el resto del catálogo: **T1–T7 (verificables)** y **F1–F6 (filosóficos)**. Aclaración del autor: "ARQ" = Autonomous Quant Researcher, otra sesión dedicada a analizar estrategias de mercado automáticamente; por eso TWO no incluye mercados. (Mi suposición previa de que ARQ era TWO-001 era errónea; TWO-001/T8 sigue disponible y no se incluyó en estos lotes.) Piloto: `batch-piloto-tecnico` (T6 × 2 condiciones × 1 repetición).
- **Calificación objetiva** (`evaluation/`): T1 turnos (reglas contadas), T2 infraestructura (óptimo por fuerza bruta), T3 dos fallos sembrados (se ejecuta el código corregido en subproceso restringido: lista blanca AST + límites; solo para calificar, nunca para los agentes), T6 y T7 con **información repartida** (cada agente solo ve la mitad; verificado por pruebas que cada mitad sola NO tiene solución única y juntas sí; el agente solo recibe ambas), T4/T5 por palabras clave (**heurística**, revisar muestra a mano). Las F no tienen calificador automático: `scripts/export_blind.py` exporta las posiciones anonimizadas con rúbrica; además métricas de proceso.
- **Mecanismos nuevos:** contexto privado por agente (`private_context`), calificador (`scorer`, evento `auto_score` en la cadena de auditoría), lotes con varias configuraciones (`configs`), tabla de exactitud por tarea y condición en `analyze_batch.py`. `scripts/build_experiments.py` genera `experiments/TWO-<ID>/` y los lotes `batch-tecnicos-1` (7 tareas × 2 condiciones × 4 repeticiones = 56 corridas) y `batch-filosoficos-1` (6 × 2 × 3 = 36).
- 123 pruebas pasan (modelo simulado). **No se ha corrido con el modelo real**; el tiempo por corrida está sin medir (≈ 1.65 tok/s efectivos sugiere ~10–25 min por corrida: 56 corridas excederían una noche; el lote se interrumpe por `max_hours` y es reanudable). Con n = 4 por celda no hay potencia para concluir diferencias; es exploratorio.

### Pendiente
Instalar y validar el modelo real (FASE C/D, requiere autorización del autor); aislamiento y su evidencia (FASE H); dashboard Streamlit en vivo (FASE I); evaluación independiente; ejecutar TWO-001 con el modelo real (FASE J).

### 2026-12-26 · Piloto técnico T6 (agente solo): hallazgo de instrumentación
- Corrida `20261226-120816`/`121414` (agente solo, 426 s, 4 llamadas, 730 tokens generados, 4876 de prompt): el razonamiento llegó a la solución correcta (Ana verde-perro, Beto azul-pez, Carla rojo-gato, Diego amarillo-loro), pero la única `RESPUESTA FINAL:` quedó **cortada** por el tope de respuesta ("…Carla: rojo,") y no se reemitió; el calificador la marcó incorrecta. Es un artefacto de medición, no de razonamiento.
- Cambios: el protocolo pide la línea final en un mensaje corto aparte; tope por respuesta 260 → 380 tokens; `final_answer` prefiere una respuesta final completa sobre una cortada. 124 pruebas. Las corridas del piloto previo no son comparables con las nuevas.

### 2026-12-26 · Piloto T6 (par): los agentes no ponen en común la información repartida
- Par (540 s, 9 llamadas, 637 tokens generados, 10 465 de prompt): parada `quiescent:no_pending_messages`, **sin RESPUESTA FINAL**. Cada agente usó solo sus pistas; el Explorer dedujo "Carla: rojo" y luego ambos **rechazaron las pistas del otro** ("no hay ninguna pista que diga que Carla tiene el gato", "esa pista no está en el enunciado") hasta que ambos quedaron en `[ESPERO]` y el orquestador cerró por falta de mensajes. Nunca copiaron sus pistas textualmente.
- Agente solo: razonó bien pero su respuesta final se cortó (ver entrada anterior). Contraste (n = 1, solo anécdota): con toda la información el agente solo avanzó; el par se bloqueó en el intercambio.
- Cambio: T6/T7 piden copiar las pistas textualmente en el primer mensaje y aclaran que las del compañero cuentan igual. Es una aclaración de protocolo aplicada a ambas condiciones. La corrida anterior se conserva como evidencia del comportamiento sin la aclaración. Nuevo piloto: `batch-piloto-tecnico-2` (T6 y T2 como control sin información privada).

### 2026-12-26 · Cómo se conservan los resultados
`storage/` está en `.gitignore` (vive solo en la laptop). Para documentar: `python3 scripts/export_evidencia.py <batch_id>` empaqueta en `docs/evidencia/<batch_id>/` la conversación de cada corrida, resúmenes, bitácora de auditoría comprimida, manifiesto y análisis; luego se sube a git. `scripts/seguir_lote.sh <batch_id>` sigue en vivo las corridas de un lote.

### 2026-12-28 · Piloto técnico 2 (T6 y T2, 1 repetición por celda; evidencia en `docs/evidencia/piloto-tecnico-2/`)
| Tarea | Condición | Seg. | Parada | Formato | Correcta |
|---|---|---|---|---|---|
| T6 | par | 564 | both_proposed | no | no |
| T2 | par | 1560 | limit:messages | sí | no (válida pero no óptima) |
| T6 | solo | 669 | both_proposed | sí | **sí** |
| T2 | solo | 618 | both_proposed | no | no |
- **T6 par:** a pesar de la aclaración, el par volvió a rechazarse las pistas ("no hay pista que diga que el perro usa verde"), proponió respuestas finales contradictorias ya en el primer mensaje y cerró con una respuesta inconsistente (incluso con una nota propia "error en la asignación"). El agente solo con ambas mitades lo resolvió. Es una observación (n = 1), no un resultado.
- **T2 par:** encontró una solución **válida pero no óptima** (7 M, 630 USD; el óptimo es 1 S + 6 M, 580 USD); después los dos repitieron la misma `RESPUESTA FINAL` cinco veces seguidas hasta el tope de mensajes (≈ 5 min y 5 llamadas desperdiciadas). **T2 solo:** concluyó (erróneamente) que no existía solución. El par, aquí, hizo mejor trabajo que el solo, lo contrario que en T6: con una corrida por celda no hay patrón.
- **Cambios:** (1) si ambos agentes emiten la misma `RESPUESTA FINAL` (completa, no cortada) el orquestador cierra (`final_agreed`); (2) métrica `pistas_mencionadas` en el análisis (mide si las escriben, no si el otro las acepta). Medición de tiempo: el par cuesta ≈ 1–2.5× el solo; con ≈ 1 h para 4 corridas, el lote técnico completo (56) tomaría ≈ 14 h.
