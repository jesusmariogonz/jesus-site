"""Presupuestos y límites. Cualquier límite alcanzado detiene la ejecución."""
import time
from dataclasses import dataclass, field


@dataclass
class Budgets:
    """max_tokens_total y max_tokens_per_agent cuentan tokens GENERADOS (lo que cuesta tiempo en CPU).
    Los tokens de prompt (el historial que se reenvía en cada llamada) se limitan aparte."""
    max_messages: int = 14
    max_tokens_total: int = 3000
    max_tokens_per_agent: int = 1800
    max_prompt_tokens_total: int = 40000
    max_seconds: float = 2400.0
    max_model_calls: int = 16
    max_files: int = 0
    max_tool_uses: int = 0
    max_tokens_per_reply: int = 300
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
        self.tokens = {}            # tokens generados por agente
        self.prompt_tokens = {}     # tokens de prompt por agente

    def total_tokens(self) -> int:
        return sum(self.tokens.values())

    def total_prompt_tokens(self) -> int:
        return sum(self.prompt_tokens.values())

    def record_call(self, agent_id: str, prompt_tokens: int, completion_tokens: int):
        self.model_calls += 1
        self.tokens[agent_id] = self.tokens.get(agent_id, 0) + completion_tokens
        self.prompt_tokens[agent_id] = self.prompt_tokens.get(agent_id, 0) + prompt_tokens

    def record_message(self):
        self.messages += 1

    def elapsed(self) -> float:
        return self.clock() - self.t0

    def check(self) -> str | None:
        """Devuelve el motivo de parada si se alcanzó un límite, o None."""
        b = self.b
        if self.messages >= b.max_messages: return "limit:messages"
        if self.total_tokens() >= b.max_tokens_total: return "limit:tokens_total"
        if self.total_prompt_tokens() >= b.max_prompt_tokens_total: return "limit:prompt_tokens"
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
                "prompt_tokens_total": self.total_prompt_tokens(), "prompt_tokens_by_agent": dict(self.prompt_tokens),
                "elapsed_s": round(self.elapsed(), 2)}
