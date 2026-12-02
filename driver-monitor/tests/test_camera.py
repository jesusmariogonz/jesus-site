import numpy as np
import pytest

from camera.camera import Camera, CameraError
from config.settings import CameraSettings


class FakeCap:
    def __init__(self, opened=True, frames=None):
        self._opened, self.frames, self.props, self.released, self.reads = opened, frames, {}, False, 0

    def isOpened(self):
        return self._opened and not self.released

    def set(self, k, v):
        self.props[k] = v

    def read(self):
        self.reads += 1
        if self.frames is None:
            return False, None
        return True, self.frames.copy()

    def release(self):
        self.released = True


def frame():
    f = np.zeros((4, 6, 3), np.uint8)
    f[:, 0] = 255                       # columna izquierda blanca
    return f


def make(cap, **kw):
    return Camera(CameraSettings(warmup_frames=2, **kw), capture_factory=lambda *a: cap, backend=0)


def test_open_read_flips_horizontally_and_sets_resolution():
    import cv2
    cap = FakeCap(frames=frame())
    cam = make(cap, width=320, height=240)
    cam.open()
    assert cam.is_open and cap.props[cv2.CAP_PROP_FRAME_WIDTH] == 320 and cap.props[cv2.CAP_PROP_FRAME_HEIGHT] == 240
    out = cam.read()
    assert out[0, -1].tolist() == [255, 255, 255] and out[0, 0].tolist() == [0, 0, 0]   # espejado
    assert cap.reads >= 4                                                              # warmup + verificación + lectura


def test_open_fails_when_not_opened_with_actionable_message():
    cam = make(FakeCap(opened=False))
    with pytest.raises(CameraError, match="No se pudo abrir"):
        cam.open()
    assert not cam.is_open


def test_open_fails_when_no_frames():
    cap = FakeCap(frames=None)
    with pytest.raises(CameraError, match="no entrega imagen"):
        make(cap).open()
    assert cap.released


def test_read_before_open_and_after_release_is_none():
    cap = FakeCap(frames=frame())
    cam = make(cap)
    assert cam.read() is None
    cam.open()
    cam.release()
    assert cam.read() is None and cap.released and not cam.is_open


def test_read_returns_none_on_failed_read():
    cap = FakeCap(frames=frame())
    cam = make(cap)
    cam.open()
    cap.frames = None
    assert cam.read() is None


def test_default_backend_by_platform():
    import cv2
    from camera.camera import default_backend
    assert default_backend("linux") == cv2.CAP_V4L2
    assert default_backend("freebsd") is None
