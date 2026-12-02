import pytest

from risk.temporal_features import DurationTracker, PerclosWindow


def test_duration_tracker_qualifies_only_after_min_duration():
    d = DurationTracker(1.0)
    assert not d.update(0.0, True).qualified
    assert not d.update(0.9, True).qualified
    st = d.update(1.0, True)
    assert st.qualified and st.just_qualified
    assert not d.update(1.1, True).just_qualified


def test_duration_tracker_ends_and_reports_duration():
    d = DurationTracker(1.0)
    for t in (0.0, 0.5, 1.0, 1.5):
        d.update(t, True)
    st = d.update(2.0, False)
    assert not st.active and st.ended_duration == pytest.approx(1.5) and st.ended_qualified


def test_short_episode_ends_unqualified():
    d = DurationTracker(1.0)
    d.update(0.0, True); d.update(0.3, True)
    st = d.update(0.5, False)
    assert st.ended_duration == pytest.approx(0.3) and not st.ended_qualified


def test_release_tolerates_short_dropout():
    d = DurationTracker(1.0, release_s=0.2)
    d.update(0.0, True); d.update(0.5, True)
    assert d.update(0.6, False).active            # 0.1 s < release: sigue el episodio
    assert d.update(0.7, True).duration == pytest.approx(0.7)
    assert d.update(1.5, False).ended_duration == pytest.approx(0.7)


def fill(p, pattern, fps=10):
    """pattern: lista de (segundos, cerrado). Devuelve el último instante."""
    t = 0.0
    for secs, closed in pattern:
        for _ in range(int(secs * fps)):
            p.add(t, closed)
            t += 1 / fps
    return t


def test_perclos_time_weighted_fraction():
    p = PerclosWindow(window_s=60)
    now = fill(p, [(45, False), (15, True)])      # 15 s cerrado de 60 s
    assert p.perclos(now) == pytest.approx(0.25, abs=0.02)
    assert p.status(0.25) == "elevated"


def test_perclos_all_open_and_all_closed():
    p = PerclosWindow(window_s=30)
    now = fill(p, [(30, False)])
    assert p.perclos(now) == 0.0 and p.status(p.perclos(now)) == "normal"
    p = PerclosWindow(window_s=30)
    now = fill(p, [(30, True)])
    assert p.perclos(now) == pytest.approx(1.0) and p.status(1.0) == "critical"


def test_perclos_old_closure_leaves_window():
    p = PerclosWindow(window_s=20)
    now = fill(p, [(10, True), (30, False)])      # el cierre quedó fuera de la ventana de 20 s
    assert p.perclos(now) == pytest.approx(0.0, abs=0.01)


def test_perclos_not_a_single_frame():
    p = PerclosWindow(window_s=60)
    now = fill(p, [(30, False), (0.1, True), (10, False)])   # un frame cerrado
    assert p.perclos(now) < 0.01


def test_perclos_ignores_gaps_without_face():
    p = PerclosWindow(window_s=60, max_gap_s=1.0)
    for t in range(10):
        p.add(float(t) * 0.1, False)
    p.add(30.0, True)                                         # hueco de ~29 s sin muestras
    p.add(30.1, True)
    # observado: 0.9 s + 1.0 s (tope del hueco) + 0.2 s; cerrado 0.2 s -> el hueco de ~29 s NO cuenta
    assert p.coverage_s(30.2) == pytest.approx(2.1, abs=0.01)
    assert p.perclos(30.2) == pytest.approx(0.2 / 2.1, abs=0.01)


def test_perclos_invalid_window():
    with pytest.raises(ValueError):
        PerclosWindow(window_s=0)
