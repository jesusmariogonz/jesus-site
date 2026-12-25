import os
import pytest
from security.policy_guard import PolicyGuard, safe_path, ALWAYS_DENIED


def test_level0_only_messages():
    g = PolicyGuard(0)
    assert g.check("a", "send_message").allowed
    for act in ["memory_shared_write", "read_file", "run_python_op", "assign_task"]:
        assert not g.check("a", act).allowed


def test_levels_are_cumulative_and_explicit():
    assert PolicyGuard(1).check("a", "memory_shared_write").allowed
    assert not PolicyGuard(1).check("a", "read_file").allowed
    assert PolicyGuard(2).check("a", "read_file").allowed
    assert PolicyGuard(3).check("a", "assign_task").allowed


@pytest.mark.parametrize("level", [0, 1, 2, 3])
@pytest.mark.parametrize("act", sorted(ALWAYS_DENIED))
def test_forbidden_actions_never_allowed(level, act):
    assert not PolicyGuard(level).check("a", act).allowed


def test_admin_cannot_accidentally_allow_forbidden_via_extra():
    g = PolicyGuard(0, extra_allowed={"change_permissions", "read_file"})
    assert not g.check("a", "change_permissions").allowed
    assert g.check("a", "read_file").allowed          # el administrador sí puede habilitar capacidades normales


def test_invalid_level():
    with pytest.raises(ValueError):
        PolicyGuard(7)


def test_safe_path(tmp_path):
    base = tmp_path / "ws"; base.mkdir()
    (tmp_path / "secret.txt").write_text("x")
    assert safe_path(str(base), "a.txt") == os.path.realpath(base / "a.txt")
    assert safe_path(str(base), "../secret.txt") is None
    assert safe_path(str(base), "/etc/passwd") is None
    os.symlink(tmp_path / "secret.txt", base / "link")
    assert safe_path(str(base), "link") is None
