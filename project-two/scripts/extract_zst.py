#!/usr/bin/env python3
"""Descarga (o lee) un .tar.zst y lo extrae en una carpeta, SIN necesitar el programa `zstd` ni permisos de administrador.

Uso:  python3 scripts/extract_zst.py <URL o archivo .tar.zst> <carpeta_destino>
Necesita la biblioteca `zstandard` (pip install zstandard). Extrae en modo seguro (`filter="data"`):
rechaza rutas absolutas y salidas de la carpeta, y quita permisos especiales (setuid/setgid).
"""
import os
import sys
import tarfile
import urllib.request

import zstandard


def extract(source: str, dest: str) -> int:
    os.makedirs(dest, exist_ok=True)
    opener = urllib.request.urlopen(source) if source.startswith(("http://", "https://")) else open(source, "rb")
    n = 0
    with opener as raw:
        reader = zstandard.ZstdDecompressor().stream_reader(raw)
        with tarfile.open(fileobj=reader, mode="r|") as tar:
            for member in tar:
                tar.extract(member, dest, filter="data")
                n += 1
    return n


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__); sys.exit(1)
    print(f"{extract(sys.argv[1], os.path.expanduser(sys.argv[2]))} entradas extraídas en {sys.argv[2]}")
