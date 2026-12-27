import json, os, subprocess
from bench.evaluate import find_clips


def test_find_clips_by_filename_and_sidecar(tmp_path):
    for n in ("es03.mov", "en05-intento2.mp4", "otro.mp4"):
        (tmp_path / n).write_bytes(b"x")
    (tmp_path / "es01.webm").write_bytes(b"x"); (tmp_path / "es01.json").write_text(json.dumps({"sentence_id": "es01", "lang": "es", "text": "X"}))
    got = {os.path.basename(v): m for v, m in find_clips(str(tmp_path))}
    assert set(got) == {"es03.mov", "en05-intento2.mp4", "es01.webm"}            # 'otro.mp4' se ignora
    assert got["es03.mov"]["text"].startswith("Necesito una cita") and got["en05-intento2.mp4"]["lang"] == "en"
    assert got["es01.webm"]["text"] == "X"
