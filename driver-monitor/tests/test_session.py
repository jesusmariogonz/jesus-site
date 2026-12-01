import numpy as np
import pytest

from alerts.sound_alert import RecordingPlayer
from config.settings import DEFAULT_SETTINGS
from dashboard.session import FpsMeter, MonitorSession
from demo.signals import Scenario, generate_signals
from risk.monitor import FrameMetrics
from risk.risk_engine import RiskState
from storage.database import EventDatabase


class Clock:
    def __init__(self):
        self.t = 0.0

    def __call__(self):
        return self.t


def metrics(t, ear=0.30, face=True, yaw=0.0, pitch=0.0):
    return FrameMetrics(t, ear, 0.2, yaw, pitch, 0.0, face)


def run_calibration(sess, ear=0.30, fps=15, face=True, seconds=6.0, yaw=0.0):
    sess.start_calibration(0.0)
    last = None
    for i in range(int(seconds * fps)):
        last = sess.process(metrics(i / fps, ear, face, yaw=yaw))
        if last.calibration.finished_ok is not None:
            return last
    return last


def test_fps_meter_measures_rate():
    f = FpsMeter()
    v = 0
    for i in range(40):
        v = f.tick(i * 0.1)
    assert v == pytest.approx(10.0)
    f.reset()
    assert f.tick(5.0) == 0.0


def test_calibration_success_sets_baseline_and_threshold():
    s = MonitorSession()
    upd = run_calibration(s, ear=0.34, yaw=7.0)
    assert upd.calibration.finished_ok is True and s.last_calibration_ok is True
    b = s.monitor.baseline
    assert b.ear_open == pytest.approx(0.34) and b.head.yaw == pytest.approx(7.0)
    assert "Calibrado" in s.last_calibration_message and not s.calibrating


def test_calibration_shows_progress_and_skips_risk_while_active():
    s = MonitorSession()
    s.start_calibration(0.0)
    u = s.process(metrics(2.5))
    assert u.result is None and u.calibration.active and u.calibration.progress == pytest.approx(0.5)
    assert len(s.history) == 0


def test_calibration_fails_without_face():
    s = MonitorSession()
    upd = run_calibration(s, face=False)
    assert upd.calibration.finished_ok is False and s.monitor.baseline.ear_open is None
    assert "fallida" in s.last_calibration_message


def test_calibration_rejected_when_eyes_look_closed():
    s = MonitorSession()
    upd = run_calibration(s, ear=0.10)
    assert upd.calibration.finished_ok is False and s.monitor.baseline.ear_open is None
    assert "rechazada" in s.last_calibration_message


def test_alarm_fires_once_per_cooldown_in_critical_scenario():
    clock, player = Clock(), RecordingPlayer()
    s = MonitorSession(player=player, clock=clock)
    fired = 0
    for m in generate_signals(Scenario.CRITICAL, 20, 15):
        clock.t = m.t                                  # el reloj de la alarma avanza con la señal
        fired += s.process(m).alarm_fired
    cooldown = DEFAULT_SETTINGS.alerts.alarm_cooldown_seconds
    assert fired >= 2 and player.plays == fired
    assert fired <= 1 + int(20 / cooldown)


def test_alarm_muted_when_sound_disabled():
    clock, player = Clock(), RecordingPlayer()
    s = MonitorSession(player=player, clock=clock, sound_enabled=False)
    for m in generate_signals(Scenario.CRITICAL, 20, 15):
        clock.t = m.t
        s.process(m)
    assert any(h[2] == "CRITICAL" for h in s.history)      # sí hubo CRITICAL, pero sin sonido
    assert player.plays == 0


def test_events_are_logged_to_sqlite_and_flushed_on_stop(tmp_path):
    db = EventDatabase(str(tmp_path / "t.db"))
    s = MonitorSession(db=db, player=RecordingPlayer(), clock=Clock())
    for m in generate_signals(Scenario.CRITICAL, 20, 15):
        s.process(m)
    before = db.count()
    s.stop()                                            # eventos aún abiertos se guardan al detener
    types = {r["event_type"] for r in db.recent_events(50)}
    assert db.count() >= before and {"PROLONGED_EYE_CLOSURE", "YAWN"} <= types
    assert len(s.recent_events) > 0
    db.close()


def test_history_is_trimmed_to_window():
    s = MonitorSession()
    last = 0.0
    for i in range(600 * 15):
        last = i / 15
        s.process(metrics(last))
    assert s.history[0][0] >= last - DEFAULT_SETTINGS.ui.timeline_window_s - 1e-6
    assert s.history[-1][0] - s.history[0][0] <= DEFAULT_SETTINGS.ui.timeline_window_s + 0.1


def test_reset_clears_memory_but_keeps_calibration_and_db(tmp_path):
    db = EventDatabase(str(tmp_path / "t.db"))
    s = MonitorSession(db=db, player=RecordingPlayer(), clock=Clock())
    run_calibration(s, ear=0.34)
    for m in generate_signals(Scenario.CRITICAL, 20, 15):
        s.process(m)
    s.reset()
    assert len(s.history) == 0 and len(s.recent_events) == 0
    assert s.monitor.baseline.ear_open == pytest.approx(0.34)
    assert db.count() > 0
    db.close()


def test_snapshot_saved_only_when_enabled_and_on_critical(tmp_path):
    import dataclasses
    settings = dataclasses.replace(DEFAULT_SETTINGS, storage=dataclasses.replace(
        DEFAULT_SETTINGS.storage, snapshots_dir=str(tmp_path / "snaps")))
    frame = np.full((48, 64, 3), 127, np.uint8)
    off = MonitorSession(settings, player=RecordingPlayer(), clock=Clock())
    for m in generate_signals(Scenario.CRITICAL, 20, 15):
        off.process(m, frame)
    assert not (tmp_path / "snaps").exists()                   # desactivado por defecto
    on = MonitorSession(settings, player=RecordingPlayer(), clock=Clock(), save_snapshots=True)
    for m in generate_signals(Scenario.CRITICAL, 20, 15):
        on.process(m, frame)
    assert len(list((tmp_path / "snaps").glob("critical_*.jpg"))) == 1   # una sola captura por entrada a CRITICAL


def test_snapshots_off_by_default_in_settings():
    assert MonitorSession().save_snapshots is False
