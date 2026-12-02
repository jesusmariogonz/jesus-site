import pytest

from config.settings import MouthSettings
from tests.helpers import face_landmarks
from vision.mouth_metrics import YawnTracker, mar_from_landmarks, mouth_aspect_ratio

S = MouthSettings()


def test_mar_closed_vs_open():
    assert mar_from_landmarks(face_landmarks(0.3, 0.0)) == pytest.approx(0.0)
    assert mar_from_landmarks(face_landmarks(0.3, 1.2)) == pytest.approx(1.2 / 2)   # apertura 1.2 / ancho 2
    assert mar_from_landmarks(face_landmarks(0.3, 1.5)) > mar_from_landmarks(face_landmarks(0.3, 0.2))


def test_mar_degenerate_width():
    assert mouth_aspect_ratio([(0, 0), (0, 0)], [((0, 0), (0, 1))]) == 0.0


def feed(tr, mar, secs, t0=0.0, fps=20):
    t, st = t0, None
    for _ in range(int(secs * fps)):
        st = tr.update(t, mar)
        t += 1 / fps
    return st, t


def test_single_open_frame_is_not_a_yawn():
    tr = YawnTracker(S)
    assert not tr.update(0.0, 0.9).yawning


def test_short_opening_like_talking_is_not_a_yawn():
    tr = YawnTracker(S)
    st, t = feed(tr, 0.9, 0.8)
    assert not st.yawning
    assert tr.update(t + 0.5, 0.2).yawn_ended_duration is None


def test_sustained_opening_is_a_yawn_and_reports_duration():
    tr = YawnTracker(S)
    st, t = feed(tr, 0.9, 2.0)
    assert st.yawning
    end = tr.update(t + 0.5, 0.2)
    assert end.yawn_ended_duration == pytest.approx(1.95, abs=0.1)
