"""Agente: identidad, rol, contexto y memoria PROPIOS. No comparte estado con otro agente."""
from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class Agent:
    agent_id: str
    role: str
    system_prompt: str
    token_budget: int
    capabilities: frozenset = frozenset()
    max_context_messages: int = 12
    status: str = "idle"                       # idle | running | done | stopped
    history: list = field(default_factory=list)          # [{role, content}] solo de ESTE agente
    private_memory: dict = field(default_factory=dict)   # memoria privada, jamás compartida

    def build_messages(self, inbox_texts: list[str]) -> list[dict]:
        for t in inbox_texts:
            self.history.append({"role": "user", "content": t})
        # El primer mensaje (el problema común) se conserva SIEMPRE; del resto, solo los más recientes.
        # (Antes, al pasar de ~12 mensajes el agente olvidaba el problema.)
        if len(self.history) > self.max_context_messages:
            recent = [self.history[0]] + self.history[-(self.max_context_messages - 1):]
        else:
            recent = list(self.history)
        return [{"role": "system", "content": self.system_prompt}] + recent

    def record_reply(self, text: str):
        self.history.append({"role": "assistant", "content": text})


def load_prompt(name: str) -> str:
    return (Path(__file__).parent / "prompts" / name).read_text(encoding="utf-8")


def load_capabilities(level: int) -> str:
    """Instrucciones de capacidades según el nivel; las fija el administrador, no el agente."""
    if level < 1:
        return ""
    return (Path(__file__).parent / "prompts" / "capabilities_level1.md").read_text(encoding="utf-8")
