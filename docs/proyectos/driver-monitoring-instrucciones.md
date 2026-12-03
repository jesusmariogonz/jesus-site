# AI Driver Monitoring — instrucciones del proyecto (guardadas, aún sin ejecutar)

> **Nombre actual: RoadSense AI** (este documento conserva el título original, "AI Driver Monitoring").
>
> **Estado:** construido (2026-12-01 al 02). Estas son las instrucciones originales del autor, conservadas tal cual como referencia. El proyecto vive en `driver-monitor/` de este repo
> (se extraerá a su propio repositorio más adelante) y su expediente está en `/proyectos/driver-monitoring` (`app/proyectos/driver-monitoring/page.js`), con una entrada normal en `PROYECTOS` de `lib/proyectos.js`.
> Notas: el reparto final se hizo en dos entregas; el sonido no usa pygame; se añadió detección de celular, que no estaba en estas instrucciones.

---

Quiero que construyas un prototipo funcional, reproducible y completamente local de un sistema de AI Driver Monitoring / Driver Drowsiness & Distraction Detection.

El objetivo NO es construir todavía un producto comercial ni un sistema certificado de seguridad vehicular. El objetivo es crear un MVP técnico demostrable que pueda correr en una laptop con webcam, en tiempo real, y que posteriormente pueda documentar y publicar como proyecto reproducible en mi sitio personal jgonzalez.app.

## 1. Objetivo del prototipo

El sistema debe utilizar la cámara de la laptop para analizar EN VIVO al conductor y estimar:

1. Somnolencia / fatiga
2. Distracción
3. Cierre prolongado de ojos
4. Bostezos
5. Orientación de la cabeza
6. Un Driver Risk Score de 0 a 100

Cuando el riesgo supere determinados umbrales, debe generar una alerta visual y sonora.

Todo debe funcionar localmente.

NO enviar video a la nube.

NO depender de APIs externas para el procesamiento principal.

NO utilizar OpenAI, Azure, AWS, Snowflake o Databricks en esta primera versión.

## 2. Stack tecnológico

Utiliza:

* Python 3.11+
* OpenCV
* MediaPipe Face Landmarker
* NumPy
* Pandas
* Streamlit
* Plotly
* SQLite
* PyGame o una alternativa estable para sonido

Mantén las dependencias razonablemente ligeras.

Si MediaPipe requiere una configuración diferente debido a cambios recientes de API, utiliza la implementación oficial/actual recomendada, pero mantén la arquitectura simple.

Antes de implementar, verifica las APIs instaladas y evita utilizar código obsoleto de MediaPipe.

## 3. Funcionamiento en tiempo real

La webcam debe capturar video en vivo.

Pipeline:

```
Camera
→ OpenCV
→ MediaPipe Face Landmarker
→ Facial Features
→ Temporal Analysis
→ Risk Engine
→ Dashboard
→ Alert Manager
```

El sistema debe procesar el video de forma continua.

El usuario debe poder ver su imagen de cámara en vivo dentro de la aplicación.

No quiero un sistema basado en subir un video y procesarlo posteriormente.

## 4. Métricas de Computer Vision

Implementa inicialmente:

**Eye Aspect Ratio — EAR**

Utiliza landmarks de los ojos para estimar apertura ocular.

El sistema debe detectar:

* ojos abiertos
* parpadeo
* cierre prolongado
* cierre crítico

No utilices simplemente:

```
EAR < threshold = asleep
```

Debe existir análisis temporal.

Por ejemplo:

* cierre muy corto → probablemente parpadeo
* cierre intermedio → warning
* cierre prolongado → drowsiness event

Los thresholds deben estar centralizados en configuración para poder calibrarlos fácilmente.

## 5. PERCLOS

Implementa PERCLOS utilizando una ventana temporal configurable.

Por ejemplo:

```
PERCLOS = porcentaje de tiempo con ojos cerrados dentro de la ventana
```

No quiero que PERCLOS dependa de un único frame.

Debe existir una ventana temporal configurable, inicialmente alrededor de 60 segundos.

Mostrar:

* PERCLOS actual
* ventana utilizada
* estado: normal / elevated / critical

## 6. Mouth Aspect Ratio — MAR

Utiliza landmarks de la boca para detectar apertura prolongada y estimar posibles bostezos.

Debe existir:

* mouth openness
* duración de apertura
* yawning event

No clasifiques un frame aislado como bostezo.

El evento debe depender de duración temporal.

## 7. Head Pose

Estima:

* Yaw
* Pitch
* Roll

Utiliza estos valores para detectar posible distracción.

Ejemplo conceptual:

Head Yaw:

* 0° → mirando al frente
* +25° → posible distracción
* -25° → posible distracción

Pero NO hardcodees estos valores directamente en el código.

Ponlos en configuración.

También debe existir una duración mínima.

Ejemplo:

```
head_yaw > threshold durante > X segundos
→ distraction event
```

Esto evita generar falsos positivos cuando el conductor simplemente mueve la cabeza rápidamente.

## 8. Risk Engine

Crear un módulo independiente:

```
risk/risk_engine.py
```

Debe generar un score:

```
0 – 100
```

El score debe ser explicable.

NO entrenar un modelo de Machine Learning todavía.

Utilizar inicialmente un sistema de scoring basado en señales.

Ejemplo conceptual:

* eye closure
* PERCLOS
* prolonged eye closure
* yawning
* head distraction

Cada componente debe contribuir al riesgo.

Ejemplo conceptual:

Drowsiness:

* prolonged eye closure → +35
* elevated PERCLOS → +25
* yawning → +10

Distraction:

* head yaw → +15
* head pitch → +10
* prolonged distraction → +20

Estos pesos son solamente un punto de partida.

Hazlos configurables.

El score debe tener smoothing/temporal aggregation para evitar que pase de 10 a 90 y vuelva a 10 por un solo frame.

## 9. Risk states

Define:

* NORMAL: 0–29
* WARNING: 30–59
* HIGH: 60–79
* CRITICAL: 80–100

Los thresholds deben estar en configuración.

El dashboard debe cambiar visualmente según el estado.

## 10. Alertas

Implementa dos tipos:

**Visual**

Mostrar claramente:

NORMAL / WARNING / HIGH / CRITICAL

Cuando exista un evento crítico mostrar:

⚠️ DROWSINESS DETECTED

o

⚠️ DRIVER DISTRACTION DETECTED

**Sonora**

Cuando el estado alcance CRITICAL: reproducir una alarma sonora.

No reproducir la alarma continuamente cada frame.

Debe existir un cooldown configurable. Por ejemplo:

```
alarm_cooldown_seconds = 5
```

## 11. Dashboard

Utiliza Streamlit.

Quiero una interfaz limpia y profesional, pero sencilla.

Layout aproximado:

```
AI DRIVER MONITORING

[ LIVE CAMERA ]

Risk Score
87 / 100

CRITICAL

Metrics:
EAR              0.12
PERCLOS          38%
MAR              0.42
Head Yaw         28°
Head Pitch       11°

Current Events:
DROWSINESS
HEAD DISTRACTION
YAWNING

Risk Timeline
[Plotly chart]

System Status:
Camera: Connected
Face: Detected
FPS: 18
Processing: Local
```

El video debe mostrar landmarks faciales superpuestos cuando sea posible.

También mostrar visualmente:

* ojos
* rostro
* head orientation
* estado actual

## 12. Real-time performance

El sistema debe intentar funcionar en tiempo real en una laptop normal.

No necesito 30 FPS de inferencia.

Un objetivo razonable sería: 10–20 FPS de procesamiento.

Mostrar el FPS real.

Evitar bloquear la interfaz.

Si es necesario, procesa frames de forma controlada.

La prioridad es:

1. estabilidad
2. baja latencia
3. claridad
4. precisión razonable

## 13. SQLite

Crear una pequeña base de datos local: `driver_monitor.db`

Registrar eventos importantes:

* timestamp
* event_type
* risk_score
* EAR
* PERCLOS
* MAR
* head_yaw
* head_pitch
* head_roll
* duration

No guardar video.

Opcionalmente permitir guardar una captura únicamente cuando ocurre un evento crítico, pero deja esto deshabilitado por default.

La privacidad debe ser una consideración explícita.

## 14. Calibration Mode

Quiero un pequeño modo de calibración.

Antes de comenzar: "Look at the camera normally for 5 seconds."

Utilizar esa información para establecer valores iniciales del usuario:

* EAR baseline
* head pose baseline

Esto debe ayudar a reducir falsos positivos.

No hagas un sistema excesivamente complejo de calibración.

## 15. Arquitectura del código

Quiero código limpio y modular.

Propuesta:

```
driver-monitor/
│
├── app.py
├── requirements.txt
├── README.md
├── .gitignore
├── LICENSE
│
├── config/
│   └── settings.py
│
├── camera/
│   └── camera.py
│
├── vision/
│   ├── face_landmarks.py
│   ├── eye_metrics.py
│   ├── mouth_metrics.py
│   └── head_pose.py
│
├── risk/
│   ├── risk_engine.py
│   └── temporal_features.py
│
├── alerts/
│   └── sound_alert.py
│
├── storage/
│   └── database.py
│
├── dashboard/
│   └── components.py
│
└── tests/
    ├── test_eye_metrics.py
    ├── test_risk_engine.py
    └── test_temporal_features.py
```

Puedes modificar esta estructura si existe una razón técnica, pero mantén separación clara entre: Computer Vision, Risk Engine, Alerts, Storage, UI.

## 16. Testing

No quiero únicamente código que "parezca funcionar".

Incluye tests unitarios para:

* EAR calculation
* MAR calculation
* risk calculation
* state classification
* temporal thresholds
* alarm cooldown
* PERCLOS calculation

También crea una pequeña función/simulación para probar el Risk Engine sin necesidad de una cámara.

Por ejemplo:

* normal signals → risk ~ low
* closed eyes → risk high
* prolonged head distraction → risk high
* closed eyes + yawning + head drop → risk critical

## 17. README

El README debe explicar:

**Project:** AI Driver Monitoring MVP

**Problem:** Driver fatigue and distraction detection.

**Architecture** — explicar visualmente:

```
Camera
→ Computer Vision
→ Feature Extraction
→ Temporal Analysis
→ Risk Engine
→ Alerting
→ Local Analytics
```

**Technologies:** Python, OpenCV, MediaPipe, Streamlit, Plotly, SQLite

**How it works:** explicar EAR, PERCLOS, MAR, Head Pose, Risk Score.

**Installation:** incluir instrucciones exactas para macOS y Windows. Preferentemente utilizar `python -m venv .venv` y después `pip install -r requirements.txt`.

**Run:** indicar exactamente `streamlit run app.py`.

**Calibration:** explicar cómo calibrar.

**Demo:** explicar cómo demostrar:

1. normal driving
2. looking away
3. closing eyes
4. yawning
5. combined fatigue

**Limitations** — IMPORTANTE:

* Dejar claro que es un prototipo de investigación/demostración.
* No es un sistema certificado de seguridad automotriz.
* No debe utilizarse como único mecanismo para prevenir accidentes.
* Los thresholds son experimentales.
* La precisión depende de iluminación, cámara, posición y oclusiones.

## 18. Reproducibility

El proyecto debe poder ser clonado y ejecutado por otra persona sin depender de mi computadora.

Incluye:

* requirements.txt
* instrucciones completas
* configuración centralizada
* setup reproducible
* manejo de errores
* README claro

No dependas de rutas absolutas.

No dependas de archivos locales que no estén incluidos en el repositorio.

Si MediaPipe requiere descargar un modelo `.task`, documenta claramente dónde obtenerlo y cómo colocarlo.

Preferentemente crea un script de setup/download si técnicamente es apropiado.

## 19. Privacy by design

Este punto es importante.

El README debe indicar explícitamente:

* video procesado localmente
* no se envía video a servidores
* no se utiliza reconocimiento de identidad
* no se guarda video por defecto
* SQLite únicamente guarda eventos y métricas
* el usuario controla cuándo ejecuta la cámara

No implementar reconocimiento facial de identidad.

El sistema únicamente necesita detectar características geométricas del rostro.

## 20. UX

Quiero que al ejecutar `streamlit run app.py` la aplicación sea inmediatamente demostrable.

No quiero tener que configurar 20 cosas manualmente.

Debe existir: START CAMERA, STOP CAMERA, CALIBRATE, RESET SESSION.

Y mostrar claramente si: Camera connected, Face detected, Processing locally.

## 21. Demo mode

Agrega opcionalmente un Demo Mode.

Esto permitirá probar el Risk Engine sin cámara.

Debe generar señales sintéticas: NORMAL, DISTRACTION, DROWSINESS, CRITICAL.

Esto es importante para poder demostrar el sistema aunque no tenga webcam disponible.

## 22. Importante: no sobreingenierizar

Este es un MVP.

NO quiero:

* microservicios
* Docker obligatorio
* Kubernetes
* APIs externas
* cloud deployment
* authentication
* React
* backend separado
* ML training pipeline
* LLM
* YOLO en esta primera versión

Todo debe poder correr localmente en una laptop.

## 23. Criterio de éxito

Consideraré exitoso el proyecto si puedo hacer esto:

1. Clonar el repositorio.
2. Crear virtual environment.
3. Instalar requirements.
4. Ejecutar `streamlit run app.py`.
5. Ver la webcam en vivo.
6. Ver mi rostro detectado.
7. Ver EAR/MAR/head pose.
8. Ver Risk Score actualizándose en tiempo real.
9. Cerrar los ojos y provocar un incremento del riesgo.
10. Mantener los ojos cerrados y activar una alerta.
11. Girar la cabeza y detectar distracción.
12. Simular/realizar un bostezo y detectarlo.
13. Ver el histórico de riesgo.
14. Ver eventos almacenados en SQLite.
15. Ejecutar los tests.

## 24. Entregables

Al terminar debes entregar:

1. Código completo.
2. requirements.txt.
3. README.md.
4. Tests.
5. Configuración de thresholds.
6. SQLite schema.
7. Demo Mode.
8. Instrucciones para ejecutar localmente.
9. Una breve sección Architecture Decision Record explicando por qué se eligieron: MediaPipe, OpenCV, Streamlit, SQLite, local processing.
10. Un archivo `PROJECT.md` con: Problem, Solution, Architecture, Technology, Metrics, Demo, Limitations, Future roadmap.

## 25. Filosofía del proyecto

Quiero que el resultado parezca un proyecto serio de AI Solution Architecture, no solamente un script de detección de ojos.

Pero la implementación debe mantenerse sencilla.

La primera versión debe demostrar claramente:

```
REAL-TIME COMPUTER VISION
+ TEMPORAL SIGNAL ANALYSIS
+ RISK SCORING
+ ALERTING
+ LOCAL ANALYTICS
```

La arquitectura debe dejar preparado el camino para una futura versión:

```
Camera
→ Edge AI
→ Risk Engine
→ Event API
→ Cloud
→ Fleet Analytics
→ Alerts
```

pero NO implementar esa segunda fase todavía.

Antes de comenzar a escribir código:

1. Inspecciona el entorno.
2. Verifica las versiones actuales de las dependencias.
3. Revisa las APIs actuales de MediaPipe que vas a utilizar.
4. Propón brevemente la arquitectura final.
5. Después implementa el proyecto completo.

No te detengas después de crear el plan: construye el MVP funcional y verifica que pueda ejecutarse.
