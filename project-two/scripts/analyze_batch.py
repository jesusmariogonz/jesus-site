#!/usr/bin/env python3
"""Análisis OBJETIVO de un lote (no usa la opinión de los agentes ni etiquetas autodeclaradas).
Uso: python3 scripts/analyze_batch.py storage/batches/noche-1/manifest.jsonl

Por corrida: tokens generados, duración, mensajes, respuestas cortadas, "cifras inventadas" (cifras en lo que
dijeron los agentes que NO aparecen en el enunciado/contexto: heurística) y eco entre agentes (similitud de
trigramas de palabras entre mensajes consecutivos de agentes distintos: eco alto = repiten lo del otro).
Por condición y diferencias pareadas por repetición, con intervalo de confianza por bootstrap (95 %).
NO mide calidad: eso requiere la evaluación independiente (rúbrica, juez ciego, muestra humana).
"""
import json, os, random, re, statistics, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from observability.board import events_from_file  # noqa: E402

_TAG = re.compile(r"\[[A-Z_ ÁÉÍÓÚ]+(?:\s[^\]]*)?\]")
_NUM = re.compile(r"\d[\d,\.]*\d%?|\d%?")


def figures(text: str) -> set:
    """Cifras 'relevantes': con decimales/porcentaje o de 3+ dígitos (se ignoran enteros pequeños como '3 capas')."""
    out = set()
    for m in _NUM.findall(text):
        n = m.replace(",", "").rstrip(".%")
        if "." in n or m.endswith("%") or len(re.sub(r"\D", "", n)) >= 3:
            out.add(re.sub(r"[^\d.]", "", n))
    return out


def trigrams(text: str) -> set:
    w = re.findall(r"\w+", _TAG.sub(" ", text.lower()))
    return {tuple(w[i:i + 3]) for i in range(len(w) - 2)}


def jaccard(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a and b else 0.0


def _norm(t: str) -> str:
    import unicodedata
    t = "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[\W_]+", " ", t).strip()


def pistas_mencionadas(events: list):
    """Fracción de las líneas privadas («- …») que cada agente escribe (casi textual) en alguna de sus respuestas. Mide si las MENCIONA, no si el compañero las acepta ni si sirven para razonar (en T6 el par las mencionó casi todas y aun así se rechazaron entre sí).
    None si la tarea no tiene información privada. Mide si ponen en común lo que solo uno sabe."""
    fr = []
    for e in events:
        if e["type"] == "message_received" and e["payload"].get("kind") == "problem" and "INFORMACIÓN PRIVADA" in e["payload"].get("text", ""):
            priv = e["payload"]["text"].split("INFORMACIÓN PRIVADA", 1)[1]
            lines = [_norm(l[2:]) for l in priv.splitlines() if l.startswith("- ")]
            mine = " ".join(_norm(c["payload"].get("reply", "")) for c in events if c["type"] == "model_call" and c["agent"] == e["agent"])
            if lines:
                fr.append(sum(1 for l in lines if l in mine) / len(lines))
    return round(statistics.mean(fr), 2) if fr else None


def run_metrics(events: list) -> dict:
    start = next(e for e in events if e["type"] == "run_started")
    problem = next((e["payload"]["text"] for e in events if e["type"] == "message_received"
                    and e["payload"].get("kind") == "problem"), "")
    allowed = figures(problem)
    calls = [e for e in events if e["type"] == "model_call"]
    replies = [(e["agent"], e["payload"].get("reply", "")) for e in calls]
    invented = sum(len(figures(t) - allowed) for _, t in replies)
    sims = [jaccard(trigrams(replies[i][1]), trigrams(replies[i - 1][1]))
            for i in range(1, len(replies)) if replies[i][0] != replies[i - 1][0]]
    fin = next((e for e in reversed(events) if e["type"] == "run_finished"), None)
    return {"tokens_generados": sum(c["payload"].get("completion_tokens", 0) for c in calls),
            "duracion_s": round(events[-1]["ts"] - events[0]["ts"], 1), "llamadas": len(calls),
            "mensajes": sum(1 for e in events if e["type"] in ("message_sent", "self_continue")),
            "cortadas": sum(1 for c in calls if c["payload"].get("truncated")),
            "cifras_inventadas": invented, "pistas_mencionadas": pistas_mencionadas(events), "eco": round(statistics.mean(sims), 3) if sims else None,
            "parada": fin["payload"]["stop_reason"] if fin else None}


def boot_ci(xs, n=4000, seed=7):
    rng = random.Random(seed)
    if not xs: return (None, None, None)
    ms = sorted(statistics.mean(rng.choices(xs, k=len(xs))) for _ in range(n))
    return (round(statistics.mean(xs), 3), round(ms[int(0.025 * n)], 3), round(ms[int(0.975 * n)], 3))


def analyze(manifest_path: str, storage: str | None = None) -> dict:
    storage = storage or os.path.dirname(os.path.dirname(os.path.dirname(manifest_path)))
    rows = [json.loads(l) for l in open(manifest_path, encoding="utf-8") if l.strip()]
    rows = [r for r in rows if r["status"] == "done"]
    per = []
    for r in rows:
        ev = events_from_file(os.path.join(storage, "runs", r["run_id"], "events.jsonl"))
        sc = r.get("score") or {}
        per.append({**{k: r[k] for k in ("rep", "condition", "run_id", "seed")}, "config": r.get("config", ""),
                    **run_metrics(ev), "sana": r["health"]["healthy"],
                    "tarea": sc.get("task"), "correcta": sc.get("correct"), "formato_ok": sc.get("format_ok")})
    conds = sorted({p["condition"] for p in per})
    metrics = ["tokens_generados", "duracion_s", "mensajes", "cortadas", "cifras_inventadas", "pistas_mencionadas", "eco"]
    by_cond = {c: {m: boot_ci([p[m] for p in per if p["condition"] == c and p[m] is not None]) for m in metrics}
               | {"n": sum(1 for p in per if p["condition"] == c), "sanas": sum(1 for p in per if p["condition"] == c and p["sana"])}
               for c in conds}
    paired = {}
    if len(conds) == 2:
        a, b = conds
        for m in metrics:
            d = []
            for rep in sorted({(p["rep"], p["config"]) for p in per}):
                pa = [p[m] for p in per if (p["rep"], p["config"]) == rep and p["condition"] == a and p[m] is not None]
                pb = [p[m] for p in per if (p["rep"], p["config"]) == rep and p["condition"] == b and p[m] is not None]
                if pa and pb: d.append(pa[0] - pb[0])
            paired[m] = {"diferencia": f"{a} − {b}", "n_pares": len(d), "media_IC95": boot_ci(d)}
    tareas = {}
    for p in per:
        if p["tarea"]:
            tareas.setdefault(p["tarea"], {}).setdefault(p["condition"], []).append(p)
    por_tarea = {}
    for t, cs in sorted(tareas.items()):
        por_tarea[t] = {}
        for c, ps in cs.items():
            v = [p for p in ps if p["correcta"] is not None]
            por_tarea[t][c] = {"n": len(ps), "con_formato": sum(1 for p in ps if p["formato_ok"]),
                               "correctas": sum(1 for p in v if p["correcta"]),
                               "tasa": round(sum(1 for p in v if p["correcta"]) / len(v), 2) if v else None}
    return {"corridas": per, "por_condicion": by_cond, "pareado": paired, "por_tarea": por_tarea}


def markdown(res: dict) -> str:
    L = ["# Análisis objetivo del lote", "", "Media [IC 95 % bootstrap]. **No mide calidad** de las soluciones.", ""]
    for c, d in res["por_condicion"].items():
        L.append(f"## {c} (n = {d['n']}, sanas = {d['sanas']})")
        for k, v in d.items():
            if isinstance(v, tuple): L.append(f"- {k}: {v[0]} [{v[1]}, {v[2]}]")
        L.append("")
    if res["pareado"]:
        L.append("## Diferencias pareadas por repetición")
        for m, d in res["pareado"].items():
            L.append(f"- {m} ({d['diferencia']}), {d['n_pares']} pares: {d['media_IC95'][0]} [{d['media_IC95'][1]}, {d['media_IC95'][2]}]")
    if res.get("por_tarea"):
        L += ["", "## Exactitud por tarea (calificación automática, no por los agentes)", "",
              "| Tarea | Condición | Corridas | Con formato | Correctas | Tasa |", "|---|---|---|---|---|---|"]
        for t, cs in res["por_tarea"].items():
            for c, d in cs.items():
                L.append(f"| {t} | {c} | {d['n']} | {d['con_formato']} | {d['correctas']} | {d['tasa']} |")
        L.append("\nCon n pequeño las tasas son orientativas: no hay potencia para concluir diferencias.")
    return "\n".join(L)


if __name__ == "__main__":
    res = analyze(sys.argv[1])
    out = os.path.join(os.path.dirname(sys.argv[1]), "analysis")
    json.dump(res, open(out + ".json", "w"), ensure_ascii=False, indent=2)
    open(out + ".md", "w", encoding="utf-8").write(markdown(res))
    print(markdown(res))
