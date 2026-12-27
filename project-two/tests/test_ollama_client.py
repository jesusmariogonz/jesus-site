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


def test_raw_chatml_prompt_ends_with_empty_think_block_and_uses_generate():
    c = OllamaClient("qwen3:4b", raw_chatml_no_think=True)
    msgs = [{"role": "system", "content": "S"}, {"role": "user", "content": "U"}]
    p = c.build_generate_payload(msgs, 80, 0.7, 1)
    assert p["raw"] is True and p["options"]["stop"] == ["<|im_end|>"]
    assert p["prompt"].startswith("<|im_start|>system\nS<|im_end|>\n<|im_start|>user\nU<|im_end|>\n")
    assert p["prompt"].endswith("<|im_start|>assistant\n<think>\n\n</think>\n\n")
    body = json.dumps({"model": "qwen3:4b", "response": "Hola, propongo lotes.", "prompt_eval_count": 9, "eval_count": 4}).encode()

    class R:
        def read(self): return body
        def __enter__(self): return self
        def __exit__(self, *a): return False
    with mock.patch("urllib.request.urlopen", return_value=R()) as u:
        r = c.chat(msgs, max_tokens=80, temperature=0.7, seed=1, agent_id="x")
    assert u.call_args[0][0].full_url.endswith("/api/generate")
    assert r.text == "Hola, propongo lotes." and (r.prompt_tokens, r.completion_tokens) == (9, 4)


def test_think_none_omits_field():
    c = OllamaClient("qwen3:4b-instruct-2507-q4_K_M", think=None)
    assert "think" not in c.build_payload([{"role": "user", "content": "x"}], 10, 0.5, 1)
    assert OllamaClient("m", think=False).build_payload([], 1, 0, 1)["think"] is False
