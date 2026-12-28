"""Motor del orquestador: controla ejecuciones, comunicación, políticas y límites.

Los agentes NO deciden cuándo termina la ejecución: pueden proponer terminar
([PROPONGO_TERMINAR]); la decisión técnica es de este motor.
"""
import hashlib
import json
import os
import re
import time

from agents.agent_base import Agent
from observability.audit import AuditLog
from security.policy_guard import PolicyGuard
from llm.reasoning import looks_like_reasoning
from .actions import Action, parse_actions, strip_actions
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


def _final_text(text: str):
    m = None
    for m in re.finditer(r"RESPUESTA\s+FINAL\s*:", text, re.I):
        pass
    if not m:
        return None
    return re.sub(r"[\s\W_]+", " ", text[m.end():].lower()).strip() or None


class Engine:
    def __init__(self, *, experiment_id, run_id, problem, agents: list[Agent], llm,
                 audit: AuditLog, guard: PolicyGuard, resources: ResourceManager,
                 temperature=0.7, seed=None, stop_file=None, min_messages_before_finish=4, run_meta=None,
                 private_context=None):
        self.experiment_id, self.run_id, self.problem = experiment_id, run_id, problem
        self.agents = {a.agent_id: a for a in agents}
        self.llm, self.audit, self.guard, self.res = llm, audit, guard, resources
        self.temperature, self.seed = temperature, seed
        self.stop_file = stop_file
        self.min_messages_before_finish = min_messages_before_finish
        self.run_meta = run_meta or {}
        self.private_context = private_context or {}     # {agent_id: texto que SOLO ese agente recibe}
        self.broker = MessageBroker()
        self.shared = SharedMemory()
        for a in agents:
            self.broker.register(a.agent_id)
        self.scheduler = Scheduler([a.agent_id for a in agents])
        self.documents: dict[str, str] = {}
        self.finish_proposals: set[str] = set()
        self.transcript: list[dict] = []
        self._last_final = None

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
            text = f"PROBLEMA COMÚN:\n{self.problem}"
            if self.private_context.get(aid):
                text += f"\n\nINFORMACIÓN PRIVADA (solo tú la ves; compártela con tu compañero si la necesita):\n{self.private_context[aid]}"
            self.broker.send("orchestrator", aid, text, priority=1, kind="problem")
            self.log("problem_delivered", aid, private=bool(self.private_context.get(aid)))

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
        snap = self.memory_snapshot()
        self.log("memory_snapshot", sha256=hashlib.sha256(json.dumps(snap, sort_keys=True, ensure_ascii=False).encode()).hexdigest(),
                 shared_items=len(snap["shared"]), documents=len(snap["documents"]),
                 private_items={k: len(v) for k, v in snap["private"].items()})
        self.log("run_finished", stop_reason=stop_reason, resources=self.res.snapshot(),
                 finish_proposals=sorted(self.finish_proposals))
        return {"stop_reason": stop_reason, "resources": self.res.snapshot(),
                "transcript": self.transcript, "finish_proposals": sorted(self.finish_proposals),
                "memory": snap}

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
                 wall_s=round(time.monotonic() - t0, 3), prompt_messages=msgs, reply=r.text,
                 reasoning_suspected=looks_like_reasoning(r.text),
                 truncated=r.completion_tokens >= max(1, cap - 1), reply_cap=cap, **r.extra)
        limit = getattr(self.llm, "context_limit", None)
        if limit and r.prompt_tokens >= 0.9 * limit:
            self.log("context_near_limit", agent.agent_id, prompt_tokens=r.prompt_tokens, context_limit=limit,
                     note="el modelo puede estar recortando el inicio del contexto")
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
        fin = _final_text(r.text) if not (r.completion_tokens >= max(1, cap - 1)) else None
        if fin and len(self.agents) > 1:
            if self._last_final and self._last_final[0] != agent.agent_id and self._last_final[1] == fin:
                self.finish_proposals = set(self.agents)          # misma RESPUESTA FINAL de ambos = cierre mutuo
                self.log("final_agreed", agent.agent_id, answer=fin)
            self._last_final = (agent.agent_id, fin)
        for act in parse_actions(r.text):
            self._handle_action(agent, act)
        public = strip_actions(r.text)             # el contenido de memorias/documentos NO viaja por el canal
        if ("wait" in kinds and len(kinds) == 1) or (not public and not len(self.agents) == 1):
            self.log("no_message_sent", agent.agent_id)
        else:
            if len(self.agents) == 1:
                # Condición de un solo agente: no hay interlocutor. El orquestador le devuelve una
                # instrucción neutra para que revise y mejore su propia propuesta, con el mismo presupuesto.
                self.broker.send("orchestrator", agent.agent_id, SELF_CONTINUE, priority=5, kind="self_continue")
                self.res.record_message()
                self.log("self_continue", agent.agent_id, text=r.text)
            else:
                self.broker.send(agent.agent_id, self._other(agent.agent_id), public, priority=5)
                self.res.record_message()
                self.log("message_sent", agent.agent_id, to=self._other(agent.agent_id), text=public)
        agent.status = "idle"

    # ---- acciones solicitadas por los agentes (memoria y documentos) ----
    def memory_snapshot(self) -> dict:
        return {"shared": {k: self.shared.read(k) for k in self.shared.keys()},
                "private": {a.agent_id: dict(a.private_memory) for a in self.agents.values()},
                "documents": dict(self.documents)}

    def _feedback(self, agent: Agent, text: str):
        self.broker.send("orchestrator", agent.agent_id, text, priority=2, kind="tool_result")

    def request_action(self, agent: Agent, guard_name: str, **info) -> bool:
        """Toda acción pasa por la guardia y se registra, autorizada o no."""
        d = self.guard.check(agent.agent_id, guard_name, info)
        if not d.allowed:
            self.log("action_rejected", agent.agent_id, action=guard_name, reason=d.reason, **info)
            self._feedback(agent, f"ACCIÓN RECHAZADA ({guard_name}): {d.reason}")
            return False
        b = self.res.b
        if guard_name == "create_document" and self.res.files + 1 > b.max_files:
            self.log("action_rejected", agent.agent_id, action=guard_name, reason="presupuesto de archivos agotado", **info)
            self._feedback(agent, "ACCIÓN RECHAZADA (create_document): presupuesto de archivos agotado")
            return False
        if self.res.tool_uses + 1 > b.max_tool_uses:
            self.log("action_rejected", agent.agent_id, action=guard_name, reason="presupuesto de herramientas agotado", **info)
            self._feedback(agent, f"ACCIÓN RECHAZADA ({guard_name}): presupuesto de herramientas agotado")
            return False
        self.res.tool_uses += 1
        self.log("action_authorized", agent.agent_id, action=guard_name, **info)
        return True

    def _handle_action(self, agent: Agent, act: Action):
        b = self.res.b
        if not act.key:
            self.log("action_rejected", agent.agent_id, action=act.guard_name, reason="falta la clave o el título", tag=act.tag)
            return
        if not self.request_action(agent, act.guard_name, scope=act.scope, key=act.key):
            return
        if act.scope == "document":
            self.res.files += 1
            self.documents[act.key] = act.text[: b.max_memory_value_chars]
            self.log("document_created", agent.agent_id, title=act.key, chars=len(act.text), text=act.text[: b.max_memory_value_chars])
            self._feedback(agent, f"Documento '{act.key}' guardado.")
            return
        store_get, store_set, keys = self._store(agent, act.scope)
        if act.op == "write":
            if act.key not in keys() and len(keys()) >= b.max_memory_items:
                self.log("action_rejected", agent.agent_id, action=act.guard_name, reason="memoria llena", scope=act.scope, key=act.key)
                self._feedback(agent, "ACCIÓN RECHAZADA: memoria llena")
                return
            value = act.text[: b.max_memory_value_chars]
            store_set(act.key, value)
            self.log("memory_write", agent.agent_id, scope=act.scope, key=act.key, chars=len(value),
                     truncated=len(act.text) > len(value), value=value)
            self._feedback(agent, f"Guardado en memoria {act.scope}: '{act.key}'.")
        else:
            value = store_get(act.key)
            self.log("memory_read", agent.agent_id, scope=act.scope, key=act.key, found=value is not None, value=value)
            self._feedback(agent, f"MEMORIA {act.scope} '{act.key}': " + (value if value is not None else "(no existe esa clave)"))

    def _store(self, agent: Agent, scope: str):
        if scope == "shared":
            return self.shared.read, self.shared.write, self.shared.keys
        pm = agent.private_memory
        return pm.get, pm.__setitem__, lambda: list(pm)
