# AI Driver Monitoring — MVP

> **Estado: Entrega 1 de 2 (núcleo sin cámara).** Funciona y está probado: métricas, análisis temporal, Risk Engine,
> alarma con cooldown, SQLite y modo demo por simulación. **Falta (Entrega 2):** captura de webcam, Face Landmarker en vivo,
> dashboard Streamlit, calibración interactiva, sonido real, instalación paso a paso para macOS/Windows.
> Hoy **no** hay `app.py` ni `streamlit run`.

> ⚠️ **Prototipo de investigación/demostración. No es un sistema certificado de seguridad automotriz y no debe usarse como
> único mecanismo para prevenir accidentes.** Los umbrales son experimentales y no se han validado con personas.

## Problema
La fatiga y la distracción del conductor son factores de riesgo en carretera. Este proyecto explora cómo estimarlas con una
webcam común, en una laptop, **sin enviar nada a la nube**, y sobre todo cómo convertir señales ruidosas de visión por
computadora en un riesgo **explicable** mediante análisis temporal.

## Arquitectura
```
Camera → Computer Vision → Feature Extraction → Temporal Analysis → Risk Engine → Alerting → Local Analytics
 (E2)      (E2: landmarks)    EAR · MAR · pose     duración · PERCLOS    score 0-100     alarma+cooldown   SQLite
```
Detalle en [`docs/arquitectura.md`](docs/arquitectura.md); decisiones en [`PROJECT.md`](PROJECT.md).

## Cómo funciona cada métrica
- **EAR (Eye Aspect Ratio):** `(|p2−p6| + |p3−p5|) / (2·|p1−p4|)` sobre 6 landmarks por ojo; cae hacia 0 al cerrar.
  Nunca se usa `EAR < umbral = dormido`: el cierre se clasifica por **duración**:
  `< 0,5 s` parpadeo · `0,5–1 s` warning · `1–2 s` cierre prolongado · `≥ 2 s` crítico (configurable).
- **PERCLOS:** fracción del tiempo con ojos cerrados en una ventana deslizante (60 s por defecto), ponderada por tiempo;
  los huecos sin rostro no cuentan. Estados: normal / elevated (≥15 %) / critical (≥30 %).
- **MAR (Mouth Aspect Ratio):** apertura vertical media de los labios internos / ancho de boca. Un **bostezo** exige
  apertura sostenida ≥ 1,5 s; un frame abierto o hablar no cuentan.
- **Head pose:** yaw/pitch/roll desde la matriz de transformación del Face Landmarker (descomposición Y-X-Z). Se miden
  relativos al baseline. Distracción = |yaw| > 25° o |pitch| > 20° durante ≥ 2 s (prolongada ≥ 5 s). El signo de los ejes no
  está verificado sin cámara; la detección usa valor absoluto.
- **Risk score (0–100):** suma de puntos por señal (cierre 10/35/50, PERCLOS 15/25, bostezo 10, yaw 20, pitch 10,
  distracción prolongada 20 + larga 25), recortada a 100 y **suavizada** con un EMA por tiempo (sube en ~1 s, baja en ~3 s).
  Estados: NORMAL 0–29 · WARNING 30–59 · HIGH 60–79 · CRITICAL 80–100. Cada resultado trae `contributions` con el desglose.
  Todos los pesos y umbrales están en `config/settings.py` y son un punto de partida, no valores calibrados.

## Privacidad por diseño
- El procesamiento es local; el proyecto no envía video ni métricas a ningún servidor (el único acceso a red es
  `scripts/download_model.py`, que baja el modelo `.task`).
- No hay reconocimiento de identidad: solo geometría del rostro.
- No se guarda video. SQLite (`driver_monitor.db`) guarda únicamente eventos y números (timestamp, tipo, riesgo, EAR, PERCLOS, MAR, ángulos, duración).
- La captura de imagen en evento crítico existe solo como opción y está **desactivada por defecto**.
- El usuario decide cuándo se enciende la cámara (botón START en la Entrega 2).

## Limitaciones
- Prototipo de demostración; no certificado; no es el único mecanismo de seguridad.
- Umbrales y pesos experimentales: **no hay cifras de precisión**, no se ha medido con personas.
- Todo lo de visión se probó con **landmarks sintéticos construidos a mano** (ojo abierto vs. cerrado, etc.). Eso prueba la
  matemática y la lógica temporal, **no** valida el sistema con rostros reales.
- Pendiente de verificar con webcam: calidad real de EAR/MAR con MediaPipe, signo de yaw/pitch, FPS, iluminación, lentes, oclusiones.
- Sin rostro, el sistema no declara riesgo (los episodios se cierran): un conductor fuera de cuadro no se considera "dormido".

## Instalación y pruebas (Entrega 1)
Requiere Python 3.11+. Probado únicamente en Linux con Python 3.13. En Linux puede hacer falta `libegl1` para cargar el modelo (ver `docs/mediapipe-notas.md`).
macOS Intel no tiene wheel de `mediapipe` 1.2.3 (ver notas).
```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m pytest                   # 76 tests
python -m demo.simulation          # simulación sin cámara (NORMAL / DISTRACTION / DROWSINESS / CRITICAL)
python scripts/download_model.py   # opcional en E1: baja el modelo .task a models/
```
La simulación usa **señales sintéticas** y solo demuestra que el Risk Engine reacciona como se diseñó.

## Pendiente — Entrega 2
Cámara en vivo (OpenCV) · Face Landmarker en vivo con landmarks superpuestos · `streamlit run app.py` con START/STOP CAMERA,
CALIBRATE (5 s), RESET SESSION · FPS real · timeline Plotly · historial SQLite · alerta visual y sonora · Demo Mode en la UI ·
instalación exacta para macOS y Windows.

## Licencia
MIT — ver [`LICENSE`](LICENSE).
