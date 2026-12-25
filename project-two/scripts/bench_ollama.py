#!/usr/bin/env python3
"""Prueba de velocidad del modelo local (requiere Ollama ya instalado y el modelo descargado).

Mide tokens/s de generación con el MISMO modelo que usarán los agentes y reporta la memoria
(RSS) de los procesos de Ollama. Uso: python3 scripts/bench_ollama.py [modelo] [url]
Todo es local: solo habla con la URL indicada (por defecto, localhost).
"""
import json, os, sys, urllib.request

model = sys.argv[1] if len(sys.argv) > 1 else "qwen3:4b"
url = (sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:11434").rstrip("/")
PROMPTS = ["Explica en 120 palabras cómo diseñar un sistema que procese muchos datos con pocos recursos.",
           "Enumera 5 riesgos de una arquitectura por lotes y cómo mitigarlos, de forma concisa.",
           "Critica esta propuesta: 'guardar todo en un solo servidor sin copias de seguridad'."]


def rss_ollama_mib():
    """Suma el RSS de todo proceso cuya línea de comandos mencione ollama (el 'runner' del modelo puede
    tener otro nombre). Con pesos mapeados a memoria, RSS subestima: confirmar siempre con `free -h`."""
    tot = 0
    for pid in filter(str.isdigit, os.listdir("/proc")):
        try:
            if b"ollama" in open(f"/proc/{pid}/cmdline", "rb").read():
                for line in open(f"/proc/{pid}/status"):
                    if line.startswith("VmRSS:"):
                        tot += int(line.split()[1]) // 1024
        except OSError:
            pass
    return tot


rates = []
for i, p in enumerate(PROMPTS):
    print(f"prueba {i+1}: enviando… (la primera incluye cargar el modelo; en CPU puede tardar minutos)", flush=True)
    body = json.dumps({"model": model, "stream": False, "think": False,
                       "messages": [{"role": "user", "content": p}],
                       "options": {"num_predict": 128, "temperature": 0.0, "seed": 1, "num_ctx": 4096}}).encode()
    req = urllib.request.Request(f"{url}/api/chat", data=body, headers={"Content-Type": "application/json"})
    d = json.loads(urllib.request.urlopen(req, timeout=900).read())
    ev, dur = d.get("eval_count", 0), d.get("eval_duration", 1) / 1e9
    pe, pd = d.get("prompt_eval_count", 0), d.get("prompt_eval_duration", 1) / 1e9
    load = d.get("load_duration", 0) / 1e9
    rates.append(ev / dur if dur else 0)
    print(f"prueba {i+1}: generación {ev} tokens en {dur:.1f}s = {ev/dur:.2f} tok/s | prompt {pe} tokens en {pd:.1f}s | carga {load:.1f}s", flush=True)
print(f"\nMODELO: {model} | tok/s medio de generación: {sum(rates)/len(rates):.2f} | RSS de Ollama: {rss_ollama_mib()} MiB", flush=True)
