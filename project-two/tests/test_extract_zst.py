import importlib.util, io, os, tarfile
import pytest
zstandard = pytest.importorskip("zstandard")
spec = importlib.util.spec_from_file_location("extract_zst", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "extract_zst.py"))
ex = importlib.util.module_from_spec(spec); spec.loader.exec_module(ex)


def make(path, members):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as t:
        for name, data, mode in members:
            ti = tarfile.TarInfo(name); ti.size = len(data); ti.mode = mode
            t.addfile(ti, io.BytesIO(data))
    path.write_bytes(zstandard.ZstdCompressor().compress(buf.getvalue()))


def test_extract_keeps_executable_bit(tmp_path):
    a = tmp_path / "pkg.tar.zst"
    make(a, [("bin/ollama", b"#!/bin/sh\necho hola\n", 0o755), ("lib/ollama/x.so", b"datos", 0o644)])
    n = ex.extract(str(a), str(tmp_path / "out"))
    assert n == 2
    exe = tmp_path / "out" / "bin" / "ollama"
    assert exe.read_bytes().startswith(b"#!/bin/sh") and os.access(exe, os.X_OK)
    assert (tmp_path / "out" / "lib" / "ollama" / "x.so").read_bytes() == b"datos"


def test_extract_rejects_path_traversal(tmp_path):
    a = tmp_path / "evil.tar.zst"
    make(a, [("../escape.txt", b"x", 0o644)])
    with pytest.raises(Exception):
        ex.extract(str(a), str(tmp_path / "out"))
    assert not (tmp_path / "escape.txt").exists()
