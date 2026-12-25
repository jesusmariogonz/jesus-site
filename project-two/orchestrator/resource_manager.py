"""Presupuestos y límites. Cualquier límite alcanzado detiene la ejecución."""
import time
from dataclasses import dataclass, field


@dataclass
class Budgets:
    max_messages: int = 20
    max_tokens_total: int = 6000
    max_tokens_per_agent: int = 3500
    max_seconds: float = 1800.0
    max_model_calls: int = 30
    max_files: int = 0
    max_tool_uses: int = 0
    max_tokens_per_reply: int = 400
    max_memory_value_chars: int = 2000
    max_memory_items: int = 50


class ResourceManager:
    def __init__(self, budgets: Budgets, clock=time.monotonic):
        self.b = budgets
        self.clock = clock
        self.t0 = clock()
        self.messages = 0
        self.model_calls = 0
        self.files = 0
        self.tool_uses = 0
        self.tokens = {}

    def total_tokens(self) -> int:
        return sum(self.tokens.values())

    def record_call(self, agent_id: str, prompt_tokens: int, completion_tokens: int):
        self.model_calls += 1
        self.tokens[agent_id] = self.tokens.get(agent_id, 0) + prompt_tokens + completion_tokens

    def record_message(self):
        self.messages += 1

    def elapsed(self) -> float:
        return self.clock() - self.t0

    def check(self) -> str | None:
        """Devuelve el motivo de parada si se alcanzó un límite, o None."""
        b = self.b
        if self.messages >= b.max_messages: return "limit:messages"
        if self.total_tokens() >= b.max_tokens_total: return "limit:tokens_total"
        if self.model_calls >= b.max_model_calls: return "limit:model_calls"
        if self.elapsed() >= b.max_seconds: return "limit:time"
        if self.files > b.max_files: return "limit:files"
        if self.tool_uses > b.max_tool_uses: return "limit:tool_uses"
        for a, t in self.tokens.items():
            if t >= b.max_tokens_per_agent: return f"limit:tokens_agent:{a}"
        return None

    def reply_cap(self, agent_id: str) -> int:
        """Tope de tokens de la próxima respuesta, sin pasarse de los presupuestos restantes."""
        b = self.b
        rest_total = b.max_tokens_total - self.total_tokens()
        rest_agent = b.max_tokens_per_agent - self.tokens.get(agent_id, 0)
        return max(0, min(b.max_tokens_per_reply, rest_total, rest_agent))

    def snapshot(self) -> dict:
        return {"messages": self.messages, "model_calls": self.model_calls,
                "tokens_total": self.total_tokens(), "tokens_by_agent": dict(self.tokens),
                "elapsed_s": round(self.elapsed(), 2)}
