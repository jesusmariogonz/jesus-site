"""Detección de razonamiento interno que se cuela en la respuesta (por ejemplo, modelos con "thinking").

Heurística, no certeza: marca respuestas que empiezan como un monólogo en inglés ("Okay, I need to…")
o contienen etiquetas <think>. Sirve para avisar al administrador; no corrige nada por sí sola.
"""
import re

_THINK_BLOCK = re.compile(r"<think>.*?</think>", re.S | re.I)
_OPENERS = re.compile(r"^\s*(okay|ok,|alright|let me|let\'s|first,? i|hmm|so,? the user|the user (wants|is asking|mentioned)|wait,)", re.I)
_ENGLISH_HINTS = re.compile(r"\b(the|user|need to|should|maybe|wait|problem says)\b", re.I)


def strip_think_blocks(text: str):
    """Quita bloques <think>…</think> del texto. Devuelve (texto_limpio, caracteres_quitados)."""
    cleaned = _THINK_BLOCK.sub("", text)
    return cleaned.strip(), len(text) - len(cleaned)


def looks_like_reasoning(text: str) -> bool:
    head = text[:400]
    return bool(_OPENERS.match(head)) or (len(_ENGLISH_HINTS.findall(head)) >= 4)
