"""DriverMonitor: une trackers temporales + PERCLOS + Risk Engine. Una llamada por frame.

Entrada: métricas ya extraídas (EAR, MAR, yaw/pitch/roll) con su timestamp, vengan
de la cámara (Entrega 2) o del generador sintético (modo demo).
"""
from __future__ import annotations

import statistics
from dataclasses import dataclass, field
from typing import List, Optional, Sequence

from config.settings import DEFAULT_SETTINGS, Settings
from risk.risk_engine import RiskEngine, RiskInputs, RiskResult, RiskState
from risk.temporal_features import DurationTracker, PerclosWindow
from vision.eye_metrics import EyeClosureTracker, EyeLevel, EyeState, closed_threshold
from vision.head_pose import DistractionState, DistractionTracker, HeadPose, relative_pose
from vision.mouth_metrics import MouthState, YawnTracker
from vision.phone_use import PhoneState, PhoneUseTracker, is_looking_down


@dataclass(frozen=True)
class FrameMetrics:
    t: float
    ear: float
    mar: float
    yaw: float
    pitch: float
    roll: float = 0.0
    face_detected: bool = True
    gaze_down: float = 0.0       # 0..1 (blendshapes eyeLookDown), 0 si no se mide
    phone_score: float = 0.0     # score del detector de celular (0 si no hay detección / está apagado)


@dataclass(frozen=True)
class Baseline:
    ear_open: Optional[float] = None
    head: Optional[HeadPose] = None


def compute_baseline(samples: Sequence[FrameMetrics]) -> Baseline:
    """Baseline = mediana de las muestras con rostro (robusta a parpadeos)."""
    ok = [m for m in samples if m.face_detected]
    if not ok:
        raise ValueError("calibración sin muestras con rostro")
    return Baseline(
        ear_open=statistics.median(m.ear for m in ok),
        head=HeadPose(statistics.median(m.yaw for m in ok),
                      statistics.median(m.pitch for m in ok),
                      statistics.median(m.roll for m in ok)),
    )


@dataclass(frozen=True)
class Event:
    event_type: str            # PROLONGED_EYE_CLOSURE / YAWN / HEAD_DISTRACTION / CRITICAL_RISK
    duration: float
    t: float                   # instante en que el episodio se confirmó
    risk_score: float
    ear: float
    perclos: float
    mar: float
    head_yaw: float
    head_pitch: float
    head_roll: float


@dataclass(frozen=True)
class FrameResult:
    t: float
    metrics: FrameMetrics
    risk: RiskResult
    eye: EyeState
    mouth: MouthState
    distraction: DistractionState
    perclos: float
    perclos_status: str
    events: List[Event] = field(default_factory=list)   # eventos que TERMINARON en este frame
    phone: Optional[PhoneState] = None


class DriverMonitor:
    def __init__(self, settings: Settings = DEFAULT_SETTINGS, baseline: Optional[Baseline] = None) -> None:
        self.settings = settings
        self.baseline = baseline or Baseline()
        self.eye = EyeClosureTracker(settings.eye)
        self.mouth = YawnTracker(settings.mouth)
        self.head = DistractionTracker(settings.head)
        self.phone = PhoneUseTracker(settings.phone)
        self.perclos = PerclosWindow(settings.perclos.window_s, settings.perclos.max_gap_s,
                                     settings.perclos.elevated, settings.perclos.critical)
        self.engine = RiskEngine(settings.risk)
        self._critical = DurationTracker(0.0)
        self._pending: dict = {}      # tipo -> snapshot de Event al confirmarse
        self._last_rel = HeadPose(0.0, 0.0, 0.0)   # última postura relativa con rostro
        self._last_distracted = False
        self._last_looking_down = False
        self._last_face_t = float("-inf")

    def reset(self) -> None:
        for o in (self.eye, self.mouth, self.head, self.phone, self.perclos, self.engine, self._critical):
            o.reset()
        self._pending.clear()
        self._last_rel, self._last_distracted, self._last_face_t = HeadPose(0.0, 0.0, 0.0), False, float("-inf")
        self._last_looking_down = False

    def set_baseline(self, baseline: Baseline) -> None:
        self.baseline = baseline

    def _snapshot(self, etype: str, m: FrameMetrics, perclos: float, score: float) -> Event:
        return Event(etype, 0.0, m.t, score, m.ear, perclos, m.mar, m.yaw, m.pitch, m.roll)

    def update(self, m: FrameMetrics) -> FrameResult:
        s = self.settings
        thr = closed_threshold(s.eye, self.baseline.ear_open)
        face = m.face_detected
        # Sin rostro: los episodios terminan y PERCLOS no recibe muestra (hueco = sin dato).
        eye = self.eye.update(m.t, m.ear if face else 1.0, thr)
        mouth = self.mouth.update(m.t, m.mar if face else 0.0)
        if face:
            rel = relative_pose(HeadPose(m.yaw, m.pitch, m.roll), self.baseline.head)
            self._last_rel, self._last_face_t = rel, m.t
        elif self._last_distracted and m.t - self._last_face_t <= s.head.face_lost_hold_s:
            rel = self._last_rel          # rostro perdido con la cabeza ya desviada: se mantiene la postura
        else:
            rel = HeadPose(0, 0, 0)
        dist = self.head.update(m.t, rel)
        held = (not face) and rel is self._last_rel and self._last_distracted
        if face:
            self._last_distracted = dist.distracted
            looking_down = is_looking_down(rel.pitch, m.gaze_down, eye.closed, s.phone)
            self._last_looking_down = looking_down
        else:                         # con rostro perdido, la sospecha se retiene igual que la distracción
            looking_down = held and self._last_looking_down
        phone = self.phone.update(m.t, looking_down, m.phone_score)
        if face:
            self.perclos.add(m.t, eye.closed)
        pv = self.perclos.perclos(m.t)
        covered = self.perclos.coverage_s(m.t) >= s.perclos.min_coverage_s
        pstatus = self.perclos.status(pv) if covered else "normal"

        risk = self.engine.update(m.t, RiskInputs(
            eye_level=eye.level, perclos_status=pstatus, yawning=mouth.yawning,
            yaw_exceeded=dist.yaw_exceeded, pitch_exceeded=dist.pitch_exceeded,
            distraction_qualified=dist.qualified, distraction_long=dist.long,
            phone_suspected=phone.suspected_qualified, phone_detected=phone.detected_qualified))

        # --- eventos: se confirman al cumplir su duración mínima y se emiten al terminar ---
        events: List[Event] = []
        crit = self._critical.update(m.t, risk.state == RiskState.CRITICAL)
        self._track(events, "PROLONGED_EYE_CLOSURE", eye.level in (EyeLevel.PROLONGED, EyeLevel.CRITICAL),
                    eye.ended_duration if eye.ended_prolonged else None, m, pv, risk)
        self._track(events, "YAWN", mouth.yawn_started, mouth.yawn_ended_duration, m, pv, risk)
        self._track(events, "HEAD_DISTRACTION", dist.started, dist.ended_duration, m, pv, risk)
        self._track(events, "PHONE_SUSPECTED", phone.suspected_started, phone.suspected_ended, m, pv, risk)
        self._track(events, "PHONE_DETECTED", phone.detected_started, phone.detected_ended, m, pv, risk)
        self._track(events, "CRITICAL_RISK", crit.just_qualified,
                    crit.ended_duration, m, pv, risk)
        return FrameResult(m.t, m, risk, eye, mouth, dist, pv, pstatus, events, phone)

    def _track(self, out: List[Event], etype: str, start_now: bool, ended: Optional[float],
               m: FrameMetrics, pv: float, risk: RiskResult) -> None:
        if start_now and etype not in self._pending:
            self._pending[etype] = self._snapshot(etype, m, pv, risk.score)
        if ended is not None and etype in self._pending:
            e = self._pending.pop(etype)
            out.append(Event(e.event_type, ended, e.t, e.risk_score, e.ear, e.perclos, e.mar,
                             e.head_yaw, e.head_pitch, e.head_roll))

    def flush(self, t: float) -> List[Event]:
        """Cierra episodios abiertos (p. ej. al detener la cámara) con su duración actual."""
        out = []
        for etype, e in list(self._pending.items()):
            out.append(Event(e.event_type, max(t - e.t, 0.0), e.t, e.risk_score, e.ear, e.perclos,
                             e.mar, e.head_yaw, e.head_pitch, e.head_roll))
        self._pending.clear()
        return out
