"""TWO Control Center (Streamlit). Interfaz del ADMINISTRADOR: los agentes no tienen acceso.
Arranque local: streamlit run dashboard/app.py   (escucha solo en 127.0.0.1; ver .streamlit/config.toml)
"""
import glob
import os
import sys

import streamlit as st

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dashboard import data as D  # noqa: E402
from observability.audit import AuditLog  # noqa: E402
from observability.board import entries, events_from_file  # noqa: E402

ROOT = D.ROOT
ICON = {"explorer": "🧭", "challenger": "🛡️", "orchestrator": "⚙️"}
NAME = {"explorer": "Explorer (A)", "challenger": "Challenger (B)", "orchestrator": "Orquestador"}

st.set_page_config(page_title="TWO Control Center", page_icon="🧪", layout="wide")
storage = D.storage_dir()
st.title("TWO Control Center")
st.caption("Two agents. One objective. No predetermined collaboration. · Solo administrador · "
           "Lo que se muestra es lo que los agentes dijeron y las acciones del sistema; no pensamientos internos.")

runs = D.list_runs(storage)
run_ids = [r["run_id"] for r in runs]
tab_exp, tab_live, tab_time, tab_an, tab_j = st.tabs(["Experiments", "Live Monitor", "Timeline", "Analytics", "Research Journal"])


def pick_run(key):
    if not run_ids:
        st.info("Aún no hay corridas. Crea una en **Experiments** (o corre `scripts`/CLI).")
        return None
    labels = {r["run_id"]: f"{r['run_id']} · {r['experiment_id']}" + (" · EN CURSO" if r["running"] else "") for r in runs}
    return st.selectbox("Corrida", run_ids, format_func=lambda x: labels[x], key=key)


# ---------------- A. Experiments ----------------
with tab_exp:
    st.subheader("Crear y ejecutar un experimento")
    configs = sorted(glob.glob(os.path.join(ROOT, "experiments", "*", "config.yaml")))
    cfg_path = st.selectbox("Experimento base", configs, format_func=lambda p: os.path.basename(os.path.dirname(p)))
    problem = st.text_area("Problema (déjalo vacío para usar el del experimento)", height=100)
    c1, c2, c3 = st.columns(3)
    level = c1.select_slider("Nivel de autonomía", options=[0, 1, 2, 3], value=0,
                             help="0 conversación · 1 memoria y documentos · 2 y 3: solo política; aún no hay ejecutores de herramientas")
    backend = c2.selectbox("Modelo", ["mock", "ollama"], help="mock = SIMULADO, no son resultados. ollama = modelo local real")
    condition = c3.selectbox("Condición", ["explorer+challenger", "explorer"])
    if level >= 2:
        st.warning("Los niveles 2 y 3 están habilitados en la política, pero todavía no existen las herramientas: los agentes no podrán usarlas.")
    b1, b2, b3, b4 = st.columns(4)
    budgets = {"max_messages": b1.number_input("Mensajes", 2, 500, 20),
               "max_tokens_total": b2.number_input("Tokens totales", 100, 200000, 6000, step=500),
               "max_seconds": b3.number_input("Segundos", 10, 86400, 1800),
               "max_model_calls": b4.number_input("Llamadas al modelo", 1, 1000, 30)}
    b5, b6 = st.columns(2)
    budgets["max_tool_uses"] = b5.number_input("Usos de herramientas (memoria, nivel 1)", 0, 500, 10 if level >= 1 else 0)
    budgets["max_files"] = b6.number_input("Documentos permitidos", 0, 100, 2 if level >= 1 else 0)
    e1, e2, e3 = st.columns(3)
    if e1.button("▶ Ejecutar", type="primary"):
        D.launch_run(cfg_path, backend, condition, {"autonomy_level": level, "budgets": budgets}, problem or None, storage)
        st.success("Corrida lanzada. Míra la pestaña Live Monitor.")
    if e2.button("⏹ Detener (STOP)"):
        D.request_stop(storage)
        st.warning("STOP creado: la corrida se detiene al terminar la llamada al modelo en curso.")
    if e3.button("Quitar STOP"):
        D.clear_stop(storage); st.info("STOP eliminado.")
    st.caption(f"Estado de STOP: {'ACTIVO' if os.path.exists(os.path.join(storage, 'STOP')) else 'no activo'}")

# ---------------- B. Live Monitor ----------------
with tab_live:
    rid = pick_run("live")
    if rid:
        @st.fragment(run_every=2)
        def live(rid=rid):
            path = os.path.join(storage, "runs", rid, "events.jsonl")
            evs = events_from_file(path)
            s = D.run_stats(evs)
            running = not any(e["type"] == "run_finished" for e in evs)
            m1, m2, m3, m4 = st.columns(4)
            m1.metric("Estado", "EN CURSO" if running else "Terminada")
            if not running:
                st.caption(f"Motivo de parada (decidido por el orquestador): {s['stop_reason']}")
            m2.metric("Tokens generados", s["tokens_total"], help=f"Presupuesto: {s['budgets'].get('max_tokens_total')} · de prompt: {s['prompt_tokens_total']}")
            m3.metric("Mensajes", s["messages"])
            m4.metric("Duración (s)", s["duration_s"])
            tot = s["budgets"].get("max_tokens_total") or 1
            st.progress(min(1.0, s["tokens_total"] / tot), text=f"Tokens generados: {s['tokens_total']} / {tot} (prompt aparte: {s['prompt_tokens_total']})")
            st.caption("Por agente: " + " · ".join(f"{NAME.get(a, a)} {t} generados" for a, t in s["tokens_by_agent"].items()))
            for r in entries(evs):
                role = r["who"] if r["who"] in ICON else "assistant"
                with st.chat_message("assistant", avatar=ICON.get(r["who"], "ℹ️")):
                    dest = f" → {NAME.get(r['to'], r['to'])}" if r.get("to") else ""
                    st.markdown(f"**{NAME.get(r['who'], r['who'])}**{dest} · `{r['kind']}` · #{r['seq']}")
                    st.text(r["text"])
        live()

# ---------------- C. Timeline ----------------
with tab_time:
    rid = pick_run("time")
    if rid:
        evs = events_from_file(os.path.join(storage, "runs", rid, "events.jsonl"))
        tl = D.timeline(evs)
        st.write(f"{len(tl)} eventos importantes. Las etiquetas «declared_*» son **autodeclaradas** por los agentes.")
        st.dataframe(tl, use_container_width=True, hide_index=True)

# ---------------- D. Analytics ----------------
with tab_an:
    if run_ids:
        chosen = st.multiselect("Comparar corridas", run_ids, default=run_ids[:2])
        if chosen:
            rows = D.compare_runs(storage, chosen)
            st.dataframe(rows, use_container_width=True, hide_index=True)
            st.bar_chart({r["run_id"]: r["tokens_generados"] for r in rows}, y_label="tokens generados")
            first = D.run_stats(events_from_file(os.path.join(storage, "runs", chosen[0], "events.jsonl")))
            st.markdown(f"**Detalle de {chosen[0]}**")
            st.json({k: first[k] for k in ("tokens_by_agent", "model_calls_by_agent", "declared", "rejected_actions",
                                           "memory_writes", "errors", "tokens_per_message")})
        st.caption("Indicadores como calidad, complementariedad o repetición de argumentos **no están implementados**: "
                   "requieren la evaluación independiente (docs/METRICS.md). Aquí solo se muestran conteos verificables.")
    else:
        st.info("Sin corridas todavía.")

# ---------------- E. Research Journal ----------------
with tab_j:
    rid = pick_run("journal")
    if rid:
        path = os.path.join(storage, "runs", rid, "events.jsonl")
        ok, detail = AuditLog.verify(path)
        (st.success if ok else st.error)(f"Auditoría {'íntegra' if ok else 'ALTERADA'}: {detail}")
        cur = D.load_journal(storage).get(rid, {}).get("conclusion", "")
        text = st.text_area("Conclusiones del administrador", cur, height=120)
        if st.button("Guardar conclusión"):
            D.save_conclusion(storage, rid, text); st.success("Guardada.")
        st.download_button("Exportar Markdown", D.export_markdown(storage, rid), f"{rid}.md", "text/markdown")
        st.download_button("Exportar JSON", D.export_json(storage, rid), f"{rid}.json", "application/json")
