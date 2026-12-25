import importlib.util, os
spec = importlib.util.spec_from_file_location("bitacora", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "bitacora.py"))
bit = importlib.util.module_from_spec(spec); spec.loader.exec_module(bit)


def test_entry_and_evidence_hash(tmp_path):
    ev = tmp_path / "salida.txt"; ev.write_text("resultado")
    b = tmp_path / "BITACORA.md"
    bit.append_entry("FASE X", "se hizo algo", [str(ev)], bitacora=str(b), evidence_dir=str(tmp_path / "evid"))
    t = b.read_text(encoding="utf-8")
    assert "FASE X" in t and "se hizo algo" in t and "sha256" in t
    assert (tmp_path / "evid" / "salida.txt").read_text() == "resultado"
