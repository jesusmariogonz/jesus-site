# PROJECT — RoadSense AI

> Detección de somnolencia al volante en tiempo real, directamente en el dispositivo. (Antes: AI Driver Monitoring.)

> Estado: código completo de las Entregas 1 y 2; la validación con webcam real la hace el autor (ver README, tabla de verificación).

## Problem
Detectar de forma local y explicable señales de fatiga y distracción de un conductor usando una webcam.

## Solution
Pipeline de señales: landmarks faciales → EAR/MAR/pose → análisis temporal (duración mínima, PERCLOS) → score de riesgo 0–100
con estados → alerta con cooldown → eventos en SQLite. Incluye cámara en vivo, dashboard Streamlit, calibración de 5 s y modo demo.

## Architecture
Ver [`docs/arquitectura.md`](docs/arquitectura.md). Núcleo puro y testeable; solo la cámara y MediaPipe tocan el exterior.

## Technology
Python, MediaPipe Face Landmarker (Tasks API), OpenCV, NumPy, SQLite, pytest. Streamlit, Plotly, Pandas. Sonido con comandos del sistema (sin pygame).

## Metrics
EAR, PERCLOS, MAR, yaw/pitch/roll y Risk Score. Fórmulas y umbrales en el README y en `config/settings.py`. Sin cifras de precisión.

## Demo
`python -m demo.simulation` (consola) y Demo Mode en el dashboard (señales sintéticas); guion con webcam en el README
(conducción normal, mirar a otro lado, cerrar ojos, bostezar, fatiga combinada).

## Limitations
Prototipo no certificado; umbrales experimentales; probado solo con datos sintéticos; sin validación con personas; ver README.

## Future roadmap
Calibración por usuario más rica, ajuste de umbrales con datos reales y consentimiento, mejor manejo de lentes/oclusiones,
y una posible fase Edge → Event API → Cloud → Fleet Analytics (no implementada ni diseñada en detalle).

---

## ADR — Architecture Decision Records

**ADR-1 · MediaPipe Face Landmarker.** *Decisión:* landmarks faciales de 478 puntos + matriz de transformación facial con la Tasks API
actual. *Por qué:* corre en CPU en una laptop, entrega los puntos para EAR/MAR y la matriz para head pose sin implementar solvePnP,
y permite procesamiento 100 % local. *Alternativas descartadas:* dlib (68 puntos, instalación más pesada), YOLO/ML propio
(fuera de alcance del MVP). *Costo:* dependencia de un modelo `.task` externo y de wheels específicos por plataforma
(p. ej. sin wheel 1.2.3 para macOS Intel). *No verificado aún:* rendimiento y calidad real con webcam.

**ADR-2 · OpenCV.** *Decisión:* captura de cámara y dibujo de overlays. *Por qué:* estándar, ya llega como dependencia de MediaPipe
(`opencv-contrib-python`), sin añadir otra librería de visión.

**ADR-3 · Streamlit.** *Decisión:* dashboard. *Por qué:* UI demostrable en Python puro sin backend ni front separados (el MVP excluye React/APIs).
*Cómo se resolvió el video en vivo:* un bucle dentro del script con placeholders; cualquier botón interrumpe y reentra, y la cámara vive en `session_state`. *Riesgo a validar:* FPS reales en laptops lentas.

**ADR-4 · SQLite.** *Decisión:* un archivo local con eventos y métricas numéricas. *Por qué:* cero infraestructura, en la biblioteca estándar,
inspeccionable por cualquiera y coherente con "todo local". No guarda video.

**ADR-5 · Procesamiento local.** *Decisión:* sin servicios en la nube ni envío de video. *Por qué:* el video de un conductor es dato sensible;
procesar en el borde elimina la exposición y reduce latencia. *Costo:* sin analítica de flota (fase futura).

**ADR-6 · Risk Engine por reglas, no ML.** *Decisión:* suma ponderada explicable + suavizado temporal. *Por qué:* no hay datos etiquetados, y un
score que se puede desglosar es depurable y honesto. *Costo:* los pesos son opiniones de diseño hasta que se calibren con datos.

**ADR-7 · Sonido sin pygame.** *Decisión:* reproducir un WAV generado con `pw-play`/`paplay`/`aplay` (Linux), `afplay` (macOS) o `winsound` (Windows).
*Por qué:* cero dependencias nativas extra, y pygame/SDL en Linux con PipeWire es una fuente típica de problemas de instalación. *Costo:* sin control de volumen ni mezcla; solo Linux está verificado.

**ADR-8 · Lógica de sesión fuera de Streamlit.** *Decisión:* `dashboard/session.py` no importa Streamlit ni OpenCV de captura. *Por qué:* calibración, alarma, historial y registro de eventos se prueban
con métricas sintéticas; `app.py` queda como pegamento delgado.

**ADR-9 · Detección de celular con dos señales, sin YOLO ni entrenamiento.** *Decisión:* (a) `ObjectDetector` de MediaPipe (EfficientDet-Lite0, COCO "cell phone") y
(b) heurística de postura: cabeza abajo + ojos abiertos + mirada abajo sostenida (blendshapes del Face Landmarker). *Por qué:* un celular en el regazo no sale en cámara,
así que solo el objeto no basta; y la postura sola no prueba un celular. Combinar ambas permite pesos distintos (sospecha 15, detectado 35) y etiquetas honestas.
Mantiene el stack (MediaPipe) y evita YOLO/entrenamiento, que el MVP excluye. *Actualización tras la primera sonda real:* el detector de objetos dio ~94 % de "celular" en una fase sin celular intencional, así que quedó **desactivado por defecto** y pendiente de diagnóstico;
la postura (cabeza) resultó la señal más útil y la mirada (blendshape) la más débil. El detector corre en un hilo aparte porque en el bucle principal costaba ~60 % de FPS. **Precisión sin medir.**
