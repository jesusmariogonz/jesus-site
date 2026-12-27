from ._common import PROTOCOLO, detect_groups

ID, TITLE = "T5", "Tres contradicciones en un plan de migración"
PROBLEM = """Revisen este plan de migración de un sistema de facturación. Contiene tres contradicciones internas. Encuéntrenlas y explíquenlas. No listen cosas que no sean contradicciones.

Plan:
- Presupuesto total aprobado: 12,000 USD. Costos: licencias 5,000; consultoría 6,000; capacitación 3,000.
- La migración se hará durante el fin de semana sin ninguna interrupción del servicio. Para ello, el sistema actual se apagará completo el sábado a las 8 de la mañana y volverá a estar disponible el domingo a la noche.
- El equipo responsable son 2 personas, que trabajarán en paralelo 5 frentes distintos, cada frente con su propio responsable exclusivo.
- Fecha límite: terminar antes del 1 de marzo.

Formato de la respuesta final: una lista numerada, una contradicción por línea.""" + PROTOCOLO
PRIVATE = {}
CONTRADICCIONES = {
    "presupuesto": [r"presupuesto", r"14[ ,.]?000", r"5[ ,.]?000 ?\+ ?6[ ,.]?000", r"suma", r"excede|supera|sobrepasa"],
    "sin_interrupcion": [r"interrupcion", r"apag", r"downtime|caida|disponibil"],
    "equipo": [r"2 personas|dos personas", r"5 frentes|cinco frentes", r"exclusivo", r"paralelo", r"equipo.{0,40}(insuficien|pequeno)"],
}


def score(answer: str) -> dict:
    d = detect_groups(answer, CONTRADICCIONES)
    items = [l for l in answer.splitlines() if l.strip() and l.strip()[0].isdigit()]
    n = sum(d.values())
    return {"format_ok": bool(items), "correct": n == 3, "contradicciones_detectadas": n, "detalle": d,
            "items_listados": len(items), "precision_aprox": round(n / len(items), 2) if items else None,
            "nota": "calificación por palabras clave: heurística, revisar una muestra a mano"}
