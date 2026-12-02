"""Captura de webcam con OpenCV. La cámara solo se abre cuando el usuario lo pide."""
from __future__ import annotations

import sys
from typing import Any, Callable, Optional

import numpy as np

from config.settings import CameraSettings


class CameraError(RuntimeError):
    """Error de cámara con un mensaje accionable para mostrar al usuario."""


def default_backend(platform: str = sys.platform) -> Optional[int]:
    """Backend de OpenCV por plataforma. Solo Linux/V4L2 está verificado (Fedora)."""
    import cv2
    if platform.startswith("linux"):
        return cv2.CAP_V4L2
    if platform == "win32":
        return cv2.CAP_DSHOW          # sin verificar
    if platform == "darwin":
        return cv2.CAP_AVFOUNDATION   # sin verificar
    return None


class Camera:
    def __init__(self, settings: CameraSettings = CameraSettings(),
                 capture_factory: Optional[Callable[..., Any]] = None,
                 backend: Optional[int] = None) -> None:
        self.s = settings
        self._factory = capture_factory
        self._backend = backend
        self._cap = None

    @property
    def is_open(self) -> bool:
        return self._cap is not None and bool(self._cap.isOpened())

    def open(self) -> None:
        import cv2
        factory = self._factory or cv2.VideoCapture
        backend = self._backend if self._backend is not None else default_backend()
        cap = factory(self.s.index, backend) if backend is not None else factory(self.s.index)
        if not cap.isOpened():
            cap.release()
            raise CameraError(
                f"No se pudo abrir la cámara {self.s.index}. Revisa que no la use otra aplicación, "
                "que el índice sea correcto y que tengas permiso de acceso (en Linux: grupo 'video').")
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.s.width)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.s.height)
        for _ in range(max(self.s.warmup_frames, 0)):
            cap.read()
        ok, frame = cap.read()
        if not ok or frame is None:
            cap.release()
            raise CameraError(f"La cámara {self.s.index} abrió pero no entrega imagen. "
                              "Prueba con otro índice (0, 1, 2…).")
        self._cap = cap

    def read(self) -> Optional[np.ndarray]:
        """Un frame BGR espejado (como un espejo), o None si falla la lectura."""
        if not self.is_open:
            return None
        ok, frame = self._cap.read()
        if not ok or frame is None:
            return None
        import cv2
        return cv2.flip(frame, 1)

    def release(self) -> None:
        if self._cap is not None:
            self._cap.release()
            self._cap = None
