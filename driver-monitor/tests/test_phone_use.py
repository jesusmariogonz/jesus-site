from types import SimpleNamespace as NS

import pytest

from config.settings import DEFAULT_SETTINGS, PhoneSettings
from demo.signals import Scenario
from demo.simulation import simulate
from risk.monitor import DriverMonitor, FrameMetrics
from risk.risk_engine import RiskEngine, RiskInputs, RiskState
from vision.face_landmarks import gaze_down_from_blendshapes
from vision.phone_detector import PhoneDetector, PhoneModelNotFoundError, best_phone, DEFAULT_MODEL_PATH
from vision.phone_use import PhoneUseTracker, is_looking_down

S = PhoneSettings()


# ---------------- lógica pura ----------------
def test_is_looking_down_needs_head_down_gaze_down_and_open_eyes():
    assert is_looking_down(-25, 0.6, False, S)
    assert not is_looking_down(-25, 0.6, True, S)        # ojos cerrados -> cabeceo/sueño, no lectura
    assert not is_looking_down(-25, 0.05, False, S)      # cabeza abajo pero mirada al frente
    assert not is_looking_down(-5, 0.6, False, S)        # mirada abajo sin inclinar la cabeza
    assert not is_looking_down(+25, 0.6, False, S)       # cabeza arriba
    assert is_looking_down(-S.head_down_pitch_deg, S.gaze_down_min, False, S)   # justo en el umbral cuenta


def run(tr, t0, secs, looking=False, score=0.0, fps=15):
    st = None
    for i in range(int(secs * fps)):
        st = tr.update(t0 + i / fps, looking, score)
    return st, t0 + secs


def test_suspected_requires_sustained_duration_and_ignores_glance():
    tr = PhoneUseTracker(S)
    st, t = run(tr, 0, 1.0, looking=True)                  # vistazo de 1 s
    assert st.looking_down and not st.suspected_qualified
    st, t = run(tr, t, 1.0, looking=False)
    assert st.suspected_ended is None                      # no estaba confirmado: sin evento
    tr = PhoneUseTracker(S)
    st, t = run(tr, 0, 2.5, looking=True)
    assert st.suspected_qualified
    ended = [tr.update(t + i / 15, False, 0.0).suspected_ended for i in range(15)]   # 1 s sin postura
    ended = [e for e in ended if e is not None]
    assert len(ended) == 1 and ended[0] == pytest.approx(2.4, abs=0.2)


def test_detected_by_object_score_with_flicker_tolerance():
    tr = PhoneUseTracker(S)
    st, t = run(tr, 0, 0.5, score=0.6)
    assert st.phone_visible and not st.detected_qualified
    st, t = run(tr, t, 0.3, score=0.0)                     # detector falla 0.3 s (< release 0.8 s)
    st, t = run(tr, t, 0.6, score=0.6)
    assert st.detected_qualified                           # el parpadeo del detector no reinicia el episodio


def test_low_score_does_not_count():
    st, _ = run(PhoneUseTracker(S), 0, 3.0, score=S.phone_min_score - 0.01)
    assert not st.phone_visible and not st.detected_qualified


# ---------------- riesgo ----------------
def test_risk_weights_and_category():
    e = RiskEngine(DEFAULT_SETTINGS.risk)
    c = e.contributions(RiskInputs(phone_suspected=True, phone_detected=True))
    assert c == {"phone_suspected": 15, "phone_detected": 35}
    assert e.update(0, RiskInputs(phone_detected=True)).category == "DISTRACTION"


# ---------------- monitor ----------------
def feed(mon, t0, secs, pitch=-25.0, gaze=0.6, ear=0.30, phone=0.0, face=True, fps=15):
    out = None
    for i in range(int(secs * fps)):
        out = mon.update(FrameMetrics(t0 + i / fps, ear, 0.2, 0.0, pitch, 0.0, face, gaze, phone))
    return out, t0 + secs


def test_monitor_flags_phone_suspected_when_reading_posture_sustained():
    r, _ = feed(DriverMonitor(), 0, 3.0)
    assert r.phone.suspected_qualified and "phone_suspected" in r.risk.contributions


def test_monitor_no_suspicion_with_eyes_closed_or_gaze_forward():
    assert not feed(DriverMonitor(), 0, 4.0, ear=0.05)[0].phone.suspected_qualified
    assert not feed(DriverMonitor(), 0, 4.0, gaze=0.05)[0].phone.suspected_qualified


def test_monitor_phone_detected_works_even_without_face_and_adds_risk():
    r, _ = feed(DriverMonitor(), 0, 2.0, pitch=0.0, gaze=0.0, phone=0.8, face=False)
    assert r.phone.detected_qualified and "phone_detected" in r.risk.contributions


def test_monitor_suspicion_survives_short_face_loss_when_head_down():
    mon = DriverMonitor()
    r, t = feed(mon, 0, 3.0)
    r, t = feed(mon, t, 1.0, face=False)
    assert r.phone.suspected_qualified and not r.metrics.face_detected
    r, _ = feed(mon, t, 2.5, face=False)                   # pasado el hold (2 s) se retira
    assert not r.phone.looking_down


def test_phone_events_logged_with_durations():
    mon = DriverMonitor()
    events = []
    t = 0.0
    for secs, kw in ((3.0, {}), (2.0, dict(pitch=0.0, gaze=0.0)), (2.0, dict(pitch=0.0, gaze=0.0, phone=0.8)),
                     (2.0, dict(pitch=0.0, gaze=0.0))):
        for i in range(int(secs * 15)):
            m = FrameMetrics(t + i / 15, 0.30, 0.2, 0.0, kw.get("pitch", -25.0), 0.0, True, kw.get("gaze", 0.6), kw.get("phone", 0.0))
            events += mon.update(m).events
        t += secs
    types = {e.event_type: e.duration for e in events}
    assert types["PHONE_SUSPECTED"] > 2.0 and types["PHONE_DETECTED"] > 1.0


def test_simulation_phone_scenario():
    r = simulate(Scenario.PHONE)
    kinds = {e.event_type for e in r.events}
    assert {"PHONE_SUSPECTED", "PHONE_DETECTED"} <= kinds
    assert r.max_state == RiskState.CRITICAL
    assert r.first_time_at(RiskState.CRITICAL) > 18.5      # el crítico llega al aparecer el celular (t=18)
    suspected_only = [f for f in r.frames if 12 < f.t < 17.5]
    assert max(f.risk.score for f in suspected_only) < 80  # la sospecha sola no dispara crítico


def test_other_scenarios_do_not_trigger_phone():
    for sc in (Scenario.NORMAL, Scenario.DROWSINESS, Scenario.DISTRACTION, Scenario.CRITICAL):
        assert not any(e.event_type.startswith("PHONE") for e in simulate(sc).events)


# ---------------- parseo y detector ----------------
def det(name, score, box=(10, 20, 30, 40)):
    return NS(categories=[NS(category_name=name, score=score)],
              bounding_box=NS(origin_x=box[0], origin_y=box[1], width=box[2], height=box[3]))


def test_best_phone_picks_highest_phone_only():
    d = best_phone([det("person", 0.99), det("cell phone", 0.4), det("cell phone", 0.8, (1, 2, 3, 4)), det("tie", 0.9)])
    assert d.score == 0.8 and d.box == (1, 2, 3, 4)
    assert best_phone([det("person", 0.99)]) is None and best_phone([]) is None


def test_gaze_down_from_blendshapes():
    cats = [NS(category_name="eyeLookDownLeft", score=0.4), NS(category_name="eyeLookDownRight", score=0.6),
            NS(category_name="jawOpen", score=0.9)]
    assert gaze_down_from_blendshapes(cats) == pytest.approx(0.5)
    assert gaze_down_from_blendshapes([]) == 0.0


def test_detector_missing_model_gives_actionable_error(tmp_path):
    with pytest.raises(PhoneModelNotFoundError, match="download_model"):
        PhoneDetector(model_path=tmp_path / "x.tflite")


def _portrait():
    try:
        import matplotlib
        from pathlib import Path
        p = Path(matplotlib.get_data_path()) / "sample_data" / "grace_hopper.jpg"
        return p if p.is_file() else None
    except ImportError:
        return None


@pytest.mark.skipif(not DEFAULT_MODEL_PATH.is_file() or _portrait() is None, reason="falta modelo de objetos o imagen")
def test_real_detector_runs_and_finds_no_phone_in_portrait():
    import cv2
    try:
        d = PhoneDetector()
    except OSError as exc:
        pytest.skip(f"no se pudo cargar MediaPipe: {exc}")
    try:
        img = cv2.imread(str(_portrait()))
        assert d.detect(img, 0) is None
        assert d.detect(img, 0) is None                    # mismo timestamp: se corrige sin error
    finally:
        d.close()


# ---------------- detector asíncrono ----------------
import threading
import time

from vision.phone_detector import AsyncPhoneDetector, PhoneDetection


class SlowFake:
    def __init__(self, delay=0.05, result=None, boom=False):
        self.delay, self.result, self.boom, self.calls, self.closed = delay, result, boom, [], False

    def detect(self, frame, ts):
        time.sleep(self.delay)
        self.calls.append(ts)
        if self.boom:
            raise RuntimeError("fallo simulado")
        return self.result

    def close(self):
        self.closed = True


def wait_for(cond, timeout=2.0):
    end = time.time() + timeout
    while time.time() < end:
        if cond():
            return True
        time.sleep(0.01)
    return False


def frame():
    import numpy as np
    return np.zeros((8, 8, 3), np.uint8)


def test_async_submit_does_not_block_and_result_arrives():
    fake = SlowFake(0.2, PhoneDetection(0.7, (1, 2, 3, 4)))
    a = AsyncPhoneDetector(detector=fake)
    t0 = time.time()
    assert a.submit(frame(), 100)
    assert time.time() - t0 < 0.05                        # no espera al detector
    assert a.latest(100) is None                          # aún no hay resultado
    assert wait_for(lambda: a.latest(150) is not None)
    assert a.latest(150).score == 0.7
    a.close()
    assert fake.closed


def test_async_drops_frames_while_busy_instead_of_queueing():
    fake = SlowFake(0.3)
    a = AsyncPhoneDetector(detector=fake)
    accepted = [a.submit(frame(), i) for i in range(20)]
    assert accepted[0] and sum(accepted) <= 2             # el resto se descartó
    assert wait_for(lambda: len(fake.calls) >= 1)
    a.close()


def test_async_result_expires_after_max_age():
    fake = SlowFake(0.01, PhoneDetection(0.9, (0, 0, 1, 1)))
    a = AsyncPhoneDetector(detector=fake, max_age_ms=500)
    a.submit(frame(), 1000)
    assert wait_for(lambda: a.latest(1100) is not None)
    assert a.latest(1100) is not None and a.latest(1501) is None      # más viejo que 500 ms
    a.close()


def test_async_survives_detector_errors():
    fake = SlowFake(0.01, boom=True)
    a = AsyncPhoneDetector(detector=fake)
    a.submit(frame(), 1)
    assert wait_for(lambda: a.error is not None)
    assert a.latest(2) is None
    assert a.submit(frame(), 3)                           # el hilo sigue vivo
    a.close()


def test_async_close_stops_thread():
    a = AsyncPhoneDetector(detector=SlowFake(0.01))
    a.close()
    assert not any(t.name == "phone-detector" and t.is_alive() for t in threading.enumerate())
    assert not a.submit(frame(), 1)


@pytest.mark.skipif(not DEFAULT_MODEL_PATH.is_file(), reason="falta el modelo de objetos")
def test_async_with_real_model_runs_off_thread():
    try:
        a = AsyncPhoneDetector()
    except OSError as exc:
        pytest.skip(f"no se pudo cargar MediaPipe: {exc}")
    import numpy as np
    try:
        assert a.submit(np.zeros((480, 640, 3), np.uint8), 5)
        assert wait_for(lambda: not a._busy and a._pending is None and a._result_ts == 5, timeout=10)
        assert a.error is None and a.latest(5) is None     # imagen negra: sin celular
    finally:
        a.close()
