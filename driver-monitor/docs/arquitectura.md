# Arquitectura (Entrega 1)

```
Camera ─► Computer Vision ─► Feature Extraction ─► Temporal Analysis ─► Risk Engine ─► Alerting ─► Local Analytics
(E2)      face_landmarks(E2)   EAR / MAR / pose      DurationTracker       score 0-100     AlarmManager   SQLite
                               (vision/*)            PerclosWindow         + estado        + cooldown
```

Principio: **solo la cámara y el Face Landmarker (Entrega 2) tocan hardware o MediaPipe**. Todo lo demás son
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
| Demo | `demo/signals.py`, `demo/simulation.py` | Señales sintéticas y simulación sin cámara |

## Decisiones de diseño
- **Duración, no frames:** parpadeo / warning / prolongado / crítico se deciden por segundos de cierre; bostezo y
  distracción exigen duración mínima; todos con tolerancia a un frame ruidoso (`release_s`).
- **Smoothing independiente de FPS:** EMA con constante de tiempo (sube en ~1 s, baja en ~3 s), no por frame.
- **Explicabilidad:** `RiskResult.contributions` lista los puntos de cada señal.
- **Sin rostro ≠ ojos cerrados:** sin rostro los episodios se cierran y PERCLOS no recibe muestras.
- **Calibración:** `compute_baseline` (mediana) fija EAR abierto y pose neutra; el umbral de cierre pasa a
  `baseline × 0.75` y los ángulos se miden relativos. La interfaz de calibración (5 s) es Entrega 2.
- **Camino a futuro (no implementado):** `Event` ya es un registro serializable, de modo que una futura capa
  Edge → Event API → Cloud → Fleet Analytics podría consumirlo sin cambiar el núcleo.

## Entrega 2 (pendiente)
`camera/camera.py`, `vision/face_landmarks.py`, `app.py` y `dashboard/components.py` (Streamlit + Plotly),
reproductor de sonido real, calibración interactiva, FPS real, historial desde SQLite, README completo de instalación.
