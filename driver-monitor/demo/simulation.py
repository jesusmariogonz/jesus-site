"""Simulación del Risk Engine sin cámara: python -m demo.simulation"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Optional

from config.settings import DEFAULT_SETTINGS, Settings
from demo.signals import Scenario, generate_signals
from risk.monitor import DriverMonitor, Event, FrameMetrics, FrameResult
from risk.risk_engine import RiskState, STATE_ORDER


@dataclass
class SimulationResult:
    scenario: Scenario
    frames: List[FrameResult]
    events: List[Event]

    @property
    def scores(self) -> List[float]:
        return [f.risk.score for f in self.frames]

    @property
    def max_score(self) -> float:
        return max(self.scores)

    @property
    def max_state(self) -> RiskState:
        return max((f.risk.state for f in self.frames), key=STATE_ORDER.index)

    def first_time_at(self, state: RiskState) -> Optional[float]:
        for f in self.frames:
            if STATE_ORDER.index(f.risk.state) >= STATE_ORDER.index(state):
                return f.t
        return None

    def summary(self) -> Dict:
        return {"scenario": self.scenario.value, "max_score": round(self.max_score, 1),
                "max_state": self.max_state.value,
                "t_first_warning": self.first_time_at(RiskState.WARNING),
                "t_first_high": self.first_time_at(RiskState.HIGH),
                "t_first_critical": self.first_time_at(RiskState.CRITICAL),
                "events": [(e.event_type, round(e.duration, 1)) for e in self.events]}


def run_signals(signals: List[FrameMetrics], settings: Settings = DEFAULT_SETTINGS) -> List[FrameResult]:
    mon = DriverMonitor(settings)
    return [mon.update(m) for m in signals]


def simulate(scenario: Scenario, duration_s: float = 45.0, fps: float = 15.0, seed: int = 0,
             settings: Settings = DEFAULT_SETTINGS) -> SimulationResult:
    scenario = Scenario(scenario)
    mon = DriverMonitor(settings)
    frames, events = [], []
    for m in generate_signals(scenario, duration_s, fps, seed):
        r = mon.update(m)
        frames.append(r)
        events.extend(r.events)
    events.extend(mon.flush(frames[-1].t))
    return SimulationResult(scenario, frames, events)


def main() -> None:
    print(f"{'escenario':<12} {'max':>5} {'estado máx':<10} {'1ª WARNING':>10} {'1ª HIGH':>8} {'1ª CRITICAL':>11}  eventos")
    fmt = lambda v: "-" if v is None else f"{v:.1f}s"
    for sc in Scenario:
        s = simulate(sc).summary()
        print(f"{s['scenario']:<12} {s['max_score']:>5} {s['max_state']:<10} {fmt(s['t_first_warning']):>10} "
              f"{fmt(s['t_first_high']):>8} {fmt(s['t_first_critical']):>11}  {s['events']}")
    print("\n(Señales sintéticas: ejercitan la lógica, no validan precisión con personas.)")


if __name__ == "__main__":
    main()
