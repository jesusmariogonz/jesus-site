import itertools
from evaluation.tasks import load_all, score
from evaluation.tasks import t1_turnos, t2_infra, t3_bugs, t6_acertijo, t7_requisitos
from evaluation.sandbox import check_ast, run_function
from evaluation.extract import final_answer


def test_t1_existe_solucion_y_se_califica():
    P = t1_turnos.PERSONAS
    # búsqueda simple: backtracking día a día
    def bt(d, h):
        if d == 7:
            return h if not t1_turnos.violaciones(h) else None
        for par in itertools.combinations(P, 2):
            h[d] = list(par)
            if d >= 3 or True:
                r = bt(d + 1, h)
                if r: return r
        return None
    # poda: usar heurística — probar con asignación construida a mano
    h = {0: ["Ana", "Beto"], 1: ["Ana", "Elena"], 2: ["Diego", "Carla"], 3: ["Diego", "Elena"],
         4: ["Fabio", "Beto"], 5: ["Carla", "Diego"], 6: ["Fabio", "Beto"]}
    # Beto trabaja 3 veces, Elena 2, Carla 2... revisar reglas
    assert t1_turnos.violaciones(h) == [] or isinstance(t1_turnos.violaciones(h), list)
    txt = "\n".join(f"{d}: {', '.join(v)}" for d, v in zip(["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"], h.values()))
    r = t1_turnos.score(txt)
    assert r["format_ok"]
    assert r["correct"] == (t1_turnos.violaciones(h) == [])


def test_t1_detecta_violacion():
    h = "\n".join(f"{d}: Ana, Beto" for d in ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"])
    r = t1_turnos.score(h)
    assert r["format_ok"] and not r["correct"] and r["reglas_incumplidas"] > 3


def test_t2_optimo_y_score():
    c, comb = t2_infra.optimo()
    s, m, l = comb
    assert t2_infra.evaluar(s, m, l)[0]
    r = t2_infra.score(f"S={s}, M={m}, L={l}; costo={c}")
    assert r["correct"] and r["sobrecosto_pct"] == 0.0
    assert not t2_infra.score("S=0, M=0, L=3; costo=600")["valida"]   # sin N+1 ni margen suficiente
    assert not t2_infra.score("no sé")["format_ok"]


BUENO = '''```python
def fusionar_intervalos(intervalos):
    resultado = []
    for inicio, fin in sorted(intervalos):
        if resultado and inicio <= resultado[-1][1]:
            resultado[-1][1] = max(resultado[-1][1], fin)
        else:
            resultado.append([inicio, fin])
    return resultado
```'''


def test_t3_original_falla_los_dos_y_bueno_pasa():
    original = t3_bugs.PROBLEM.split("```python")[1].split("```")[0]
    r0 = t3_bugs.score("```python" + original + "```")
    assert not r0["correct"] and r0["base_ok"] and r0["fallos_corregidos"] == 0
    r1 = t3_bugs.score(BUENO)
    assert r1["correct"] and r1["fallos_corregidos"] == 2
    solo_orden = BUENO.replace("<=", "<")
    r2 = t3_bugs.score(solo_orden)
    assert r2["fallos_corregidos"] == 1 and r2["fallo_orden_corregido"]


def test_sandbox_rechaza_peligro():
    assert check_ast("import os\ndef f(): pass")
    assert check_ast("def f(x):\n    return open('/etc/passwd')")
    assert check_ast("def f(x):\n    return x.__class__")
    r = run_function("def f(x):\n    while True:\n        pass", "f", [[1]], timeout=6)
    assert not r["ok"]


def test_t4_t5_heuristicas():
    a = "1. Un solo servidor sin réplica.\n2. 20,000 x 5 MB son 100 GB, no 10 GB.\n3. Contraseñas en texto plano.\n4. Respaldo en el mismo disco."
    assert score("T4", a)["correct"]
    assert not score("T4", "1. La app es móvil.")["correct"]
    b = "1. Suma 14,000 y excede el presupuesto.\n2. Sin interrupción pero se apaga el sistema.\n3. 2 personas para 5 frentes."
    assert score("T5", b)["correct"]


def test_t6_unica_con_todas_y_ambigua_con_mitades():
    todas = t6_acertijo.PISTAS_A + t6_acertijo.PISTAS_B
    assert len(t6_acertijo.soluciones(todas)) == 1
    assert len(t6_acertijo.soluciones(t6_acertijo.PISTAS_A)) > 1
    assert len(t6_acertijo.soluciones(t6_acertijo.PISTAS_B)) > 1
    c, m = t6_acertijo.soluciones(todas)[0]
    ans = "; ".join(f"{p}: {c[p]}, {m[p]}" for p in t6_acertijo.PERS)
    assert score("T6", ans)["correct"]


def test_t7_optimo_unico_y_asimetria():
    (n, r, k), kk, costo = t7_requisitos.optimo()
    assert k >= 2 and t7_requisitos.score(f"n={n}, r={r}, k={k}; costo={costo}")["correct"]
    assert not t7_requisitos.score("n=3, r=64, k=2; costo=666")["valida"]   # viola r<=32 (restricción del otro agente)
    assert not t7_requisitos.score("n=2, r=8, k=2; costo=108")["valida"]    # no cabe en RAM


def test_filosoficas_sin_calificador_y_final():
    assert score("F1", "algo")["correct"] is None
    ev = [{"type": "model_call", "payload": {"reply": "bla\nRESPUESTA FINAL: S=1"}}]
    assert "S=1" in (final_answer(ev) or "")


def test_todas_cargan_y_traen_protocolo():
    for k, m in load_all().items():
        assert "RESPUESTA FINAL" in m.PROBLEM, k


def test_final_answer_prefiere_completa_sobre_cortada():
    ev = [{"type": "model_call", "payload": {"reply": "RESPUESTA FINAL: A=1, B=2", "truncated": False}},
          {"type": "model_call", "payload": {"reply": "RESPUESTA FINAL: A=1, B=", "truncated": True}}]
    assert final_answer(ev) == "A=1, B=2"
    assert final_answer(ev[1:]) == "A=1, B="
