"""Componentes visuales del dashboard. Las funciones ``*_html`` y ``timeline_figure`` son puras
(devuelven strings/figuras) para poder probarlas sin Streamlit; solo ``render_*`` tocan Streamlit.
"""
from __future__ import annotations

from typing import Dict, Iterable, List, Optional, Sequence, Tuple

from config.settings import RiskSettings
from risk.monitor import FrameResult
from risk.risk_engine import RiskState
from vision.eye_metrics import EyeLevel

STATE_COLORS: Dict[str, str] = {
    "NORMAL": "#1f9d55", "WARNING": "#d9a400", "HIGH": "#e8590c", "CRITICAL": "#d6232b",
}
CSS = """
<style>
.dm-card{border:2px solid var(--c);border-radius:12px;padding:14px 18px;margin-bottom:14px;background:color-mix(in srgb,var(--c) 10%,transparent)}
.dm-score{font-size:3.2rem;font-weight:800;line-height:1;color:var(--c)}
.dm-score small{font-size:1.1rem;font-weight:500;opacity:.7}
.dm-state{font-size:1.4rem;font-weight:700;letter-spacing:.08em;color:var(--c)}
.dm-banner{border-radius:10px;padding:12px 16px;font-weight:800;font-size:1.25rem;color:#fff;background:var(--c);text-align:center;margin:6px 0}
.dm-banner.blink{animation:dmb 1s steps(2,start) infinite}@keyframes dmb{50%{opacity:.55}}
.dm-table{width:100%;border-collapse:collapse}.dm-table td{padding:3px 6px;border-bottom:1px solid rgba(128,128,128,.25)}
.dm-table td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.dm-pill{display:inline-block;border-radius:999px;padding:2px 10px;margin:2px 4px 2px 0;font-size:.85rem;font-weight:700;color:#fff;background:#6b7280}
.dm-pill.ev{background:#d6232b}.dm-pill.ok{background:#1f9d55}
</style>
"""


def color_for(state: str) -> str:
    return STATE_COLORS.get(state, "#6b7280")


def risk_card_html(score: float, state: str, category: Optional[str] = None) -> str:
    sub = f"<div style='opacity:.75'>{category}</div>" if category else "<div style='opacity:.75'>&nbsp;</div>"
    return (f"<div class='dm-card' style='--c:{color_for(state)}'><div style='opacity:.7'>Risk Score</div>"
            f"<div class='dm-score'>{score:.0f}<small> / 100</small></div>"
            f"<div class='dm-state'>{state}</div>{sub}</div>")


def alert_banner_html(state: str, category: Optional[str], phone_detected: bool = False) -> str:
    """Alerta visual: en HIGH/CRITICAL (el texto exacto de CRITICAL sigue la especificación). Un celular
    detectado se avisa desde WARNING, porque es una señal concreta y no una estimación."""
    if phone_detected and state in ("WARNING", "HIGH", "CRITICAL"):      # algo concreto: se avisa desde WARNING
        return f"<div class='dm-banner blink' style='--c:{color_for(state)}'>📱 PHONE USE DETECTED</div>"
    if state == "CRITICAL":
        text = ("⚠️ DRIVER DISTRACTION DETECTED" if category == "DISTRACTION" else "⚠️ DROWSINESS DETECTED")
        return f"<div class='dm-banner blink' style='--c:{color_for(state)}'>{text}</div>"
    if state == "HIGH":
        text = "⚠️ High distraction risk" if category == "DISTRACTION" else "⚠️ High drowsiness risk"
        return f"<div class='dm-banner' style='--c:{color_for(state)}'>{text}</div>"
    return ""


def metrics_table_html(ear: Optional[float], perclos: Optional[float], perclos_status: str,
                       mar: Optional[float], yaw: Optional[float], pitch: Optional[float],
                       window_s: float) -> str:
    f = lambda v, fmt: "—" if v is None else format(v, fmt)
    rows = [("EAR", f(ear, ".2f")),
            (f"PERCLOS ({window_s:.0f} s)", "—" if perclos is None else f"{perclos * 100:.0f}% · {perclos_status}"),
            ("MAR", f(mar, ".2f")), ("Head Yaw", "—" if yaw is None else f"{yaw:+.0f}°"),
            ("Head Pitch", "—" if pitch is None else f"{pitch:+.0f}°")]
    body = "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in rows)
    return f"<table class='dm-table'>{body}</table>"


def current_events(res: Optional[FrameResult]) -> List[str]:
    """Eventos activos AHORA (no los históricos)."""
    if res is None:
        return []
    out = []
    if res.eye.level in (EyeLevel.PROLONGED, EyeLevel.CRITICAL):
        out.append("DROWSINESS (ojos cerrados)")
    elif res.eye.level == EyeLevel.WARNING:
        out.append("EYES CLOSING")
    if res.perclos_status in ("elevated", "critical"):
        out.append(f"PERCLOS {res.perclos_status.upper()}")
    if res.mouth.yawning:
        out.append("YAWNING")
    if res.distraction.qualified:
        out.append("HEAD DISTRACTION")
    if res.phone is not None:
        if res.phone.detected_qualified:
            out.append("PHONE DETECTED")
        if res.phone.suspected_qualified:
            out.append("LOOKING DOWN (phone?)")
    return out


def events_html(events: Sequence[str]) -> str:
    if not events:
        return "<span class='dm-pill ok'>Sin eventos activos</span>"
    return "".join(f"<span class='dm-pill ev'>{e}</span>" for e in events)


def status_html(camera: str, face: str, fps: float, calibration: str, mode: str,
                phone_detector: Optional[str] = None) -> str:
    rows = [("Modo", mode), ("Camera", camera), ("Face", face), ("FPS", f"{fps:.0f}"),
            ("Processing", "Local"), ("Calibración", calibration)]
    if phone_detector is not None:        # estado del detector de objetos (apagado / activo con score / error)
        rows.append(("Detector celular", phone_detector))
    return "<table class='dm-table'>" + "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in rows) + "</table>"


def timeline_figure(history: Iterable[Tuple[float, float, str]], risk: RiskSettings = RiskSettings(),
                    window_s: float = 120.0):
    """Timeline de riesgo con bandas por estado. ``history``: (t, score, estado)."""
    import plotly.graph_objects as go
    h = list(history)
    fig = go.Figure()
    bands = [(0, risk.warning_min, "NORMAL"), (risk.warning_min, risk.high_min, "WARNING"),
             (risk.high_min, risk.critical_min, "HIGH"), (risk.critical_min, 100, "CRITICAL")]
    for lo, hi, name in bands:
        fig.add_hrect(y0=lo, y1=hi, fillcolor=color_for(name), opacity=0.10, line_width=0)
    if h:
        t_end = h[-1][0]
        fig.add_trace(go.Scatter(x=[t - t_end for t, _, _ in h], y=[s for _, s, _ in h], mode="lines",
                                 line=dict(color="#2563eb", width=2), name="Risk",
                                 hovertemplate="%{y:.0f}<extra></extra>"))
    fig.update_layout(height=260, margin=dict(l=10, r=10, t=10, b=10), showlegend=False,
                      xaxis=dict(title="segundos (0 = ahora)", range=[-window_s, 0]),
                      yaxis=dict(title="riesgo", range=[0, 100]), uirevision="timeline")
    return fig


def blank_frame(width: int = 640, height: int = 480, lines: Sequence[str] = ()):
    """Imagen BGR oscura con texto, para el panel de video cuando no hay cámara."""
    import cv2
    import numpy as np
    img = np.full((height, width, 3), 28, dtype=np.uint8)
    for i, line in enumerate(lines):
        cv2.putText(img, line, (24, 60 + 38 * i), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (230, 230, 230), 2, cv2.LINE_AA)
    return img
