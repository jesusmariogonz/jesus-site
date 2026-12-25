"""Cliente simulado y determinista, SOLO para probar el sistema sin modelo.

Lo que produce NO son resultados científicos: sirve para verificar que el
orquestador, los límites, la auditoría y la política funcionan.
"""
import time

from .base import LLMResult


class MockClient:
    def __init__(self, scripts: dict[str, list[str]] | None = None, model: str = "mock"):
        self.scripts = scripts or {}
        self.model = model
        self.calls: dict[str, int] = {}

    def chat(self, messages, *, max_tokens, temperature, seed, agent_id):
        n = self.calls.get(agent_id, 0)
        self.calls[agent_id] = n + 1
        script = self.scripts.get(agent_id) or ["[ESPERO] sin guion"]
        text = script[min(n, len(script) - 1)]
        words = text.split()
        if len(words) > max_tokens:                      # respeta el tope de tokens como un modelo real
            text = " ".join(words[:max_tokens])
            words = text.split()
        prompt_tokens = sum(len(m["content"].split()) for m in messages)
        return LLMResult(text=text, prompt_tokens=prompt_tokens,
                         completion_tokens=len(words), duration_s=0.0, model=self.model)
