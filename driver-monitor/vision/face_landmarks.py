"""Face Landmarker en vivo (MediaPipe Tasks API) + extracción de métricas + overlay.

Un frame -> ``FaceObservation`` (EAR, MAR, pose, landmarks en píxeles) o None si no hay rostro.
Procesamiento 100 % local: el frame nunca sale de la máquina.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Optional, Tuple

import numpy as np

from config.settings import HeadSettings
from vision.eye_metrics import ear_from_landmarks
from vision.head_pose import HeadPose, head_pose_from_matrix
from vision.mouth_metrics import mar_from_landmarks

DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "face_landmarker.task"
NOSE_TIP_IDX = 1


class ModelNotFoundError(FileNotFoundError):
    pass


def gaze_down_from_blendshapes(categories: Iterable) -> float:
    """Promedio de eyeLookDownLeft/Right (0..1; 0 si faltan). Acepta las Category de MediaPipe."""
    vals = {c.category_name: float(c.score) for c in categories}
    pair = [vals[k] for k in ("eyeLookDownLeft", "eyeLookDownRight") if k in vals]
    return sum(pair) / len(pair) if pair else 0.0


@dataclass(frozen=True)
class FaceObservation:
    ear: float
    mar: float
    pose: HeadPose
    landmarks_px: np.ndarray        # (N, 2) en píxeles de la imagen analizada
    pose_available: bool = True
    gaze_down: float = 0.0          # 0..1, mirada hacia abajo (blendshapes)


def observation_from_landmarks(landmarks_norm: np.ndarray, image_size: Tuple[int, int],
                               matrix: Optional[np.ndarray] = None,
                               head: HeadSettings = HeadSettings(),
                               gaze_down: float = 0.0) -> FaceObservation:
    """Parte pura (sin MediaPipe): landmarks normalizados (N,>=2) -> métricas."""
    ear, _, _ = ear_from_landmarks(landmarks_norm, image_size)
    mar = mar_from_landmarks(landmarks_norm, image_size)
    px = np.asarray(landmarks_norm, dtype=float)[:, :2] * np.array(image_size, dtype=float)
    if matrix is not None:
        raw = head_pose_from_matrix(matrix)
        pose = HeadPose(raw.yaw * head.yaw_sign, raw.pitch * head.pitch_sign, raw.roll)
        return FaceObservation(ear, mar, pose, px, True, gaze_down)
    return FaceObservation(ear, mar, HeadPose(0.0, 0.0, 0.0), px, False, gaze_down)


class FaceAnalyzer:
    def __init__(self, model_path: Optional[Path] = None, head: HeadSettings = HeadSettings()) -> None:
        path = Path(model_path) if model_path else DEFAULT_MODEL_PATH
        if not path.is_file():
            raise ModelNotFoundError(
                f"Falta el modelo en {path}. Descárgalo con:  python scripts/download_model.py")
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision
        self._mp = mp
        self.head = head
        self._last_ts = -1
        self._landmarker = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(path)),
            running_mode=vision.RunningMode.VIDEO, num_faces=1,
            output_face_blendshapes=True, output_facial_transformation_matrixes=True))

    def analyze(self, frame_bgr: np.ndarray, timestamp_ms: int) -> Optional[FaceObservation]:
        import cv2
        ts = max(int(timestamp_ms), self._last_ts + 1)       # MediaPipe exige timestamps crecientes
        self._last_ts = ts
        h, w = frame_bgr.shape[:2]
        rgb = np.ascontiguousarray(cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB))
        image = self._mp.Image(image_format=self._mp.ImageFormat.SRGB, data=rgb)
        result = self._landmarker.detect_for_video(image, ts)
        if not result.face_landmarks:
            return None
        lm = np.array([[p.x, p.y, p.z] for p in result.face_landmarks[0]])
        matrices = result.facial_transformation_matrixes
        matrix = np.asarray(matrices[0]) if matrices is not None and len(matrices) else None
        gaze = gaze_down_from_blendshapes(result.face_blendshapes[0]) if result.face_blendshapes else 0.0
        return observation_from_landmarks(lm, (w, h), matrix, self.head, gaze)

    def close(self) -> None:
        self._landmarker.close()


def draw_overlay(frame_bgr: np.ndarray, obs: Optional[FaceObservation],
                 color_bgr: Tuple[int, int, int] = (0, 200, 0)) -> np.ndarray:
    """Dibuja ojos, boca, óvalo del rostro y flecha de orientación. Devuelve una copia."""
    import cv2
    from mediapipe.tasks.python.vision import FaceLandmarksConnections as C
    out = frame_bgr.copy()
    if obs is None:
        return out
    pts = obs.landmarks_px.astype(int)
    groups = ((C.FACE_LANDMARKS_FACE_OVAL, (180, 180, 180), 1),
              (C.FACE_LANDMARKS_LEFT_EYE, color_bgr, 1), (C.FACE_LANDMARKS_RIGHT_EYE, color_bgr, 1),
              (C.FACE_LANDMARKS_LIPS, color_bgr, 1))
    for conns, col, th in groups:
        for c in conns:
            cv2.line(out, tuple(pts[c.start]), tuple(pts[c.end]), col, th, cv2.LINE_AA)
    if obs.pose_available:
        nose = tuple(pts[NOSE_TIP_IDX])
        length = 0.5 * float(np.ptp(pts[:, 0]))
        dx = np.sin(np.radians(obs.pose.yaw)) * length
        dy = -np.sin(np.radians(obs.pose.pitch)) * length
        cv2.arrowedLine(out, nose, (int(nose[0] + dx), int(nose[1] + dy)), (0, 140, 255), 2,
                        cv2.LINE_AA, tipLength=0.25)
    return out


def draw_phone_box(frame_bgr: np.ndarray, detection, color_bgr: Tuple[int, int, int] = (0, 0, 255)) -> np.ndarray:
    """Dibuja el recuadro del celular detectado (modifica y devuelve el frame)."""
    import cv2
    if detection is None:
        return frame_bgr
    x, y, w, h = detection.box
    cv2.rectangle(frame_bgr, (x, y), (x + w, y + h), color_bgr, 2)
    cv2.putText(frame_bgr, f"phone {detection.score:.2f}", (x, max(y - 6, 12)), cv2.FONT_HERSHEY_SIMPLEX,
                0.5, color_bgr, 1, cv2.LINE_AA)
    return frame_bgr
