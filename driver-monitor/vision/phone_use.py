"""Uso del celular: lógica temporal pura (sin cámara ni modelos).

Dos señales, ambas por DURACIÓN mínima:
- ``suspected``: cabeza hacia abajo + ojos abiertos + mirada hacia abajo (celular en regazo/manos, fuera de cuadro).
- ``detected``: el detector de objetos ve un celular sostenido en cuadro.
LIMITACIÓN: la sospecha no distingue un celular de mirar el tablero, un mapa o la radio.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from config.settings import PhoneSettings
from risk.temporal_features import DurationTracker


def is_looking_down(rel_pitch: float, gaze_down: float, eyes_closed: bool,
                    s: PhoneSettings = PhoneSettings()) -> bool:
    """Frame con cabeza abajo (pitch relativo <= -umbral), mirada abajo y ojos abiertos."""
    return (not eyes_closed) and rel_pitch <= -s.head_down_pitch_deg and gaze_down >= s.gaze_down_min


@dataclass(frozen=True)
class PhoneState:
    looking_down: bool                 # este frame
    suspected_duration: float
    suspected_qualified: bool          # >= suspected_min_s
    suspected_started: bool
    suspected_ended: Optional[float]   # duración de un episodio confirmado que terminó ahora
    phone_visible: bool                # este frame (score >= phone_min_score)
    detected_duration: float
    detected_qualified: bool           # >= detected_min_s
    detected_started: bool
    detected_ended: Optional[float]


class PhoneUseTracker:
    def __init__(self, settings: PhoneSettings = PhoneSettings()) -> None:
        self.s = settings
        self._sus = DurationTracker(settings.suspected_min_s, settings.suspected_release_s)
        self._det = DurationTracker(settings.detected_min_s, settings.detected_release_s)

    def reset(self) -> None:
        self._sus.reset()
        self._det.reset()

    def update(self, t: float, looking_down: bool, phone_score: float) -> PhoneState:
        visible = phone_score >= self.s.phone_min_score
        a = self._sus.update(t, looking_down)
        b = self._det.update(t, visible)
        return PhoneState(
            looking_down, a.duration, a.qualified, a.just_qualified,
            a.ended_duration if a.ended_qualified else None,
            visible, b.duration, b.qualified, b.just_qualified,
            b.ended_duration if b.ended_qualified else None)
