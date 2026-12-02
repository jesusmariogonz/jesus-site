"""Landmarks SINTÉTICOS construidos a mano (no provienen de personas ni de MediaPipe)."""
import numpy as np

from vision.eye_metrics import LEFT_EYE_IDX, RIGHT_EYE_IDX
from vision.mouth_metrics import MOUTH_CORNERS_IDX, MOUTH_VERTICAL_PAIRS_IDX


def eye_points(opening: float, width: float = 1.0):
    """6 puntos (p1..p6) de un ojo: ancho `width`, apertura vertical `opening`."""
    h = opening / 2
    return [(0, 0), (0.3 * width, h), (0.7 * width, h), (width, 0), (0.7 * width, -h), (0.3 * width, -h)]


def face_landmarks(eye_opening: float, mouth_opening: float, n: int = 478) -> np.ndarray:
    """Array (478,3) con solo ojos y boca colocados (el resto en cero)."""
    pts = np.zeros((n, 3))
    for idx, x0 in ((RIGHT_EYE_IDX, 0.0), (LEFT_EYE_IDX, 5.0)):
        for i, (x, y) in zip(idx, eye_points(eye_opening)):
            pts[i] = (x0 + x, y, 0)
    a, b = MOUTH_CORNERS_IDX
    pts[a], pts[b] = (1.0, -5.0, 0), (3.0, -5.0, 0)          # ancho de boca = 2
    for k, (u, d) in enumerate(MOUTH_VERTICAL_PAIRS_IDX):
        x = 1.5 + 0.5 * k
        pts[u], pts[d] = (x, -5.0 + mouth_opening / 2, 0), (x, -5.0 - mouth_opening / 2, 0)
    return pts
