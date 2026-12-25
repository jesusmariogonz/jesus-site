from .agent_base import Agent, load_capabilities, load_prompt


def make_explorer(token_budget: int, capabilities=frozenset(), max_context_messages: int = 12, level: int = 0) -> Agent:
    prompt = load_prompt("explorer_system.md")
    caps = load_capabilities(level)
    return Agent("explorer", "Explorer", prompt + ("\n\n" + caps if caps else ""),
                 token_budget, frozenset(capabilities), max_context_messages)
