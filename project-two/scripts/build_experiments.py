#!/usr/bin/env python3
"""Genera experiments/<ID>/{problem.md, private_*.md, config.yaml} desde evaluation/tasks (única fuente de verdad)
y los lotes batch-tecnicos-1.yaml / batch-filosoficos-1.yaml. Uso: python3 scripts/build_experiments.py"""
import os, sys
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from evaluation.tasks import load_all  # noqa: E402

BASE = yaml.safe_load(open(os.path.join(ROOT, "experiments", "TWO-001", "config_rapida.yaml"), encoding="utf-8"))
TECH_REPS, FIL_REPS = 4, 3


def build() -> dict:
    out = {"tecnicos": [], "filosoficos": []}
    for tid, m in load_all().items():
        d = os.path.join(ROOT, "experiments", f"TWO-{tid}")
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "problem.md"), "w", encoding="utf-8").write(f"# {m.ID} · {m.TITLE}\n\n{m.PROBLEM}\n")
        cfg = {k: (dict(v) if isinstance(v, dict) else v) for k, v in BASE.items()}
        cfg.update(experiment_id=f"TWO-{tid}", title=f"{m.ID} · {m.TITLE}", problem_file="problem.md",
                   min_messages_before_finish=4)
        cfg["budgets"] = {**BASE["budgets"], "max_messages": 10, "max_tokens_total": 2400, "max_tokens_per_agent": 1400,
                          "max_seconds": 2400, "max_model_calls": 12, "max_tokens_per_reply": 380}
        if getattr(m, "PRIVATE", None):
            cfg["private_context"] = {}
            for aid, txt in m.PRIVATE.items():
                fn = f"private_{aid}.md"
                open(os.path.join(d, fn), "w", encoding="utf-8").write(txt + "\n")
                cfg["private_context"][aid] = fn
        if hasattr(m, "score"):
            cfg["scorer"] = tid
        yaml.safe_dump(cfg, open(os.path.join(d, "config.yaml"), "w", encoding="utf-8"), allow_unicode=True, sort_keys=False)
        out["tecnicos" if tid.startswith("T") else "filosoficos"].append(f"experiments/TWO-{tid}/config.yaml")
    for name, key, reps, hours in (("batch-tecnicos-1", "tecnicos", TECH_REPS, 9), ("batch-filosoficos-1", "filosoficos", FIL_REPS, 9)):
        b = {"batch_id": name.replace("batch-", ""), "configs": out[key], "conditions": ["explorer+challenger", "explorer"],
             "reps": reps, "base_seed": 4000, "max_hours": hours, "abort_after_unhealthy": 3}
        yaml.safe_dump(b, open(os.path.join(ROOT, "experiments", f"{name}.yaml"), "w", encoding="utf-8"), allow_unicode=True, sort_keys=False)
    return out


if __name__ == "__main__":
    print(build())
