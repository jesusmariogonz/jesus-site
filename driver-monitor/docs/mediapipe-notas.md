# Notas de MediaPipe Face Landmarker (verificadas el 2026-12-01)

Entorno de verificación: Linux x86_64, Python 3.13.18, sin cámara ni GPU.

## Versiones instaladas
| Paquete | Versión | Nota |
|---|---|---|
| `mediapipe` | 1.2.3 | última en PyPI al momento de la prueba |
| `opencv-contrib-python` | 5.1.0.95 | lo trae mediapipe; **no** instalar `opencv-python` aparte (chocan) |
| `numpy` | 2.5.5 | |

`mediapipe` 1.2.3 requiere además: absl-py, certifi, flatbuffers, matplotlib, sounddevice.

## API actual (Tasks API)
- `mp.solutions` **ya no existe** (`hasattr(mp, "solutions") == False`). No se usa.
- Se usa `mediapipe.tasks.python.vision.FaceLandmarker`, `FaceLandmarkerOptions`, `BaseOptions`.
- Campos de `FaceLandmarkerOptions` (leídos del código instalado): `base_options`, `running_mode`
  (IMAGE / VIDEO / LIVE_STREAM), `num_faces`, `min_face_detection_confidence`,
  `min_face_presence_confidence`, `min_tracking_confidence`, `output_face_blendshapes`,
  `output_facial_transformation_matrixes`, `result_callback`.
- `FaceLandmarkerResult`: `face_landmarks`, `face_blendshapes`, `facial_transformation_matrixes`
  (según el código, una lista de `np.ndarray`, una por rostro).
- Llamada prevista para la webcam (Entrega 2): `running_mode=VIDEO` con
  `landmarker.detect_for_video(mp.Image(...), timestamp_ms)` y
  `output_facial_transformation_matrixes=True` para yaw/pitch/roll.
- Conexiones para dibujar: `vision.FaceLandmarksConnections.FACE_LANDMARKS_*` (LEFT_EYE, RIGHT_EYE, LIPS, FACE_OVAL, …).
- Índices usados (confirmados dentro de los conjuntos de conexiones de ojos/labios del paquete instalado):
  - ojo derecho EAR: 33, 160, 158, 133, 153, 144; ojo izquierdo: 362, 385, 387, 263, 373, 380
  - boca MAR: comisuras 78 y 308; pares verticales (81,178), (13,14), (311,402)

## Dependencia nativa en Linux
La biblioteca nativa de mediapipe 1.2.3 necesitó `libEGL.so.1` (`OSError: libEGL.so.1: cannot open shared object file`).
En este entorno se resolvió con `apt-get install libegl1 libgles2`. No es un problema esperado en macOS/Windows,
pero **no se probó** allí.

## Modelo `.task`
- URL oficial usada:
  `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task`
- **Se pudo descargar desde este entorno** (HTTP 200).
- Medido al descargarlo: **3 758 596 bytes**, SHA-256
  `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff` (MD5 = ETag del servidor `b0e7274907a1644404fef66b28dd6d85`).
  La URL dice `latest`: si Google publica otro modelo, el hash cambiará.
- `scripts/download_model.py` lo baja a `models/face_landmarker.task` y verifica tamaño y hash.
- **Verificado:** el modelo carga con `FaceLandmarker.create_from_options(...)` (modo VIDEO,
  matrices activadas) y `detect_for_video` sobre una imagen negra devuelve 0 rostros sin error.
- **NO verificado (no hay rostro ni cámara):** que los landmarks reales produzcan EAR/MAR/pose razonables,
  la forma exacta de la matriz de transformación con un rostro real, y el signo de yaw/pitch.

## Wheels de mediapipe 1.2.3 (consultadas con `pip download --platform`, no instaladas)
- Linux x86_64 (manylinux_2_28): sí (instalado y probado).
- Windows amd64 (py3.11): sí. macOS Apple Silicon (arm64): sí.
- **macOS Intel (x86_64): NO hay wheel de 1.2.3**; las últimas versiones disponibles ahí son ≤ 0.10.21.
  Hay que decidir en la Entrega 2 si se documenta fijar `mediapipe<=0.10.21` para esos equipos.
