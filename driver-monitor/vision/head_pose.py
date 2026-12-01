"""Yaw / pitch / roll desde la matriz de transformación del Face Landmarker (matemática pura).

Convención: R = Ry(yaw) · Rx(pitch) · Rz(roll) (descomposición Y-X-Z), ángulos en grados.
El SIGNO real (qué giro es yaw positivo con una webcam) depende de los ejes de la
matriz de MediaPipe y NO está verificado aquí (sin cámara). La detección usa el
valor absoluto relativo al baseline, así que no depende del signo.
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Optional, Sequence, Tuple

import numpy as np

from config.settings import HeadSettings
from risk.temporal_features import DurationTracker


@dataclass(frozen=True)
class HeadPose:
    yaw: float
    pitch: float
    roll: float


def rotation_to_euler(rotation: np.ndarray) -> HeadPose:
    """Extrae yaw/pitch/roll (grados) de una matriz 3x3 (se ignora la escala)."""
    r = np.asarray(rotation, dtype=float)[:3, :3]
    norms = np.linalg.norm(r, axis=0)
    if np.any(norms < 1e-9):
        raise ValueError("matriz de rotación degenerada")
    r = r / norms                                   # quita escala uniforme de la matriz de MediaPipe
    pitch = math.asin(max(-1.0, min(1.0, -r[1, 2])))
    if abs(r[1, 2]) < 0.999999:
        yaw = math.atan2(r[0, 2], r[2, 2])
        roll = math.atan2(r[1, 0], r[1, 1])
    else:                                           # gimbal lock
        yaw = math.atan2(-r[2, 0], r[0, 0])
        roll = 0.0
    return HeadPose(*(math.degrees(a) for a in (yaw, pitch, roll)))


def head_pose_from_matrix(matrix: Sequence[Sequence[float]]) -> HeadPose:
    """Acepta la matriz 4x4 (o 3x3) de ``facial_transformation_matrixes[0]``."""
    return rotation_to_euler(np.asarray(matrix, dtype=float))


def euler_to_rotation(yaw: float, pitch: float, roll: float) -> np.ndarray:
    """Inversa de ``rotation_to_euler`` (útil para pruebas y datos sintéticos)."""
    y, p, r = (math.radians(a) for a in (yaw, pitch, roll))
    ry = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    rx = np.array([[1, 0, 0], [0, math.cos(p), -math.sin(p)], [0, math.sin(p), math.cos(p)]])
    rz = np.array([[math.cos(r), -math.sin(r), 0], [math.sin(r), math.cos(r), 0], [0, 0, 1]])
    return ry @ rx @ rz


def relative_pose(pose: HeadPose, baseline: Optional[HeadPose]) -> HeadPose:
    if baseline is None:
        return pose
    return HeadPose(pose.yaw - baseline.yaw, pose.pitch - baseline.pitch, pose.roll - baseline.roll)


@dataclass(frozen=True)
class DistractionState:
    yaw_exceeded: bool
    pitch_exceeded: bool
    distracted: bool            # yaw o pitch fuera de umbral (este frame)
    duration: float             # duración de la desviación en curso
    qualified: bool             # >= distraction_min_s (evento de distracción)
    long: bool                  # >= distraction_long_s
    started: bool               # el evento se confirmó justo ahora
    ended_duration: Optional[float] = None   # evento confirmado que terminó ahora


class DistractionTracker:
    """head_yaw/pitch fuera de umbral durante > X s -> evento (ignora giros rápidos)."""

    def __init__(self, settings: HeadSettings = HeadSettings()) -> None:
        self.s = settings
        self._tracker = DurationTracker(settings.distraction_min_s, settings.release_s)

    def reset(self) -> None:
        self._tracker.reset()

    def update(self, t: float, rel_pose: HeadPose) -> DistractionState:
        yaw_x = abs(rel_pose.yaw) > self.s.yaw_threshold_deg
        pitch_x = abs(rel_pose.pitch) > self.s.pitch_threshold_deg
        st = self._tracker.update(t, yaw_x or pitch_x)
        ended = st.ended_duration if st.ended_qualified else None
        return DistractionState(yaw_x, pitch_x, yaw_x or pitch_x, st.duration, st.qualified,
                                st.duration >= self.s.distraction_long_s, st.just_qualified, ended)
