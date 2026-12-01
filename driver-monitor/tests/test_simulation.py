import dataclasses

import pytest

from config.settings import DEFAULT_SETTINGS
from demo.signals import Scenario, generate_signals
from demo.simulation import simulate
from risk.monitor import Baseline, DriverMonitor, FrameMetrics, compute_baseline
from risk.risk_engine import RiskState
from storage.database import EventDatabase
from vision.head_pose import HeadPose


def test_signals_are_deterministic_and_have_expected_length():
    a = generate_signals(Scenario.NORMAL, 10, 15, seed=1)
    assert a == generate_signals(Scenario.NORMAL, 10, 15, seed=1) and len(a) == 150


def test_normal_gives_low_risk_and_no_events():
    r = simulate(Scenario.NORMAL)
    assert r.max_state == RiskState.NORMAL and r.max_score < 10 and r.events == []


def test_closed_eyes_give_high_risk():
    r = simulate(Scenario.DROWSINESS)
    assert STATE_RANK[r.max_state] >= STATE_RANK[RiskState.HIGH]
    assert any(e.event_type == "PROLONGED_EYE_CLOSURE" for e in r.events)
    assert any(e.event_type == "YAWN" for e in r.events)


def test_prolonged_head_distraction_gives_high_risk():
    r = simulate(Scenario.DISTRACTION)
    assert STATE_RANK[r.max_state] >= STATE_RANK[RiskState.HIGH]
    assert any(e.event_type == "HEAD_DISTRACTION" for e in r.events)
    assert r.frames[-1].risk.category == "DISTRACTION"


def test_closed_eyes_yawn_head_drop_gives_critical():
    r = simulate(Scenario.CRITICAL)
    assert r.max_state == RiskState.CRITICAL
    assert any(e.event_type == "CRITICAL_RISK" for e in r.events)
    assert r.first_time_at(RiskState.CRITICAL) > 10          # no antes de que empiece la acción


def test_risk_ramps_up_not_instant():
    r = simulate(Scenario.CRITICAL)
    assert r.first_time_at(RiskState.CRITICAL) - 10 > 1.0     # el suavizado evita saltos instantáneos


def test_blink_only_never_leaves_normal_even_with_strict_settings():
    s = dataclasses.replace(DEFAULT_SETTINGS, eye=dataclasses.replace(DEFAULT_SETTINGS.eye, prolonged_s=0.3))
    assert simulate(Scenario.NORMAL, settings=s).max_state in (RiskState.NORMAL, RiskState.WARNING)


def test_face_lost_ends_closure_episode_and_adds_no_perclos_sample():
    mon = DriverMonitor()
    for i in range(30):                                       # 2 s con ojos cerrados
        r = mon.update(FrameMetrics(i / 15, 0.1, 0.2, 0, 0))
    assert r.eye.closed and r.eye.level.value in ("PROLONGED", "CRITICAL")
    cov_before = mon.perclos.coverage_s(2.0)
    events = []
    for t in (2.5, 2.7):
        r = mon.update(FrameMetrics(t, 0.0, 0.0, 0, 0, face_detected=False))
        events += r.events
    assert not r.eye.closed and r.eye.level.value == "OPEN"
    assert [e.event_type for e in events if e.event_type == "PROLONGED_EYE_CLOSURE"] == ["PROLONGED_EYE_CLOSURE"]
    assert len(mon.perclos._samples) == 30                     # sin rostro no se agregan muestras
    assert cov_before > 0


def test_calibration_baseline_reduces_false_positive_for_naturally_narrow_eyes():
    narrow = [FrameMetrics(i / 15, 0.24, 0.2, 5, 3) for i in range(150)]      # ojos naturalmente poco abiertos
    base = compute_baseline(narrow)
    assert base.ear_open == pytest.approx(0.24) and base.head == HeadPose(5, 3, 0)
    # EAR 0.20 < 0.21 (umbral por defecto): sin calibrar cuenta como cierre, calibrado (0.24*0.75=0.18) no
    probe = [FrameMetrics(i / 15, 0.20, 0.2, 5, 3) for i in range(60)]
    uncal = DriverMonitor()
    cal = DriverMonitor(baseline=base)
    assert any(uncal.update(m).eye.closed for m in probe)
    assert not any(cal.update(m).eye.closed for m in probe)


def test_baseline_without_face_samples_raises():
    with pytest.raises(ValueError):
        compute_baseline([FrameMetrics(0, 0.3, 0.2, 0, 0, face_detected=False)])


def test_events_can_be_stored_in_sqlite(tmp_path):
    r = simulate(Scenario.CRITICAL)
    with EventDatabase(str(tmp_path / "t.db")) as db:
        for e in r.events:
            db.log_monitor_event(e)
        assert db.count() == len(r.events) > 0
        assert {row["event_type"] for row in db.recent_events()} >= {"YAWN", "PROLONGED_EYE_CLOSURE"}


STATE_RANK = {s: i for i, s in enumerate([RiskState.NORMAL, RiskState.WARNING, RiskState.HIGH, RiskState.CRITICAL])}


# ---- rostro perdido con la cabeza abajo (hallazgo de la sonda con cámara real) ----
def _feed(mon, t0, secs, face, pitch=0.0, fps=15):
    out = None
    for i in range(int(secs * fps)):
        out = mon.update(FrameMetrics(t0 + i / fps, 0.3, 0.2, 0.0, pitch, 0.0, face))
    return out, t0 + secs


def test_face_lost_while_head_down_keeps_distraction_for_hold_period():
    mon = DriverMonitor()
    r, t = _feed(mon, 0.0, 3.0, True, pitch=-30.0)            # cabeza abajo ≥ 2 s -> distracción confirmada
    assert r.distraction.qualified
    r, t = _feed(mon, t, 1.5, False)                           # se pierde el rostro (dentro del hold de 2 s)
    assert r.distraction.qualified and not r.metrics.face_detected
    assert not r.eye.closed
    r, t = _feed(mon, t, 2.0, False)                           # pasado el hold: la distracción termina
    assert not r.distraction.distracted


def test_face_lost_without_prior_deviation_is_not_distraction():
    mon = DriverMonitor()
    _feed(mon, 0.0, 3.0, True, pitch=0.0)
    r, _ = _feed(mon, 3.0, 1.5, False)
    assert not r.distraction.distracted


def test_hold_is_configurable_and_reset_clears_it():
    import dataclasses
    s = dataclasses.replace(DEFAULT_SETTINGS, head=dataclasses.replace(DEFAULT_SETTINGS.head, face_lost_hold_s=0.0))
    mon = DriverMonitor(s)
    _feed(mon, 0.0, 3.0, True, pitch=-30.0)
    r, t = _feed(mon, 3.0, 0.5, False)
    assert not r.distraction.distracted                        # hold desactivado
    mon2 = DriverMonitor()
    _feed(mon2, 0.0, 3.0, True, pitch=-30.0)
    mon2.reset()
    r, _ = _feed(mon2, 3.0, 0.5, False)
    assert not r.distraction.distracted
