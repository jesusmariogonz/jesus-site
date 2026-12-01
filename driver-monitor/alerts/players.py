"""Reproductores de sonido reales (sin pygame): comandos del sistema o winsound.

Linux: pw-play / paplay / aplay · macOS: afplay · Windows: winsound (biblioteca estándar).
Solo Linux (PipeWire, Fedora) está verificado; macOS y Windows no se han probado.
"""
from __future__ import annotations

import math
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
from typing import Callable, List, Optional, Sequence

from alerts.sound_alert import NullPlayer, SoundPlayer

LINUX_COMMANDS = ("pw-play", "paplay", "aplay")


def make_alarm_wav(path: Path, rate: int = 22050) -> Path:
    """Alarma de 3 pitidos alternando 880/660 Hz (generada, sin archivos binarios en el repo)."""
    frames = []
    for freq in (880, 660, 880):
        n = int(rate * 0.18)
        for i in range(n):
            env = min(1.0, i / 200, (n - i) / 200)                    # evita clics
            frames.append(int(0.6 * 32767 * env * math.sin(2 * math.pi * freq * i / rate)))
        frames.extend([0] * int(rate * 0.06))
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(struct.pack(f"<{len(frames)}h", *frames))
    return path


class CommandPlayer:
    """Lanza un comando externo sin bloquear el bucle de video."""

    def __init__(self, argv: Sequence[str], runner: Callable[..., object] = subprocess.Popen) -> None:
        self.argv = list(argv)
        self._runner = runner
        self.last_error: Optional[str] = None

    def play(self) -> None:
        try:
            self._runner(self.argv, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError as exc:              # nunca debe tumbar el monitoreo
            self.last_error = str(exc)


class WinsoundPlayer:
    def __init__(self, wav: Path) -> None:
        self.wav = str(wav)
        self.last_error: Optional[str] = None

    def play(self) -> None:
        try:
            import winsound
            winsound.PlaySound(self.wav, winsound.SND_FILENAME | winsound.SND_ASYNC)
        except Exception as exc:            # pragma: no cover - solo Windows
            self.last_error = str(exc)


def make_player(wav_path: Optional[Path] = None, platform: str = sys.platform,
                which: Callable[[str], Optional[str]] = shutil.which) -> tuple:
    """(reproductor, descripción). Si no hay forma de sonar devuelve NullPlayer."""
    wav = make_alarm_wav(wav_path or Path(tempfile.gettempdir()) / "driver_monitor_alarm.wav")
    if platform.startswith("linux"):
        for cmd in LINUX_COMMANDS:
            if which(cmd):
                return CommandPlayer([cmd, str(wav)]), f"{cmd}"
    elif platform == "darwin" and which("afplay"):
        return CommandPlayer(["afplay", str(wav)]), "afplay"
    elif platform == "win32":
        return WinsoundPlayer(wav), "winsound"
    return NullPlayer(), "sin sonido (no se encontró reproductor)"
