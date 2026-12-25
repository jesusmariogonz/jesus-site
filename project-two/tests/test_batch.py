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
