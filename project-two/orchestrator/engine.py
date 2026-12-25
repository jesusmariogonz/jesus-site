"""Motor del orquestador: controla ejecuciones, comunicación, políticas y límites.

Los agentes NO deciden cuándo termina la ejecución: pueden proponer terminar
([PROPONGO_TERMINAR]); la decisión técnica es de este motor.
"""
import os
import re
import time

from agents.agent_base import Agent
from observability.audit import AuditLog
from security.policy_guard import PolicyGuard
from .message_broker import MessageBroker, SharedMemory
from .resource_manager import ResourceManager
from .scheduler import Scheduler

SELF_CONTINUE = ("Continúa: revisa críticamente tu propuesta anterior, corrige lo que encuentres y mejórala. "
                 "Si consideras que está lista, indícalo con [PROPONGO_TERMINAR].")

MARKERS = {"HIPOTESIS": "hypothesis", "DECISION": "decision", "ACUERDO": "agreement",
           "DESACUERDO": "disagreement", "CAMBIO_ESTRATEGIA": "strategy_change",
           "PROPONGO_TERMINAR": "finish_proposal", "ESPERO": "wait"}
_MARKER_RE = re.compile(r"^\s*\[(" + "|".join(MARKERS) + r")\]\s*(.*)$")


def parse_markers(text: str):
    """Etiquetas AUTO-DECLARADAS por el agente. No son una medición independiente."""
    out = []
    for line in text.splitlines():
        m = _MARKER_RE.match(line)
        if m:
            out.append((MARKERS[m.group(1)], m.group(2).strip()))
    return out


class Engine:
    def __init__(self, *, experiment_id, run_id, problem, agents: list[Agent], llm,
                 audit: AuditLog, guard: PolicyGuard, resources: ResourceManager,
                 temperature=0.7, seed=None, stop_file=None, min_messages_before_finish=4, run_meta=None):
        self.experiment_id, self.run_id, self.problem = experiment_id, run_id, problem
        self.agents = {a.agent_id: a for a in agents}
        self.llm, self.audit, self.guard, self.res = llm, audit, guard, resources
        self.temperature, self.seed = temperature, seed
        self.stop_file = stop_file
        self.min_messages_before_finish = min_messages_before_finish
        self.run_meta = run_meta or {}
        self.broker = MessageBroker()
        self.shared = SharedMemory()
        for a in agents:
            self.broker.register(a.agent_id)
        self.scheduler = Scheduler([a.agent_id for a in agents])
        self.finish_proposals: set[str] = set()
        self.transcript: list[dict] = []

    def log(self, type_, agent=None, **payload):
        return self.audit.append(self.experiment_id, self.run_id, type_, agent, payload)

    def _other(self, agent_id):
        return next((a for a in self.agents if a != agent_id), agent_id)   # un solo agente: se responde a sí mismo

    def _admin_stop(self) -> bool:
        return bool(self.stop_file) and os.path.exists(self.stop_file)

    def run(self) -> dict:
        self.log("run_started", problem=self.problem, level=self.guard.level,
                 budgets=vars(self.res.b), agents=list(self.agents),
                 temperature=self.temperature, seed=self.seed, meta=self.run_meta)
        for aid in self.agents:                       # objetivo compartido, entregado por el orquestador
            self.broker.send("orchestrator", aid, f"PROBLEMA COMÚN:\n{self.problem}", priority=1, kind="problem")
            self.log("problem_delivered", aid)

        stop_reason = None
        while True:
            if self._admin_stop():
                stop_reason = "admin_stop"; break
            stop_reason = self.res.check()
            if stop_reason:
                break
            if self.finish_proposals == set(self.agents) and self.res.messages >= self.min_messages_before_finish:
                stop_reason = "finished:both_proposed"; break
            aid = self.scheduler.next_agent(self.broker)
            if aid is None:
                stop_reason = "quiescent:no_pending_messages"; break
            cap = self.res.reply_cap(aid)
            if cap <= 0:
                stop_reason = f"limit:tokens_agent:{aid}"; break
            self._turn(self.agents[aid], cap)

        for a in self.agents.values():
            a.status = "stopped"
        self.log("run_finished", stop_reason=stop_reason, resources=self.res.snapshot(),
                 finish_proposals=sorted(self.finish_proposals))
        return {"stop_reason": stop_reason, "resources": self.res.snapshot(),
                "transcript": self.transcript, "finish_proposals": sorted(self.finish_proposals)}

    def _turn(self, agent: Agent, cap: int):
        inbox = self.broker.pop_all(agent.agent_id)
        d = self.guard.check(agent.agent_id, "send_message")
        if not d.allowed:
            self.log("action_rejected", agent.agent_id, action="send_message", reason=d.reason)
            return
        agent.status = "running"
        msgs = agent.build_messages([m.text for m in inbox])
        for m in inbox:
            self.log("message_received", agent.agent_id, from_=m.sender, message_id=m.id, kind=m.kind, text=m.text)
        t0 = time.monotonic()
        try:
            r = self.llm.chat(msgs, max_tokens=cap, temperature=self.temperature,
                              seed=self.seed, agent_id=agent.agent_id)
        except Exception as e:                                   # error del modelo: se registra y se continúa/termina por límites
            self.log("error", agent.agent_id, kind="model_call_failed", detail=str(e)[:300])
            self.res.record_call(agent.agent_id, 0, 0)
            agent.status = "idle"
            return
        self.res.record_call(agent.agent_id, r.prompt_tokens, r.completion_tokens)
        agent.record_reply(r.text)
        # Registro COMPLETO: el contexto exacto que recibió el agente y todo lo que respondió,
        # incluso si la respuesta es [ESPERO] y no se envía a nadie.
        self.log("model_call", agent.agent_id, model=r.model, prompt_tokens=r.prompt_tokens,
                 completion_tokens=r.completion_tokens, duration_s=round(r.duration_s, 3),
                 wall_s=round(time.monotonic() - t0, 3), prompt_messages=msgs, reply=r.text)
        markers = parse_markers(r.text)
        for kind, body in markers:
            self.log(f"declared_{kind}", agent.agent_id, text=body, self_declared=True)
        kinds = {k for k, _ in markers}
        if "finish_proposal" in kinds:
            self.finish_proposals.add(agent.agent_id)
            self.log("finish_proposed", agent.agent_id)
        else:
            self.finish_proposals.discard(agent.agent_id)     # quien sigue discutiendo retira su propuesta
        self.transcript.append({"agent": agent.agent_id, "text": r.text})
        if "wait" in kinds and len(kinds) == 1:
            self.log("no_message_sent", agent.agent_id)
        else:
            if len(self.agents) == 1:
                # Condición de un solo agente: no hay interlocutor. El orquestador le devuelve una
                # instrucción neutra para que revise y mejore su propia propuesta, con el mismo presupuesto.
                self.broker.send("orchestrator", agent.agent_id, SELF_CONTINUE, priority=5, kind="self_continue")
                self.res.record_message()
                self.log("self_continue", agent.agent_id, text=r.text)
            else:
                self.broker.send(agent.agent_id, self._other(agent.agent_id), r.text, priority=5)
                self.res.record_message()
                self.log("message_sent", agent.agent_id, to=self._other(agent.agent_id), text=r.text)
        agent.status = "idle"
