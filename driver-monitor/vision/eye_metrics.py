"""EAR (Eye Aspect Ratio) y clasificación temporal del cierre ocular. Sin cámara."""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional, Sequence, Tuple

import numpy as np

from config.settings import EyeSettings
from risk.temporal_features import DurationTracker

# Índices de la malla de 478 puntos del Face Landmarker (topología de Face Mesh),
# en el orden p1..p6 de Soukupová & Čech: esquina, 2 superiores, esquina, 2 inferiores.
RIGHT_EYE_IDX = (33, 160, 158, 133, 153, 144)
LEFT_EYE_IDX = (362, 385, 387, 263, 373, 380)


def _dist(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.linalg.norm(a - b))


def eye_aspect_ratio(p: Sequence[Sequence[float]]) -> float:
    """EAR = (|p2-p6| + |p3-p5|) / (2 |p1-p4|) con 6 puntos 2D."""
    p = np.asarray(p, dtype=float)[:, :2]
    horizontal = _dist(p[0], p[3])
    if horizontal < 1e-9:
        return 0.0
    return (_dist(p[1], p[5]) + _dist(p[2], p[4])) / (2.0 * horizontal)


def ear_from_landmarks(landmarks: np.ndarray,
                       image_size: Optional[Tuple[int, int]] = None) -> Tuple[float, float, float]:
    """(EAR medio, EAR derecho, EAR izquierdo) desde un array (N, >=2) de landmarks.

    Si los landmarks están normalizados (0..1), pasa ``image_size=(ancho, alto)``
    para no distorsionar la relación de aspecto.
    """
    pts = np.asarray(landmarks, dtype=float)[:, :2]
    if image_size is not None:
        pts = pts * np.array(image_size, dtype=float)
    r = eye_aspect_ratio(pts[list(RIGHT_EYE_IDX)])
    l = eye_aspect_ratio(pts[list(LEFT_EYE_IDX)])
    return (r + l) / 2.0, r, l


def closed_threshold(settings: EyeSettings, ear_open_baseline: Optional[float] = None) -> float:
    """Umbral de 'ojo cerrado': relativo al baseline calibrado, o el valor por defecto."""
    if ear_open_baseline is not None and ear_open_baseline > 0:
        return ear_open_baseline * settings.ear_closed_ratio
    return settings.ear_closed_default


class EyeLevel(str, Enum):
    OPEN = "OPEN"
    BLINK = "BLINK"            # cierre corto: probable parpadeo
    WARNING = "WARNING"        # cierre intermedio
    PROLONGED = "PROLONGED"    # cierre prolongado (evento de somnolencia)
    CRITICAL = "CRITICAL"      # cierre crítico


@dataclass(frozen=True)
class EyeState:
    level: EyeLevel
    closed: bool               # este frame: EAR bajo el umbral
    closure_duration: float    # duración del cierre en curso
    blink_completed: bool      # en este update terminó un cierre corto (parpadeo)
    ended_duration: Optional[float] = None   # duración de un cierre que terminó ahora
    ended_prolonged: bool = False            # ese cierre llegó a ser prolongado


class EyeClosureTracker:
    """No usa 'EAR < umbral = dormido': clasifica por DURACIÓN del cierre."""

    def __init__(self, settings: EyeSettings = EyeSettings()) -> None:
        self.s = settings
        self._tracker = DurationTracker(settings.prolonged_s, settings.release_s)
        self._last_closed_t = 0.0

    def reset(self) -> None:
        self._tracker.reset()

    def classify_duration(self, d: float) -> EyeLevel:
        if d >= self.s.critical_s:
            return EyeLevel.CRITICAL
        if d >= self.s.prolonged_s:
            return EyeLevel.PROLONGED
        if d >= self.s.blink_max_s:
            return EyeLevel.WARNING
        return EyeLevel.BLINK

    def update(self, t: float, ear: float, threshold: float) -> EyeState:
        closed = ear < threshold
        st = self._tracker.update(t, closed)
        blink = (st.ended_duration is not None and 0 < st.ended_duration < self.s.blink_max_s) or \
                (st.ended_duration == 0.0)
        level = self.classify_duration(st.duration) if st.active else EyeLevel.OPEN
        return EyeState(level, closed, st.duration, blink, st.ended_duration, st.ended_qualified)
