"""Detector de celular con el ObjectDetector de MediaPipe (EfficientDet-Lite0, COCO "cell phone").

100 % local. Solo mira si hay un celular en el frame; no identifica personas.
La precisión con webcam NO está medida (se calibra con scripts/probe_camera.py --phases phone).
"""
from __future__ import annotations

import threading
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


class AsyncPhoneDetector:
    """Corre el detector en un hilo aparte para no frenar el bucle de video.

    ``submit`` solo acepta un frame si el hilo está libre (los demás se descartan, sin cola);
    ``latest`` devuelve el último resultado completado o None si es más viejo que ``max_age_ms``.
    En una laptop de prueba el detector costaba ~130 ms por llamada (30 → 13 FPS en el bucle síncrono).
    """

    def __init__(self, detector: Optional[object] = None, max_age_ms: int = 1000, **detector_kwargs) -> None:
        self._det = detector if detector is not None else PhoneDetector(**detector_kwargs)
        self.max_age_ms = max_age_ms
        self._cond = threading.Condition()
        self._pending: Optional[tuple] = None        # (frame, ts) esperando
        self._busy = False
        self._result: Optional[PhoneDetection] = None
        self._result_ts = -10**9
        self._stop = False
        self.error: Optional[str] = None
        self._thread = threading.Thread(target=self._run, name="phone-detector", daemon=True)
        self._thread.start()

    def submit(self, frame_bgr: np.ndarray, timestamp_ms: int) -> bool:
        with self._cond:
            if self._busy or self._pending is not None or self._stop:
                return False
            self._pending = (frame_bgr.copy(), int(timestamp_ms))
            self._cond.notify()
            return True

    def latest(self, now_ms: int) -> Optional[PhoneDetection]:
        with self._cond:
            if now_ms - self._result_ts > self.max_age_ms:
                return None
            return self._result

    def _run(self) -> None:
        while True:
            with self._cond:
                while self._pending is None and not self._stop:
                    self._cond.wait()
                if self._stop:
                    return
                frame, ts = self._pending
                self._pending, self._busy = None, True
            try:
                res = self._det.detect(frame, ts)
                err = None
            except Exception as exc:          # un fallo del detector no debe tumbar el monitoreo
                res, err = None, str(exc)
            with self._cond:
                self._result, self._result_ts, self._busy = res, ts, False
                if err:
                    self.error = err

    def close(self) -> None:
        with self._cond:
            self._stop = True
            self._cond.notify_all()
        self._thread.join(timeout=5)
        self._det.close()
