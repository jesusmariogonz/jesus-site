import pytest

from config.settings import EyeSettings
from tests.helpers import eye_points, face_landmarks
from vision.eye_metrics import (EyeClosureTracker, EyeLevel, closed_threshold, ear_from_landmarks,
                                eye_aspect_ratio)

S = EyeSettings()


def test_ear_open_vs_closed():
    assert eye_aspect_ratio(eye_points(0.6)) == pytest.approx(0.6)   # (0.6+0.6)/(2*1)
    assert eye_aspect_ratio(eye_points(0.0)) == pytest.approx(0.0)
    assert eye_aspect_ratio(eye_points(0.6)) > eye_aspect_ratio(eye_points(0.1))


def test_ear_is_scale_invariant():
    assert eye_aspect_ratio(eye_points(0.3, 1.0)) == pytest.approx(eye_aspect_ratio(eye_points(3.0, 10.0)))


def test_ear_degenerate_width_returns_zero():
    assert eye_aspect_ratio([(0, 0)] * 6) == 0.0


def test_ear_from_full_landmark_array():
    mean, r, l = ear_from_landmarks(face_landmarks(0.6, 0.0))
    assert mean == pytest.approx(0.6) and r == pytest.approx(l)
    assert ear_from_landmarks(face_landmarks(0.05, 0.0))[0] < 0.1


def test_ear_normalized_coords_need_image_size():
    pts = face_landmarks(0.6, 0.0)
    pts[:, 0] /= 640
    pts[:, 1] /= 480
    assert ear_from_landmarks(pts, image_size=(640, 480))[0] == pytest.approx(0.6)


def test_closed_threshold_default_and_calibrated():
    assert closed_threshold(S) == S.ear_closed_default
    assert closed_threshold(S, 0.40) == pytest.approx(0.40 * S.ear_closed_ratio)


def run(tracker, closed_for, fps=20, start=0.0, ear_closed=0.1, thr=0.21):
    t, last = start, None
    for _ in range(int(closed_for * fps)):
        last = tracker.update(t, ear_closed, thr)
        t += 1 / fps
    return last, t


def test_short_closure_is_blink_not_drowsiness():
    tr = EyeClosureTracker(S)
    st, t = run(tr, 0.2)
    assert st.level == EyeLevel.BLINK
    st = tr.update(t + 0.3, 0.3, 0.21)                # se abre
    assert st.level == EyeLevel.OPEN and st.blink_completed and not st.ended_prolonged


@pytest.mark.parametrize("secs,level", [(0.7, EyeLevel.WARNING), (1.3, EyeLevel.PROLONGED), (2.5, EyeLevel.CRITICAL)])
def test_closure_levels_by_duration(secs, level):
    tr = EyeClosureTracker(S)
    st, _ = run(tr, secs + 0.05)
    assert st.level == level


def test_prolonged_closure_reports_end_duration():
    tr = EyeClosureTracker(S)
    _, t = run(tr, 1.5)
    st = tr.update(t + 0.5, 0.3, 0.21)
    assert st.ended_prolonged and st.ended_duration == pytest.approx(1.45, abs=0.1)


def test_single_noisy_open_frame_does_not_split_closure():
    tr = EyeClosureTracker(S)
    t = 0.0
    for i in range(40):                               # 2 s a 20 fps, con un frame "abierto" ruidoso
        ear = 0.3 if i == 20 else 0.1
        st = tr.update(t, ear, 0.21)
        t += 0.05
    assert st.level in (EyeLevel.PROLONGED, EyeLevel.CRITICAL)
