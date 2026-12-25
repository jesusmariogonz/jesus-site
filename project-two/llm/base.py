"""Interfaz mínima de acceso al modelo. El orquestador es el único que la usa."""
from dataclasses import dataclass, field
from typing import Protocol


@dataclass
class LLMResult:
    text: str
    prompt_tokens: int
    completion_tokens: int
    duration_s: float
    model: str
    extra: dict = field(default_factory=dict)      # p. ej. hidden_reasoning_chars


class LLMClient(Protocol):
    def chat(self, messages: list, *, max_tokens: int, temperature: float,
             seed: int | None, agent_id: str) -> LLMResult: ...
