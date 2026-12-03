# RoadSense AI — MVP

> **Detección de somnolencia al volante en tiempo real, directamente en el dispositivo.**
>
> (Antes llamado *AI Driver Monitoring*; la carpeta, la ruta `/proyectos/driver-monitoring` y los nombres de archivo conservan ese nombre para no romper enlaces.)

> ⚠️ **Prototipo de investigación/demostración. No es un sistema certificado de seguridad automotriz y no debe usarse como
> único mecanismo para prevenir accidentes.** Los umbrales son experimentales y no se han validado con personas.

Estima en vivo, con la webcam de una laptop y **100 % en local**, señales de somnolencia y distracción de un conductor, las
convierte en un **Risk Score 0–100 explicable** y dispara alertas visuales y sonoras.

## Estado de la verificación (léelo antes de confiar en nada)
| Qué | Estado |
|---|---|
| Matemática y lógica temporal (EAR, MAR, pose, PERCLOS, riesgo, cooldown, SQLite) | ✅ Tests automáticos con datos sintéticos |
| Pipeline de MediaPipe con **un** rostro real (foto) | ✅ Detecta, EAR/MAR/pose coherentes en una foto frontal |
| Dashboard completo en Modo Demo (navegador headless) | ✅ Verificado en el entorno de desarrollo |
| **Detección de celular por postura** (cabeza abajo + ojos abiertos + mirada abajo) | ⚠️ Umbrales ajustados a una sonda (n=1, 4 s/fase); sin validar |
| **Detector de celular por objeto** | ⚠️ **Desactivado por defecto.** 2.ª sonda (escena despejada): 0 % de detecciones en las 2 fases sin celular a la vista (y 0 % con el celular quieto sobre la mesa, sin confirmar que estuviera en cuadro), 96 % con el celular en la mano, 11 % junto a la cara. La 1.ª sonda dio 94 % "sin celular" (causa sin confirmar). Falta probarlo en el dashboard en vivo |
| Sonda con webcam real (Fedora 39, HP HD Camera, 1 persona) | ✅ EAR 0,30 abierto / 0,04 cerrado; MAR 0,01 / 0,82 al bostezar; yaw ±36–43°, pitch ∓29–31° ([mediciones](docs/mediapipe-notas.md)) |
| Signos de yaw/pitch | ✅ Verificados con esa cámara (`pitch_sign=-1`) |
| Dashboard completo con tu webcam (`streamlit run app.py`) | ❓ Pendiente de que lo pruebes |
| FPS del dashboard en la laptop del autor | ⚠️ **5 FPS** durante la grabación de la demostración, con el detector de celular activo y la grabación de pantalla a 1080p en marcha; no se separó el efecto de cada uno |
| Otras personas, poca luz, lentes | ❓ Sin medir |
| macOS y Windows | ❓ Sin probar |

No hay cifras de precisión: **no se ha medido**. Cualquier "funciona" aquí significa "el código hace lo diseñado", no "detecta bien a personas reales".

## Problema
La fatiga y la distracción del conductor son factores de riesgo en carretera. El proyecto explora cómo convertir señales ruidosas de
visión por computadora en un riesgo **explicable** mediante análisis temporal, sin enviar nada a la nube.

## Arquitectura
```
Camera → Computer Vision → Feature Extraction → Temporal Analysis → Risk Engine → Alerting → Local Analytics
OpenCV   MediaPipe         EAR · MAR · pose     duración · PERCLOS   score 0-100    visual+sonora   SQLite
```
Detalle en [`docs/arquitectura.md`](docs/arquitectura.md) · decisiones (ADR) en [`PROJECT.md`](PROJECT.md).

**Tecnologías:** Python, OpenCV, MediaPipe Face Landmarker (Tasks API), NumPy, Pandas, Streamlit, Plotly, SQLite.

## Cómo funciona cada métrica
- **EAR (Eye Aspect Ratio):** `(|p2−p6| + |p3−p5|) / (2·|p1−p4|)` con 6 landmarks por ojo; cae hacia 0 al cerrar. No se usa
  `EAR < umbral = dormido`: el cierre se clasifica por **duración**: `< 0,5 s` parpadeo · `0,5–1 s` warning · `1–2 s` prolongado · `≥ 2 s` crítico.
- **PERCLOS:** fracción de tiempo con ojos cerrados en una ventana de 60 s, ponderada por tiempo (huecos sin rostro no cuentan).
  Estados: normal / elevated (≥ 15 %) / critical (≥ 30 %). Cuenta en el riesgo solo tras ≥ 10 s de datos.
- **MAR (Mouth Aspect Ratio):** apertura vertical media de labios internos / ancho de boca. **Bostezo** = apertura ≥ 1,5 s (hablar o un frame no cuentan).
- **Head pose:** yaw/pitch/roll desde la matriz de transformación del Face Landmarker, relativos al baseline. **Distracción** = |yaw| > 25° o |pitch| > 20° durante ≥ 2 s (prolongada ≥ 5 s).
- **Uso del celular (dos señales, ambas por duración):**
  - *Celular visible:* detector de objetos local (EfficientDet-Lite0 de MediaPipe, clase COCO `cell phone`) cada 3 frames; cuenta si el score ≥ 0,30 durante ≥ 1 s. Solo ve el celular si **aparece en cuadro**.
  - *Mirada al celular (sospecha):* cabeza inclinada ≥ 12° hacia abajo + ojos abiertos + mirada no dirigida hacia arriba (blendshapes `eyeLookDown` ≥ 0,12) sostenido ≥ 2 s. La cabeza es la señal fuerte; la mirada **no** discriminó (más alta mirando el teclado que leyendo el celular) y solo actúa como filtro débil. Sirve cuando el celular está en el regazo, fuera de cuadro,
    pero **no distingue** un celular de mirar el tablero, un mapa o la radio; por eso pesa menos y se etiqueta "LOOKING DOWN (phone?)".
- **Risk score:** suma de puntos por señal (cierre 10/35/50, PERCLOS 15/25, bostezo 10, yaw 20, pitch 10, distracción 20 + 25, celular sospechado 15, celular detectado 35), recortada a 100 y
  **suavizada** (sube en ~1 s, baja en ~3 s). Estados: NORMAL 0–29 · WARNING 30–59 · HIGH 60–79 · CRITICAL 80–100. Cada resultado trae el desglose por señal.
  Todo en [`config/settings.py`](config/settings.py); los pesos son un punto de partida, no valores calibrados.

## Instalación
Requiere **Python 3.11+** y una webcam. Todo dentro de un entorno virtual.

### Fedora / Linux (verificado en Fedora 39, Python 3.12)
```bash
git clone https://github.com/jesusmariogonz/jesus-site.git   # (temporal: el proyecto se extraerá a su propio repo)
cd jesus-site/driver-monitor
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
python scripts/download_model.py     # baja el Face Landmarker y el detector de celular (~11 MB en total)
```
Si falla la carga de MediaPipe con `libEGL.so.1`: `sudo dnf install mesa-libEGL mesa-libGLES` (Debian/Ubuntu: `sudo apt install libegl1 libgles2`).
Si la cámara da "permission denied": `sudo usermod -aG video $USER` y vuelve a iniciar sesión.

### macOS (sin probar)
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install --upgrade pip && pip install -r requirements.txt
python scripts/download_model.py
```
Concede permiso de cámara a tu terminal en *Ajustes del Sistema → Privacidad y seguridad → Cámara*. **Mac con Intel:** no existe wheel de
`mediapipe` 1.2.3; instala `pip install "mediapipe<=0.10.21"` en lugar de la línea de requirements (también sin probar).

### Windows (sin probar)
```powershell
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python scripts\download_model.py
```

## Ejecutar
```bash
streamlit run app.py
```
(La primera vez Streamlit puede pedir un correo: pulsa Enter para omitirlo. Las estadísticas de uso están desactivadas en `.streamlit/config.toml`.)

**Recomendado antes de la primera vez: la sonda de consola** (sin ventanas, no guarda nada). Te guía por 7 fases (frente, ojos cerrados, bostezo, giros,
cabeza arriba/abajo) e imprime EAR/MAR/yaw/pitch/roll. Sirve para comprobar que tu cámara y rostro dan valores razonables y el **signo** de los ejes:
```bash
python scripts/probe_camera.py            # --camera 1 si tu cámara no es la 0
python scripts/probe_camera.py --phases phone --phase-seconds 6   # solo las fases de celular
# opcional: --debug-frames dbg   guarda UN frame anotado por fase en ./dbg (contiene tu imagen; queda en tu disco)
```

## Uso del dashboard
- **START CAMERA / STOP CAMERA:** la cámara solo se enciende al pulsar START. En el panel lateral eliges el índice de cámara.
- **CALIBRATE:** con la cámara en marcha, mira a la cámara con cara normal durante 5 s ("Look at the camera normally for 5 seconds").
  Fija tu EAR con ojos abiertos (el umbral de cierre pasa a 75 % de ese valor) y tu postura neutra de cabeza. Se rechaza si hay pocos frames con rostro o el EAR sale demasiado bajo.
- **RESET SESSION:** limpia timeline y eventos en memoria; conserva la calibración y **no** borra SQLite.
- **Estado del sistema:** Camera (Connected/Disconnected), Face (Detected/Not detected), FPS reales de procesamiento, Processing: Local.
- **Timeline de riesgo** (Plotly) con bandas por estado, **eventos actuales**, **historial** leído de SQLite y banner **⚠️ DROWSINESS DETECTED / ⚠️ DRIVER DISTRACTION DETECTED** en CRITICAL.
- **Alarma sonora** en CRITICAL con cooldown de 5 s (`alarm_cooldown_seconds`). Botón "Probar sonido" en el panel lateral.
- **Detectar celular (objeto):** casilla en el panel lateral, **desactivada por defecto** hasta calibrarla (necesita `efficientdet_lite0.tflite`; corre en un hilo aparte para no bajar los FPS). Dibuja un recuadro rojo sobre el celular detectado y muestra el banner **📱 PHONE USE DETECTED** (desde WARNING). La fila **Detector celular** de System Status dice si está OFF (casilla sin marcar), ON con el score en vivo, o ERROR.
- **Modo Demo (sin cámara):** elige "Demo" en el panel lateral y un escenario sintético (NORMAL / DISTRACTION / DROWSINESS / CRITICAL / PHONE).

### Guion de demostración con cámara
1. **Conducción normal:** mira al frente; el riesgo debe quedarse en NORMAL (parpadear no debe subirlo).
2. **Mirar a otro lado:** gira la cabeza > ~25° y mantenla > 2 s → HEAD DISTRACTION; ≥ 5 s sube a HIGH.
3. **Cerrar ojos:** ciérralos ≥ 1 s → cierre prolongado; ≥ 2 s → crítico, el riesgo sube con rampa de ~2 s.
4. **Bostezar:** boca muy abierta ≥ 1,5 s → YAWNING.
5. **Fatiga combinada:** ojos cerrados + bostezo + cabeza caída → CRITICAL, banner y alarma.
6. **Celular:** mira un celular en tus manos con la cabeza baja ≥ 2 s → "LOOKING DOWN (phone?)"; súbelo a cuadro ≥ 1 s → "PHONE DETECTED" y banner.

Si tus valores reales no encajan con los umbrales por defecto, **eso es esperable**: corre la sonda, y ajusta `config/settings.py`.

## Pruebas y simulación
```bash
python -m pytest                     # 146 tests
python -m demo.simulation            # Risk Engine sin cámara con señales sintéticas
```
Los tests de visión usan **landmarks sintéticos construidos a mano** (ojo abierto vs. cerrado, etc.): prueban la matemática y la lógica
temporal, no validan el sistema con personas. Un test adicional usa una foto real de dominio público (de matplotlib) con tolerancias amplias.

## Privacidad por diseño
- Video procesado localmente; **no se envía video ni métricas a ningún servidor**. El único acceso a red del proyecto es `scripts/download_model.py` (baja el modelo `.task`).
- **No hay reconocimiento de identidad**: solo geometría del rostro.
- **No se guarda video por defecto.** SQLite (`driver_monitor.db`) guarda únicamente eventos y números: timestamp, tipo, riesgo, EAR, PERCLOS, MAR, ángulos y duración.
- La captura de imagen en evento crítico existe como opción (`snapshots/`), **desactivada por defecto** y marcada en el panel lateral.
- Tú decides cuándo se enciende la cámara. `*.db` y `snapshots/` están en `.gitignore`.

## Limitaciones
- Prototipo de demostración; no certificado; no es el único mecanismo de seguridad.
- Umbrales y pesos experimentales; **sin medición de precisión**. La calidad depende de iluminación, cámara, posición, lentes y oclusiones.
- Sin rostro en cuadro, el sistema **no declara riesgo** (los episodios se cierran): un conductor fuera de cuadro no se considera "dormido". Excepción: si el rostro se pierde con la cabeza ya girada/baja, se mantiene esa postura 2 s (con la cabeza abajo la sonda perdió el rostro en 26 % de los frames).
- **Celular:** el detector de objetos dio muchísimos falsos positivos en la única sonda hecha (ver estado) y un celular **quieto a la vista** (mesa, soporte) lo dispararía de forma permanente; hay que resolver ambos antes de activarlo por defecto. Puede además fallar con ángulos, reflejos o el celular tapado. La sospecha por mirada también se activa al mirar el tablero o un mapa.
- Durante un bostezo el EAR baja (los ojos se entrecierran), así que un bostezo largo puede sumar también como cierre ocular.
- Con la cabeza muy girada el EAR sube por perspectiva: detectar ojos cerrados es menos fiable.
- Un solo rostro; sin calibración persistente entre sesiones; cámara a 640×480.
- El signo de yaw/pitch en vivo y los valores reales de EAR/MAR dependen de tu cámara y no están verificados (ver tabla de estado).
- Procesamiento en el hilo del script de Streamlit: si la máquina es lenta, bajarán los FPS (se muestran los reales). El detector de celular corre en un hilo aparte; en una prueba de laboratorio costó ~8 % de FPS (contra ~60 % si corre dentro del bucle).

## Documentar la demostración
Guía para grabar la pantalla en Fedora, el guion sugerido, cómo comprimir el video y cómo publicarlo: [`docs/grabacion-demo.md`](docs/grabacion-demo.md).

## Estructura
```
app.py · config/ · camera/ · vision/ · risk/ · alerts/ · storage/ · dashboard/ · demo/ · scripts/ · tests/ · docs/
```

## Licencia
MIT — ver [`LICENSE`](LICENSE).
