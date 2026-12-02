import dataclasses

from config.settings import DEFAULT_SETTINGS
from dashboard import components as ui
from demo.signals import Scenario
from demo.simulation import simulate


def test_risk_card_shows_score_state_and_color():
    h = ui.risk_card_html(87.4, "CRITICAL", "DROWSINESS")
    assert "87" in h and "CRITICAL" in h and "DROWSINESS" in h and ui.STATE_COLORS["CRITICAL"] in h
    assert ui.STATE_COLORS["NORMAL"] in ui.risk_card_html(3, "NORMAL")


def test_each_state_has_distinct_color():
    assert len(set(ui.STATE_COLORS.values())) == 4


def test_banner_texts_follow_spec_only_in_critical():
    assert "DROWSINESS DETECTED" in ui.alert_banner_html("CRITICAL", "DROWSINESS")
    assert "DRIVER DISTRACTION DETECTED" in ui.alert_banner_html("CRITICAL", "DISTRACTION")
    assert "DETECTED" not in ui.alert_banner_html("HIGH", "DROWSINESS") and ui.alert_banner_html("HIGH", "DROWSINESS")
    assert ui.alert_banner_html("NORMAL", None) == "" and ui.alert_banner_html("WARNING", "DROWSINESS") == ""


def test_metrics_table_values_and_missing_face():
    h = ui.metrics_table_html(0.12, 0.38, "critical", 0.42, 28.0, -11.0, 60)
    for needle in ("0.12", "38%", "critical", "0.42", "+28°", "-11°", "60 s"):
        assert needle in h
    empty = ui.metrics_table_html(None, None, "—", None, None, None, 60)
    assert empty.count("—") >= 5


def test_current_events_from_simulation_frames():
    r = simulate(Scenario.CRITICAL)
    peak = max(r.frames, key=lambda f: f.risk.score)
    ev = ui.current_events(peak)
    assert "DROWSINESS (ojos cerrados)" in ev and "HEAD DISTRACTION" in ev
    assert ui.current_events(None) == []
    calm = ui.current_events(simulate(Scenario.NORMAL).frames[-1])
    assert calm == [] and "Sin eventos" in ui.events_html(calm)


def test_status_html_has_required_rows():
    h = ui.status_html("Connected", "Detected", 18.4, "calibrado", "Cámara en vivo")
    for needle in ("Camera", "Connected", "Face", "Detected", "FPS", ">18<", "Processing", "Local"):
        assert needle in h


def test_timeline_figure_has_series_and_state_bands():
    r = simulate(Scenario.CRITICAL)
    hist = [(f.t, f.risk.score, f.risk.state.value) for f in r.frames]
    fig = ui.timeline_figure(hist, DEFAULT_SETTINGS.risk, 120)
    assert len(fig.data) == 1 and len(fig.data[0].y) == len(hist) and len(fig.layout.shapes) == 4
    assert fig.layout.yaxis.range == (0, 100) and fig.data[0].x[-1] == 0
    assert len(ui.timeline_figure([], DEFAULT_SETTINGS.risk).data) == 0


def test_timeline_bands_follow_configured_thresholds():
    risk = dataclasses.replace(DEFAULT_SETTINGS.risk, warning_min=10, high_min=20, critical_min=30)
    fig = ui.timeline_figure([], risk)
    assert sorted({round(s.y0) for s in fig.layout.shapes}) == [0, 10, 20, 30]


def test_blank_frame_shape_and_text():
    img = ui.blank_frame(320, 200, ["hola"])
    assert img.shape == (200, 320, 3) and img.max() > 28


def test_phone_banner_and_current_events():
    assert "PHONE USE DETECTED" in ui.alert_banner_html("CRITICAL", "DISTRACTION", phone_detected=True)
    assert "PHONE USE DETECTED" in ui.alert_banner_html("HIGH", "DISTRACTION", phone_detected=True)
    assert "PHONE USE DETECTED" in ui.alert_banner_html("WARNING", "DISTRACTION", phone_detected=True)   # desde WARNING
    assert ui.alert_banner_html("NORMAL", None, phone_detected=True) == ""
    assert "PHONE" not in ui.alert_banner_html("CRITICAL", "DISTRACTION")
    r = simulate(Scenario.PHONE)
    peak = max(r.frames, key=lambda f: f.risk.score)
    ev = ui.current_events(peak)
    assert "PHONE DETECTED" in ev and "LOOKING DOWN (phone?)" in ev


def test_status_html_phone_detector_row_only_when_given():
    base = ui.status_html("Connected", "Detected", 18.0, "calibrado", "Cámara en vivo")
    assert "Detector celular" not in base
    on = ui.status_html("Connected", "Detected", 18.0, "calibrado", "Cámara en vivo", "ON · score 0.42")
    assert "Detector celular" in on and "ON · score 0.42" in on
