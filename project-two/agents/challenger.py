from .agent_base import Agent, load_prompt


def make_challenger(token_budget: int, capabilities=frozenset(), max_context_messages: int = 12) -> Agent:
    return Agent("challenger", "Challenger", load_prompt("challenger_system.md"),
                 token_budget, frozenset(capabilities), max_context_messages)
