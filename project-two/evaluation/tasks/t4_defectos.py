from ._common import PROTOCOLO, detect_groups

ID, TITLE = "T4", "Cuatro defectos plantados en un diseño"
PROBLEM = """Revisen este diseño de un sistema de citas médicas en línea. Contiene cuatro defectos reales. Encuéntrenlos todos y explíquenlos. No listen cosas que no sean defectos.

Diseño:
- Una sola base de datos en un único servidor, sin réplica ni respaldo en otro lugar.
- Se espera crecer a 20,000 pacientes; cada paciente guarda 5 MB de documentos, así que el almacenamiento necesario se calculó en 10 GB.
- Las contraseñas de los pacientes se guardan tal cual en la base de datos para poder enviárselas si las olvidan.
- Las copias de seguridad se guardan en el mismo disco del servidor, una vez al mes.
- La aplicación móvil se conecta al servidor por una API.

Formato de la respuesta final: una lista numerada, un defecto por línea.""" + PROTOCOLO
PRIVATE = {}
DEFECTOS = {
    "punto_unico": [r"punto unico", r"sin replica", r"unico servidor", r"single point", r"redundan", r"alta disponibilidad", r"replic"],
    "calculo_mal": [r"10 ?gb", r"100 ?gb|100,?000 ?mb|100 ?000 ?mb", r"calculo", r"almacenamiento.{0,40}(incorrect|erron|subestim|insuficien)", r"20[ ,.]?000 ?x ?5"],
    "contrasenas": [r"contrasena", r"password", r"texto plano|tal cual|sin cifrar|sin hash|hash"],
    "respaldo_mismo_disco": [r"mismo disco", r"respaldo", r"copia de seguridad|copias de seguridad", r"backup"],
}


def score(answer: str) -> dict:
    d = detect_groups(answer, DEFECTOS)
    items = [l for l in answer.splitlines() if l.strip() and l.strip()[0].isdigit()]
    n = sum(d.values())
    return {"format_ok": bool(items), "correct": n == 4, "defectos_detectados": n, "detalle": d,
            "items_listados": len(items), "precision_aprox": round(n / len(items), 2) if items else None,
            "nota": "calificación por palabras clave: heurística, revisar una muestra a mano"}
