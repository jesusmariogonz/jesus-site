from config.settings import AlertSettings
from alerts.sound_alert import AlarmManager, RecordingPlayer
from risk.risk_engine import RiskState


class FakeClock:
    def __init__(self):
        self.t = 100.0

    def __call__(self):
        return self.t


def make(cooldown=5.0):
    clock, player = FakeClock(), RecordingPlayer()
    return AlarmManager(AlertSettings(alarm_cooldown_seconds=cooldown), player, clock), clock, player


def test_no_alarm_below_critical():
    a, _, p = make()
    for s in (RiskState.NORMAL, RiskState.WARNING, RiskState.HIGH):
        assert not a.maybe_alarm(s)
    assert p.plays == 0


def test_alarm_fires_once_then_respects_cooldown():
    a, clock, p = make(5.0)
    assert a.maybe_alarm(RiskState.CRITICAL)
    for _ in range(100):                        # 100 frames seguidos en CRITICAL
        clock.t += 0.04
        assert not a.maybe_alarm(RiskState.CRITICAL)
    assert p.plays == 1
    clock.t += 5.0
    assert a.maybe_alarm(RiskState.CRITICAL) and p.plays == 2


def test_cooldown_boundary_and_config():
    a, clock, p = make(2.0)
    a.maybe_alarm(RiskState.CRITICAL)
    clock.t += 1.99
    assert not a.maybe_alarm(RiskState.CRITICAL)
    clock.t += 0.01
    assert a.maybe_alarm(RiskState.CRITICAL)


def test_non_critical_does_not_consume_cooldown_and_reset_works():
    a, clock, p = make(5.0)
    a.maybe_alarm(RiskState.HIGH)
    assert a.maybe_alarm(RiskState.CRITICAL)
    a.reset()
    assert a.maybe_alarm(RiskState.CRITICAL) and p.plays == 2


def test_min_state_configurable():
    clock, p = FakeClock(), RecordingPlayer()
    a = AlarmManager(AlertSettings(alarm_min_state="HIGH"), p, clock)
    assert a.maybe_alarm(RiskState.HIGH)
