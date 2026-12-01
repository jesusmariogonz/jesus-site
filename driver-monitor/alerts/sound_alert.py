"""Lógica de alarma con cooldown. El reloj y el reproductor son inyectables.

Aquí no hay audio real: ``SoundPlayer`` es la interfaz. En la Entrega 2 se añade
un reproductor real (p. ej. pygame) que implemente ``play()``.
"""
from __future__ import annotations

import time
from typing import Callable, List, Optional, Protocol

from config.settings import AlertSettings
from risk.risk_engine import STATE_ORDER, RiskState


class SoundPlayer(Protocol):
    def play(self) -> None: ...


class NullPlayer:
    """No hace nada (por defecto, y para entornos sin audio)."""
    def play(self) -> None:
        pass


class RecordingPlayer:
    """Cuenta cuántas veces sonó (pruebas / demo sin audio)."""
    def __init__(self) -> None:
        self.plays = 0

    def play(self) -> None:
        self.plays += 1


class AlarmManager:
    def __init__(self, settings: AlertSettings = AlertSettings(),
                 player: Optional[SoundPlayer] = None,
                 clock: Callable[[], float] = time.monotonic) -> None:
        self.s = settings
        self.player: SoundPlayer = player or NullPlayer()
        self.clock = clock
        self._min = RiskState(settings.alarm_min_state)
        self._last: Optional[float] = None

    def reset(self) -> None:
        self._last = None

    def should_trigger(self, state: RiskState) -> bool:
        """True si el estado amerita alarma Y ya pasó el cooldown."""
        if STATE_ORDER.index(state) < STATE_ORDER.index(self._min):
            return False
        now = self.clock()
        return self._last is None or (now - self._last) >= self.s.alarm_cooldown_seconds

    def maybe_alarm(self, state: RiskState) -> bool:
        """Llama una vez por frame; suena como máximo una vez por cooldown."""
        if not self.should_trigger(state):
            return False
        self._last = self.clock()
        self.player.play()
        return True
