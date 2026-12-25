#!/usr/bin/env python3
"""Comprueba, con el modelo real, si el razonamiento visible desaparece. Uso (con el servidor corriendo):
    python3 scripts/check_think.py [modelo]
Hace 2 llamadas cortas (~1-2 min cada una en CPU) con el prompt REAL del Explorer y el problema de TWO-001:
  A) solo think:false (la configuración que FALLÓ en la primera corrida real)
  B) think:false + "/no_think" en el prompt de sistema (la configuración nueva)
Imprime el comienzo de cada respuesta y si parece un monólogo de razonamiento (heurística).
"""
import json, os, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from llm.reasoning import looks_like_reasoning

model = sys.argv[1] if len(sys.argv) > 1 else "qwen3:4b"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
system = open(os.path.join(root, "agents/prompts/explorer_system.md"), encoding="utf-8").read()
problem = open(os.path.join(root, "experiments/TWO-001/problem.md"), encoding="utf-8").read().strip()
for name, sys_prompt in [("A) solo think:false", system), ("B) think:false + /no_think", system + "\n\n/no_think")]:
    body = json.dumps({"model": model, "stream": False, "think": False,
                       "messages": [{"role": "system", "content": sys_prompt},
                                    {"role": "user", "content": "PROBLEMA COMÚN:\n" + problem}],
                       "options": {"num_predict": 150, "temperature": 0.7, "seed": 1, "num_ctx": 4096}}).encode()
    t0 = time.time()
    d = json.loads(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat", data=body,
                   headers={"Content-Type": "application/json"}), timeout=900).read())
    m = d.get("message", {})
    print(f"\n=== {name} · {time.time()-t0:.0f}s · {d.get('eval_count')} tokens")
    print("content :", (m.get("content") or "")[:400].replace("\n", " ⏎ "))
    print("thinking:", ("(campo presente, %d caracteres)" % len(m["thinking"])) if m.get("thinking") else "(sin campo thinking)")
    print("¿parece razonamiento visible? ->", "SÍ" if looks_like_reasoning(m.get("content") or "") else "no (heurística)", flush=True)
