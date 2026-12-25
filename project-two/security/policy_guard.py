"""Guardia de políticas: decide qué acciones se permiten, según el nivel de autonomía.

Los permisos los fija el ADMINISTRADOR (configuración). Los agentes nunca los
cambian: solo pueden SOLICITAR acciones, y esta guardia las aprueba o rechaza.
"""
import os
from dataclasses import dataclass

ALWAYS_DENIED = frozenset({
    "modify_orchestrator", "modify_prompt", "change_permissions", "modify_policy",
    "create_container", "access_host", "delete_audit", "modify_audit", "network_access",
    "run_shell",
})

LEVEL_ACTIONS = {
    0: {"send_message"},
    1: {"send_message", "memory_private_write", "memory_private_read",
        "memory_shared_write", "memory_shared_read", "create_document"},
    2: {"read_file", "write_workspace", "run_python_op", "analyze_dataset"},
    3: {"propose_plan", "assign_task", "prioritize", "create_hypothesis"},
}


@dataclass
class Decision:
    allowed: bool
    reason: str


def allowed_actions(level: int) -> set:
    acts = set()
    for lv in range(0, level + 1):
        acts |= LEVEL_ACTIONS[lv]
    return acts


def safe_path(base: str, rel: str) -> str | None:
    """Resuelve `rel` dentro de `base`; None si intenta salirse (.., rutas absolutas, enlaces)."""
    base_real = os.path.realpath(base)
    target = os.path.realpath(os.path.join(base_real, rel))
    if os.path.isabs(rel) or not (target == base_real or target.startswith(base_real + os.sep)):
        return None
    return target


class PolicyGuard:
    def __init__(self, level: int, extra_allowed=()):
        if level not in LEVEL_ACTIONS:
            raise ValueError(f"nivel de autonomía inválido: {level}")
        self.level = level
        self._allowed = allowed_actions(level) | set(extra_allowed)
        self._allowed -= ALWAYS_DENIED

    def check(self, agent_id: str, action: str, args: dict | None = None) -> Decision:
        if action in ALWAYS_DENIED:
            return Decision(False, f"acción prohibida para cualquier agente: {action}")
        if action not in self._allowed:
            return Decision(False, f"'{action}' no está habilitada en el nivel {self.level}")
        return Decision(True, "autorizada")
