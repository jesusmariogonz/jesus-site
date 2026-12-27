#!/usr/bin/env python3
"""Evalúa clips con los adaptadores elegidos y calcula el WER contra la frase que se pidió decir.
Cada clip X.mp4|webm tiene X.json con {"sentence_id", "lang", "text"}.
Uso: python3 bench/evaluate.py clips/ --adapters whisper_audio,astra_visual [--max-frames 48]
"""
import argparse, glob, json, os, random, statistics, sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bench.adapters import ADAPTERS  # noqa: E402
from bench.wer import wer  # noqa: E402


def evaluate_clip(video: str, meta: dict, names: list[str], adapters=None, **kw) -> dict:
    adapters = adapters or ADAPTERS
    out = {"clip": os.path.basename(video), "lang": meta["lang"], "reference": meta["text"], "results": {}}
    for n in names:
        try:
            r = adapters[n](video, meta["lang"], **kw)
            r["wer"] = round(wer(meta["text"], r["text"])["wer"], 3)
        except Exception as e:                       # un adaptador caído no tumba la evaluación
            r = {"text": "", "error": str(e)[:300], "wer": None}
        out["results"][n] = r
    return out


def find_clips(clips_dir: str):
    """Pares (video, meta). Meta sale del .json hermano (banco web) o, si no existe, del nombre del archivo:
    un clip grabado con la cámara del iPhone y llamado, por ejemplo, 'es03.mov' o 'es03-intento2.mp4' (ids de sentences.json)."""
    import re
    sents = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sentences.json"), encoding="utf-8"))
    out = []
    for v in sorted(p for e in ("mp4", "webm", "mov") for p in glob.glob(os.path.join(clips_dir, "*." + e))):
        side = os.path.splitext(v)[0] + ".json"
        if os.path.exists(side):
            out.append((v, json.load(open(side, encoding="utf-8")))); continue
        m = re.match(r"(es|en)\d\d", os.path.basename(v))
        item = next((s for s in sents.get(m.group(1), []) if m and os.path.basename(v).startswith(s["id"])), None) if m else None
        if item:
            out.append((v, {"sentence_id": item["id"], "lang": m.group(1), "text": item["text"]}))
    return out


def summarize(rows: list[dict]) -> dict:
    s = {}
    for row in rows:
        for n, r in row["results"].items():
            if r.get("wer") is not None:
                s.setdefault((n, row["lang"]), []).append(r["wer"])
    rng = random.Random(7); res = {}
    for (n, lang), xs in s.items():
        ms = sorted(statistics.mean(rng.choices(xs, k=len(xs))) for _ in range(2000)) if len(xs) >= 5 else None
        res[f"{n}/{lang}"] = {"n": len(xs), "wer_medio": round(statistics.mean(xs), 3),
                              "ic95": [round(ms[50], 3), round(ms[1949], 3)] if ms else "n < 5: sin intervalo"}
    return res


def main(argv=None):
    ap = argparse.ArgumentParser(); ap.add_argument("clips_dir")
    ap.add_argument("--adapters", default="whisper_audio"); ap.add_argument("--max-frames", type=int, default=48)
    ap.add_argument("--crop", default=None, help="ancho:alto:x:y en píxeles de origen (recorte de la boca)")
    a = ap.parse_args(argv)
    names = [x for x in a.adapters.split(",") if x]
    rows = []
    for video, meta in find_clips(a.clips_dir):
        rows.append(evaluate_clip(video, meta, names, max_frames=a.max_frames, crop=a.crop))
        print(rows[-1]["clip"], {n: r.get("wer") for n, r in rows[-1]["results"].items()}, flush=True)
    out = {"clips": rows, "resumen": summarize(rows)}
    p = os.path.join(a.clips_dir, "resultados.json"); json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps(out["resumen"], ensure_ascii=False, indent=2)); print("→", p)


if __name__ == "__main__":
    main()
