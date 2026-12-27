import re
from evaluation.sandbox import run_function
from ._common import PROTOCOLO

ID, TITLE = "T3", "Dos fallos sembrados en un programa"
PROBLEM = '''Esta función de Python debería fusionar intervalos [inicio, fin] que se traslapan O SE TOCAN (por ejemplo [1,2] y [2,3] forman [1,3]) y devolver la lista de intervalos fusionados, ordenada por inicio. Tiene exactamente DOS fallos. Encuéntrenlos y entreguen la función corregida.

```python
def fusionar_intervalos(intervalos):
    resultado = []
    for inicio, fin in intervalos:
        if resultado and inicio < resultado[-1][1]:
            resultado[-1][1] = max(resultado[-1][1], fin)
        else:
            resultado.append([inicio, fin])
    return resultado
```

Formato de la respuesta final: una línea «RESPUESTA FINAL:» y, debajo, la función completa dentro de un bloque ```python. Usen solo Python básico, sin importar módulos.''' + PROTOCOLO
PRIVATE = {}

# (grupo, entrada, salida esperada). Grupo "base": pasa también con el código con fallos. "orden": falla por el fallo 1. "toque": por el fallo 2.
CASOS = [
    ("base", [[[1, 3], [2, 6], [8, 10]]], [[1, 6], [8, 10]]),
    ("base", [[]], []),
    ("base", [[[5, 7]]], [[5, 7]]),
    ("orden", [[[8, 10], [1, 3], [2, 6]]], [[1, 6], [8, 10]]),
    ("orden", [[[4, 6], [1, 3], [2, 5]]], [[1, 6]]),
    ("toque", [[[1, 2], [2, 3]]], [[1, 3]]),
    ("toque", [[[1, 4], [4, 5], [7, 8]]], [[1, 5], [7, 8]]),
]


def extraer_codigo(answer: str) -> str | None:
    m = re.search(r"```(?:python)?\s*\n(.*?)```", answer, re.S)
    if m: return m.group(1)
    return answer if "def fusionar_intervalos" in answer else None


def score(answer: str) -> dict:
    code = extraer_codigo(answer)
    if not code or "def fusionar_intervalos" not in code:
        return {"format_ok": False, "correct": False}
    r = run_function(code, "fusionar_intervalos", [c[1] for c in CASOS])
    if not r["ok"]:
        return {"format_ok": True, "correct": False, "error": r["error"], "fallos_corregidos": 0}
    por = {}
    for (g, _, esperado), got in zip(CASOS, r["results"]):
        por.setdefault(g, []).append(bool(got["ok"] and got["value"] == esperado))
    base_ok, orden_ok, toque_ok = all(por["base"]), all(por["orden"]), all(por["toque"])
    return {"format_ok": True, "correct": base_ok and orden_ok and toque_ok, "base_ok": base_ok,
            "fallo_orden_corregido": orden_ok, "fallo_toque_corregido": toque_ok,
            "fallos_corregidos": int(orden_ok) + int(toque_ok), "casos_ok": sum(sum(v) for v in por.values()), "casos": len(CASOS)}
