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

## Verificación con un rostro real (Entrega 2, entorno de desarrollo)
Con `grace_hopper.jpg` (retrato de dominio público incluido en matplotlib; no se guarda en el repo):
- `detect_for_video` detectó 1 rostro con 478 landmarks.
- `facial_transformation_matrixes` es una **lista de `np.ndarray` (4, 4) float32**; la rotación venía casi sin escala
  (columnas ≈ 1) y con traslación en la última columna. `rotation_to_euler` normaliza la escala de todos modos.
- Foto frontal con boca cerrada y ojos abiertos: EAR 0,293 · MAR 0,005 · yaw +0,5° · pitch +6,0° · roll +3,1°.
  Es **una sola foto**: confirma que el pipeline funciona y que los índices de landmarks son correctos, no que los umbrales sean buenos.
- `detect_for_video` exige timestamps estrictamente crecientes; `FaceAnalyzer` los fuerza (+1 ms si se repite).

## Mediciones con webcam real (`scripts/probe_camera.py`)
**Una sola persona, una HP HD Camera (640×480, ~30 FPS), Fedora 39, 4 s por fase.** Es una muestra mínima: sirve para orientar umbrales y signos,
no para afirmar que el sistema generaliza. Medianas (rango entre paréntesis):

| Fase | EAR | MAR | yaw | pitch | notas |
|---|---|---|---|---|---|
| Frente | 0,30 (mín 0,07 = parpadeo) | 0,01 | +2,9 | −1,4 | roll −3,6 de offset propio de la postura |
| Ojos cerrados | **0,04** (0,02–0,05) | 0,01 | +4,3 | −2,9 | separación muy clara frente a 0,30 |
| Bostezo | 0,16 (0,02–0,25) | **0,82** (0,01–0,88) | −0,7 | −13 (−18…+15) | los ojos se entrecierran: EAR cae bajo 0,21 durante el bostezo |
| Giro a mi derecha | 0,41 (se infla por perspectiva) | 0,02 | **+42,9** | +4,5 | |
| Giro a mi izquierda | 0,52 (se infla) | 0,02 | **−35,9** | −1,5 | |
| Cabeza arriba | 0,29 | 0,01 | +3,2 | **−31** | |
| Cabeza abajo | 0,11 | 0,01 | +2,7 | **+28,9** | **26 % de frames sin rostro (31/120)** |

Conclusiones aplicadas al código:
- **Signos:** yaw crudo + = derecha (correcto, `yaw_sign=1`); pitch crudo + = **abajo**, así que `pitch_sign=-1` para que + = arriba.
- **Umbrales EAR/MAR:** 0,21 de cierre (0,225 calibrado) y 0,6 de apertura de boca separan bien en esta muestra.
- **Rostro perdido con la cabeza abajo:** se añadió `face_lost_hold_s` (2 s): si se pierde el rostro mientras ya había desviación de cabeza, se mantiene esa postura
  para no perder justo el cabeceo. Pasado ese tiempo la distracción termina.
- **Con yaw grande el EAR sube** (0,4–0,5): el cierre de ojos es menos fiable con la cabeza girada. No genera falsos cierres, pero sí puede ocultar uno.

## Observaciones que NO se han resuelto
- Durante un bostezo el EAR baja de 0,21: un bostezo largo puede contar como cierre ocular (suma al riesgo de somnolencia además del propio bostezo).
- El pitch durante el bostezo llegó a −18°, cerca del umbral de 20°.
- Sin medir: poca luz, lentes, otras personas, FPS con el dashboard completo, macOS y Windows.

## Detector de celular (verificado en el entorno de desarrollo, sin celular real)
- Modelo: `efficientdet_lite0.tflite` (EfficientDet-Lite0, float16, COCO). URL
  `https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite`;
  **7 254 339 bytes**, SHA-256 `4b59100025bea1235a84c1038879a6cccc9f6c49f5e41144e91e74d99e780993` (medidos el 2026-12-01; `latest` puede cambiar).
- API: `vision.ObjectDetector` en modo VIDEO con `category_allowlist=["cell phone"]`. Cada detección trae `categories[0].category_name/score` y `bounding_box` (píxeles).
- En la foto de prueba (sin celular) detectó `person` 0,97 y `tie` 0,54, y con la lista permitida devolvió 0 celulares: el modelo carga y corre, pero **no se ha visto detectar un celular**.
- Blendshapes: con `output_face_blendshapes=True` el Face Landmarker devuelve 52 `Category`; se usan `eyeLookDownLeft/Right` (en la foto frontal ≈ 0,07).
- Umbrales (`PhoneSettings`) sin calibrar. Correr `python scripts/probe_camera.py --phases phone` imprime EAR/pitch/mirada y el score del detector en 4 fases
  (mirar celular abajo, celular en cuadro, celular junto a la cara, mirar abajo sin celular).

### Sonda de celular con webcam real (1 persona, HP HD Camera, 4 s por fase, ~13 FPS con el detector dentro del bucle)
| Fase | pitch mediana | gaze↓ mediana (máx) | Detector: corridas ≥0,35 | score mediano |
|---|---|---|---|---|
| Mirar el celular abajo (fuera de cuadro) | −15,8° | 0,15 (0,80) | 11 % | 0,00 |
| Celular en cuadro frente a ti | −9,5° | 0,13 (0,72) | 78 % | 0,63 |
| Celular cerca de la cara | −10,8° | 0,15 (0,33) | 56 % | 0,51 |
| "Sin celular", mirando abajo | −6,6° | 0,11 (0,26) | **94 %** | **0,58** |

Lectura (honesta, n=1):
- **El detector no separó "con celular" de "sin celular"** (0,63 contra 0,58). Hipótesis sin comprobar: (a) había un celular a la vista en esa fase, o (b) otro objeto de la escena
  se clasifica como "cell phone". Por eso se desactivó por defecto y la sonda ahora mide la posición/tamaño/jitter del recuadro y puede guardar un frame anotado (`--debug-frames`).
- **Un celular quieto a la vista** (mesa, soporte) dispararía "PHONE DETECTED" siempre; aún no hay filtro (no hay datos de jitter para decidir uno).
- **Postura:** la cabeza discrimina (−15,8° leyendo contra −6,6° mirando el escritorio); la mirada casi no (0,15 contra 0,11). Los umbrales se bajaron a 12° y 0,12 con esa única muestra.
- **Costo:** con el detector dentro del bucle los FPS bajaron de ~30 a ~13 (≈130 ms por detección en esa laptop). `AsyncPhoneDetector` lo mueve a un hilo aparte; en el entorno de
  desarrollo la misma prueba dio 115 FPS sin detector, 46 con el detector síncrono (1 de cada 3 frames) y 105 con el asíncrono. En tu laptop está sin medir.

### 2.ª sonda de celular (misma persona/cámara, 6 s por fase, escena despejada, ~13–14 FPS con el detector síncrono)
| Fase | pitch mediana (mín) | gaze↓ mediana | Detector ≥0,35 | score mediano | caja (centro, alto, jitter) |
|---|---|---|---|---|---|
| Mirar el celular abajo (fuera de cuadro) | **−21,0° (−24,5°)** | 0,30 | 0 % | 0,00 | — |
| Celular en la mano, en cuadro | −5,3° | 0,14 | **96 %** | 0,51 (mín 0,31) | (0,47, 0,74), alto 0,51, 47,7 px |
| Celular junto a la cara | −4,8° (roll +11°) | 0,45 | 11 % | 0,23 (máx 0,41) | (0,57, 0,54), alto 0,27, 56,2 px |
| Celular quieto sobre la mesa | +1,3° | 0,44 | 0 % | 0,00 | — |
| Sin celular a la vista, mirando abajo | −3,0° (−13,8°) | **0,56** | 0 % | 0,00 | — |

Lectura (n=1):
- **Postura:** solo la fase de lectura baja la cabeza de forma sostenida más allá de 12°. **La mirada (blendshape) no discrimina**: fue mayor mirando el teclado (0,56) que leyendo (0,30).
- **Detector:** 0 detecciones ≥ 0,2 en las dos fases sin celular a la vista y en la del celular quieto sobre la mesa (sin confirmar que estuviera dentro de cuadro); 96 % con el celular en la mano; solo 11 % junto a la cara (oclusión por mano/cabeza).
  `phone_min_score` bajó de 0,35 a 0,30 porque el mínimo con celular fue 0,31 y no hubo ruido ≥ 0,2 en fases limpias.
- **Sin explicar:** el 94 % de la 1.ª sonda (¿celular a la vista?) y por qué un celular "quieto sobre la mesa" dio 0 % (¿fuera de cuadro, o plano se ve como otra cosa?). Un celular quieto realmente detectado
  seguiría disparando "PHONE DETECTED" de forma permanente: sigue sin filtro.
- **Caja del celular en mano:** alto ≈ 0,5 del frame (celular muy cerca de la cámara) y jitter ≈ 48 px; sin datos de objeto fijo para fijar un filtro de "quietud".
- El EAR en la fase de lectura bajó a 0,25 de mediana (mirar abajo entrecierra los ojos), cerca del umbral de cierre calibrado (0,225): lectura prolongada podría sumar también como cierre ocular.

### FPS del dashboard en la laptop del autor (leído del video de la demostración)
El panel System Status marcó **5 FPS** de forma constante durante la grabación (detector de celular activo, grabación de pantalla a 1920×1080 con el grabador de GNOME corriendo).
En la sonda de consola, sin dashboard ni grabación, la misma laptop dio ~13 FPS con el detector dentro del bucle y ~30 sin detector. No se separó cuánto del descenso se debe al detector,
a la grabación de pantalla o a Streamlit (que codifica y envía cada cuadro al navegador). Con 5 FPS la lógica por duración sigue funcionando, pero un parpadeo de ~150 ms puede no verse.
