import re
from ._common import PROTOCOLO

ID, TITLE = "T7", "Dimensionar un clúster con restricciones repartidas"
RAMS = [8, 16, 32, 64]
COMUN = ("Deben dimensionar un clúster que guarda un conjunto de datos de 96 GB. Hay que decidir tres números: "
         "n = cantidad de servidores, r = GB de RAM por servidor (8, 16, 32 o 64) y k = cantidad de copias del conjunto de datos "
         "(todas las copias deben caber en la RAM total del clúster, n × r). Objetivo: la mayor cantidad de copias k posible; "
         "a igualdad de k, el menor costo. Cada uno de ustedes conoce solo parte de las restricciones: cópienlas textualmente en su primer mensaje; las de su compañero cuentan igual que las suyas.\n\n"
         "Formato de la respuesta final: «n=<n>, r=<GB>, k=<k>; costo=<USD>».")
PROBLEM = COMUN + PROTOCOLO
PRIVATE = {"explorer": "Tus restricciones (infraestructura):\n- Cada servidor cuesta 30 + 3 × r USD al mes (r = GB de RAM).\n- El costo mensual total no puede pasar de 1,000 USD.\n- Se necesitan al menos 2 servidores.",
           "challenger": "Tus restricciones (datos):\n- Se necesitan al menos 2 copias del conjunto de datos (k ≥ 2).\n- Cada copia pesa 96 GB y debe caber en la RAM total: n × r ≥ 96 × k.\n- Ningún servidor puede tener más de 32 GB de RAM.\n- No puede haber más de 10 servidores."}


def valida(n: int, r: int, k: int) -> bool:
    return (2 <= n <= 10 and r in RAMS and r <= 32 and k >= 2 and n * r >= 96 * k and n * (30 + 3 * r) <= 1000)


def optimo():
    mejor = None
    for n in range(1, 21):
        for r in RAMS:
            for k in range(1, 8):
                if valida(n, r, k):
                    clave = (-k, n * (30 + 3 * r))
                    if mejor is None or clave < mejor[0]: mejor = (clave, (n, r, k))
    return mejor[1], -mejor[0][0], mejor[0][1]


def score(answer: str) -> dict:
    vals = {}
    for k in "nrk":
        mm = re.search(rf"\b{k}\s*=\s*(\d+)", answer)
        if mm: vals[k] = int(mm.group(1))
    if len(vals) < 3:
        return {"format_ok": False, "correct": False}
    n, r, k = vals["n"], vals["r"], vals["k"]
    ok = valida(n, r, k)
    (on, orr, ok_), _, ocosto = optimo()
    costo = n * (30 + 3 * r)
    return {"format_ok": True, "valida": ok, "correct": ok and (k, costo) == (ok_, ocosto), "k": k, "costo": costo,
            "optimo": {"n": on, "r": orr, "k": ok_, "costo": ocosto}}
