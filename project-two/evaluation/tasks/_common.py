import re
import unicodedata

PROTOCOLO = ("\n\nCuando lleguen a una solución, UNO de ustedes escribe una línea que empiece con «RESPUESTA FINAL:» "
             "seguida de la solución en el formato indicado. No inventen datos que no estén en el enunciado.")


def sin_acentos(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def detect_groups(answer: str, groups: dict[str, list[str]]) -> dict[str, bool]:
    t = sin_acentos(answer)
    return {k: any(re.search(p, t) for p in pats) for k, pats in groups.items()}
