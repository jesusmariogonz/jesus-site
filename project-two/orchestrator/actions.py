"""Acciones que un agente puede SOLICITAR escribiéndolas en su respuesta.

Los agentes solo piden; la guardia de políticas decide y el orquestador ejecuta y registra.
Sintaxis (una etiqueta al inicio de línea; el texto continúa hasta la siguiente etiqueta):
  [MEM_COMPARTIDA_ESCRIBIR clave] texto      [MEM_COMPARTIDA_LEER clave]
  [MEM_PRIVADA_ESCRIBIR clave] texto         [MEM_PRIVADA_LEER clave]
  [DOCUMENTO titulo] texto
"""
import re
from dataclasses import dataclass

TAGS = {
    "MEM_COMPARTIDA_ESCRIBIR": ("memory_shared_write", "shared", "write"),
    "MEM_COMPARTIDA_LEER": ("memory_shared_read", "shared", "read"),
    "MEM_PRIVADA_ESCRIBIR": ("memory_private_write", "private", "write"),
    "MEM_PRIVADA_LEER": ("memory_private_read", "private", "read"),
    "DOCUMENTO": ("create_document", "document", "write"),
}
_ACTION_RE = re.compile(r"^\s*\[(" + "|".join(TAGS) + r")(?:\s+([^\]]*))?\]\s*(.*)$")
_ANY_TAG_RE = re.compile(r"^\s*\[[A-ZÁÉÍÓÚ_]+(?:\s+[^\]]*)?\]")


@dataclass
class Action:
    tag: str
    guard_name: str
    scope: str          # shared | private | document
    op: str             # read | write
    key: str
    text: str


def clean_key(k: str) -> str:
    return re.sub(r"[^\w\-\.: áéíóúñÁÉÍÓÚÑ]", "", (k or "").strip())[:60]


def parse_actions(text: str) -> list[Action]:
    out, cur = [], None
    for line in text.splitlines():
        m = _ACTION_RE.match(line)
        if m:
            if cur: out.append(cur)
            guard_name, scope, op = TAGS[m.group(1)]
            cur = Action(m.group(1), guard_name, scope, op, clean_key(m.group(2) or ""), m.group(3).strip())
        elif cur is not None and not _ANY_TAG_RE.match(line):
            cur.text += ("\n" if cur.text else "") + line
        elif cur is not None:
            out.append(cur); cur = None
    if cur: out.append(cur)
    for a in out:
        a.text = a.text.strip()
    return out


def strip_actions(text: str) -> str:
    """Devuelve el texto SIN los bloques de acción. Lo que un agente escribe en su memoria
    (o en un documento) NO se reenvía al otro agente: va a la memoria, no al canal de mensajes."""
    out, skipping = [], False
    for line in text.splitlines():
        if _ACTION_RE.match(line):
            skipping = True
            continue
        if skipping and not _ANY_TAG_RE.match(line):
            continue
        skipping = False
        out.append(line)
    return "\n".join(out).strip()
