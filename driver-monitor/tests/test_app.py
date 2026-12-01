"""Humo de la app Streamlit en reposo (sin cámara, sin bucle). El modo en vivo requiere webcam."""
from pathlib import Path

import pytest

pytest.importorskip("streamlit")
from streamlit.testing.v1 import AppTest   # noqa: E402


APP = Path(__file__).resolve().parent.parent / "app.py"


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setenv("DRIVER_MONITOR_DB", str(tmp_path / "t.db"))
    return AppTest.from_file(str(APP), default_timeout=30).run()


def test_idle_render_has_title_buttons_and_no_exception(app):
    assert not app.exception
    assert app.title[0].value == "AI DRIVER MONITORING"
    labels = {b.label for b in app.button}
    assert {"START CAMERA", "STOP CAMERA", "CALIBRATE", "RESET SESSION"} <= labels
    stop = next(b for b in app.button if b.label == "STOP CAMERA")
    cal = next(b for b in app.button if b.label == "CALIBRATE")
    assert stop.disabled and cal.disabled                       # sin sesión no se puede parar ni calibrar


def test_demo_mode_renames_buttons(app):
    app.radio(key="mode").set_value("Demo (sin cámara)").run()
    assert not app.exception
    assert "START DEMO" in {b.label for b in app.button}


def test_privacy_defaults_in_sidebar(app):
    snap = app.checkbox(key="snapshots_on")
    assert snap.value is False
    assert any("local" in c.value.lower() for c in app.sidebar.caption)


def test_start_camera_failure_shows_readable_error_and_never_touches_real_webcam(app, monkeypatch):
    from camera.camera import CameraError

    def fail(self):
        raise CameraError("No se pudo abrir la cámara 0 (simulado)")
    monkeypatch.setattr("camera.camera.Camera.open", fail)       # hermético: no enciende ninguna webcam
    next(b for b in app.button if b.label == "START CAMERA").click().run()
    assert not app.exception
    assert app.error and not app.session_state["running"]
