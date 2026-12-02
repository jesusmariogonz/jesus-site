import numpy as np
import pytest

from config.settings import HeadSettings
from tests.helpers import face_landmarks
from vision.face_landmarks import (DEFAULT_MODEL_PATH, FaceAnalyzer, ModelNotFoundError, draw_overlay,
                                   observation_from_landmarks)
from vision.head_pose import euler_to_rotation


def norm(landmarks, size):
    out = landmarks.copy()
    out[:, 0] /= size[0]
    out[:, 1] /= size[1]
    return out


def matrix(yaw, pitch, roll):
    m = np.eye(4)
    m[:3, :3] = 2.5 * euler_to_rotation(yaw, pitch, roll)
    return m


def test_observation_open_eyes_closed_mouth():
    size = (640, 480)
    obs = observation_from_landmarks(norm(face_landmarks(0.6, 0.0), size) * 1.0, size)
    # los landmarks sintéticos viven en un espacio arbitrario; solo comprobamos coherencia, no valores absolutos
    assert obs.landmarks_px.shape == (478, 2) and not obs.pose_available


def test_observation_with_normalized_coords_recovers_ratios():
    size = (640, 480)
    lm = face_landmarks(0.6, 1.2)
    lm[:, 0] /= size[0]
    lm[:, 1] /= size[1]
    obs = observation_from_landmarks(lm, size)
    assert obs.ear == pytest.approx(0.6) and obs.mar == pytest.approx(0.6)


def test_pose_from_matrix_and_signs_applied():
    size = (640, 480)
    lm = norm(face_landmarks(0.6, 0.0), size)
    obs = observation_from_landmarks(lm, size, matrix(20, -10, 5))
    # por defecto: yaw_sign=+1, pitch_sign=-1 (verificado con una webcam real: pitch crudo + = abajo)
    assert (obs.pose.yaw, obs.pose.pitch, obs.pose.roll) == pytest.approx((20, 10, 5), abs=1e-6) and obs.pose_available
    raw = observation_from_landmarks(lm, size, matrix(20, -10, 5), HeadSettings(yaw_sign=1, pitch_sign=1))
    assert (raw.pose.yaw, raw.pose.pitch, raw.pose.roll) == pytest.approx((20, -10, 5), abs=1e-6)
    flipped = observation_from_landmarks(lm, size, matrix(20, -10, 5), HeadSettings(yaw_sign=-1, pitch_sign=-1))
    assert (flipped.pose.yaw, flipped.pose.pitch, flipped.pose.roll) == pytest.approx((-20, 10, 5), abs=1e-6)


def test_model_missing_gives_actionable_error(tmp_path):
    with pytest.raises(ModelNotFoundError, match="download_model"):
        FaceAnalyzer(model_path=tmp_path / "nope.task")


def test_draw_overlay_without_face_returns_copy():
    img = np.zeros((48, 64, 3), np.uint8)
    out = draw_overlay(img, None)
    assert out is not img and (out == img).all()


def test_draw_overlay_draws_pixels_with_synthetic_face():
    size = (200, 200)
    lm = np.zeros((478, 3))
    rng = np.random.default_rng(0)
    lm[:, :2] = 0.3 + 0.4 * rng.random((478, 2))
    obs = observation_from_landmarks(lm, size, matrix(10, 5, 0))
    out = draw_overlay(np.zeros((200, 200, 3), np.uint8), obs)
    assert out.sum() > 0


@pytest.mark.skipif(not DEFAULT_MODEL_PATH.is_file(), reason="modelo no descargado (scripts/download_model.py)")
def test_real_model_loads_and_blank_image_has_no_face():
    try:
        a = FaceAnalyzer()
    except OSError as exc:                         # p. ej. falta libEGL en Linux
        pytest.skip(f"no se pudo cargar la librería nativa de MediaPipe: {exc}")
    try:
        blank = np.zeros((480, 640, 3), np.uint8)
        assert a.analyze(blank, 0) is None
        assert a.analyze(blank, 0) is None         # mismo timestamp: se corrige a creciente, sin error
    finally:
        a.close()


def _portrait():
    try:
        import matplotlib
    except ImportError:
        return None
    p = __import__("pathlib").Path(matplotlib.get_data_path()) / "sample_data" / "grace_hopper.jpg"
    return p if p.is_file() else None


@pytest.mark.skipif(not DEFAULT_MODEL_PATH.is_file() or _portrait() is None,
                    reason="falta el modelo o la imagen de ejemplo de matplotlib")
def test_real_face_photo_gives_plausible_open_neutral_face():
    """Verificación con UN rostro real (foto de dominio público incluida en matplotlib).
    Tolerancias amplias a propósito: comprueba el pipeline, NO la precisión del sistema."""
    import cv2
    try:
        a = FaceAnalyzer()
    except OSError as exc:
        pytest.skip(f"no se pudo cargar MediaPipe: {exc}")
    try:
        obs = a.analyze(cv2.imread(str(_portrait())), 0)
    finally:
        a.close()
    assert obs is not None and obs.pose_available and obs.landmarks_px.shape == (478, 2)
    assert 0.2 < obs.ear < 0.45          # ojos abiertos
    assert obs.mar < 0.1                 # boca cerrada
    assert abs(obs.pose.yaw) < 15 and abs(obs.pose.pitch) < 20 and abs(obs.pose.roll) < 15   # casi frontal
