from orchestrator.resource_manager import Budgets, ResourceManager
from orchestrator.message_broker import MessageBroker, SharedMemory
from orchestrator.scheduler import Scheduler
from agents.explorer import make_explorer
from agents.challenger import make_challenger


class Clock:
    t = 0.0
    def __call__(self): return self.t


def test_each_limit_stops():
    for field, setup, reason in [
        ("max_messages", lambda r: [r.record_message() for _ in range(3)], "limit:messages"),
        ("max_tokens_total", lambda r: r.record_call("a", 0, 10), "limit:tokens_total"),   # cuentan tokens GENERADOS
        ("max_model_calls", lambda r: [r.record_call("a", 0, 0) for _ in range(3)], "limit:model_calls"),
    ]:
        r = ResourceManager(Budgets(**{field: 3 if field != "max_tokens_total" else 8}))
        assert r.check() is None
        setup(r)
        assert r.check() == reason


def test_time_limit_and_per_agent():
    c = Clock()
    r = ResourceManager(Budgets(max_seconds=10, max_tokens_per_agent=50), clock=c)
    assert r.check() is None
    c.t = 11
    assert r.check() == "limit:time"
    r2 = ResourceManager(Budgets(max_tokens_per_agent=50))
    r2.record_call("explorer", 10, 60)
    assert r2.check() == "limit:tokens_agent:explorer"


def test_reply_cap_never_exceeds_budgets():
    r = ResourceManager(Budgets(max_tokens_total=100, max_tokens_per_agent=60, max_tokens_per_reply=400))
    r.record_call("a", 40, 10)
    assert r.reply_cap("a") == 50          # 60 de tope por agente - 10 generados
    assert r.reply_cap("b") == 60          # el tope por agente (60) es menor que lo que resta del total (90)


def test_private_memory_and_history_are_separate():
    a, b = make_explorer(1000), make_challenger(1000)
    a.private_memory["secreto"] = "x"
    a.build_messages(["hola"]); a.record_reply("respuesta de A")
    assert b.private_memory == {} and b.history == []
    assert a.system_prompt != b.system_prompt


def test_broker_delivers_by_priority_and_isolates():
    br = MessageBroker(); br.register("a"); br.register("b")
    br.send("b", "a", "normal", priority=5)
    br.send("orchestrator", "a", "urgente", priority=1)
    assert [m.text for m in br.pop_all("a")] == ["urgente", "normal"]
    assert br.pending("a") == [] and br.pending("b") == []


def test_scheduler_not_rigid_alternation():
    br = MessageBroker(); br.register("a"); br.register("b")
    s = Scheduler(["a", "b"])
    br.send("orch", "a", "x"); br.send("orch", "a", "y")
    assert s.next_agent(br) == "a"         # solo "a" tiene mensajes: corre aunque sea su segundo turno seguido
    br.pop_all("a")
    br.send("orch", "a", "z")
    assert s.next_agent(br) == "a"
    br.pop_all("a")
    assert s.next_agent(br) is None


def test_shared_memory_is_explicit():
    m = SharedMemory(); m.write("k", "v")
    assert m.read("k") == "v" and m.keys() == ["k"]


def test_prompt_tokens_counted_apart_and_limited():
    r = ResourceManager(Budgets(max_tokens_total=1000, max_prompt_tokens_total=100))
    r.record_call("a", 60, 5)
    assert r.total_tokens() == 5 and r.total_prompt_tokens() == 60 and r.check() is None
    r.record_call("b", 50, 5)
    assert r.check() == "limit:prompt_tokens"
    assert r.snapshot()["prompt_tokens_total"] == 110


def test_problem_message_is_never_dropped_from_context():
    a = make_explorer(1000, max_context_messages=6)
    a.build_messages(["PROBLEMA COMÚN: X"])
    for i in range(20):
        a.record_reply(f"r{i}")
        msgs = a.build_messages([f"mensaje {i}"])
    contents = [m["content"] for m in msgs]
    assert contents[1] == "PROBLEMA COMÚN: X"            # el problema sigue ahí tras 20 intercambios
    assert len(msgs) == 1 + 6 and contents[-1] == "mensaje 19"
