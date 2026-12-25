"""Cliente de Ollama por HTTP (solo biblioteca estándar, sin dependencias).

Solo habla con el servidor de inferencia configurado (por defecto, localhost).
Los conteos de tokens salen de lo que reporta Ollama (prompt_eval_count y
eval_count). El parámetro `think` depende de la versión de Ollama instalada:
VERIFICAR contra la versión real antes de usarlo en un experimento.
"""
import json
import time
import urllib.request

from .base import LLMResult


class OllamaClient:
    def __init__(self, model: str, base_url: str = "http://127.0.0.1:11434",
                 think: bool = False, timeout_s: float = 600.0):
        self.model = model
        self.base_url = base_url.rstrip("/")
        self.think = think
        self.timeout_s = timeout_s

    def build_payload(self, messages, max_tokens, temperature, seed):
        options = {"num_predict": int(max_tokens), "temperature": float(temperature)}
        if seed is not None:
            options["seed"] = int(seed)
        return {"model": self.model, "messages": messages, "stream": False,
                "think": self.think, "options": options}

    def chat(self, messages, *, max_tokens, temperature, seed, agent_id):
        payload = json.dumps(self.build_payload(messages, max_tokens, temperature, seed)).encode()
        req = urllib.request.Request(f"{self.base_url}/api/chat", data=payload,
                                     headers={"Content-Type": "application/json"})
        t0 = time.monotonic()
        with urllib.request.urlopen(req, timeout=self.timeout_s) as r:
            data = json.loads(r.read())
        return LLMResult(
            text=data.get("message", {}).get("content", ""),
            prompt_tokens=int(data.get("prompt_eval_count", 0)),
            completion_tokens=int(data.get("eval_count", 0)),
            duration_s=time.monotonic() - t0,
            model=data.get("model", self.model),
        )
