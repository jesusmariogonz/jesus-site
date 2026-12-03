"""RoadSense AI (antes AI Driver Monitoring) — dashboard Streamlit.  Ejecutar:  streamlit run app.py

Todo corre localmente. La cámara solo se enciende al pulsar START; no se guarda video.
"""
from __future__ import annotations

import dataclasses
import os
import time
from pathlib import Path

import pandas as pd
import streamlit as st

from alerts.players import make_player
from camera.camera import Camera, CameraError
from config.settings import DEFAULT_SETTINGS
from dashboard import components as ui
from dashboard.session import MonitorSession
from demo.signals import Scenario, generate_signals
from risk.monitor import FrameMetrics
from storage.database import EventDatabase
from vision.face_landmarks import FaceAnalyzer, ModelNotFoundError, draw_overlay, draw_phone_box
from vision.phone_detector import AsyncPhoneDetector, PhoneModelNotFoundError

ROOT = Path(__file__).resolve().parent
S = dataclasses.replace(DEFAULT_SETTINGS, storage=dataclasses.replace(
    DEFAULT_SETTINGS.storage, db_path=os.environ.get("DRIVER_MONITOR_DB") or str(ROOT / DEFAULT_SETTINGS.storage.db_path),
    snapshots_dir=str(ROOT / DEFAULT_SETTINGS.storage.snapshots_dir)))
MODE_CAMERA, MODE_DEMO = "Cámara en vivo", "Demo (sin cámara)"

st.set_page_config(page_title="RoadSense AI", page_icon="🚗", layout="wide")
st.markdown(ui.CSS, unsafe_allow_html=True)


@st.cache_resource
def get_db() -> EventDatabase:
    return EventDatabase(S.storage.db_path, check_same_thread=False)


@st.cache_resource
def get_player():
    return make_player()


ss = st.session_state
for key, default in {"running": False, "session": None, "camera": None, "analyzer": None, "error": None,
                      "t0": 0.0, "demo_iter": None, "frame_failures": 0, "detector": None, "last_phone": None,
                      "notice": None}.items():
    ss.setdefault(key, default)


# ------------------------------------------------------------------ callbacks
def release_resources() -> None:
    if ss.camera is not None:
        ss.camera.release()
    if ss.analyzer is not None:
        ss.analyzer.close()
    if ss.detector is not None:
        ss.detector.close()
    ss.camera = ss.analyzer = ss.demo_iter = ss.detector = ss.last_phone = None


def on_start() -> None:
    ss.error = ss.notice = None
    player, _ = get_player()
    session = MonitorSession(S, get_db(), player, sound_enabled=ss.get("sound_on", True),
                             save_snapshots=ss.get("snapshots_on", False))
    try:
        if ss.mode == MODE_CAMERA:
            ss.analyzer = FaceAnalyzer(head=S.head)
            ss.camera = Camera(dataclasses.replace(S.camera, index=int(ss.cam_index)))
            ss.camera.open()
            if ss.get("phone_on", True):
                try:
                    ss.detector = AsyncPhoneDetector()
                except PhoneModelNotFoundError as exc:      # no es fatal: se sigue sin detector de objetos
                    ss.notice = f"Detector de celular desactivado: {exc}"
        else:
            ss.demo_iter = iter(generate_signals(Scenario(ss.scenario), 60.0, S.ui.demo_fps, seed=int(time.time()) % 1000))
    except (CameraError, ModelNotFoundError) as exc:
        ss.error = str(exc)
        release_resources()
        return
    except Exception as exc:   # p. ej. fallo al cargar librerías nativas de MediaPipe
        ss.error = f"No se pudo iniciar: {exc}"
        release_resources()
        return
    ss.session, ss.t0, ss.frame_failures, ss.running = session, time.monotonic(), 0, True


def on_stop() -> None:
    ss.running = False
    if ss.session is not None:
        ss.session.stop()
    release_resources()


def on_calibrate() -> None:
    if not ss.running or ss.mode != MODE_CAMERA:
        ss.error = "Para calibrar, primero pulsa START CAMERA (modo cámara en vivo)."
        return
    ss.error = None
    ss.session.start_calibration(time.monotonic() - ss.t0)


def on_reset() -> None:
    if ss.session is not None:
        ss.session.reset()
    ss.error = None


# ------------------------------------------------------------------ sidebar
with st.sidebar:
    st.header("Controles")
    st.radio("Modo", [MODE_CAMERA, MODE_DEMO], key="mode", disabled=ss.running)
    if ss.mode == MODE_CAMERA:
        st.number_input("Índice de cámara", 0, 9, 0, key="cam_index", disabled=ss.running,
                        help="0 = primera cámara. Si no abre, prueba 1 o 2.")
    else:
        st.selectbox("Escenario sintético", [s.value for s in Scenario], index=3, key="scenario",
                     disabled=ss.running)
    st.checkbox("Alarma sonora", value=True, key="sound_on")
    st.checkbox("Detectar celular (modelo de objetos)", value=S.phone.detector_enabled, key="phone_on",
                disabled=ss.running, help="Detector local EfficientDet-Lite0. Ve un celular solo si aparece en cuadro; "
                "además se vigila la mirada sostenida hacia abajo.")
    _, player_desc = get_player()
    st.caption(f"Reproductor: {player_desc}")
    if st.button("Probar sonido"):
        get_player()[0].play()
    st.checkbox("Guardar captura en evento crítico", value=False, key="snapshots_on", disabled=ss.running,
                help="Desactivado por defecto por privacidad. Guarda una imagen JPG local en snapshots/.")
    st.caption("🔒 Procesamiento 100 % local. No se guarda video; SQLite solo guarda eventos y métricas.")
    with st.expander("Historial SQLite"):
        confirm = st.checkbox("Confirmo borrar el historial", key="confirm_clear")
        if st.button("Borrar historial", disabled=not confirm):
            get_db().clear()
            st.rerun()

# ------------------------------------------------------------------ layout
st.title("RoadSense AI")
st.caption("Detección de somnolencia al volante en tiempo real, directamente en el dispositivo.")
st.caption("Prototipo de investigación/demostración — no es un sistema certificado de seguridad automotriz.")
b1, b2, b3, b4 = st.columns(4)
start_label = "START CAMERA" if ss.mode == MODE_CAMERA else "START DEMO"
b1.button(start_label, on_click=on_start, disabled=ss.running, type="primary", width="stretch")
b2.button("STOP CAMERA" if ss.mode == MODE_CAMERA else "STOP DEMO", on_click=on_stop,
          disabled=not ss.running, width="stretch")
b3.button("CALIBRATE", on_click=on_calibrate, disabled=not (ss.running and ss.mode == MODE_CAMERA),
          width="stretch")
b4.button("RESET SESSION", on_click=on_reset, width="stretch")
if ss.error:
    st.error(ss.error)
if ss.notice:
    st.warning(ss.notice)

col_video, col_info = st.columns([3, 2])
with col_video:
    video_ph = st.empty()
    cal_ph = st.empty()
with col_info:
    banner_ph = st.empty()
    risk_ph = st.empty()
    st.markdown("**Metrics**")
    metrics_ph = st.empty()
    st.markdown("**Current Events**")
    events_ph = st.empty()
    st.markdown("**System Status**")
    status_ph = st.empty()
st.markdown("**Risk Timeline**")
timeline_ph = st.empty()
st.markdown("**Historial de eventos (SQLite)**")
history_ph = st.empty()


def render_history() -> None:
    rows = get_db().recent_events(S.ui.history_rows)
    if not rows:
        history_ph.info("Aún no hay eventos guardados.")
        return
    df = pd.DataFrame(rows).drop(columns=["snapshot_path"] if all(r["snapshot_path"] is None for r in rows) else [])
    history_ph.dataframe(df.round(2), width="stretch", hide_index=True)


_cache: dict = {}


def put(ph, key: str, html: str) -> None:
    """Actualiza un placeholder solo si su contenido cambió (menos tráfico al navegador)."""
    if _cache.get(key) != html:
        _cache[key] = html
        ph.markdown(html, unsafe_allow_html=True)


def render_state(session, res, camera_label: str, face_label: str, fps: float, mode_label: str,
                 phone_label=None) -> None:
    cal = "calibrado" if session.monitor.baseline.ear_open else "sin calibrar (valores por defecto)"
    if res is None:
        put(status_ph, "status", ui.status_html(camera_label, face_label, fps, "calibrando…", mode_label, phone_label))
        return
    state, cat = res.risk.state.value, res.risk.category
    put(banner_ph, "banner", ui.alert_banner_html(state, cat, "phone_detected" in res.risk.contributions))
    put(risk_ph, "risk", ui.risk_card_html(res.risk.score, state, cat))
    m = res.metrics
    face = m.face_detected
    put(metrics_ph, "metrics", ui.metrics_table_html(
        m.ear if face else None, res.perclos, res.perclos_status, m.mar if face else None,
        m.yaw if face else None, m.pitch if face else None, S.perclos.window_s))
    put(events_ph, "events", ui.events_html(ui.current_events(res)))
    put(status_ph, "status", ui.status_html(camera_label, face_label, fps, cal, mode_label, phone_label))


def run_loop() -> None:
    session: MonitorSession = ss.session
    is_cam = ss.mode == MODE_CAMERA
    n, last_chart, last_hist = 0, 0.0, 0.0
    frame_period = 1.0 / S.ui.demo_fps
    render_history()
    while ss.running:
        t_loop = time.monotonic()
        t = t_loop - ss.t0
        frame = None
        if is_cam:
            frame = ss.camera.read()
            if frame is None:
                ss.frame_failures += 1
                if ss.frame_failures > 30:
                    ss.error = "Se perdió la conexión con la cámara."
                    on_stop()
                    st.rerun()
                time.sleep(0.02)
                continue
            ss.frame_failures = 0
            obs = ss.analyzer.analyze(frame, int(t * 1000))
            face = obs is not None
            if ss.detector is not None:
                ss.detector.submit(frame, int(t * 1000))                      # hilo aparte; descarta si está ocupado
                ss.last_phone = ss.detector.latest(int(t * 1000))
            phone_score = ss.last_phone.score if ss.last_phone else 0.0
            metrics = (FrameMetrics(t, obs.ear, obs.mar, obs.pose.yaw, obs.pose.pitch, obs.pose.roll, True,
                                    obs.gaze_down, phone_score)
                       if face else FrameMetrics(t, 0.0, 0.0, 0.0, 0.0, 0.0, False, 0.0, phone_score))
        else:
            m = next(ss.demo_iter, None)
            if m is None:
                on_stop()
                st.rerun()
            face, obs = True, None
            metrics = m
        upd = session.process(metrics, frame)
        res = upd.result
        # video
        if is_cam:
            color = ui.color_for(res.risk.state.value) if res else "#1f9d55"
            bgr = tuple(int(color[i:i + 2], 16) for i in (5, 3, 1))
            shown = draw_phone_box(draw_overlay(frame, obs, bgr), ss.last_phone)
        else:
            shown = ui.blank_frame(lines=("DEMO MODE - señales sintéticas", f"Escenario: {ss.scenario}",
                                          f"t = {metrics.t:5.1f} s", "(sin cámara, sin video)"))
        video_ph.image(shown[:, :, ::-1], channels="RGB", output_format="JPEG", width="stretch")
        # paneles
        if upd.calibration.active:
            cal_ph.progress(upd.calibration.progress, text=upd.calibration.message)
        elif session.last_calibration_message:
            (cal_ph.success if session.last_calibration_ok else cal_ph.warning)(session.last_calibration_message)
        if not is_cam:
            phone_label = None
        elif ss.detector is None:
            phone_label = "OFF (marca la casilla ANTES de START)"
        elif ss.detector.error:
            phone_label = f"ERROR: {ss.detector.error}"
        else:
            phone_label = f"ON · score {ss.last_phone.score:.2f}" if ss.last_phone else "ON · sin celular a la vista"
        render_state(session, res, "Connected" if is_cam else "Demo (sin cámara)",
                     "Detected" if face else "Not detected", upd.fps,
                     "Cámara en vivo" if is_cam else f"Demo · {ss.scenario}", phone_label)
        now = time.monotonic()
        if now - last_chart > 1.0:
            timeline_ph.plotly_chart(ui.timeline_figure(session.history, S.risk, S.ui.timeline_window_s),
                                     width="stretch", key=f"tl{n}")
            last_chart = now
        if now - last_hist > 5.0:
            render_history()
            last_hist = now
        n += 1
        if not is_cam:                       # el demo imita el ritmo de una cámara
            time.sleep(max(frame_period - (time.monotonic() - t_loop), 0))


def render_idle() -> None:
    video_ph.image(ui.blank_frame(lines=("Cámara apagada", "Pulsa START CAMERA para comenzar",
                                         "(o elige Demo en el panel lateral)"))[:, :, ::-1],
                   channels="RGB", width="stretch")
    risk_ph.markdown(ui.risk_card_html(0, "NORMAL"), unsafe_allow_html=True)
    metrics_ph.markdown(ui.metrics_table_html(None, None, "—", None, None, None, S.perclos.window_s),
                        unsafe_allow_html=True)
    events_ph.markdown(ui.events_html([]), unsafe_allow_html=True)
    status_ph.markdown(ui.status_html("Disconnected", "—", 0.0, "—", "Detenido"), unsafe_allow_html=True)
    hist = ss.session.history if ss.session else []
    timeline_ph.plotly_chart(ui.timeline_figure(hist, S.risk, S.ui.timeline_window_s), width="stretch")
    render_history()


if ss.running:
    run_loop()
else:
    render_idle()
