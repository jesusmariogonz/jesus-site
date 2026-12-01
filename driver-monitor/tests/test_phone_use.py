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
