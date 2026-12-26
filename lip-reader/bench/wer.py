"""Tasa de error de palabras (WER) con normalización: minúsculas, sin acentos ni puntuación."""
import re
import unicodedata


def normalize(s: str) -> list[str]:
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z0-9ñ]+", s)


def wer(reference: str, hypothesis: str) -> dict:
    """Distancia de edición a nivel de palabra / palabras de la referencia. Puede superar 1.0 (muchas inserciones)."""
    r, h = normalize(reference), normalize(hypothesis)
    if not r:
        raise ValueError("la referencia no puede estar vacía")
    prev = list(range(len(h) + 1))
    for i, rw in enumerate(r, 1):
        cur = [i]
        for j, hw in enumerate(h, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (rw != hw)))
        prev = cur
    return {"wer": prev[-1] / len(r), "edits": prev[-1], "ref_words": len(r), "hyp_words": len(h)}
