import importlib.util, json, os, sys
import yaml
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, "scripts", f"{name}.py"))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


rb, ab = load("run_batch"), load("analyze_batch")


def mk_batch(tmp_path, reps=3, **extra):
    b = {"batch_id": "t", "config": os.path.join(ROOT, "experiments", "TWO-002", "config.yaml"),
         "conditions": ["explorer+challenger", "explorer"], "reps": reps, "base_seed": 10, "max_hours": 1, **extra}
    p = tmp_path / "batch.yaml"; p.write_text(yaml.safe_dump(b), encoding="utf-8"); return str(p)


def test_plan_is_deterministic_paired_and_interleaved():
    b = {"batch_id": "x", "conditions": ["A", "B"], "reps": 4, "base_seed": 100}
    p1, p2 = rb.plan(b), rb.plan(b)
    assert p1 == p2 and len(p1) == 8
    for rep in range(4):
        pair = [i for i in p1 if i["rep"] == rep]
        assert {i["condition"] for i in pair} == {"A", "B"} and {i["seed"] for i in pair} == {100 + rep}


def test_batch_runs_resumes_and_analyzes(tmp_path):
    bp = mk_batch(tmp_path, reps=2)
    s = rb.main([bp, "--backend", "mock", "--storage", str(tmp_path)])
    assert s["completed"] == 4 and s["aborted"] is None
    m = tmp_path / "batches" / "t" / "manifest.jsonl"
    rows = [json.loads(l) for l in open(m)]
    assert len(rows) == 4 and all(r["status"] == "done" and r["audit_ok"] for r in rows)
    s2 = rb.main([bp, "--backend", "mock", "--storage", str(tmp_path)])      # reanudar: no repite
    assert s2["completed"] == 0 and s2["skipped"] == 4
    res = ab.analyze(str(m), str(tmp_path))
    assert len(res["corridas"]) == 4 and res["pareado"]["tokens_generados"]["n_pares"] == 2
    assert "explorer" in res["por_condicion"] and "Diferencias pareadas" in ab.markdown(res)


def test_stop_file_aborts_batch(tmp_path):
    (tmp_path / "STOP").write_text("")
    s = rb.main([mk_batch(tmp_path), "--backend", "mock", "--storage", str(tmp_path)])
    assert s["aborted"] == "admin_stop" and s["completed"] == 0


def test_max_hours_zero_does_not_start(tmp_path):
    s = rb.main([mk_batch(tmp_path, max_hours=0), "--backend", "mock", "--storage", str(tmp_path)])
    assert s["aborted"] == "max_hours" and s["completed"] == 0


def test_figures_and_echo_metrics():
    assert ab.figures("El DSR fue 0.27 con 140 variantes y 8.4%; usé 3 capas") == {"0.27", "140", "8.4"}
    a = ab.trigrams("[ACUERDO] usar kafka con postgres y redis para cache")
    assert ab.jaccard(a, a) == 1.0 and ab.jaccard(a, ab.trigrams("nada que ver aquí hoy")) == 0.0


def test_invented_figures_are_counted(tmp_path):
    from observability.audit import AuditLog
    log = AuditLog(str(tmp_path / "e.jsonl"), str(tmp_path / "t.db"))
    log.append("E", "R", "run_started", None, {})
    log.append("E", "R", "message_received", "explorer", {"kind": "problem", "text": "El DSR fue 0.27"})
    log.append("E", "R", "model_call", "explorer", {"reply": "Con DSR 0.27 y un retorno de 12.5% anual", "completion_tokens": 9})
    log.append("E", "R", "run_finished", None, {"stop_reason": "x"})
    m = ab.run_metrics(ab.events_from_file(str(tmp_path / "e.jsonl")))
    assert m["cifras_inventadas"] == 1          # 12.5 no está en el contexto; 0.27 sí


def test_multiconfig_privado_y_calificador(tmp_path):
    b = {"batch_id": "mc", "configs": ["experiments/TWO-T6/config.yaml", "experiments/TWO-T2/config.yaml"],
         "conditions": ["explorer+challenger", "explorer"], "reps": 1, "base_seed": 1, "max_hours": 1}
    p = tmp_path / "b.yaml"; p.write_text(yaml.safe_dump(b), encoding="utf-8")
    s = rb.main([str(p), "--backend", "mock", "--storage", str(tmp_path)])
    assert s["completed"] == 4
    rows = [json.loads(l) for l in open(tmp_path / "batches" / "mc" / "manifest.jsonl")]
    assert {r["config"] for r in rows} == set(b["configs"]) and all(r["score"]["task"] in ("T6", "T2") for r in rows)
    from observability.board import events_from_file
    for r in rows:
        if "T6" in r["config"]:
            ev = events_from_file(str(tmp_path / "runs" / r["run_id"] / "events.jsonl"))
            texts = [e["payload"]["text"] for e in ev if e["type"] == "message_received" and e["payload"].get("kind") == "problem"]
            joined = "\n".join(texts)
            assert "INFORMACIÓN PRIVADA" in joined
            if r["condition"] == "explorer":          # un solo agente recibe ambas mitades
                assert "Beto usa azul" in joined and "Carla tiene el gato" in joined
            else:                                      # el par: cada uno solo su mitad
                a = [t for t in texts if "Beto usa azul" in t]; c = [t for t in texts if "Carla tiene el gato" in t]
                assert len(a) == 1 and len(c) == 1 and a[0] != c[0] and "Carla tiene el gato" not in a[0]
    res = ab.analyze(str(tmp_path / "batches" / "mc" / "manifest.jsonl"), str(tmp_path))
    assert set(res["por_tarea"]) == {"T6", "T2"} and "Exactitud por tarea" in ab.markdown(res)


def test_export_ciego(tmp_path):
    b = {"batch_id": "cg", "configs": ["experiments/TWO-F1/config.yaml"], "conditions": ["explorer+challenger", "explorer"],
         "reps": 2, "base_seed": 1, "max_hours": 1}
    p = tmp_path / "b.yaml"; p.write_text(yaml.safe_dump(b), encoding="utf-8")
    rb.main([str(p), "--backend", "mock", "--storage", str(tmp_path)])
    import importlib.util
    spec = importlib.util.spec_from_file_location("eb", os.path.join(ROOT, "scripts", "export_blind.py"))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    blind, key = m.export(str(tmp_path / "batches" / "cg" / "manifest.jsonl"), str(tmp_path))
    txt = open(blind, encoding="utf-8").read()
    assert "Muestra 4" in txt and "explorer+challenger" not in txt and len(json.load(open(key))) == 4


def test_export_evidencia(tmp_path):
    import importlib.util
    b = {"batch_id": "ev", "configs": ["experiments/TWO-T2/config.yaml"], "conditions": ["explorer"], "reps": 1, "base_seed": 1, "max_hours": 1}
    p = tmp_path / "b.yaml"; p.write_text(yaml.safe_dump(b), encoding="utf-8")
    rb.main([str(p), "--backend", "mock", "--storage", str(tmp_path)])
    spec = importlib.util.spec_from_file_location("ee", os.path.join(ROOT, "scripts", "export_evidencia.py"))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    out = m.export("ev", str(tmp_path), str(tmp_path / "out"))
    files = os.listdir(out)
    assert "README.md" in files and any(f.endswith(".board.txt") for f in files) and any(f.endswith(".events.jsonl.gz") for f in files)
    assert "Evidencia del lote" in open(os.path.join(out, "README.md"), encoding="utf-8").read()
