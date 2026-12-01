"""Descarga el modelo Face Landmarker (.task) a models/ y verifica tamaño y SHA-256.

Uso:  python scripts/download_model.py
Solo usa la biblioteca estándar. Es el único acceso a red del proyecto y solo
baja el modelo; ningún dato del usuario sale de la máquina.
"""
from __future__ import annotations

import hashlib
import sys
import urllib.request
from pathlib import Path

URL = ("https://storage.googleapis.com/mediapipe-models/face_landmarker/"
       "face_landmarker/float16/latest/face_landmarker.task")
# Medidos el 2026-12-01 al descargar "latest" desde el entorno de desarrollo.
# Si Google publica un modelo nuevo bajo "latest", la verificación fallará a propósito.
EXPECTED_SIZE = 3_758_596
EXPECTED_SHA256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"
DEST = Path(__file__).resolve().parent.parent / "models" / "face_landmarker.task"


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    DEST.parent.mkdir(parents=True, exist_ok=True)
    if DEST.exists() and sha256(DEST) == EXPECTED_SHA256:
        print(f"OK: {DEST} ya existe y coincide con el hash esperado.")
        return 0
    print(f"Descargando {URL}")
    try:
        urllib.request.urlretrieve(URL, DEST)
    except Exception as exc:  # red caída, proxy, etc.
        print(f"ERROR al descargar: {exc}\nDescárgalo a mano desde la URL y colócalo en {DEST}", file=sys.stderr)
        return 1
    size, digest = DEST.stat().st_size, sha256(DEST)
    if size != EXPECTED_SIZE or digest != EXPECTED_SHA256:
        print(f"AVISO: tamaño/hash distintos a los esperados (size={size}, sha256={digest}).\n"
              "Puede ser un modelo 'latest' más nuevo o una descarga corrupta; revisa docs/mediapipe-notas.md.",
              file=sys.stderr)
        return 2
    print(f"OK: {DEST} ({size} bytes, sha256 verificado)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
