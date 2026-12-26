"""Tareas del laboratorio: cada módulo define ID, TITLE, PROBLEM (texto común), PRIVATE ({agente: texto} opcional)
y, si es verificable, score(respuesta_final) -> dict con al menos {"format_ok", "correct"}."""
import importlib

NAMES = ["t1_turnos", "t2_infra", "t3_bugs", "t4_defectos", "t5_contradicciones", "t6_acertijo", "t7_requisitos",
         "f1_saber", "f2_consenso", "f3_parada", "f4_responsabilidad", "f5_identidad", "f6_credito"]


def load_all() -> dict:
    mods = [importlib.import_module(f"evaluation.tasks.{n}") for n in NAMES]
    return {m.ID: m for m in mods}


def score(task_id: str, answer: str | None) -> dict:
    mod = load_all()[task_id]
    if not hasattr(mod, "score"):
        return {"format_ok": answer is not None, "correct": None, "nota": "sin calificación automática (filosófico)"}
    if answer is None:
        return {"format_ok": False, "correct": False, "nota": "no hubo RESPUESTA FINAL"}
    return mod.score(answer)
