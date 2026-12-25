import json
from unittest import mock
from llm.ollama_client import OllamaClient


def test_payload_shape():
    c = OllamaClient("qwen3:4b", think=False)
    p = c.build_payload([{"role": "user", "content": "hola"}], 128, 0.7, 42)
    assert p["model"] == "qwen3:4b" and p["stream"] is False and p["think"] is False
    assert p["options"] == {"num_predict": 128, "temperature": 0.7, "seed": 42, "num_ctx": 4096}


def test_chat_parses_usage_without_network():
    body = json.dumps({"model": "qwen3:4b", "message": {"content": "ok"},
                       "prompt_eval_count": 11, "eval_count": 7}).encode()

    class R:
        def read(self): return body
        def __enter__(self): return self
        def __exit__(self, *a): return False

    with mock.patch("urllib.request.urlopen", return_value=R()) as u:
        r = OllamaClient("qwen3:4b").chat([{"role": "user", "content": "x"}], max_tokens=10,
                                          temperature=0.2, seed=None, agent_id="explorer")
    assert u.call_args[0][0].full_url == "http://127.0.0.1:11434/api/chat"
    assert (r.text, r.prompt_tokens, r.completion_tokens) == ("ok", 11, 7)


def test_num_ctx_in_payload_and_context_limit():
    c = OllamaClient("qwen3:4b", num_ctx=6144)
    p = c.build_payload([{"role": "user", "content": "x"}], 10, 0.5, 1)
    assert p["options"]["num_ctx"] == 6144 and c.context_limit == 6144
