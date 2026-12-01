import numpy as np
import pytest

from config.settings import HeadSettings
from vision.head_pose import (DistractionTracker, HeadPose, euler_to_rotation, head_pose_from_matrix,
                              relative_pose, rotation_to_euler)

S = HeadSettings()


@pytest.mark.parametrize("yaw,pitch,roll", [(0, 0, 0), (25, 0, 0), (-30, 10, 5), (10, -20, -15), (40, 25, 10)])
def test_euler_roundtrip(yaw, pitch, roll):
    p = rotation_to_euler(euler_to_rotation(yaw, pitch, roll))
    assert (p.yaw, p.pitch, p.roll) == pytest.approx((yaw, pitch, roll), abs=1e-6)


def test_4x4_matrix_with_scale_and_translation():
    m = np.eye(4)
    m[:3, :3] = 3.7 * euler_to_rotation(20, -10, 5)       # MediaPipe incluye escala y traslación
    m[:3, 3] = (1, 2, -30)
    p = head_pose_from_matrix(m)
    assert (p.yaw, p.pitch, p.roll) == pytest.approx((20, -10, 5), abs=1e-6)


def test_degenerate_matrix_raises():
    with pytest.raises(ValueError):
        rotation_to_euler(np.zeros((3, 3)))


def test_relative_pose_subtracts_baseline():
    r = relative_pose(HeadPose(30, 5, 0), HeadPose(10, 5, 1))
    assert (r.yaw, r.pitch, r.roll) == (20, 0, -1)
    assert relative_pose(HeadPose(1, 2, 3), None) == HeadPose(1, 2, 3)


def run(tr, pose, secs, t0=0.0, fps=20):
    t, st = t0, None
    for _ in range(int(secs * fps)):
        st = tr.update(t, pose)
        t += 1 / fps
    return st, t


def test_quick_head_turn_is_not_distraction():
    tr = DistractionTracker(S)
    st, t = run(tr, HeadPose(40, 0, 0), 0.8)
    assert st.yaw_exceeded and not st.qualified


def test_sustained_turn_is_distraction_event_either_direction():
    for yaw in (40, -40):
        tr = DistractionTracker(S)
        st, _ = run(tr, HeadPose(yaw, 0, 0), 2.5)
        assert st.qualified and not st.long


def test_long_distraction_and_pitch_and_threshold_boundary():
    tr = DistractionTracker(S)
    st, _ = run(tr, HeadPose(0, 30, 0), 5.5)
    assert st.pitch_exceeded and st.long
    tr = DistractionTracker(S)
    st, _ = run(tr, HeadPose(S.yaw_threshold_deg, 0, 0), 3)       # justo en el umbral: no excede
    assert not st.distracted
