import wave

from alerts.players import CommandPlayer, make_alarm_wav, make_player
from alerts.sound_alert import NullPlayer


def test_alarm_wav_is_valid_and_not_silent(tmp_path):
    p = make_alarm_wav(tmp_path / "a.wav")
    with wave.open(str(p)) as w:
        assert w.getnchannels() == 1 and w.getsampwidth() == 2
        assert 0.5 < w.getnframes() / w.getframerate() < 2.0
        data = w.readframes(w.getnframes())
    assert any(b != 0 for b in data)


def which_only(*names):
    return lambda n: f"/usr/bin/{n}" if n in names else None


def test_linux_prefers_pw_play_then_paplay_then_aplay(tmp_path):
    for have, expected in ((("pw-play", "paplay", "aplay"), "pw-play"), (("paplay", "aplay"), "paplay"), (("aplay",), "aplay")):
        player, desc = make_player(tmp_path / "x.wav", "linux", which_only(*have))
        assert desc == expected and isinstance(player, CommandPlayer) and player.argv[0] == expected


def test_no_player_available_falls_back_to_null(tmp_path):
    player, desc = make_player(tmp_path / "x.wav", "linux", which_only())
    assert isinstance(player, NullPlayer) and "sin sonido" in desc


def test_macos_uses_afplay(tmp_path):
    player, desc = make_player(tmp_path / "x.wav", "darwin", which_only("afplay"))
    assert desc == "afplay"


def test_command_player_launches_without_blocking_and_survives_errors():
    calls = []
    p = CommandPlayer(["pw-play", "f.wav"], runner=lambda argv, **kw: calls.append(argv))
    p.play()
    assert calls == [["pw-play", "f.wav"]]

    def boom(argv, **kw):
        raise FileNotFoundError("no existe")
    q = CommandPlayer(["nada"], runner=boom)
    q.play()                                  # no lanza
    assert "no existe" in q.last_error
