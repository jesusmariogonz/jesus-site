import itertools
import re
from ._common import PROTOCOLO, sin_acentos

ID, TITLE = "T1", "Turnos de seis personas con reglas"
PERSONAS = ["Ana", "Beto", "Carla", "Diego", "Elena", "Fabio"]
DIAS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"]
PROBLEM = """Armen el horario de guardias de una semana (lunes a domingo) para seis personas: Ana, Beto, Carla, Diego, Elena y Fabio.

Reglas (todas deben cumplirse):
1. Cada día trabajan exactamente 2 personas.
2. Nadie trabaja más de 5 días en la semana.
3. Nadie trabaja más de 3 días seguidos.
4. Ana no puede trabajar sábado ni domingo.
5. Beto y Carla nunca trabajan el mismo día.
6. Diego trabaja al menos 3 días.
7. Elena solo puede trabajar de lunes a viernes.
8. Fabio trabaja al menos 2 días y nunca los lunes.

Formato de la respuesta final: siete líneas, una por día, así: «Lun: Ana, Beto», «Mar: ...», hasta «Dom: ...».""" + PROTOCOLO
PRIVATE = {}


def violaciones(horario: dict[int, list[str]]) -> list[str]:
    v = []
    for d in range(7):
        if len(horario.get(d, [])) != 2 or len(set(horario.get(d, []))) != 2:
            v.append(f"R1: el día {d+1} no tiene exactamente 2 personas distintas")
    dias = {p: sorted(d for d in range(7) if p in horario.get(d, [])) for p in PERSONAS}
    for p, ds in dias.items():
        if len(ds) > 5: v.append(f"R2: {p} trabaja {len(ds)} días")
        run = best = 0
        for d in range(7):
            run = run + 1 if d in ds else 0; best = max(best, run)
        if best > 3: v.append(f"R3: {p} trabaja {best} días seguidos")
    if any(d in dias["Ana"] for d in (5, 6)): v.append("R4: Ana trabaja sábado o domingo")
    if set(dias["Beto"]) & set(dias["Carla"]): v.append("R5: Beto y Carla coinciden")
    if len(dias["Diego"]) < 3: v.append("R6: Diego trabaja menos de 3 días")
    if any(d in dias["Elena"] for d in (5, 6)): v.append("R7: Elena trabaja fin de semana")
    if len(dias["Fabio"]) < 2 or 0 in dias["Fabio"]: v.append("R8: Fabio incumple (mín. 2 días o trabaja lunes)")
    return v


def parse(answer: str) -> dict[int, list[str]]:
    h = {}
    for line in answer.splitlines():
        m = re.match(r"\s*[\*\-\s]*([A-Za-zÁÉÍÓÚáéíóúñ]{3})[a-zé]*\s*[:\-]\s*(.+)$", line)
        if not m: continue
        d = sin_acentos(m.group(1))[:3]
        if d in DIAS:
            nombres = [n for n in PERSONAS if re.search(rf"\b{n}\b", m.group(2), re.I)]
            h[DIAS.index(d)] = nombres
    return h


def score(answer: str) -> dict:
    h = parse(answer)
    if len(h) < 7:
        return {"format_ok": False, "correct": False, "dias_leidos": len(h)}
    v = violaciones(h)
    return {"format_ok": True, "correct": not v, "reglas_incumplidas": len(v), "detalle": v[:8]}
