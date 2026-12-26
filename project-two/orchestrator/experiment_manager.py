"""Crea y ejecuta experimentos a partir de un YAML; escribe el informe de la corrida."""
import argparse
import hashlib
import json
import os
import platform
import subprocess
import sys
import time
import uuid

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from agents.challenger import make_challenger          # noqa: E402
from agents.explorer import make_explorer              # noqa: E402
from llm.mock_client import MockClient                 # noqa: E402
from llm.ollama_client import OllamaClient             # noqa: E402
from observability.audit import AuditLog               # noqa: E402
from observability.board import events_from_file, render_html, render_text  # noqa: E402
from orchestrator.engine import Engine                 # noqa: E402
from orchestrator.resource_manager import Budgets, ResourceManager  # noqa: E402
from security.policy_guard import PolicyGuard          # noqa: E402

MOCK_SCRIPTS = {
    "explorer": ["[HIPOTESIS] Usar procesamiento por lotes con almacenamiento por capas.\nSupuesto: el volumen diario es estable.",
                 "[CAMBIO_ESTRATEGIA] Acepto la crítica y separo ingesta de consulta.",
                 "[PROPONGO_TERMINAR] La arquitectura por capas con ingesta separada cubre los requisitos."],
    "challenger": ["[DESACUERDO] El costo de almacenamiento no está justificado con cifras.\n¿Qué volumen diario supones?",
                   "[ACUERDO] Separar ingesta y consulta reduce el riesgo.\n[DESACUERDO] Falta el plan de escalado.",
                   "[PROPONGO_TERMINAR] Con los supuestos declarados, aceptable."],
}


def build_llm(cfg: dict, backend: str):
    if backend == "mock":
        return MockClient(MOCK_SCRIPTS)
    m = cfg["model"]
    return OllamaClient(m["name"], m.get("base_url", "http://127.0.0.1:11434"), think=m.get("think", False),   # null en el YAML = no enviar
                        num_ctx=m.get("num_ctx", 4096), raw_chatml_no_think=m.get("raw_chatml_no_think", False))


def _run_meta(config_path, llm) -> dict:
    meta = {"config_sha256": hashlib.sha256(open(config_path, "rb").read()).hexdigest(),
            "python": platform.python_version(), "platform": platform.platform()}
    try:
        meta["code_commit"] = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True,
                                             text=True, timeout=5).stdout.strip() or None
    except Exception:
        meta["code_commit"] = None
    if hasattr(llm, "describe"):
        meta["llm"] = llm.describe()
    return meta


def run_experiment(config_path: str, backend: str = "ollama", storage_dir: str | None = None,
                   llm=None, condition: str = "explorer+challenger", seed: int | None = None) -> dict:
    with open(config_path, encoding="utf-8") as f:
        cfg = yaml.safe_load(f)
    storage = storage_dir or os.environ.get("TWO_STORAGE") or os.path.join(ROOT, "storage")
    run_id = time.strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:6]
    run_dir = os.path.join(storage, "runs", run_id)
    os.makedirs(run_dir, exist_ok=True)
    audit = AuditLog(os.path.join(run_dir, "events.jsonl"), os.path.join(storage, "two.db"))
    audit.start_run(run_id, cfg["experiment_id"], cfg)

    base_dir = os.path.dirname(os.path.abspath(config_path))
    problem = open(os.path.join(base_dir, cfg["problem_file"]), encoding="utf-8").read().strip()
    for extra in cfg.get("problem_extra_files", []):          # contexto anexo (p. ej. datos del Research Lab)
        problem += "\n\n" + open(os.path.join(base_dir, extra), encoding="utf-8").read().strip()
    private = {}
    for aid, f in (cfg.get("private_context") or {}).items():
        private[aid] = open(os.path.join(base_dir, f), encoding="utf-8").read().strip()
    b = Budgets(**cfg.get("budgets", {}))
    if condition == "explorer":
        # Mismo presupuesto TOTAL de tokens generados que el par: el agente solo puede usar todo el total.
        b.max_tokens_per_agent = b.max_tokens_total
    ag_budget = b.max_tokens_per_agent
    ctx_msgs = int(cfg.get("max_context_messages", 12))
    if seed is not None:
        cfg["seed"] = int(seed)
    level = int(cfg.get("autonomy_level", 0))
    no_think = bool(cfg.get("model", {}).get("no_think", False))
    agents = [make_explorer(ag_budget, level=level, max_context_messages=ctx_msgs)]
    if condition == "explorer+challenger":
        agents.append(make_challenger(ag_budget, level=level, max_context_messages=ctx_msgs))
    if condition == "explorer" and private:       # un solo agente: recibe TODA la información (ambas mitades)
        private = {"explorer": "\n\n".join(private[k] for k in sorted(private))}
    if no_think:      # interruptor "suave" de Qwen3; va en el prompt de sistema, así queda registrado en cada llamada
        for a in agents:
            a.system_prompt += "\n\n/no_think"
    llm = llm or build_llm(cfg, backend)
    engine = Engine(experiment_id=cfg["experiment_id"], run_id=run_id, problem=problem, agents=agents,
                    llm=llm, audit=audit, guard=PolicyGuard(level),
                    resources=ResourceManager(b), temperature=cfg.get("temperature", 0.7),
                    seed=cfg.get("seed"), stop_file=os.path.join(storage, "STOP"),
                    min_messages_before_finish=cfg.get("min_messages_before_finish", 4),
                    run_meta=_run_meta(config_path, llm), private_context=private)
    result = engine.run()
    if cfg.get("scorer"):                           # calificación objetiva posterior (no la hacen los agentes)
        from evaluation.extract import final_answer
        from evaluation.tasks import score as score_task
        evs0 = events_from_file(os.path.join(run_dir, "events.jsonl"))
        ans = final_answer(evs0)
        result["score"] = {"task": cfg["scorer"], "answer": ans, **score_task(cfg["scorer"], ans)}
        audit.append(cfg["experiment_id"], run_id, "auto_score", None, result["score"])
    audit.end_run(run_id, "finished", result["stop_reason"])
    ok, detail = AuditLog.verify(os.path.join(run_dir, "events.jsonl"))
    result.update({"run_id": run_id, "run_dir": run_dir, "audit_ok": ok, "audit_detail": detail,
                   "backend": backend, "condition": condition, "last_hash": audit.last_hash()})
    with open(os.path.join(run_dir, "summary.json"), "w", encoding="utf-8") as f:
        json.dump({k: v for k, v in result.items() if k not in ("transcript", "memory")}, f, ensure_ascii=False, indent=2)
    with open(os.path.join(run_dir, "memory_snapshot.json"), "w", encoding="utf-8") as f:
        json.dump(result["memory"], f, ensure_ascii=False, indent=2)
    with open(os.path.join(run_dir, "report.md"), "w", encoding="utf-8") as f:
        f.write(render_report(cfg, result))
    evs = events_from_file(os.path.join(run_dir, "events.jsonl"))
    title = f"{cfg['experiment_id']} · {run_id}" + (" · SIMULADO" if backend == "mock" else "")
    with open(os.path.join(run_dir, "board.html"), "w", encoding="utf-8") as f:
        f.write(render_html(evs, title, audit_ok=ok, audit_detail=detail))
    with open(os.path.join(run_dir, "board.txt"), "w", encoding="utf-8") as f:
        f.write(render_text(evs))
    with open(os.path.join(run_dir, "config_snapshot.yaml"), "w", encoding="utf-8") as f:
        yaml.safe_dump(cfg, f, allow_unicode=True, sort_keys=False)
    return result


def render_report(cfg, r) -> str:
    L = [f"# {cfg['experiment_id']} · corrida {r['run_id']}", "",
         f"- Backend: **{r['backend']}**" + (" (SIMULADO: no son resultados del modelo)" if r["backend"] == "mock" else ""),
         f"- Condición: {r['condition']} · nivel de autonomía: {cfg.get('autonomy_level', 0)}",
         f"- Motivo de parada (decidido por el orquestador): **{r['stop_reason']}**",
         f"- Propuestas de terminar (autodeclaradas): {', '.join(r['finish_proposals']) or 'ninguna'}",
         f"- Recursos: {json.dumps(r['resources'], ensure_ascii=False)}",
         f"- Auditoría: {'íntegra' if r['audit_ok'] else 'ALTERADA'} ({r['audit_detail']})", "", "## Conversación", ""]
    for t in r["transcript"]:
        L += [f"**{t['agent']}**", "", t["text"], ""]
    L.append("> Las etiquetas ([HIPOTESIS], [DESACUERDO]…) son autodeclaradas por los agentes; no son una medición independiente.")
    return "\n".join(L)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Ejecuta un experimento de PROJECT TWO")
    ap.add_argument("config")
    ap.add_argument("--backend", choices=["mock", "ollama"], default="ollama")
    ap.add_argument("--condition", choices=["explorer", "explorer+challenger"], default="explorer+challenger")
    a = ap.parse_args()
    res = run_experiment(a.config, a.backend, condition=a.condition)
    print(json.dumps({k: res[k] for k in ("run_id", "stop_reason", "audit_ok", "resources", "run_dir")}, ensure_ascii=False, indent=2))
