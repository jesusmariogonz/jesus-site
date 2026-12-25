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
from .reasoning import strip_think_blocks


class OllamaClient:
    def __init__(self, model: str, base_url: str = "http://127.0.0.1:11434",
                 think: bool = False, timeout_s: float = 600.0, num_ctx: int = 4096):
        self.model = model
        self.num_ctx = int(num_ctx)          # ventana de contexto fija y registrada (si el prompt la excede, Ollama recorta)
        self.context_limit = self.num_ctx
        self.base_url = base_url.rstrip("/")
        self.think = think
        self.timeout_s = timeout_s

    def build_payload(self, messages, max_tokens, temperature, seed):
        options = {"num_predict": int(max_tokens), "temperature": float(temperature), "num_ctx": self.num_ctx}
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
        msg = data.get("message", {})
        text, removed = strip_think_blocks(msg.get("content", ""))
        hidden = removed + len(msg.get("thinking") or "")
        return LLMResult(
            text=text,
            prompt_tokens=int(data.get("prompt_eval_count", 0)),
            completion_tokens=int(data.get("eval_count", 0)),
            duration_s=time.monotonic() - t0,
            model=data.get("model", self.model),
            extra={"hidden_reasoning_chars": hidden} if hidden else {},
        )

    def describe(self) -> dict:
        """Versión de Ollama y huella (digest) del modelo, para la reproducibilidad.
        POR VALIDAR contra una instalación real de Ollama; si falla, devuelve el error en vez de inventar."""
        info = {"model": self.model, "base_url": self.base_url, "num_ctx": self.num_ctx, "think": self.think}
        try:
            with urllib.request.urlopen(f"{self.base_url}/api/version", timeout=10) as r:
                info["ollama_version"] = json.loads(r.read()).get("version")
            with urllib.request.urlopen(f"{self.base_url}/api/tags", timeout=10) as r:
                for m in json.loads(r.read()).get("models", []):
                    if m.get("name") == self.model or m.get("model") == self.model:
                        info["digest"] = m.get("digest")
        except Exception as e:
            info["describe_error"] = str(e)[:200]
        return info
