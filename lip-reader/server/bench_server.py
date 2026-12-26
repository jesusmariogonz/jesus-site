#!/usr/bin/env python3
"""Servidor del banco de pruebas (solo biblioteca estándar). Sirve la app web y recibe/evalúa clips.

  python3 server/bench_server.py                      # solo en 127.0.0.1:8765
  BENCH_TOKEN=secreto python3 server/bench_server.py --host 0.0.0.0   # exponerlo EXIGE un token

El adaptador astra_visual envía fotogramas a la API de OpenAI (de pago): por eso, fuera de localhost hay token obligatorio,
y la app pide el consentimiento de la persona filmada antes de evaluar.
"""
import argparse, json, os, re, sys, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from bench.adapters import ADAPTERS  # noqa: E402
from bench.evaluate import evaluate_clip  # noqa: E402

MAX_BODY = 60 * 1024 * 1024
EXT = {"video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov"}
STATIC = {"/": "index.html", "/app.js": "app.js", "/sw.js": "sw.js", "/manifest.webmanifest": "manifest.webmanifest", "/icon.png": "icon.png"}
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".png": "image/png"}


def make_handler(clips_dir, adapters=None, token=None):
    adapters = adapters or ADAPTERS
    sentences = json.load(open(os.path.join(ROOT, "bench", "sentences.json"), encoding="utf-8"))
    os.makedirs(clips_dir, exist_ok=True)

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a): pass

        def _send(self, code, body, ctype="application/json"):
            if not isinstance(body, bytes):
                body = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store"); self.end_headers(); self.wfile.write(body)

        def _authorized(self):
            return not token or self.headers.get("X-Token") == token

        def do_GET(self):
            u = urlparse(self.path)
            if u.path == "/api/sentences":
                return self._send(200, sentences)
            if u.path == "/api/adapters":
                return self._send(200, {"adapters": list(adapters)})
            if u.path in STATIC:
                f = os.path.join(ROOT, "web", STATIC[u.path])
                if os.path.exists(f):
                    return self._send(200, open(f, "rb").read(), MIME.get(os.path.splitext(f)[1], "application/octet-stream"))
            self._send(404, {"error": "no encontrado"})

        def do_POST(self):
            if not self._authorized():
                return self._send(401, {"error": "falta o es incorrecto el token (cabecera X-Token)"})
            u, q = urlparse(self.path), parse_qs(urlparse(self.path).query)
            if u.path == "/api/clip":
                n = int(self.headers.get("Content-Length", 0))
                if n <= 0 or n > MAX_BODY:
                    return self._send(413, {"error": "tamaño de clip inválido (máx. 60 MB)"})
                ctype = (self.headers.get("Content-Type") or "").split(";")[0].strip()
                if ctype not in EXT:
                    return self._send(415, {"error": f"tipo no admitido: {ctype}"})
                sid, lang = q.get("sentence", [""])[0], q.get("lang", [""])[0]
                item = next((s for s in sentences.get(lang, []) if s["id"] == sid), None)
                if not item:
                    return self._send(400, {"error": "frase o idioma desconocidos"})
                cid = time.strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:6] + "-" + sid
                data = self.rfile.read(n)
                open(os.path.join(clips_dir, f"{cid}.{EXT[ctype]}"), "wb").write(data)
                json.dump({"sentence_id": sid, "lang": lang, "text": item["text"]}, open(os.path.join(clips_dir, f"{cid}.json"), "w", encoding="utf-8"), ensure_ascii=False)
                return self._send(200, {"clip_id": cid, "reference": item["text"]})
            if u.path == "/api/evaluate":
                cid = q.get("clip", [""])[0]
                if not re.fullmatch(r"[\w\-]+", cid):
                    return self._send(400, {"error": "clip inválido"})
                if q.get("consent", [""])[0] != "1":
                    return self._send(400, {"error": "falta el consentimiento de la persona filmada (consent=1)"})
                meta_p = os.path.join(clips_dir, cid + ".json")
                video = next((os.path.join(clips_dir, cid + "." + e) for e in EXT.values() if os.path.exists(os.path.join(clips_dir, cid + "." + e))), None)
                if not video or not os.path.exists(meta_p):
                    return self._send(404, {"error": "clip no encontrado"})
                names = [a for a in q.get("adapters", ["whisper_audio"])[0].split(",") if a in adapters]
                meta = json.load(open(meta_p, encoding="utf-8"))
                return self._send(200, evaluate_clip(video, meta, names, adapters=adapters))
            self._send(404, {"error": "no encontrado"})
    return H


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="127.0.0.1"); ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--clips", default=os.path.join(ROOT, "clips"))
    a = ap.parse_args()
    token = os.environ.get("BENCH_TOKEN")
    if a.host not in ("127.0.0.1", "localhost") and not token:
        sys.exit("Exponer el servidor fuera de localhost EXIGE definir BENCH_TOKEN (usa API de pago y videos de personas).")
    print(f"Banco de pruebas en http://{a.host}:{a.port}  (clips en {a.clips})")
    ThreadingHTTPServer((a.host, a.port), make_handler(a.clips, token=token)).serve_forever()


if __name__ == "__main__":
    main()
