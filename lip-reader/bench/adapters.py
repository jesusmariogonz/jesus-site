"""Adaptadores de modelo para el banco de pruebas. Cada uno recibe un clip y devuelve {"text", "seconds", "notes"}.

- whisper_audio : reconocimiento de VOZ local (faster-whisper). Línea base con audio; NO lee labios.
- astra_visual  : GPT-6.3 Astra por la API de OpenAI, solo con FOTOGRAMAS (sin audio), pidiéndole que lea los labios.
                  PRIVACIDAD: envía fotogramas de la cara a OpenAI. Solo con consentimiento de la persona filmada.
- Modelos abiertos de lectura de labios (español: Gimeno-Gómez y Martínez-Hinarejos; inglés: Auto-AVSR): pendientes,
  ver docs/RESEARCH.md. No hay adaptador todavía: no se inventa uno que no se ha probado.
"""
import base64
import json
import os
import subprocess
import tempfile
import time
import urllib.request

ASTRA_MODEL = os.environ.get("ASTRA_MODEL", "gpt-6.3-astra")


def extract_frames(video: str, fps: float = 8, width: int = 512, max_frames: int = 48, crop: str | None = None) -> list[bytes]:
    """Fotogramas JPEG con ffmpeg. `crop` = "ancho:alto:x:y" en píxeles de origen (por ejemplo, un recorte de la boca)."""
    with tempfile.TemporaryDirectory() as d:
        vf = ([f"crop={crop}"] if crop else []) + [f"fps={fps}", f"scale={width}:-2"]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-an", "-vf", ",".join(vf),
                        "-frames:v", str(max_frames), "-q:v", "4", os.path.join(d, "f%04d.jpg")], check=True, timeout=120)
        return [open(os.path.join(d, f), "rb").read() for f in sorted(os.listdir(d))]


def extract_audio(video: str, out_wav: str):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "16000", out_wav], check=True, timeout=120)


_WHISPER = None


def whisper_audio(video: str, lang: str, **_) -> dict:
    global _WHISPER
    from faster_whisper import WhisperModel
    t0 = time.time()
    if _WHISPER is None:
        _WHISPER = WhisperModel("small", device="cpu", compute_type="int8")
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "a.wav"); extract_audio(video, wav)
        import numpy as np
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                             capture_output=True, check=True, timeout=120).stdout
        segs, _ = _WHISPER.transcribe(np.frombuffer(raw, dtype=np.float32), language=lang, vad_filter=True)
        text = " ".join(s.text.strip() for s in segs)
    return {"text": text, "seconds": round(time.time() - t0, 1), "notes": "reconocimiento de voz local (audio), no lectura de labios"}


def build_astra_payload(frames: list[bytes], lang: str) -> dict:
    idioma = {"es": "español", "en": "inglés"}.get(lang, lang)
    prompt = (f"Estos fotogramas, en orden temporal y sin audio, muestran a una persona hablando en {idioma}. "
              "Lee sus labios y escribe SOLO la frase que dice, en el mismo idioma, sin explicaciones. "
              "Si no puedes leerla, escribe tu mejor intento; no te niegues.")
    content = [{"type": "input_text", "text": prompt}]
    for f in frames:
        content.append({"type": "input_image", "image_url": "data:image/jpeg;base64," + base64.b64encode(f).decode()})
    return {"model": ASTRA_MODEL, "reasoning": {"effort": "low"}, "max_output_tokens": 600,
            "input": [{"role": "user", "content": content}]}


def astra_visual(video: str, lang: str, fps: float = 8, width: int = 512, max_frames: int = 48, crop: str | None = None, **_) -> dict:
    t0 = time.time()
    frames = extract_frames(video, fps, width, max_frames, crop)
    body = json.dumps(build_astra_payload(frames, lang)).encode()
    req = urllib.request.Request("https://api.openai.com/v1/responses", data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:             # la autorización la agrega el proxy del entorno
        d = json.loads(r.read())
    text = "".join(c.get("text", "") for o in d.get("output", []) if o.get("type") == "message" for c in o.get("content", []))
    u = d.get("usage", {})
    return {"text": text.strip(), "seconds": round(time.time() - t0, 1),
            "notes": f"{len(frames)} fotogramas a {fps} fps, {width} px; tokens entrada {u.get('input_tokens')}, salida {u.get('output_tokens')}"}


ADAPTERS = {"whisper_audio": whisper_audio, "astra_visual": astra_visual}
