"""Detector de celular con el ObjectDetector de MediaPipe (EfficientDet-Lite0, COCO "cell phone").

100 % local. Solo mira si hay un celular en el frame; no identifica personas.
La precisión con webcam NO está medida (se calibra con scripts/probe_camera.py --phases phone).
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Optional, Tuple

import numpy as np

DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "efficientdet_lite0.tflite"
PHONE_LABEL = "cell phone"


class PhoneModelNotFoundError(FileNotFoundError):
    pass


@dataclass(frozen=True)
class PhoneDetection:
    score: float
    box: Tuple[int, int, int, int]      # x, y, ancho, alto en píxeles


def best_phone(detections: Iterable, label: str = PHONE_LABEL) -> Optional[PhoneDetection]:
    """Parte pura: de las detecciones de MediaPipe elige el celular con mayor score."""
    best = None
    for det in detections:
        cat = det.categories[0]
        if cat.category_name == label and (best is None or cat.score > best.score):
            b = det.bounding_box
            best = PhoneDetection(float(cat.score), (int(b.origin_x), int(b.origin_y), int(b.width), int(b.height)))
    return best


class PhoneDetector:
    def __init__(self, model_path: Optional[Path] = None, min_score: float = 0.2) -> None:
        path = Path(model_path) if model_path else DEFAULT_MODEL_PATH
        if not path.is_file():
            raise PhoneModelNotFoundError(
                f"Falta el modelo de objetos en {path}. Descárgalo con:  python scripts/download_model.py")
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision
        self._mp = mp
        self._last_ts = -1
        self._det = vision.ObjectDetector.create_from_options(vision.ObjectDetectorOptions(
            base_options=BaseOptions(model_asset_path=str(path)),
            running_mode=vision.RunningMode.VIDEO, score_threshold=min_score, max_results=10,
            category_allowlist=[PHONE_LABEL]))

    def detect(self, frame_bgr: np.ndarray, timestamp_ms: int) -> Optional[PhoneDetection]:
        ts = max(int(timestamp_ms), self._last_ts + 1)
        self._last_ts = ts
        rgb = np.ascontiguousarray(frame_bgr[:, :, ::-1])
        image = self._mp.Image(image_format=self._mp.ImageFormat.SRGB, data=rgb)
        return best_phone(self._det.detect_for_video(image, ts).detections)

    def close(self) -> None:
        self._det.close()
