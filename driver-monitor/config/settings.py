"""Configuración centralizada: TODOS los umbrales, ventanas, pesos y cooldowns.

Todos los valores son PUNTOS DE PARTIDA EXPERIMENTALES, no valores validados
con personas. Para cambiarlos sin tocar el código, crea una copia con
``dataclasses.replace`` (ver ``tests/`` y ``demo/simulation.py``).
Tiempos en segundos, ángulos en grados, EAR/MAR adimensionales.
"""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class EyeSettings:
    ear_closed_default: float = 0.21   # EAR por debajo del cual el ojo cuenta como cerrado (sin calibrar)
    ear_closed_ratio: float = 0.75     # con calibración: umbral = ear_abierto_baseline * ratio
    blink_max_s: float = 0.5           # cierre < esto -> probable parpadeo
    prolonged_s: float = 1.0           # cierre >= esto -> cierre prolongado (evento de somnolencia)
    critical_s: float = 2.0            # cierre >= esto -> cierre crítico
    release_s: float = 0.1             # tolerancia a un frame ruidoso "abierto" dentro de un cierre


@dataclass(frozen=True)
class MouthSettings:
    mar_open: float = 0.6              # MAR por encima del cual la boca cuenta como muy abierta
    yawn_min_s: float = 1.5            # apertura sostenida >= esto -> bostezo (hablar es más corto)
    release_s: float = 0.2


@dataclass(frozen=True)
class HeadSettings:
    yaw_threshold_deg: float = 25.0    # |yaw - baseline| por encima -> posible distracción
    pitch_threshold_deg: float = 20.0  # |pitch - baseline| por encima -> distracción / cabeza caída
    distraction_min_s: float = 2.0     # duración mínima para evento de distracción
    distraction_long_s: float = 5.0    # distracción prolongada
    release_s: float = 0.3
    # Signos para que "+" signifique derecha / arriba al mirar el video espejado.
    # Verificados con scripts/probe_camera.py (una HP HD Camera, un usuario): la matriz cruda da
    # yaw + = derecha y pitch + = ABAJO, por eso pitch_sign = -1.
    yaw_sign: float = 1.0
    pitch_sign: float = -1.0
    # Con la cabeza muy girada/baja MediaPipe pierde el rostro (26 % de frames con la cabeza abajo en la sonda).
    # Si ocurre mientras ya había desviación, se mantiene esa postura este tiempo en vez de dar por terminada la distracción.
    face_lost_hold_s: float = 2.0


@dataclass(frozen=True)
class PhoneSettings:
    """Uso del celular. TODOS los valores están SIN VERIFICAR con un celular real:
    se calibran con ``scripts/probe_camera.py --phases phone``."""
    # Señal 1 (sospecha): cabeza abajo + ojos abiertos + mirada hacia abajo, sostenido.
    # Ajustados a UNA sonda (n=1, 4 s por fase): leyendo el celular el pitch fue -15,8° (mediana) contra -6,6° mirando
    # el escritorio, y la mirada (blendshape) casi no discriminó (0,15 contra 0,11). La señal fuerte es la cabeza.
    head_down_pitch_deg: float = 12.0   # pitch relativo <= -12° (con pitch_sign, - = abajo)
    gaze_down_min: float = 0.12         # promedio de eyeLookDownLeft/Right (0..1); solo descarta "mirando arriba/al frente"
    suspected_min_s: float = 2.0
    suspected_release_s: float = 0.4
    # Señal 2 (objeto): detector "cell phone" (EfficientDet-Lite0 de MediaPipe, local).
    # DESACTIVADO por defecto hasta probarlo en el dashboard en vivo. La 1.ª sonda dio "celular" en el 94 % de una fase
    # "sin celular" (causa sin confirmar: ¿había uno a la vista?); la 2.ª, con la escena despejada, dio 0 % de falsos positivos.
    detector_enabled: bool = False
    detect_every_n_frames: int = 3      # solo la sonda síncrona; la app usa AsyncPhoneDetector
    # Segunda sonda: en las 2 fases sin celular a la vista (y en la del celular quieto en la mesa, sin confirmar que estuviera en cuadro) NO hubo ninguna detección >= 0,2; con el celular en la mano el mínimo fue 0,31.
    phone_min_score: float = 0.30
    detected_min_s: float = 1.0
    detected_release_s: float = 0.8


@dataclass(frozen=True)
class PerclosSettings:
    window_s: float = 60.0             # ventana temporal de PERCLOS
    elevated: float = 0.15             # fracción >= esto -> "elevated"
    critical: float = 0.30             # fracción >= esto -> "critical"
    min_coverage_s: float = 10.0       # tiempo observado mínimo para que PERCLOS cuente en el riesgo
    max_gap_s: float = 1.0             # hueco entre muestras mayor a esto = sin datos (rostro perdido)


@dataclass(frozen=True)
class RiskWeights:
    """Puntos que aporta cada señal al score crudo (se suman y se recorta a 100)."""
    closure_warning: float = 10.0
    closure_prolonged: float = 35.0
    closure_critical: float = 50.0     # reemplaza (no suma a) los de arriba
    perclos_elevated: float = 15.0
    perclos_critical: float = 25.0     # reemplaza (no suma a) el de arriba
    yawning: float = 10.0
    head_yaw: float = 20.0
    head_pitch: float = 10.0
    distraction_prolonged: float = 20.0
    distraction_long: float = 25.0     # se suma a distraction_prolonged
    phone_suspected: float = 15.0      # mirada sostenida hacia abajo con ojos abiertos
    phone_detected: float = 35.0       # celular visible y sostenido (se suma a lo anterior)


@dataclass(frozen=True)
class RiskSettings:
    weights: RiskWeights = field(default_factory=RiskWeights)
    warning_min: float = 30.0          # NORMAL 0-29
    high_min: float = 60.0             # WARNING 30-59
    critical_min: float = 80.0         # HIGH 60-79, CRITICAL 80-100
    tau_up_s: float = 1.0              # constante de tiempo del suavizado al subir
    tau_down_s: float = 3.0            # ... al bajar (más lento: el riesgo no cae por un frame bueno)


@dataclass(frozen=True)
class AlertSettings:
    alarm_cooldown_seconds: float = 5.0
    alarm_min_state: str = "CRITICAL"  # estado a partir del cual suena la alarma


@dataclass(frozen=True)
class StorageSettings:
    db_path: str = "driver_monitor.db"
    save_critical_snapshots: bool = False   # privacidad: desactivado por defecto
    snapshots_dir: str = "snapshots"


@dataclass(frozen=True)
class CameraSettings:
    index: int = 0
    width: int = 640
    height: int = 480
    warmup_frames: int = 5             # frames que se descartan al abrir (auto-exposición)


@dataclass(frozen=True)
class UiSettings:
    calibration_seconds: float = 5.0
    calibration_min_samples: int = 20  # muestras con rostro mínimas para aceptar la calibración
    timeline_window_s: float = 120.0   # segundos visibles en el timeline de riesgo
    history_rows: int = 50             # filas del historial SQLite en el dashboard
    demo_fps: float = 15.0


@dataclass(frozen=True)
class Settings:
    eye: EyeSettings = field(default_factory=EyeSettings)
    mouth: MouthSettings = field(default_factory=MouthSettings)
    head: HeadSettings = field(default_factory=HeadSettings)
    perclos: PerclosSettings = field(default_factory=PerclosSettings)
    phone: PhoneSettings = field(default_factory=PhoneSettings)
    risk: RiskSettings = field(default_factory=RiskSettings)
    alerts: AlertSettings = field(default_factory=AlertSettings)
    storage: StorageSettings = field(default_factory=StorageSettings)
    camera: CameraSettings = field(default_factory=CameraSettings)
    ui: UiSettings = field(default_factory=UiSettings)


DEFAULT_SETTINGS = Settings()
