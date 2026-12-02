"""Descarga los modelos (.task / .tflite) a models/ y verifica tamaño y SHA-256.

Uso:  python scripts/download_model.py            # ambos
      python scripts/download_model.py --face-only
Solo usa la biblioteca estándar. Es el único acceso a red del proyecto y solo baja modelos;
ningún dato del usuario sale de la máquina.
"""
from __future__ import annotations

import argparse
import hashlib
import sys
import urllib.request
from pathlib import Path

BASE = "https://storage.googleapis.com/mediapipe-models/"
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
# Tamaño y SHA-256 medidos el 2026-12-01 al descargar "latest". Si Google publica otro modelo bajo
# "latest", la verificación fallará a propósito.
MODELS = {
    "face_landmarker": {
        "url": BASE + "face_landmarker/face_landmarker/float16/latest/face_landmarker.task",
        "file": "face_landmarker.task", "size": 3_758_596,
        "sha256": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"},
    "efficientdet_lite0": {
        "url": BASE + "object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite",
        "file": "efficientdet_lite0.tflite", "size": 7_254_339,
        "sha256": "4b59100025bea1235a84c1038879a6cccc9f6c49f5e41144e91e74d99e780993"},
}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch(name: str, spec: dict) -> int:
    dest = MODELS_DIR / spec["file"]
    if dest.exists() and sha256(dest) == spec["sha256"]:
        print(f"OK: {dest.name} ya existe y coincide con el hash esperado.")
        return 0
    print(f"Descargando {spec['url']}")
    try:
        urllib.request.urlretrieve(spec["url"], dest)
    except Exception as exc:  # red caída, proxy, etc.
        print(f"ERROR al descargar {name}: {exc}\nDescárgalo a mano desde la URL y colócalo en {dest}", file=sys.stderr)
        return 1
    size, digest = dest.stat().st_size, sha256(dest)
    if size != spec["size"] or digest != spec["sha256"]:
        print(f"AVISO ({name}): tamaño/hash distintos a los esperados (size={size}, sha256={digest}).\n"
              "Puede ser un modelo 'latest' más nuevo o una descarga corrupta; revisa docs/mediapipe-notas.md.",
              file=sys.stderr)
        return 2
    print(f"OK: {dest.name} ({size} bytes, sha256 verificado)")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--face-only", action="store_true", help="no descargar el detector de celular")
    args = ap.parse_args()
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    names = ["face_landmarker"] if args.face_only else list(MODELS)
    return max(fetch(n, MODELS[n]) for n in names)


if __name__ == "__main__":
    sys.exit(main())
