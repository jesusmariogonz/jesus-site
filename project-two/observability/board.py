"""Tablero de lectura (solo lectura): reconstruye TODA la conversación desde la auditoría.

La fuente única de verdad es events.jsonl. El tablero no escribe nada y no usa nada que
los agentes puedan modificar. Muestra lo que los agentes DIJERON (mensajes y respuestas)
y las acciones verificables del sistema; no muestra "pensamientos internos".
Uso:  python3 observability/board.py <events.jsonl> [--follow] [--html salida.html]
"""
import html
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from observability.audit import AuditLog  # noqa: E402

LABEL = {"orchestrator": "ORQUESTADOR", "explorer": "EXPLORER (A)", "challenger": "CHALLENGER (B)"}
MARK = ("declared_hypothesis", "declared_decision", "declared_agreement", "declared_disagreement",
        "declared_strategy_change", "declared_finish_proposal")


def events_from_file(path):
    out = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.strip():
                out.append(json.loads(line))
    return out


def entries(events):
    """Lista cronológica de entradas legibles. Cada respuesta de un agente aparece, también [ESPERO] y errores."""
    rows = []
    for e in events:
        t, a, p = e["type"], e["agent"], e["payload"]
        if t == "run_started":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": "sistema", "kind": "info",
                         "text": f"Inicio de la corrida · nivel {p.get('level')} · agentes {p.get('agents')}"})
        elif t == "message_received" and p.get("from_") == "orchestrator":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": "orchestrator", "to": a, "kind": p.get("kind", "message"), "text": p["text"]})
        elif t == "model_call":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": a, "kind": "reply", "text": p.get("reply", ""),
                         "tokens": p.get("prompt_tokens", 0) + p.get("completion_tokens", 0)})
        elif t in ("memory_write", "memory_read"):
            verbo = "escribió en" if t == "memory_write" else "leyó de"
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": a, "kind": "memory",
                         "text": f"{verbo} la memoria {p.get('scope')} · clave '{p.get('key')}'" + (f" (no existe)" if t == "memory_read" and not p.get("found") else "") + f"\n{p.get('value') or ''}"})
        elif t == "document_created":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": a, "kind": "memory", "text": f"creó el documento '{p.get('title')}'\n{p.get('text', '')}"})
        elif t == "error":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": a or "sistema", "kind": "error", "text": p.get("detail", "")})
        elif t == "action_rejected":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": a, "kind": "rejected", "text": f"{p.get('action')}: {p.get('reason')}"})
        elif t == "run_finished":
            rows.append({"seq": e["seq"], "ts": e["ts"], "who": "sistema", "kind": "info",
                         "text": f"Fin · motivo de parada (decidido por el orquestador): {p.get('stop_reason')} · {json.dumps(p.get('resources'), ensure_ascii=False)}"})
    return rows


def _fmt_ts(ts):
    return time.strftime("%H:%M:%S", time.localtime(ts))


def render_text(events) -> str:
    L = []
    for r in entries(events):
        who = LABEL.get(r["who"], r["who"].upper())
        dest = f" → {LABEL.get(r['to'], r['to'])}" if r.get("to") else ""
        tok = f" ({r['tokens']} tokens)" if r.get("tokens") else ""
        L.append(f"[{_fmt_ts(r['ts'])}] #{r['seq']} {who}{dest}{tok} [{r['kind']}]\n{r['text']}\n")
    return "\n".join(L)


def render_html(events, title: str, audit_ok=None, audit_detail="") -> str:
    esc = lambda s: html.escape(str(s))            # TODO el contenido de los agentes se escapa
    rows = []
    for r in entries(events):
        who = LABEL.get(r["who"], r["who"])
        cls = {"explorer": "a", "challenger": "b"}.get(r["who"], "s")
        dest = f" → {esc(LABEL.get(r['to'], r['to']))}" if r.get("to") else ""
        tok = f" · {r['tokens']} tokens" if r.get("tokens") else ""
        rows.append(f'<div class="m {cls} {esc(r["kind"])}"><div class="h">{esc(who)}{dest} · #{r["seq"]} · '
                    f'{_fmt_ts(r["ts"])}{tok} · {esc(r["kind"])}</div><pre>{esc(r["text"])}</pre></div>')
    badge = "" if audit_ok is None else (f'<p class="ok">Auditoría íntegra: {esc(audit_detail)}</p>' if audit_ok
                                          else f'<p class="bad">AUDITORÍA ALTERADA: {esc(audit_detail)}</p>')
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><style>
body{{font:15px system-ui,sans-serif;max-width:860px;margin:20px auto;padding:0 14px;background:#0f1220;color:#e6e9f5}}
.m{{margin:10px 0;padding:10px 12px;border-radius:10px;background:#1a1f36;border-left:4px solid #667}}
.m.a{{border-color:#f5a623}}.m.b{{border-color:#4fc3f7}}.m.error,.m.rejected{{border-color:#e55}}
.h{{font-size:12px;opacity:.75;margin-bottom:6px}}pre{{white-space:pre-wrap;margin:0;font:inherit}}
.ok{{color:#6c6}}.bad{{color:#f66;font-weight:700}}</style></head><body>
<h1>{esc(title)}</h1>{badge}
<p>Solo lectura. Lo que los agentes dijeron y las acciones verificables del sistema; no pensamientos internos.</p>
{''.join(rows)}</body></html>"""


def main(argv):
    path = argv[1]
    follow = "--follow" in argv
    if "--html" in argv:
        out = argv[argv.index("--html") + 1]
        ok, detail = AuditLog.verify(path)
        open(out, "w", encoding="utf-8").write(render_html(events_from_file(path), os.path.basename(os.path.dirname(path)), ok, detail))
        print(f"escrito {out}"); return
    seen_seq = 0
    while True:
        evs = events_from_file(path) if os.path.exists(path) else []
        fresh = [r for r in entries(evs) if r["seq"] > seen_seq]
        for r in fresh:
            who = LABEL.get(r["who"], r["who"].upper())
            dest = f" -> {LABEL.get(r['to'], r['to'])}" if r.get("to") else ""
            print(f"[{_fmt_ts(r['ts'])}] #{r['seq']} {who}{dest} [{r['kind']}]\n{r['text']}\n", flush=True)
            seen_seq = r["seq"]
        if not follow or any(e["type"] == "run_finished" for e in evs):
            break                      # con --follow, termina solo cuando la corrida terminó
        time.sleep(1.0)


if __name__ == "__main__":
    main(sys.argv)
