"""Lógica de sesión del dashboard, SIN Streamlit ni cámara: calibración, FPS, alarma,
historial en memoria y registro de eventos en SQLite. Se prueba con métricas sintéticas.
"""
from __future__ import annotations

import time
from collections import deque
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Callable, Deque, List, Optional, Tuple

from alerts.sound_alert import AlarmManager, SoundPlayer
from config.settings import DEFAULT_SETTINGS, Settings
from risk.monitor import DriverMonitor, Event, FrameMetrics, FrameResult, compute_baseline
from risk.risk_engine import RiskState
from storage.database import EventDatabase


class FpsMeter:
    """FPS real de procesamiento: frames en una ventana corta de tiempo."""

    def __init__(self, window: int = 30) -> None:
        self._ts: Deque[float] = deque(maxlen=window)

    def tick(self, t: float) -> float:
        self._ts.append(t)
        if len(self._ts) < 2 or self._ts[-1] <= self._ts[0]:
            return 0.0
        return (len(self._ts) - 1) / (self._ts[-1] - self._ts[0])

    def reset(self) -> None:
        self._ts.clear()


@dataclass(frozen=True)
class CalibrationStatus:
    active: bool = False
    progress: float = 0.0            # 0..1
    message: str = ""
    finished_ok: Optional[bool] = None   # True/False solo en el update en que termina


@dataclass(frozen=True)
class SessionUpdate:
    result: Optional[FrameResult]     # None mientras se calibra
    alarm_fired: bool
    calibration: CalibrationStatus
    fps: float


class MonitorSession:
    def __init__(self, settings: Settings = DEFAULT_SETTINGS, db: Optional[EventDatabase] = None,
                 player: Optional[SoundPlayer] = None, clock: Callable[[], float] = time.monotonic,
                 sound_enabled: bool = True, save_snapshots: Optional[bool] = None) -> None:
        self.settings = settings
        self.db = db
        self.monitor = DriverMonitor(settings)
        self.alarm = AlarmManager(settings.alerts, player, clock)
        self.sound_enabled = sound_enabled
        self.save_snapshots = settings.storage.save_critical_snapshots if save_snapshots is None else save_snapshots
        self.fps = FpsMeter()
        self.history: Deque[Tuple[float, float, str]] = deque()      # (t, score, estado)
        self.recent_events: Deque[Tuple[datetime, Event]] = deque(maxlen=20)
        self._cal_start: Optional[float] = None
        self._cal_samples: List[FrameMetrics] = []
        self.last_calibration_message = ""
        self.last_calibration_ok: Optional[bool] = None
        self._last_state = RiskState.NORMAL
        self._last_snapshot: Optional[str] = None
        self._last_t = 0.0

    # ---- calibración -------------------------------------------------
    @property
    def calibrating(self) -> bool:
        return self._cal_start is not None

    def start_calibration(self, t: float) -> None:
        self._cal_start, self._cal_samples = t, []
        self.last_calibration_message, self.last_calibration_ok = "", None

    def _calibration_step(self, m: FrameMetrics) -> CalibrationStatus:
        ui = self.settings.ui
        if m.face_detected:
            self._cal_samples.append(m)
        elapsed = m.t - self._cal_start
        if elapsed < ui.calibration_seconds:
            return CalibrationStatus(True, elapsed / ui.calibration_seconds,
                                     "Look at the camera normally for 5 seconds.")
        samples, self._cal_start = self._cal_samples, None
        if len(samples) < ui.calibration_min_samples:
            msg = (f"Calibración fallida: solo {len(samples)} frames con rostro "
                   f"(mínimo {ui.calibration_min_samples}). Se mantienen los valores por defecto.")
            self.last_calibration_message, self.last_calibration_ok = msg, False
            return CalibrationStatus(False, 1.0, msg, False)
        base = compute_baseline(samples)
        if base.ear_open is None or base.ear_open <= self.settings.eye.ear_closed_default:
            msg = (f"Calibración rechazada: EAR medio {base.ear_open:.2f} es demasiado bajo "
                   "(¿ojos cerrados o mal encuadre?). Repite mirando a la cámara.")
            self.last_calibration_message, self.last_calibration_ok = msg, False
            return CalibrationStatus(False, 1.0, msg, False)
        self.monitor.reset()
        self.monitor.set_baseline(base)
        msg = (f"Calibrado: EAR abierto {base.ear_open:.2f} (umbral de cierre "
               f"{base.ear_open * self.settings.eye.ear_closed_ratio:.2f}), "
               f"yaw {base.head.yaw:+.1f}°, pitch {base.head.pitch:+.1f}°.")
        self.last_calibration_message, self.last_calibration_ok = msg, True
        return CalibrationStatus(False, 1.0, msg, True)

    # ---- bucle principal ---------------------------------------------
    def process(self, m: FrameMetrics, frame=None) -> SessionUpdate:
        self._last_t = m.t
        fps = self.fps.tick(m.t)
        if self.calibrating:
            return SessionUpdate(None, False, self._calibration_step(m), fps)
        res = self.monitor.update(m)
        self.history.append((m.t, res.risk.score, res.risk.state.value))
        horizon = m.t - self.settings.ui.timeline_window_s
        while self.history and self.history[0][0] < horizon:
            self.history.popleft()
        if (self.save_snapshots and frame is not None and res.risk.state == RiskState.CRITICAL
                and self._last_state != RiskState.CRITICAL):
            self._last_snapshot = self._save_snapshot(frame)
        self._last_state = res.risk.state
        for e in res.events:
            self._log_event(e)
        fired = bool(self.sound_enabled and self.alarm.maybe_alarm(res.risk.state))
        return SessionUpdate(res, fired, CalibrationStatus(), fps)

    def _log_event(self, e: Event) -> None:
        self.recent_events.appendleft((datetime.now(), e))
        if self.db is not None:
            snap = self._last_snapshot if e.event_type == "CRITICAL_RISK" else None
            self.db.log_monitor_event(e, snapshot_path=snap)

    def _save_snapshot(self, frame) -> Optional[str]:
        import cv2
        d = Path(self.settings.storage.snapshots_dir)
        d.mkdir(parents=True, exist_ok=True)
        path = d / f"critical_{datetime.now():%Y%m%d_%H%M%S}.jpg"
        return str(path) if cv2.imwrite(str(path), frame) else None

    # ---- ciclo de vida -----------------------------------------------
    def stop(self) -> None:
        """Cierra episodios abiertos (los guarda con su duración actual)."""
        for e in self.monitor.flush(self._last_t):
            self._log_event(e)
        self._cal_start = None

    def reset(self) -> None:
        """RESET SESSION: limpia estado en memoria (no borra SQLite) y conserva la calibración."""
        self.stop()
        self.monitor.reset()
        self.alarm.reset()
        self.fps.reset()
        self.history.clear()
        self.recent_events.clear()
        self._last_state = RiskState.NORMAL
        self._last_snapshot = None
