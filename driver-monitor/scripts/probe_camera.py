"""Sonda de consola con cámara REAL: imprime EAR/MAR/yaw/pitch/roll por fases guiadas.

Sirve para (1) ver si MediaPipe da valores razonables con TU cara, (2) verificar el
SIGNO de yaw/pitch y (3) afinar umbrales. No abre ventanas, no guarda imágenes ni video.

Uso:  python scripts/probe_camera.py [--camera 0] [--phase-seconds 4]
"""
from __future__ import annotations

import argparse
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from camera.camera import Camera, CameraError          # noqa: E402
from config.settings import CameraSettings              # noqa: E402
from vision.face_landmarks import FaceAnalyzer, ModelNotFoundError   # noqa: E402
from vision.phone_detector import PhoneDetector, PhoneModelNotFoundError   # noqa: E402

PHASES = [
    ("FRENTE", "Mira a la cámara con cara neutra"),
    ("OJOS_CERRADOS", "Cierra los ojos y mantenlos cerrados"),
    ("BOSTEZO", "Abre la boca como en un bostezo y mantenla abierta"),
    ("GIRO_DERECHA", "Gira la cabeza hacia TU DERECHA (mirando a un lado)"),
    ("GIRO_IZQUIERDA", "Gira la cabeza hacia TU IZQUIERDA"),
    ("CABEZA_ARRIBA", "Inclina la cabeza hacia ARRIBA (mira al techo)"),
    ("CABEZA_ABAJO", "Inclina la cabeza hacia ABAJO (como cabeceando)"),
]
PHONE_PHASES = [
    ("MIRAR_CELULAR_ABAJO", "Mira tu CELULAR en las manos/regazo como si leyeras (cabeza y ojos abajo, ojos ABIERTOS; celular fuera de cuadro)"),
    ("CELULAR_EN_MANO_EN_CUADRO", "Sostén el CELULAR en la mano frente a ti, visible para la cámara, y mira la pantalla"),
    ("CELULAR_CERCA_CARA", "Sostén el CELULAR a la altura de la cara/oreja (como en una llamada)"),
    ("CELULAR_QUIETO_EN_MESA", "Deja el CELULAR QUIETO sobre la mesa DENTRO del cuadro de la cámara, sin tocarlo, y mira al frente"),
    ("SIN_CELULAR_EN_VISTA", "RETIRA el celular por completo de la vista de la cámara (guárdalo) y mira abajo a tu teclado/escritorio"),
]


def summarize(vals):
    if not vals:
        return "  sin datos"
    return f"min {min(vals):7.2f}  mediana {statistics.median(vals):7.2f}  max {max(vals):7.2f}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--camera", type=int, default=0)
    ap.add_argument("--phase-seconds", type=float, default=4.0)
    ap.add_argument("--debug-frames", metavar="DIR", default=None,
                    help="OPCIONAL: guarda UN frame anotado por fase en DIR (contiene tu imagen; queda solo en tu disco)")
    ap.add_argument("--phases", choices=("all", "face", "phone"), default="all",
                    help="face = las 7 fases originales; phone = solo las de celular")
    args = ap.parse_args()
    phases = {"all": PHASES + PHONE_PHASES, "face": PHASES, "phone": PHONE_PHASES}[args.phases]
    detector = None
    if args.phases != "face":
        try:
            detector = PhoneDetector()
        except PhoneModelNotFoundError as exc:
            print(f"AVISO: {exc}\nSe continúa sin detector de celular (solo mirada).\n")
    try:
        analyzer = FaceAnalyzer()
        cam = Camera(CameraSettings(index=args.camera))
        cam.open()
    except (ModelNotFoundError, CameraError) as exc:
        print(f"ERROR: {exc}")
        return 1
    print("La cámara se enciende SOLO durante esta prueba. Nada se guarda ni se envía.\n")
    t0 = time.monotonic()
    report = {}
    try:
        for name, instruction in phases:
            print(f"--> {instruction}   (empieza en 3 s)")
            end_wait = time.monotonic() + 3
            while time.monotonic() < end_wait:           # cuenta regresiva leyendo frames para no congelar la cámara
                f = cam.read()
                if f is not None:
                    analyzer.analyze(f, int((time.monotonic() - t0) * 1000))
            rows, frames, no_face, phone_scores, boxes = [], 0, 0, [], []
            shot_done, mid = False, time.monotonic() + args.phase_seconds / 2
            end = time.monotonic() + args.phase_seconds
            start = time.monotonic()
            while time.monotonic() < end:
                f = cam.read()
                if f is None:
                    continue
                frames += 1
                ts = int((time.monotonic() - t0) * 1000)
                obs = analyzer.analyze(f, ts)
                if detector is not None and frames % 3 == 0:
                    det = detector.detect(f, ts)
                    phone_scores.append(det.score if det else 0.0)
                    if det is not None:
                        boxes.append((det.score, det.box, f.shape[1], f.shape[0]))
                    if args.debug_frames and not shot_done and time.monotonic() >= mid:
                        import cv2
                        from vision.face_landmarks import draw_overlay, draw_phone_box
                        Path(args.debug_frames).mkdir(parents=True, exist_ok=True)
                        cv2.imwrite(str(Path(args.debug_frames) / f"{name}.jpg"), draw_phone_box(draw_overlay(f, obs), det))
                        shot_done = True
                if obs is None:
                    no_face += 1
                else:
                    rows.append(obs)
            fps = frames / max(time.monotonic() - start, 1e-6)
            report[name] = (rows, frames, no_face, fps, phone_scores, boxes)
            print(f"    listo: {frames} frames, {no_face} sin rostro, {fps:.1f} FPS\n")
    except KeyboardInterrupt:
        print("\nInterrumpido.")
    finally:
        cam.release()
        analyzer.close()
        if detector is not None:
            detector.close()

    print("=" * 70)
    print("RESULTADOS (copia y pega esto de vuelta)")
    print("=" * 70)
    for name, (rows, frames, no_face, fps, phone_scores, boxes) in report.items():
        print(f"\n[{name}]  frames={frames} sin_rostro={no_face} fps={fps:.1f}")
        print("  EAR   ", summarize([r.ear for r in rows]))
        print("  MAR   ", summarize([r.mar for r in rows]))
        print("  yaw   ", summarize([r.pose.yaw for r in rows]))
        print("  pitch ", summarize([r.pose.pitch for r in rows]))
        print("  roll  ", summarize([r.pose.roll for r in rows]))
        print("  gazeDn", summarize([r.gaze_down for r in rows]))
        if phone_scores:
            hit = sum(1 for v in phone_scores if v >= 0.35) / len(phone_scores)
            print("  phone ", summarize(phone_scores), f"  (corridas con score>=0.35: {hit:.0%})")
            if boxes:
                cx = [(b[0] + b[2] / 2) / w for _, b, w, h in boxes]      # centro x como fracción del ancho
                cy = [(b[1] + b[3] / 2) / h for _, b, w, h in boxes]
                sz = [b[3] / h for _, b, w, h in boxes]                    # alto del recuadro / alto del frame
                jit = (statistics.pstdev([(b[0] + b[2] / 2) for _, b, w, h in boxes]) ** 2 +
                       statistics.pstdev([(b[1] + b[3] / 2) for _, b, w, h in boxes]) ** 2) ** 0.5
                print(f"  caja   centro=({statistics.median(cx):.2f},{statistics.median(cy):.2f}) "
                      f"alto={statistics.median(sz):.2f} jitter={jit:.1f}px  (n={len(boxes)})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
