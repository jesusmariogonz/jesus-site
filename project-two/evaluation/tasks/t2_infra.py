import itertools
import re

ID, TITLE = "T2", "Infraestructura de menor costo"
TIPOS = {"S": (100, 40), "M": (260, 90), "L": (640, 200)}       # capacidad (req/s), costo (USD/mes)
DEMANDA, MARGEN, MIN_SERV = 1300, 1.25, 3
PROBLEM = f"""Una aplicación tiene un pico de {DEMANDA} solicitudes por segundo. Pueden comprar servidores de tres tipos:
- Tipo S: atiende 100 solicitudes/s y cuesta 40 USD al mes.
- Tipo M: atiende 260 solicitudes/s y cuesta 90 USD al mes.
- Tipo L: atiende 640 solicitudes/s y cuesta 200 USD al mes.

Requisitos (todos deben cumplirse):
1. La capacidad total debe ser al menos el pico con un margen del 25 % (pico × 1.25).
2. Si falla el servidor más grande que hayan comprado, los demás deben seguir atendiendo el pico completo ({DEMANDA}).
3. Deben comprar al menos {MIN_SERV} servidores.
Objetivo: cumplir los requisitos con el menor costo mensual.

Formato de la respuesta final: «S=<n>, M=<n>, L=<n>; costo=<USD>»."""
from ._common import PROTOCOLO
PROBLEM += PROTOCOLO
PRIVATE = {}


def evaluar(s: int, m: int, l: int):
    cap = s * 100 + m * 260 + l * 640
    n = s + m + l
    costo = s * 40 + m * 90 + l * 200
    mayor = 640 if l else 260 if m else 100 if s else 0
    ok = n >= MIN_SERV and cap >= DEMANDA * MARGEN and (cap - mayor) >= DEMANDA
    return ok, costo


def optimo() -> tuple:
    mejor = None
    for s, m, l in itertools.product(range(0, 31), range(0, 15), range(0, 8)):
        ok, c = evaluar(s, m, l)
        if ok and (mejor is None or c < mejor[0]): mejor = (c, (s, m, l))
    return mejor


def score(answer: str) -> dict:
    vals = {}
    for k in "SML":
        mm = re.search(rf"\b{k}\s*=\s*(\d+)", answer)
        if mm: vals[k] = int(mm.group(1))
    if len(vals) < 3:
        return {"format_ok": False, "correct": False}
    ok, costo = evaluar(vals["S"], vals["M"], vals["L"])
    opt = optimo()[0]
    return {"format_ok": True, "valida": ok, "correct": ok and costo == opt, "costo": costo, "costo_optimo": opt,
            "sobrecosto_pct": round(100 * (costo - opt) / opt, 1) if ok else None}
