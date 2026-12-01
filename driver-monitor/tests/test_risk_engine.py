import dataclasses

import pytest

from config.settings import RiskSettings, RiskWeights
from risk.risk_engine import RiskEngine, RiskInputs, RiskState, classify_state
from vision.eye_metrics import EyeLevel

S = RiskSettings()


@pytest.mark.parametrize("score,state", [(0, RiskState.NORMAL), (29.9, RiskState.NORMAL),
                                         (30, RiskState.WARNING), (59.9, RiskState.WARNING),
                                         (60, RiskState.HIGH), (79.9, RiskState.HIGH),
                                         (80, RiskState.CRITICAL), (100, RiskState.CRITICAL)])
def test_state_classification_boundaries(score, state):
    assert classify_state(score, S) == state


def test_state_thresholds_are_configurable():
    s = dataclasses.replace(S, warning_min=10)
    assert classify_state(15, s) == RiskState.WARNING


def test_contributions_are_explainable_and_use_weights():
    e = RiskEngine(S)
    c = e.contributions(RiskInputs(eye_level=EyeLevel.PROLONGED, perclos_status="elevated", yawning=True))
    assert c == {"closure_prolonged": 35, "perclos_elevated": 15, "yawning": 10}


def test_weights_are_configurable():
    s = dataclasses.replace(S, weights=RiskWeights(yawning=99))
    assert RiskEngine(s).contributions(RiskInputs(yawning=True)) == {"yawning": 99}


def test_critical_closure_replaces_lower_levels_and_raw_is_capped():
    e = RiskEngine(S)
    x = RiskInputs(eye_level=EyeLevel.CRITICAL, perclos_status="critical", yawning=True, yaw_exceeded=True,
                   pitch_exceeded=True, distraction_qualified=True, distraction_long=True)
    r = e.update(0.0, x)
    assert r.raw_score == 100.0 and "closure_prolonged" not in r.contributions


def test_normal_inputs_give_zero():
    r = RiskEngine(S).update(0.0, RiskInputs())
    assert r.score == 0 and r.state == RiskState.NORMAL and r.category is None and r.reasons == []


def test_category_drowsiness_vs_distraction():
    e = RiskEngine(S)
    assert e.update(0, RiskInputs(eye_level=EyeLevel.PROLONGED)).category == "DROWSINESS"
    e = RiskEngine(S)
    assert e.update(0, RiskInputs(yaw_exceeded=True, distraction_qualified=True)).category == "DISTRACTION"


def test_smoothing_one_frame_spike_does_not_jump_to_90():
    e = RiskEngine(S)
    for i in range(30):
        e.update(i / 15, RiskInputs())
    spike = e.update(2.0, RiskInputs(eye_level=EyeLevel.CRITICAL, perclos_status="critical",
                                     yawning=True, pitch_exceeded=True))      # raw 95 por un frame
    assert spike.raw_score >= 90 and spike.score < 15
    after = [e.update(2.0 + (i + 1) / 15, RiskInputs()).score for i in range(15)]
    assert max(after) < 30 and after[-1] < after[0]


def test_smoothing_converges_up_slowly_down_even_slower():
    e = RiskEngine(S)
    up = [e.update(i / 15, RiskInputs(eye_level=EyeLevel.CRITICAL)).score for i in range(150)]
    assert up[-1] == pytest.approx(50, abs=1) and up[15] < 40
    t0 = 150 / 15
    down = [e.update(t0 + i / 15, RiskInputs()).score for i in range(15)]    # 1 s después
    assert down[-1] > 35                                                      # baja más lento de lo que subió
