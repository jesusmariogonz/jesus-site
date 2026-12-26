import json, os, subprocess, threading, urllib.error, urllib.request
from http.server import ThreadingHTTPServer
from unittest import mock
import pytest
from bench import adapters as A
from bench.evaluate import evaluate_clip, summarize
from bench.wer import normalize, wer
from server.bench_server import make_handler


def test_wer_basic_and_normalization():
    assert wer("El perro corre", "el perro corre")["wer"] == 0
    assert normalize("¡Mañana, voy!") == ["manana", "voy"]
    assert wer("uno dos tres cuatro", "uno tres cuatro")["wer"] == 0.25          # 1 borrado
    assert wer("uno dos", "uno dos tres cuatro")["wer"] == 1.0                   # inserciones pueden dar 1.0 o más
    assert wer("hola mundo", "")["wer"] == 1.0
    with pytest.raises(ValueError):
        wer("", "algo")


@pytest.fixture(scope="module")
def video(tmp_path_factory):
    p = str(tmp_path_factory.mktemp("v") / "t.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x240:rate=15:duration=2",
                    "-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-shortest", "-pix_fmt", "yuv420p", p], check=True)
    return p


def test_extract_frames_and_crop(video):
    fr = A.extract_frames(video, fps=4, width=160, max_frames=5)
    assert 1 <= len(fr) <= 5 and fr[0][:2] == b"\xff\xd8"                        # JPEG
    assert len(A.extract_frames(video, fps=4, width=100, crop="160:120:0:0", max_frames=3)) >= 1


def test_astra_payload_has_images_and_no_audio():
    p = A.build_astra_payload([b"\xff\xd8abc", b"\xff\xd8def"], "es")
    c = p["input"][0]["content"]
    assert c[0]["type"] == "input_text" and "español" in c[0]["text"] and "sin audio" in c[0]["text"]
    assert [x["type"] for x in c[1:]] == ["input_image", "input_image"] and c[1]["image_url"].startswith("data:image/jpeg;base64,")
    assert p["model"] == "gpt-6.3-astra" and "audio" not in json.dumps(p["input"][0]["content"][1:])


def test_astra_visual_parses_response_without_network(video):
    body = json.dumps({"output": [{"type": "message", "content": [{"type": "output_text", "text": " hola mundo "}]}],
                       "usage": {"input_tokens": 1000, "output_tokens": 5}}).encode()
    class R:
        def read(self): return body
        def __enter__(self): return self
        def __exit__(self, *a): return False
    with mock.patch("urllib.request.urlopen", return_value=R()):
        r = A.astra_visual(video, "es", fps=2, width=100, max_frames=3)
    assert r["text"] == "hola mundo" and "tokens entrada 1000" in r["notes"]


def test_evaluate_clip_isolates_adapter_failure(video):
    ok = lambda v, l, **k: {"text": "hola mundo", "seconds": 0}
    bad = lambda v, l, **k: (_ for _ in ()).throw(RuntimeError("caído"))
    r = evaluate_clip(video, {"lang": "es", "text": "hola mundo"}, ["ok", "bad"], adapters={"ok": ok, "bad": bad})
    assert r["results"]["ok"]["wer"] == 0 and r["results"]["bad"]["wer"] is None and "caído" in r["results"]["bad"]["error"]


def test_summarize_interval_only_with_enough_samples():
    rows = [{"lang": "es", "results": {"m": {"wer": w}}} for w in (0.5, 0.6, 0.7, 0.55, 0.65)]
    s = summarize(rows)["m/es"]
    assert s["n"] == 5 and isinstance(s["ic95"], list)
    assert summarize(rows[:2])["m/es"]["ic95"].startswith("n < 5")


@pytest.fixture()
def srv(tmp_path):
    fake = {"fake": lambda v, l, **k: {"text": "mañana voy al mercado", "seconds": 0}}
    h = make_handler(str(tmp_path), adapters=fake, token="t0k")
    s = ThreadingHTTPServer(("127.0.0.1", 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_address[1]}", tmp_path
    s.shutdown()


def call(url, method="GET", data=None, headers=None):
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read())


def test_server_flow_auth_consent_and_validation(srv, video):
    base, tmp = srv
    assert call(base + "/api/clip?sentence=es01&lang=es", "POST", b"x", {"Content-Type": "video/mp4"})[0] == 401     # sin token
    H = {"X-Token": "t0k"}
    assert call(base + "/api/clip?sentence=zz&lang=es", "POST", b"x", {**H, "Content-Type": "video/mp4"})[0] == 400
    assert call(base + "/api/clip?sentence=es01&lang=es", "POST", b"x", {**H, "Content-Type": "text/plain"})[0] == 415
    code, up = call(base + "/api/clip?sentence=es01&lang=es", "POST", open(video, "rb").read(), {**H, "Content-Type": "video/mp4"})
    assert code == 200 and up["reference"].startswith("Mañana")
    assert call(f"{base}/api/evaluate?clip={up['clip_id']}&adapters=fake", "POST", None, H)[0] == 400                 # sin consentimiento
    code, ev = call(f"{base}/api/evaluate?clip={up['clip_id']}&adapters=fake&consent=1", "POST", None, H)
    assert code == 200 and abs(ev["results"]["fake"]["wer"] - 5 / 9) < 0.01      # 5 palabras faltan de 9
    assert call(base + "/api/evaluate?clip=../../etc/passwd&consent=1", "POST", None, H)[0] == 400                   # sin rutas
    assert call(base + "/api/sentences")[0] == 200


def test_server_refuses_public_bind_without_token():
    r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.dirname(__file__)), "server", "bench_server.py"), "--host", "0.0.0.0"],
                       capture_output=True, text=True, env={**os.environ, "BENCH_TOKEN": ""}, timeout=20)
    assert r.returncode != 0 and "BENCH_TOKEN" in (r.stderr + r.stdout)
