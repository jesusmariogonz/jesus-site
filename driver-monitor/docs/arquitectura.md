# Arquitectura

```
Camera ─► Computer Vision ─► Feature Extraction ─► Temporal Analysis ─► Risk Engine ─► Alerting ─► Local Analytics
camera.py  face_landmarks.py    EAR / MAR / pose      DurationTracker       score 0-100     AlarmManager   SQLite
                               (vision/*)            PerclosWindow         + estado        + cooldown
```

Principio: **solo `camera/` y `vision/face_landmarks.py` tocan hardware o MediaPipe**; `app.py` y `dashboard/components.py` son la única capa de UI. Todo lo demás son
funciones/clases puras que reciben números y un timestamp, por eso se puede probar sin webcam.

| Capa | Módulo | Responsabilidad |
|---|---|---|
| Config | `config/settings.py` | Todos los umbrales, ventanas, pesos y cooldowns (dataclasses inmutables) |
| Visión (pura) | `vision/eye_metrics.py`, `mouth_metrics.py`, `head_pose.py` | EAR, MAR, yaw/pitch/roll por frame + clasificadores temporales |
| Tiempo | `risk/temporal_features.py` | `DurationTracker` (evento por duración mínima, con tolerancia a ruido) y `PerclosWindow` (ventana ~60 s ponderada por tiempo) |
| Riesgo | `risk/risk_engine.py` | Suma ponderada explicable → suavizado exponencial por tiempo → estado |
| Orquestación | `risk/monitor.py` | `DriverMonitor.update(FrameMetrics)`: une todo y emite eventos (al terminar el episodio) |
| Alertas | `alerts/sound_alert.py` | `AlarmManager` (cooldown, reloj inyectable) + interfaz `SoundPlayer` |
| Almacenamiento | `storage/database.py` | SQLite solo con eventos/métricas; sin video |
| Cámara | `camera/camera.py` | Captura OpenCV (V4L2/DSHOW/AVFoundation), espejada; errores accionables |
| Landmarks | `vision/face_landmarks.py` | Face Landmarker en modo VIDEO → `FaceObservation`; overlay con ojos, boca, óvalo y flecha de orientación |
| Sesión | `dashboard/session.py` | Calibración (5 s), FPS, alarma, historial en memoria, eventos → SQLite, captura opcional. Sin Streamlit |
| Sonido real | `alerts/players.py` | Reproductores por plataforma (sin pygame) |
| Celular | `vision/phone_use.py`, `vision/phone_detector.py` | Lógica temporal pura (sospecha por mirada/cabeza + objeto detectado) y envoltorio del ObjectDetector de MediaPipe |
| UI | `app.py`, `dashboard/components.py` | Streamlit; componentes puros (`*_html`, `timeline_figure`) probables sin UI |
| Demo | `demo/signals.py`, `demo/simulation.py` | Señales sintéticas y simulación sin cámara |

## Decisiones de diseño
- **Duración, no frames:** parpadeo / warning / prolongado / crítico se deciden por segundos de cierre; bostezo y
  distracción exigen duración mínima; todos con tolerancia a un frame ruidoso (`release_s`).
- **Smoothing independiente de FPS:** EMA con constante de tiempo (sube en ~1 s, baja en ~3 s), no por frame.
- **Explicabilidad:** `RiskResult.contributions` lista los puntos de cada señal.
- **Sin rostro ≠ ojos cerrados:** sin rostro los episodios se cierran y PERCLOS no recibe muestras.
- **Calibración:** `compute_baseline` (mediana) fija EAR abierto y pose neutra; el umbral de cierre pasa a
  `baseline × 0.75` y los ángulos se miden relativos. La calibración de 5 s se dispara desde el botón CALIBRATE (`dashboard/session.py`).
- **Camino a futuro (no implementado):** `Event` ya es un registro serializable, de modo que una futura capa
  Edge → Event API → Cloud → Fleet Analytics podría consumirlo sin cambiar el núcleo.

## Cómo corre el bucle en vivo
`app.py` ejecuta un `while running:` dentro del script de Streamlit: lee un frame, lo analiza, llama a
`MonitorSession.process`, y actualiza placeholders (video cada frame, paneles solo si cambian, timeline cada ~1 s,
historial SQLite cada ~5 s). Pulsar cualquier botón interrumpe el script, ejecuta su callback y vuelve a entrar al bucle;
la cámara y el analizador viven en `st.session_state`, así que sobreviven a los reruns. La vista y el análisis usan el
frame ya espejado, de modo que "derecha" en pantalla es "derecha" en las métricas (una vez verificado el signo con
`scripts/probe_camera.py`).
