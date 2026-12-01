"""Generador de señales SINTÉTICAS (sin cámara) para NORMAL / DISTRACTION / DROWSINESS / CRITICAL.

Son series de EAR/MAR/yaw/pitch inventadas a mano con ruido determinista (semilla):
sirven para ejercitar el pipeline temporal + Risk Engine, NO validan nada con personas.
"""
from __future__ import annotations

import random
from enum import Enum
from typing import Callable, List, Tuple

from risk.monitor import FrameMetrics

EAR_OPEN, EAR_CLOSED = 0.30, 0.10
MAR_CLOSED, MAR_YAWN = 0.25, 0.80


class Scenario(str, Enum):
    NORMAL = "NORMAL"
    DISTRACTION = "DISTRACTION"
    DROWSINESS = "DROWSINESS"
    CRITICAL = "CRITICAL"


def _in(t: float, windows: List[Tuple[float, float]]) -> bool:
    return any(a <= t < b for a, b in windows)


def _spec(scenario: Scenario):
    """(ventanas de ojos cerrados, ventanas de bostezo, yaw, pitch) por escenario."""
    blinks = lambda: [(k * 4.0 + 1.0, k * 4.0 + 1.15) for k in range(0, 60)]   # parpadeo 150 ms cada 4 s
    if scenario == Scenario.NORMAL:
        return blinks(), [], (lambda t: 0.0), (lambda t: 0.0)
    if scenario == Scenario.DISTRACTION:
        return blinks(), [], (lambda t: 40.0 if t >= 10 else 0.0), (lambda t: 0.0)
    if scenario == Scenario.DROWSINESS:   # microsueños: cierres largos repetidos + un bostezo
        closed = [(10, 16), (24, 29), (38, 43)]
        return closed, [(18, 20.5)], (lambda t: 0.0), (lambda t: -8.0 if t >= 10 else 0.0)
    if scenario == Scenario.CRITICAL:     # ojos cerrados + bostezo + cabeza caída
        return [(10, 20)], [(11, 14)], (lambda t: 0.0), (lambda t: -35.0 if t >= 10 else 0.0)
    raise ValueError(scenario)


def generate_signals(scenario: Scenario, duration_s: float = 45.0, fps: float = 15.0,
                     seed: int = 0) -> List[FrameMetrics]:
    rng = random.Random(seed)
    closed, yawns, yaw_f, pitch_f = _spec(Scenario(scenario))
    out: List[FrameMetrics] = []
    n = int(duration_s * fps)
    for i in range(n):
        t = i / fps
        ear = (EAR_CLOSED if _in(t, closed) else EAR_OPEN) + rng.gauss(0, 0.01)
        mar = (MAR_YAWN if _in(t, yawns) else MAR_CLOSED) + rng.gauss(0, 0.02)
        out.append(FrameMetrics(t, ear, mar, yaw_f(t) + rng.gauss(0, 2.0),
                                pitch_f(t) + rng.gauss(0, 2.0), rng.gauss(0, 1.0)))
    return out
