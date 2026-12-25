"""Lógica del dashboard (sin Streamlit, para poder probarla). SOLO LECTURA sobre la auditoría,
salvo `launch_run` y `request_stop`, que son acciones del administrador."""
import json
import os
import subprocess
import sys
import time

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from observability.audit import AuditLog  # noqa: E402
from observability.board import events_from_file, entries  # noqa: E402


def storage_dir() -> str:
    return os.environ.get("TWO_STORAGE", os.path.join(ROOT, "storage"))


def list_runs(storage=None) -> list[dict]:
    storage = storage or storage_dir()
    runs_dir = os.path.join(storage, "runs")
    out = []
    if not os.path.isdir(runs_dir):
        return out
    for rid in sorted(os.listdir(runs_dir), reverse=True):
        path = os.path.join(runs_dir, rid, "events.jsonl")
        if not os.path.exists(path):
            continue
        evs = events_from_file(path)
        if not evs:
            continue
        fin = next((e for e in reversed(evs) if e["type"] == "run_finished"), None)
        start = evs[0]
        out.append({"run_id": rid, "experiment_id": start["experiment_id"], "started": start["ts"],
                    "running": fin is None, "stop_reason": fin["payload"]["stop_reason"] if fin else None,
                    "path": path})
    return out


def run_stats(events: list[dict]) -> dict:
    tokens, ptokens, calls, wall = {}, {}, {}, 0.0
    declared = {}
    for e in events:
        t, a, p = e["type"], e["agent"], e["payload"]
        if t == "model_call":
            tokens[a] = tokens.get(a, 0) + p.get("completion_tokens", 0)          # generados
            ptokens[a] = ptokens.get(a, 0) + p.get("prompt_tokens", 0)
            calls[a] = calls.get(a, 0) + 1
            wall += p.get("wall_s", 0.0)
        elif t.startswith("declared_"):
            declared.setdefault(t[len("declared_"):], {}).setdefault(a, 0)
            declared[t[len("declared_"):]][a] += 1
    fin = next((e for e in reversed(events) if e["type"] == "run_finished"), None)
    start = next((e for e in events if e["type"] == "run_started"), None)
    return {
        "tokens_by_agent": tokens, "tokens_total": sum(tokens.values()),
        "prompt_tokens_by_agent": ptokens, "prompt_tokens_total": sum(ptokens.values()), "model_calls_by_agent": calls,
        "messages": sum(1 for e in events if e["type"] in ("message_sent", "self_continue")),
        "model_wall_s": round(wall, 2),
        "duration_s": round(events[-1]["ts"] - events[0]["ts"], 2) if events else 0.0,
        "declared": declared,
        "rejected_actions": sum(1 for e in events if e["type"] == "action_rejected"),
        "memory_writes": sum(1 for e in events if e["type"] == "memory_write"),
        "errors": sum(1 for e in events if e["type"] == "error"),
        "stop_reason": fin["payload"]["stop_reason"] if fin else None,
        "budgets": start["payload"].get("budgets", {}) if start else {},
        "level": start["payload"].get("level") if start else None,
        "tokens_per_message": round(sum(tokens.values()) / max(1, sum(1 for e in events if e["type"] == "message_sent")), 1),
    }


def timeline(events: list[dict], kinds=None) -> list[dict]:
    """Decisiones, desacuerdos, cambios de estrategia y otros eventos importantes, en orden."""
    kinds = kinds or ["declared_decision", "declared_disagreement", "declared_agreement", "declared_strategy_change",
                      "declared_hypothesis", "finish_proposed", "action_rejected", "memory_write", "document_created",
                      "error", "run_finished"]
    return [{"seq": e["seq"], "ts": e["ts"], "agent": e["agent"], "type": e["type"],
             "text": (e["payload"].get("text") or e["payload"].get("reason") or e["payload"].get("stop_reason")
                      or e["payload"].get("key") or e["payload"].get("title") or "")}
            for e in events if e["type"] in kinds]


def compare_runs(storage, run_ids) -> list[dict]:
    rows = []
    for rid in run_ids:
        path = os.path.join(storage, "runs", rid, "events.jsonl")
        evs = events_from_file(path)
        s = run_stats(evs)
        ok, _ = AuditLog.verify(path)
        rows.append({"run_id": rid, "experiment": evs[0]["experiment_id"], "nivel": s["level"],
                     "agentes": len(s["tokens_by_agent"]), "mensajes": s["messages"], "tokens_generados": s["tokens_total"],
                     "tokens_prompt": s["prompt_tokens_total"],
                     "duración_s": s["duration_s"], "parada": s["stop_reason"], "auditoría_íntegra": ok})
    return rows


def load_journal(storage) -> dict:
    p = os.path.join(storage, "journal.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}


def save_conclusion(storage, run_id, text):
    j = load_journal(storage)
    j[run_id] = {"conclusion": text, "ts": time.time()}
    os.makedirs(storage, exist_ok=True)
    json.dump(j, open(os.path.join(storage, "journal.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def export_markdown(storage, run_id) -> str:
    path = os.path.join(storage, "runs", run_id, "events.jsonl")
    evs = events_from_file(path)
    s = run_stats(evs)
    ok, detail = AuditLog.verify(path)
    j = load_journal(storage).get(run_id, {})
    L = [f"# Corrida {run_id} · {evs[0]['experiment_id']}", "",
         f"- Nivel de autonomía: {s['level']} · parada: **{s['stop_reason']}** · auditoría: {'íntegra' if ok else 'ALTERADA'} ({detail})",
         f"- Tokens: {s['tokens_total']} ({json.dumps(s['tokens_by_agent'])}) · mensajes: {s['messages']} · duración: {s['duration_s']} s", "",
         f"## Conclusiones del administrador", "", j.get("conclusion", "_(sin conclusión registrada)_"), "", "## Conversación", ""]
    for r in entries(evs):
        L += [f"**{r['who']}** ({r['kind']}):", "", r["text"], ""]
    return "\n".join(L)


def export_json(storage, run_id) -> str:
    path = os.path.join(storage, "runs", run_id, "events.jsonl")
    evs = events_from_file(path)
    return json.dumps({"run_id": run_id, "stats": run_stats(evs), "events": evs}, ensure_ascii=False, indent=2)


def launch_run(base_config: str, backend: str, condition: str, overrides: dict, problem: str | None = None,
               storage=None) -> subprocess.Popen:
    """Acción del administrador: arranca una corrida en un proceso aparte."""
    storage = storage or storage_dir()
    cfg = yaml.safe_load(open(base_config, encoding="utf-8"))
    cfg["budgets"] = {**cfg.get("budgets", {}), **overrides.get("budgets", {})}
    if "autonomy_level" in overrides:
        cfg["autonomy_level"] = int(overrides["autonomy_level"])
    cdir = os.path.join(storage, "configs"); os.makedirs(cdir, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    if problem:
        pf = os.path.join(cdir, f"problem-{stamp}.md"); open(pf, "w", encoding="utf-8").write(problem)
        cfg["problem_file"] = os.path.abspath(pf)
    else:
        cfg["problem_file"] = os.path.abspath(os.path.join(os.path.dirname(base_config), cfg["problem_file"]))
    cp = os.path.join(cdir, f"config-{stamp}.yaml"); yaml.safe_dump(cfg, open(cp, "w", encoding="utf-8"), allow_unicode=True)
    env = {**os.environ, "TWO_STORAGE": storage}
    return subprocess.Popen([sys.executable, os.path.join(ROOT, "orchestrator", "experiment_manager.py"), cp,
                             "--backend", backend, "--condition", condition], env=env,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def request_stop(storage=None):
    storage = storage or storage_dir()
    os.makedirs(storage, exist_ok=True)
    open(os.path.join(storage, "STOP"), "w").close()


def clear_stop(storage=None):
    p = os.path.join(storage or storage_dir(), "STOP")
    if os.path.exists(p):
        os.remove(p)
