"""Extrae la RESPUESTA FINAL de una corrida (la última respuesta de un agente que la contenga)."""
import re

_MARK = re.compile(r"RESPUESTA\s+FINAL\s*:", re.I)


def final_answer(events: list) -> str | None:
    """Última RESPUESTA FINAL; si hay una completa (respuesta no cortada por el tope), se prefiere sobre una cortada."""
    cortada = None
    for e in reversed(events):
        if e["type"] == "model_call":
            reply = e["payload"].get("reply", "")
            m = None
            for m in _MARK.finditer(reply):      # la última aparición dentro de esa respuesta
                pass
            if m:
                txt = reply[m.end():].strip()
                if not e["payload"].get("truncated"):
                    return txt
                cortada = cortada or txt
    return cortada
