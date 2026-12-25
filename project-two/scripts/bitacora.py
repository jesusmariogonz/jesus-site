#!/usr/bin/env python3
"""Agrega una entrada fechada a docs/BITACORA.md, con el commit actual y el hash de las evidencias.

Uso: python3 scripts/bitacora.py "FASE C" "Qué se hizo, comandos, resultado, errores" [--evidence ruta ...]
Las evidencias (salidas de comandos, informes) se guardan tal cual en docs/evidencia/ si se pasan con --evidence.
"""
import hashlib, os, shutil, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def append_entry(phase: str, text: str, evidence=(), bitacora=None, evidence_dir=None) -> str:
    bitacora = bitacora or os.path.join(ROOT, "docs", "BITACORA.md")
    evidence_dir = evidence_dir or os.path.join(ROOT, "docs", "evidencia")
    try:
        commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True,
                                text=True, timeout=5).stdout.strip() or "n/d"
    except Exception:
        commit = "n/d"
    lines = [f"\n### {time.strftime('%Y-%m-%d %H:%M')} · {phase}", "", text.strip(), "", f"- Commit al registrar: `{commit}`"]
    for ev in evidence:
        os.makedirs(evidence_dir, exist_ok=True)
        dest = os.path.join(evidence_dir, os.path.basename(ev))
        shutil.copyfile(ev, dest)
        h = hashlib.sha256(open(dest, "rb").read()).hexdigest()
        lines.append(f"- Evidencia: `docs/evidencia/{os.path.basename(ev)}` (sha256 `{h[:16]}…`)")
    with open(bitacora, "a", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    return "\n".join(lines)


if __name__ == "__main__":
    args = sys.argv[1:]
    ev = []
    if "--evidence" in args:
        i = args.index("--evidence"); ev = args[i + 1:]; args = args[:i]
    print(append_entry(args[0], args[1], ev))
