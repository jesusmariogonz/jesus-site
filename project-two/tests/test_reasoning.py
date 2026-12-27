import json
from unittest import mock
from llm.ollama_client import OllamaClient
from llm.reasoning import looks_like_reasoning, strip_think_blocks


def test_strip_think_blocks():
    t, n = strip_think_blocks("<think>pienso mucho</think>Respuesta útil")
    assert t == "Respuesta útil" and n > 0


def test_heuristic_flags_english_monologue_not_spanish_answer():
    assert looks_like_reasoning("Okay, I need to help the user design a tech architecture. Let me think step by step.")
    assert not looks_like_reasoning("[HIPOTESIS] Procesar por lotes con almacenamiento por capas.")


def test_client_hides_and_reports_thinking():
    body = json.dumps({"model": "m", "message": {"content": "<think>x</think>hola", "thinking": "abc"},
                       "prompt_eval_count": 1, "eval_count": 2}).encode()
    class R:
        def read(self): return body
        def __enter__(self): return self
        def __exit__(self, *a): return False
    with mock.patch("urllib.request.urlopen", return_value=R()):
        r = OllamaClient("m").chat([{"role": "user", "content": "x"}], max_tokens=5, temperature=0, seed=None, agent_id="a")
    assert r.text == "hola" and r.extra["hidden_reasoning_chars"] > 0


def test_engine_flags_reasoning_and_no_think_in_system_prompt(tmp_path):
    import os
    from llm.mock_client import MockClient
    from orchestrator.experiment_manager import run_experiment
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    llm = MockClient({"explorer": ["Okay, I need to help the user. Let me think step by step. Wait, the problem says it."],
                      "challenger": ["[ESPERO]"]})
    import yaml
    cfg = yaml.safe_load(open(os.path.join(ROOT, "experiments", "TWO-001", "config.yaml"), encoding="utf-8"))
    cfg["model"]["no_think"] = True                       # el interruptor es opcional (el modelo *-instruct no lo necesita)
    cfg["problem_file"] = os.path.join(ROOT, "experiments", "TWO-001", "problem.md")
    cp = tmp_path / "cfg.yaml"; cp.write_text(yaml.safe_dump(cfg, allow_unicode=True), encoding="utf-8")
    r = run_experiment(str(cp), backend="mock", storage_dir=str(tmp_path), llm=llm)
    evs = [json.loads(l) for l in open(os.path.join(r["run_dir"], "events.jsonl"), encoding="utf-8")]
    calls = [e for e in evs if e["type"] == "model_call"]
    assert calls[0]["payload"]["reasoning_suspected"] is True
    assert calls[0]["payload"]["prompt_messages"][0]["content"].rstrip().endswith("/no_think")   # visible en el registro
