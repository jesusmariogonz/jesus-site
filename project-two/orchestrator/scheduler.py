"""Planificador: decide qué agente corre ahora. Sin turnos rígidos.

Corre el agente que tiene mensajes pendientes de mayor prioridad; en empate,
el que lleva más tiempo sin correr. Si nadie tiene mensajes, la ejecución está
"quieta" y el orquestador la termina.
"""


class Scheduler:
    def __init__(self, agent_ids):
        self.order = list(agent_ids)
        self.last_run = {a: -1 for a in agent_ids}
        self.tick = 0

    def next_agent(self, broker):
        cands = []
        for a in self.order:
            p = broker.best_priority(a)
            if p is not None:
                cands.append((p, self.last_run[a], self.order.index(a), a))
        if not cands:
            return None
        cands.sort()
        chosen = cands[0][3]
        self.tick += 1
        self.last_run[chosen] = self.tick
        return chosen
