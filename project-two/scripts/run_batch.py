#!/usr/bin/env python3
"""Lote de corridas desatendido (por ejemplo, toda la noche). Uso:
    python3 scripts/run_batch.py experiments/batch-noche-1.yaml [--backend mock|ollama]

- Alterna las condiciones al azar dentro de cada repetición (orden reproducible) y usa la MISMA semilla en ambas.
- Se puede interrumpir y reanudar: omite lo que ya figura como terminado en el manifiesto.
- Revisa que Ollama responda antes de cada corrida; respeta storage/STOP; no inicia corridas pasado max_hours.
- Se aborta si abort_after_unhealthy corridas seguidas salen defectuosas (errores, razonamiento visible, sin conversación).
"""
import argparse, json, os, random, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import yaml  # noqa: E402
from observability.board import events_from_file  # noqa: E402
from orchestrator.experiment_manager import run_experiment  # noqa: E402


def plan(batch: dict) -> list[dict]:
    rng = random.Random(f"{batch['batch_id']}:{batch.get('base_seed', 0)}")
    items, idx = [], 0
    cfgs = batch.get("configs") or [batch.get("config", "")]
    for rep in range(int(batch["reps"])):
        order = [(cf, c) for cf in cfgs for c in batch["conditions"]]
        rng.shuffle(order)                       # configuraciones y condiciones intercaladas dentro de cada repetición
        for cf, c in order:
            items.append({"idx": idx, "rep": rep, "condition": c, "config": cf,
                          "seed": int(batch.get("base_seed", 0)) + rep}); idx += 1
    return items


def health(events) -> dict:
    calls = [e for e in events if e["type"] == "model_call"]
    errors = sum(1 for e in events if e["type"] == "error")
    flagged = sum(1 for c in calls if c["payload"].get("reasoning_suspected"))
    ok = errors == 0 and len(calls) >= 2 and (flagged / max(1, len(calls))) < 0.5
    return {"healthy": ok, "model_calls": len(calls), "errors": errors, "reasoning_flagged": flagged,
            "truncated": sum(1 for c in calls if c["payload"].get("truncated"))}


def ollama_up(base="http://127.0.0.1:11434", tries=10, wait=30) -> bool:
    for _ in range(tries):
        try:
            urllib.request.urlopen(base + "/api/version", timeout=5).read(); return True
        except Exception:
            time.sleep(wait)
    return False


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("batch"); ap.add_argument("--backend", choices=["mock", "ollama"], default="ollama")
    ap.add_argument("--storage", default=os.environ.get("TWO_STORAGE") or os.path.join(ROOT, "storage"))
    a = ap.parse_args(argv)
    batch = yaml.safe_load(open(a.batch, encoding="utf-8"))
    bdir = os.path.join(a.storage, "batches", batch["batch_id"]); os.makedirs(bdir, exist_ok=True)
    mpath = os.path.join(bdir, "manifest.jsonl")
    done = {}
    if os.path.exists(mpath):
        for line in open(mpath, encoding="utf-8"):
            if line.strip():
                r = json.loads(line); done[r["idx"]] = r
    t_start, unhealthy_streak, summary = time.time(), 0, {"completed": 0, "skipped": 0, "aborted": None}
    for it in plan(batch):
        if it["idx"] in done and done[it["idx"]]["status"] == "done":
            summary["skipped"] += 1; continue
        if os.path.exists(os.path.join(a.storage, "STOP")):
            summary["aborted"] = "admin_stop"; break
        if (time.time() - t_start) / 3600 >= float(batch.get("max_hours", 9)):
            summary["aborted"] = "max_hours"; break
        if a.backend == "ollama" and not ollama_up():
            summary["aborted"] = "ollama_no_responde"; break
        t0 = time.time(); rec = {**it, "ts": t0}
        try:
            cf = it["config"]
            cfg_path = cf if os.path.isabs(cf) else os.path.join(ROOT, cf)
            r = run_experiment(cfg_path, a.backend, a.storage, condition=it["condition"], seed=it["seed"])
            h = health(events_from_file(os.path.join(r["run_dir"], "events.jsonl")))
            rec.update(status="done", run_id=r["run_id"], score=r.get("score"), stop_reason=r["stop_reason"], audit_ok=r["audit_ok"],
                       seconds=round(time.time() - t0, 1), health=h)
        except Exception as e:                                   # una corrida fallida no tumba la noche
            rec.update(status="failed", error=str(e)[:300], seconds=round(time.time() - t0, 1), health={"healthy": False})
        with open(mpath, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        print(f"[{time.strftime('%H:%M:%S')}] corrida {it['idx']+1} ({os.path.basename(os.path.dirname(it['config']))}, {it['condition']}, rep {it['rep']}): "
              f"{rec['status']} · {rec.get('stop_reason')} · {rec['seconds']} s · sana={rec['health']['healthy']}"
              + (f" · correcta={rec['score'].get('correct')}" if rec.get("score") else ""), flush=True)
        summary["completed"] += 1
        unhealthy_streak = 0 if rec["health"]["healthy"] else unhealthy_streak + 1
        if rec.get("stop_reason") == "admin_stop":
            summary["aborted"] = "admin_stop"; break
        if unhealthy_streak >= int(batch.get("abort_after_unhealthy", 2)):
            summary["aborted"] = f"{unhealthy_streak}_corridas_defectuosas_seguidas"; break
    summary["total_hours"] = round((time.time() - t_start) / 3600, 2)
    json.dump(summary, open(os.path.join(bdir, "batch_summary.json"), "w"), ensure_ascii=False, indent=2)
    print("FIN DEL LOTE:", json.dumps(summary, ensure_ascii=False))
    return summary


if __name__ == "__main__":
    main()
