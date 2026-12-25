#!/usr/bin/env python3
"""Comprueba, con el modelo real, si el razonamiento visible desaparece. Uso (con el servidor corriendo):
    python3 scripts/check_think.py [modelo] [tokens]          # rápido: solo la configuración nueva (B), 80 tokens
    python3 scripts/check_think.py [modelo] [tokens] --comparar   # además la que falló (A)
Usa el prompt REAL del Explorer y el problema de TWO-001:
  A) solo think:false (la configuración que FALLÓ en la primera corrida real)
  B) think:false + "/no_think" en el prompt de sistema (la configuración nueva)
Imprime el comienzo de cada respuesta y si parece un monólogo de razonamiento (heurística).
"""
import json, os, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from llm.reasoning import looks_like_reasoning

args = [a for a in sys.argv[1:] if not a.startswith("--")]
model = args[0] if args else "qwen3:4b"
ntok = int(args[1]) if len(args) > 1 else 80
comparar = "--comparar" in sys.argv
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
system = open(os.path.join(root, "agents/prompts/explorer_system.md"), encoding="utf-8").read()
problem = open(os.path.join(root, "experiments/TWO-001/problem.md"), encoding="utf-8").read().strip()
variants = [("B) think:false + /no_think", system + "\n\n/no_think")]
if comparar:
    variants.insert(0, ("A) solo think:false", system))
for name, sys_prompt in variants:
    body = json.dumps({"model": model, "stream": False, "think": False,
                       "messages": [{"role": "system", "content": sys_prompt},
                                    {"role": "user", "content": "PROBLEMA COMÚN:\n" + problem}],
                       "options": {"num_predict": ntok, "temperature": 0.7, "seed": 1, "num_ctx": 4096}}).encode()
    t0 = time.time()
    d = json.loads(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat", data=body,
                   headers={"Content-Type": "application/json"}), timeout=900).read())
    m = d.get("message", {})
    print(f"\n=== {name} · {time.time()-t0:.0f}s · {d.get('eval_count')} tokens")
    print("content :", (m.get("content") or "")[:400].replace("\n", " ⏎ "))
    print("thinking:", ("(campo presente, %d caracteres)" % len(m["thinking"])) if m.get("thinking") else "(sin campo thinking)")
    print("¿parece razonamiento visible? ->", "SÍ" if looks_like_reasoning(m.get("content") or "") else "no (heurística)", flush=True)
