#!/usr/bin/env python3
"""Comprueba, con el modelo real, si el razonamiento visible desaparece. Uso (con el servidor corriendo):
    python3 scripts/check_think.py [modelo] [tokens]             # rápido: solo la variante C, 80 tokens
    python3 scripts/check_think.py [modelo] [tokens] --comparar  # además A y B
Usa el prompt REAL del Explorer y el problema de TWO-001:
  A) solo think:false           -> FALLÓ en el equipo del autor (razonamiento en inglés)
  B) think:false + "/no_think"  -> FALLÓ igual
  C) prompt ChatML manual con bloque de razonamiento vacío (modo "crudo")  -> por comprobar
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
from llm.ollama_client import OllamaClient

variants = [("C) modo crudo ChatML con bloque de razonamiento vacío", "C")]
if comparar:
    variants = [("A) solo think:false", "A"), ("B) think:false + /no_think", "B")] + variants
for name, kind in variants:
    msgs = [{"role": "system", "content": system + ("\n\n/no_think" if kind == "B" else "")},
            {"role": "user", "content": "PROBLEMA COMÚN:\n" + problem}]
    t0 = time.time()
    c = OllamaClient(model, think=False, raw_chatml_no_think=(kind == "C"))
    r = c.chat(msgs, max_tokens=ntok, temperature=0.7, seed=1, agent_id="check")
    print(f"\n=== {name} · {time.time()-t0:.0f}s · {r.completion_tokens} tokens")
    print("content :", r.text[:400].replace("\n", " ⏎ "))
    print("razonamiento oculto quitado:", r.extra.get("hidden_reasoning_chars", 0), "caracteres")
    print("¿parece razonamiento visible? ->", "SÍ" if looks_like_reasoning(r.text) else "no (heurística)", flush=True)
