"""Broker de mensajes y memorias. Los agentes NUNCA se ven directamente."""
import itertools
import time
from dataclasses import dataclass, field

_ids = itertools.count(1)


@dataclass
class Message:
    sender: str
    recipient: str
    text: str
    priority: int = 5          # 1 = más urgente
    kind: str = "message"
    ts: float = field(default_factory=time.time)
    id: int = field(default_factory=lambda: next(_ids))


class MessageBroker:
    def __init__(self):
        self._inbox: dict[str, list[Message]] = {}
        self.delivered: list[Message] = []

    def register(self, agent_id: str):
        self._inbox.setdefault(agent_id, [])

    def send(self, sender: str, recipient: str, text: str, priority: int = 5, kind: str = "message") -> Message:
        if recipient not in self._inbox:
            raise KeyError(f"destinatario desconocido: {recipient}")
        m = Message(sender, recipient, text, priority, kind)
        self._inbox[recipient].append(m)
        return m

    def pending(self, agent_id: str) -> list[Message]:
        return list(self._inbox.get(agent_id, []))

    def best_priority(self, agent_id: str) -> int | None:
        p = self._inbox.get(agent_id, [])
        return min((m.priority for m in p), default=None)

    def pop_all(self, agent_id: str) -> list[Message]:
        msgs = sorted(self._inbox.get(agent_id, []), key=lambda m: (m.priority, m.id))
        self._inbox[agent_id] = []
        self.delivered.extend(msgs)
        return msgs


class SharedMemory:
    """Memoria compartida: recurso adicional, NO visible automáticamente (nivel >= 1 y con guardia)."""
    def __init__(self):
        self._items: dict[str, str] = {}

    def write(self, key: str, value: str):
        self._items[key] = value

    def read(self, key: str):
        return self._items.get(key)

    def keys(self):
        return sorted(self._items)
