from .agent_base import Agent, load_prompt


def make_explorer(token_budget: int, capabilities=frozenset(), max_context_messages: int = 12) -> Agent:
    return Agent("explorer", "Explorer", load_prompt("explorer_system.md"),
                 token_budget, frozenset(capabilities), max_context_messages)
