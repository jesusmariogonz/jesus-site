"""Análisis temporal puro (sin cámara): eventos por duración mínima y PERCLOS."""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from typing import Deque, Optional, Tuple


@dataclass(frozen=True)
class DurationState:
    active: bool                 # hay un episodio en curso
    duration: float              # duración del episodio en curso (0 si no hay)
    qualified: bool              # el episodio en curso ya alcanzó la duración mínima
    just_qualified: bool         # lo alcanzó justo en este update
    ended_duration: Optional[float] = None   # duración del episodio que terminó en este update
    ended_qualified: bool = False            # ese episodio había alcanzado la duración mínima


class DurationTracker:
    """Convierte una señal booleana por frame en episodios con duración mínima.

    Un episodio empieza en el primer ``active=True`` y termina cuando la señal
    lleva más de ``release_s`` en False (tolera frames ruidosos). La duración
    del episodio es de su primer a su último instante activo.
    """

    def __init__(self, min_duration_s: float, release_s: float = 0.0) -> None:
        self.min_duration_s = min_duration_s
        self.release_s = release_s
        self.reset()

    def reset(self) -> None:
        self._start: Optional[float] = None
        self._last_active: Optional[float] = None
        self._qualified = False

    def update(self, t: float, active: bool) -> DurationState:
        ended: Optional[float] = None
        ended_q = False
        if active:
            if self._start is None:
                self._start, self._qualified = t, False
            self._last_active = t
        elif self._start is not None and t - self._last_active > self.release_s:
            ended = self._last_active - self._start
            ended_q = self._qualified
            self.reset()
        if self._start is None:
            return DurationState(False, 0.0, False, False, ended, ended_q)
        duration = (self._last_active if not active else t) - self._start
        # durante la tolerancia (active False, episodio abierto) la duración se mide hasta el último activo
        just = (not self._qualified) and duration >= self.min_duration_s
        if just:
            self._qualified = True
        return DurationState(True, duration, self._qualified, just)


PERCLOS_NORMAL, PERCLOS_ELEVATED, PERCLOS_CRITICAL = "normal", "elevated", "critical"


class PerclosWindow:
    """PERCLOS ponderado por tiempo sobre una ventana deslizante.

    Cada muestra (t, cerrado) se mantiene hasta la siguiente. Huecos mayores a
    ``max_gap_s`` (p. ej. rostro perdido) no cuentan ni como abierto ni cerrado.
    PERCLOS = tiempo con ojos cerrados / tiempo observado en la ventana.
    """

    def __init__(self, window_s: float = 60.0, max_gap_s: float = 1.0,
                 elevated: float = 0.15, critical: float = 0.30) -> None:
        if window_s <= 0:
            raise ValueError("window_s debe ser > 0")
        self.window_s, self.max_gap_s = window_s, max_gap_s
        self.elevated, self.critical = elevated, critical
        self._samples: Deque[Tuple[float, bool]] = deque()

    def reset(self) -> None:
        self._samples.clear()

    def add(self, t: float, closed: bool) -> None:
        self._samples.append((t, bool(closed)))
        # conservar una muestra previa al inicio de la ventana para cubrir su borde
        while len(self._samples) > 1 and self._samples[1][0] <= t - self.window_s:
            self._samples.popleft()

    def _durations(self, now: float) -> Tuple[float, float]:
        """(tiempo_cerrado, tiempo_observado) dentro de [now - window, now]."""
        start = now - self.window_s
        closed_t = observed_t = 0.0
        s = list(self._samples)
        for i, (t0, closed) in enumerate(s):
            t1 = s[i + 1][0] if i + 1 < len(s) else now
            seg_end = min(t1, t0 + self.max_gap_s, now)   # un hueco largo no cuenta como dato
            d = max(seg_end - max(t0, start), 0.0)
            observed_t += d
            if closed:
                closed_t += d
        return closed_t, observed_t

    def coverage_s(self, now: float) -> float:
        return self._durations(now)[1]

    def perclos(self, now: float) -> float:
        """Fracción 0..1 (0.0 si aún no hay datos)."""
        closed_t, observed_t = self._durations(now)
        return closed_t / observed_t if observed_t > 0 else 0.0

    def status(self, value: float) -> str:
        if value >= self.critical:
            return PERCLOS_CRITICAL
        if value >= self.elevated:
            return PERCLOS_ELEVATED
        return PERCLOS_NORMAL
