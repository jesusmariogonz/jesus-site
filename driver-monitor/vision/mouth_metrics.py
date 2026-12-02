"""MAR (Mouth Aspect Ratio) y evento de bostezo por duración. Sin cámara."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional, Sequence, Tuple

import numpy as np

from config.settings import MouthSettings
from risk.temporal_features import DurationTracker

# Labios internos de la malla de 478 puntos: comisuras 78/308 y 3 pares verticales.
MOUTH_CORNERS_IDX = (78, 308)
MOUTH_VERTICAL_PAIRS_IDX = ((81, 178), (13, 14), (311, 402))


def mouth_aspect_ratio(corners: Sequence[Sequence[float]],
                       vertical_pairs: Sequence[Sequence[Sequence[float]]]) -> float:
    """MAR = media de aperturas verticales / distancia entre comisuras."""
    c = np.asarray(corners, dtype=float)[:, :2]
    width = float(np.linalg.norm(c[0] - c[1]))
    if width < 1e-9:
        return 0.0
    v = [float(np.linalg.norm(np.asarray(a, float)[:2] - np.asarray(b, float)[:2]))
         for a, b in vertical_pairs]
    return float(np.mean(v)) / width


def mar_from_landmarks(landmarks: np.ndarray,
                       image_size: Optional[Tuple[int, int]] = None) -> float:
    pts = np.asarray(landmarks, dtype=float)[:, :2]
    if image_size is not None:
        pts = pts * np.array(image_size, dtype=float)
    corners = pts[list(MOUTH_CORNERS_IDX)]
    pairs = [(pts[a], pts[b]) for a, b in MOUTH_VERTICAL_PAIRS_IDX]
    return mouth_aspect_ratio(corners, pairs)


@dataclass(frozen=True)
class MouthState:
    mar: float
    mouth_open: bool            # este frame: MAR sobre el umbral
    open_duration: float        # duración de la apertura en curso
    yawning: bool               # apertura sostenida >= yawn_min_s (en curso)
    yawn_started: bool          # el bostezo se confirmó justo ahora
    yawn_ended_duration: Optional[float] = None   # duración de un bostezo que terminó ahora


class YawnTracker:
    """Un frame aislado NUNCA es bostezo: exige apertura sostenida."""

    def __init__(self, settings: MouthSettings = MouthSettings()) -> None:
        self.s = settings
        self._tracker = DurationTracker(settings.yawn_min_s, settings.release_s)

    def reset(self) -> None:
        self._tracker.reset()

    def update(self, t: float, mar: float) -> MouthState:
        is_open = mar > self.s.mar_open
        st = self._tracker.update(t, is_open)
        ended = st.ended_duration if st.ended_qualified else None
        return MouthState(mar, is_open, st.duration, st.qualified, st.just_qualified, ended)
