"""Risk Engine: score 0-100 explicable, por suma ponderada de señales + suavizado temporal.

NO es ML: cada componente aporta puntos fijos (configurables) y el resultado
lista qué componentes sumaron, para poder explicar cada score.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional

from config.settings import RiskSettings
from vision.eye_metrics import EyeLevel


class RiskState(str, Enum):
    NORMAL = "NORMAL"
    WARNING = "WARNING"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


STATE_ORDER = [RiskState.NORMAL, RiskState.WARNING, RiskState.HIGH, RiskState.CRITICAL]

DROWSINESS_COMPONENTS = {"closure_warning", "closure_prolonged", "closure_critical",
                         "perclos_elevated", "perclos_critical", "yawning"}


def classify_state(score: float, s: RiskSettings = RiskSettings()) -> RiskState:
    if score >= s.critical_min:
        return RiskState.CRITICAL
    if score >= s.high_min:
        return RiskState.HIGH
    if score >= s.warning_min:
        return RiskState.WARNING
    return RiskState.NORMAL


@dataclass(frozen=True)
class RiskInputs:
    """Señales ya procesadas temporalmente (no frames crudos)."""
    eye_level: EyeLevel = EyeLevel.OPEN
    perclos_status: str = "normal"       # normal / elevated / critical
    yawning: bool = False
    yaw_exceeded: bool = False
    pitch_exceeded: bool = False
    distraction_qualified: bool = False  # >= distraction_min_s
    distraction_long: bool = False       # >= distraction_long_s
    phone_suspected: bool = False        # mirada sostenida hacia abajo con ojos abiertos
    phone_detected: bool = False         # celular visible y sostenido


@dataclass(frozen=True)
class RiskResult:
    score: float                         # suavizado 0-100 (el que se muestra)
    raw_score: float                     # sin suavizar
    state: RiskState
    contributions: Dict[str, float]      # componente -> puntos del score crudo
    category: Optional[str]              # "DROWSINESS" / "DISTRACTION" / None
    reasons: List[str] = field(default_factory=list)


class RiskEngine:
    def __init__(self, settings: RiskSettings = RiskSettings()) -> None:
        self.s = settings
        self.reset()

    def reset(self) -> None:
        self._score = 0.0
        self._last_t: Optional[float] = None

    def contributions(self, x: RiskInputs) -> Dict[str, float]:
        w = self.s.weights
        c: Dict[str, float] = {}
        if x.eye_level == EyeLevel.CRITICAL:
            c["closure_critical"] = w.closure_critical
        elif x.eye_level == EyeLevel.PROLONGED:
            c["closure_prolonged"] = w.closure_prolonged
        elif x.eye_level == EyeLevel.WARNING:
            c["closure_warning"] = w.closure_warning
        if x.perclos_status == "critical":
            c["perclos_critical"] = w.perclos_critical
        elif x.perclos_status == "elevated":
            c["perclos_elevated"] = w.perclos_elevated
        if x.yawning:
            c["yawning"] = w.yawning
        if x.yaw_exceeded:
            c["head_yaw"] = w.head_yaw
        if x.pitch_exceeded:
            c["head_pitch"] = w.head_pitch
        if x.distraction_qualified:
            c["distraction_prolonged"] = w.distraction_prolonged
        if x.distraction_long:
            c["distraction_long"] = w.distraction_long
        if x.phone_suspected:
            c["phone_suspected"] = w.phone_suspected
        if x.phone_detected:
            c["phone_detected"] = w.phone_detected
        return c

    def update(self, t: float, x: RiskInputs) -> RiskResult:
        c = self.contributions(x)
        raw = min(100.0, sum(c.values()))
        if self._last_t is None:
            dt = 0.0
        else:
            dt = min(max(t - self._last_t, 0.0), 1.0)
        self._last_t = t
        tau = self.s.tau_up_s if raw > self._score else self.s.tau_down_s
        alpha = 1.0 - math.exp(-dt / tau) if tau > 0 else 1.0
        self._score += alpha * (raw - self._score)
        score = max(0.0, min(100.0, self._score))
        drows = sum(v for k, v in c.items() if k in DROWSINESS_COMPONENTS)
        dist = sum(v for k, v in c.items() if k not in DROWSINESS_COMPONENTS)
        category = None if not c else ("DROWSINESS" if drows >= dist else "DISTRACTION")
        reasons = [f"{k}: +{v:g}" for k, v in sorted(c.items(), key=lambda kv: -kv[1])]
        return RiskResult(score, raw, classify_state(score, self.s), c, category, reasons)
