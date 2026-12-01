# PROJECT — AI Driver Monitoring (borrador, Entrega 1)

> Borrador. Secciones marcadas **[Entrega 2]** no existen todavía.

## Problem
Detectar de forma local y explicable señales de fatiga y distracción de un conductor usando una webcam.

## Solution
Pipeline de señales: landmarks faciales → EAR/MAR/pose → análisis temporal (duración mínima, PERCLOS) → score de riesgo 0–100
con estados → alerta con cooldown → eventos en SQLite. Entregado hasta el análisis de riesgo, la alarma y el almacenamiento; la
entrada real de cámara y el dashboard son **[Entrega 2]**.

## Architecture
Ver [`docs/arquitectura.md`](docs/arquitectura.md). Núcleo puro y testeable; solo la cámara y MediaPipe tocan el exterior.

## Technology
Python, MediaPipe Face Landmarker (Tasks API), OpenCV, NumPy, SQLite, pytest. **[Entrega 2]:** Streamlit, Plotly, Pandas, sonido (pygame).

## Metrics
EAR, PERCLOS, MAR, yaw/pitch/roll y Risk Score. Fórmulas y umbrales en el README y en `config/settings.py`. Sin cifras de precisión.

## Demo
Entrega 1: `python -m demo.simulation` (señales sintéticas). **[Entrega 2]:** Demo Mode en el dashboard y guion con webcam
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

**ADR-2 · OpenCV.** *Decisión:* captura de cámara y dibujo de overlays **[Entrega 2]**. *Por qué:* estándar, ya llega como dependencia de MediaPipe
(`opencv-contrib-python`), sin añadir otra librería de visión.

**ADR-3 · Streamlit.** *Decisión:* dashboard **[Entrega 2]**. *Por qué:* UI demostrable en Python puro sin backend ni front separados (el MVP excluye React/APIs).
*Riesgo a validar:* mantener video en vivo sin bloquear la UI.

**ADR-4 · SQLite.** *Decisión:* un archivo local con eventos y métricas numéricas. *Por qué:* cero infraestructura, en la biblioteca estándar,
inspeccionable por cualquiera y coherente con "todo local". No guarda video.

**ADR-5 · Procesamiento local.** *Decisión:* sin servicios en la nube ni envío de video. *Por qué:* el video de un conductor es dato sensible;
procesar en el borde elimina la exposición y reduce latencia. *Costo:* sin analítica de flota (fase futura).

**ADR-6 · Risk Engine por reglas, no ML.** *Decisión:* suma ponderada explicable + suavizado temporal. *Por qué:* no hay datos etiquetados, y un
score que se puede desglosar es depurable y honesto. *Costo:* los pesos son opiniones de diseño hasta que se calibren con datos.
