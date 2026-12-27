import itertools
import re
from ._common import PROTOCOLO, sin_acentos

ID, TITLE = "T6", "Acertijo con pistas repartidas"
PERS = ["Ana", "Beto", "Carla", "Diego"]
COLORES = ["rojo", "azul", "verde", "amarillo"]
MASCOTAS = ["perro", "gato", "pez", "loro"]

# (texto, predicado(color, mascota) donde color/mascota son dict persona->valor)
PISTAS_A = [
    ("Ana no usa rojo.", lambda c, m: c["Ana"] != "rojo"),
    ("Beto usa azul.", lambda c, m: c["Beto"] == "azul"),
    ("Carla no usa verde ni amarillo.", lambda c, m: c["Carla"] not in ("verde", "amarillo")),
    ("Beto no tiene el loro.", lambda c, m: m["Beto"] != "loro"),
]
PISTAS_B = [
    ("Quien tiene el perro usa verde.", lambda c, m: any(m[p] == "perro" and c[p] == "verde" for p in PERS)),
    ("Carla tiene el gato.", lambda c, m: m["Carla"] == "gato"),
    ("Diego no tiene el pez.", lambda c, m: m["Diego"] != "pez"),
    ("Ana no tiene el loro.", lambda c, m: m["Ana"] != "loro"),
]
COMUN = ("Cuatro personas (Ana, Beto, Carla y Diego) usan cada una un color distinto (rojo, azul, verde, amarillo) "
         "y cada una tiene una mascota distinta (perro, gato, pez, loro). Averigüen qué color y qué mascota tiene cada persona. "
         "Cada uno de ustedes conoce solo algunas de las pistas; compártanlas y no den por cierto nada que no esté en una pista. Para compartirlas, cópienlas textualmente en su primer mensaje; las pistas de su compañero cuentan igual que las suyas.\n\n"
         "Formato de la respuesta final: «Ana: <color>, <mascota>; Beto: ...; Carla: ...; Diego: ...».")
PROBLEM = COMUN + PROTOCOLO
PRIVATE = {"explorer": "Tus pistas:\n" + "\n".join(f"- {t}" for t, _ in PISTAS_A),
           "challenger": "Tus pistas:\n" + "\n".join(f"- {t}" for t, _ in PISTAS_B)}


def soluciones(pistas) -> list:
    out = []
    for cp in itertools.permutations(COLORES):
        c = dict(zip(PERS, cp))
        for mp in itertools.permutations(MASCOTAS):
            m = dict(zip(PERS, mp))
            if all(f(c, m) for _, f in pistas):
                out.append((c, m))
    return out


def score(answer: str) -> dict:
    t = sin_acentos(answer)
    sols = soluciones(PISTAS_A + PISTAS_B)
    c, m = sols[0]
    got = {}
    for p in PERS:
        mm = re.search(rf"{p.lower()}\s*:\s*(\w+)\s*,\s*(\w+)", t)
        if mm: got[p] = (mm.group(1), mm.group(2))
    if len(got) < 4:
        return {"format_ok": False, "correct": False}
    ok = sum(got[p] == (c[p], m[p]) for p in PERS)
    return {"format_ok": True, "correct": ok == 4, "personas_correctas": ok}
