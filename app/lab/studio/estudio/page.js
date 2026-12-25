"use client";

/* JG Content Studio — herramientas (Script Lab, Memoria, Director visual).
   Protegido con la misma clave admin del sitio (sólo en sessionStorage). */

import { useCallback, useEffect, useState } from "react";
import "./estudio.css";

const K = "jx_admin_secret";
const RUBRICA = { hook: 15, originalidad: 15, profundidad: 15, narrativa: 15, identificacion: 10, retencion: 10, conversacion: 10, marca: 10 };

async function api(secret, path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "x-admin-secret": secret, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(d.error || res.statusText), { status: res.status });
  return d;
}
const oraciones = (t) => (String(t).match(/[^.!?¿]+[.!?]?/g) || []).map((s) => s.trim()).filter(Boolean);
const textoDe = (g) => g.segmentos.map((s) => s.texto).join(" ");

export default function Estudio() {
  const [secret, setSecret] = useState("");
  const [listo, setListo] = useState(false);
  const [tab, setTab] = useState("script");
  const [guionDirector, setGuionDirector] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => { const g = sessionStorage.getItem(K); if (g) { setSecret(g); setListo(true); } }, []);
  const aviso = (tipo, texto) => setMsg({ tipo, texto });

  if (!listo)
    return (
      <main className="st"><div className="st-wrap" style={{ maxWidth: 420 }}>
        <p className="st-eyebrow">JG Content Studio</p><h1>Acceso</h1>
        <form onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem(K, secret); setListo(true); }}>
          <input type="password" placeholder="Clave de administración" value={secret} onChange={(e) => setSecret(e.target.value)} autoFocus />
          <p style={{ marginTop: 14 }}><button className="st-btn gold">Entrar</button></p>
        </form>
      </div></main>
    );

  const alFallar = (e) => { if (e.status === 401) { sessionStorage.removeItem(K); setListo(false); } aviso("err", e.message); };

  return (
    <main className="st"><div className="st-wrap">
      <p className="st-eyebrow">Laboratorio · no público</p>
      <h1>JG Content Studio</h1>
      <p className="st-sub">Estudio editorial asistido por IA. Nada se publica desde aquí: la aprobación es siempre humana.</p>
      <div className="st-tabs">
        {[["script", "Script Lab"], ["memoria", "Memoria editorial"], ["director", "Director visual"]].map(([k, n]) => (
          <button key={k} className={"st-tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{n}</button>
        ))}
      </div>
      {msg && <div className={"st-msg " + msg.tipo}>{msg.texto}</div>}
      {tab === "script" && <ScriptLab secret={secret} aviso={aviso} alFallar={alFallar} abrirDirector={(id) => { setGuionDirector(id); setTab("director"); }} />}
      {tab === "memoria" && <Memoria secret={secret} aviso={aviso} alFallar={alFallar} />}
      {tab === "director" && <Director secret={secret} guionId={guionDirector} aviso={aviso} alFallar={alFallar} />}
    </div></main>
  );
}

/* ---------------- Script Lab ---------------- */
function ScriptLab({ secret, aviso, alFallar, abrirDirector }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);
  const [sel, setSel] = useState([]);
  const [nuevo, setNuevo] = useState({ titulo: "", linea: "", premisa: "" });

  const cargar = useCallback(() => api(secret, "/api/studio/guiones").then(setData).catch(alFallar), [secret]); // eslint-disable-line
  useEffect(() => { cargar(); }, [cargar]);

  const accion = async (clave, body, ok) => {
    setBusy(clave); setMsgNull();
    try { await api(secret, "/api/studio/guiones", body); if (ok) aviso("ok", ok); await cargar(); } catch (e) { alFallar(e); } finally { setBusy(null); }
  };
  const setMsgNull = () => aviso(null, null);

  if (!data) return <p className="st-warn">Cargando…</p>;
  const todos = data.conceptos.flatMap((c) => c.guiones);
  const comp = sel.map((id) => todos.find((g) => g.id === id)).filter(Boolean);

  return (
    <>
      {!data.conceptos.length && (
        <div className="st-card">
          <p className="st-warn">Aún no hay conceptos. Puedes sembrar la Muestra 01 (guion v5 y la reescritura JG, sin evaluación) para empezar con historial real.</p>
          <button className="st-btn gold" disabled={busy} onClick={() => accion("sem", { accion: "sembrar" }, "Muestra 01 sembrada.")}>Sembrar Muestra 01</button>
        </div>
      )}

      {comp.length === 2 && <Comparador a={comp[0]} b={comp[1]} cerrar={() => setSel([])} />}

      {data.conceptos.map((c) => (
        <div className="st-card" key={c.id}>
          <div className="st-row" style={{ justifyContent: "space-between" }}>
            <div><h2>{c.titulo}</h2><p className="st-warn" style={{ margin: "4px 0 0" }}>{c.linea} · {c.premisa}</p></div>
          </div>
          <div className="st-row" style={{ margin: "14px 0 4px" }}>
            <span className="st-warn">Generar versión con Claude:</span>
            {Object.keys(data.enfoques).map((e) => (
              <button key={e} className="st-btn" disabled={!!busy} title={data.enfoques[e]}
                onClick={() => accion("g" + c.id + e, { accion: "generar", conceptoId: c.id, enfoque: e }, `Versión «${e}» generada.`)}>
                {busy === "g" + c.id + e ? "Generando…" : e}
              </button>
            ))}
          </div>
          {c.guiones.map((g) => (
            <Version key={g.id} g={g} busy={busy} sel={sel.includes(g.id)}
              toggleSel={() => setSel((s) => (s.includes(g.id) ? s.filter((x) => x !== g.id) : [...s, g.id].slice(-2)))}
              accion={accion} abrirDirector={abrirDirector} />
          ))}
        </div>
      ))}

      <div className="st-card">
        <h2 style={{ marginBottom: 14 }}>Nuevo concepto</h2>
        <div className="st-g">
          <div><label>Título</label><input value={nuevo.titulo} onChange={(e) => setNuevo({ ...nuevo, titulo: e.target.value })} /></div>
          <div><label>Línea editorial</label><input value={nuevo.linea} onChange={(e) => setNuevo({ ...nuevo, linea: e.target.value })} placeholder="A · Estoicismo moderno" /></div>
        </div>
        <label>Premisa</label><textarea value={nuevo.premisa} onChange={(e) => setNuevo({ ...nuevo, premisa: e.target.value })} style={{ minHeight: 70 }} />
        <p><button className="st-btn gold" disabled={!!busy || !nuevo.titulo.trim()} onClick={async () => { await accion("nc", { accion: "crear_concepto", ...nuevo }, "Concepto creado."); setNuevo({ titulo: "", linea: "", premisa: "" }); }}>Crear concepto</button></p>
      </div>
    </>
  );
}

function Version({ g, busy, sel, toggleSel, accion, abrirDirector }) {
  const [abierto, setAbierto] = useState(false);
  const ev = g.evaluacion;
  return (
    <div className="st-ver">
      <div className="st-row">
        <strong>v{g.version}</strong>
        <span className={"st-badge " + g.estado}>{g.estado}</span>
        <span className="st-warn">{g.enfoque || ""} · {g.origen}</span>
        {g.puntaje != null && <span className="st-badge">{g.puntaje}/100</span>}
        <span style={{ flex: 1 }} />
        <label style={{ margin: 0, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" style={{ width: "auto" }} checked={sel} onChange={toggleSel} /> comparar</label>
        <button className="st-btn" onClick={() => setAbierto(!abierto)}>{abierto ? "Ocultar" : "Ver"}</button>
      </div>
      {abierto && (
        <>
          <p style={{ margin: "10px 0 0", fontFamily: "Playfair Display,serif", fontSize: "1.15rem" }}>{g.titulo}</p>
          {g.segmentos.map((s, i) => <p className="st-seg" key={i}><b>{s.rol.replace("_", " ")}</b>{s.texto}</p>)}
          {g.cita?.tipo && g.cita.tipo !== "ninguna" && <p className="st-warn">Referencia: {g.cita.tipo} · {g.cita.autor}, {g.cita.obra}{g.cita.pasaje ? ` (${g.cita.pasaje})` : ""}</p>}
          {g.notas && <p className="st-warn">Notas: {g.notas}</p>}
          {g.video_url && <p><a href={g.video_url} target="_blank" rel="noreferrer" style={{ color: "#6ba5ff" }}>Ver video de esta versión →</a></p>}
          {ev && <Evaluacion ev={ev} />}
          <div className="st-row" style={{ marginTop: 12 }}>
            <button className="st-btn" disabled={!!busy} onClick={() => accion("e" + g.id, { accion: "evaluar", guionId: g.id }, "Evaluación guardada.")}>{busy === "e" + g.id ? "Evaluando…" : ev ? "Re-evaluar" : "Evaluar (rúbrica 100)"}</button>
            <button className="st-btn gold" disabled={!!busy || g.estado === "aprobado"} onClick={() => accion("a" + g.id, { accion: "aprobar", guionId: g.id }, "Aprobado: pasa a la memoria editorial.")}>Aprobar</button>
            <button className="st-btn red" disabled={!!busy || g.estado === "descartado"} onClick={() => accion("d" + g.id, { accion: "descartar", guionId: g.id }, "Descartado.")}>Descartar</button>
            <button className="st-btn" onClick={() => abrirDirector(g.id)}>Director visual →</button>
          </div>
        </>
      )}
    </div>
  );
}

function Evaluacion({ ev }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div className="st-row"><strong>Total {ev.total}/100</strong><span className={"st-badge " + (ev.veredicto === "aprobar" ? "aprobado" : ev.veredicto === "rechazar" ? "descartado" : "")}>{ev.veredicto}</span><span className="st-warn">umbral {ev.umbral}</span></div>
      {ev.bloqueos?.length > 0 && <div className="st-msg err" style={{ marginTop: 10 }}>Bloqueos: {ev.bloqueos.join(" · ")}</div>}
      <div className="st-ev">
        {Object.entries(RUBRICA).map(([k, max]) => (
          <div key={k}><div className="st-row" style={{ justifyContent: "space-between" }}><label style={{ margin: 0 }}>{k}</label><span>{ev.criterios[k]?.puntos}/{max}</span></div>
            <div className="st-bar"><i style={{ width: `${((ev.criterios[k]?.puntos || 0) / max) * 100}%` }} /></div><small>{ev.criterios[k]?.nota}</small></div>
        ))}
      </div>
      {[["redundancias", "Redundancias de idea"], ["riesgos", "Riesgos"], ["mejoras", "Mejoras sugeridas"]].map(([k, t]) => ev[k]?.length > 0 && (
        <div key={k} style={{ marginTop: 10 }}><label>{t}</label><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.55 }}>{ev[k].map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      ))}
      {ev.chequeos?.redundanciaInterna?.length > 0 && <p className="st-warn">Repetición léxica interna detectada: {ev.chequeos.redundanciaInterna.length} par(es).</p>}
    </div>
  );
}

function Comparador({ a, b, cerrar }) {
  const sa = new Set(oraciones(textoDe(a)).map((s) => s.toLowerCase())), sb = new Set(oraciones(textoDe(b)).map((s) => s.toLowerCase()));
  const col = (g, otro) => (
    <div><label>v{g.version} · {g.enfoque}</label>
      {g.segmentos.map((s, i) => <p className="st-seg" key={i}><b>{s.rol.replace("_", " ")}</b>{oraciones(s.texto).map((o, j) => <span key={j} className={otro.has(o.toLowerCase()) ? "" : "st-nueva"}>{o} </span>)}</p>)}
    </div>
  );
  return (
    <div className="st-card">
      <div className="st-row" style={{ justifyContent: "space-between" }}><h2>Comparar versiones</h2><button className="st-btn" onClick={cerrar}>Cerrar</button></div>
      <p className="st-warn">Resaltado: oraciones que no aparecen en la otra versión.</p>
      <div className="st-2col">{col(a, sb)}{col(b, sa)}</div>
    </div>
  );
}

/* ---------------- Memoria ---------------- */
function Memoria({ secret, aviso, alFallar }) {
  const [m, setM] = useState(null);
  const [texto, setTexto] = useState("");
  const [rev, setRev] = useState(null);
  useEffect(() => { api(secret, "/api/studio/memoria").then(setM).catch(alFallar); }, [secret]); // eslint-disable-line
  const revisar = async () => { try { setRev(await api(secret, "/api/studio/memoria", { texto })); } catch (e) { alFallar(e); } };
  if (!m) return <p className="st-warn">Cargando…</p>;
  const por = (t) => m.items.filter((i) => i.tipo === t);
  return (
    <>
      <div className="st-card">
        <h2>Revisar un texto contra la memoria</h2>
        <p className="st-warn">Detección léxica (sin IA): frases repetidas, clichés vetados, repeticiones internas y filósofos citados. Las repeticiones de idea con otras palabras las evalúa Claude en Script Lab.</p>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pega aquí un guion o una frase…" />
        <p><button className="st-btn gold" disabled={!texto.trim()} onClick={revisar}>Revisar</button></p>
        {rev && (
          <div>
            <p>Clichés: <b>{rev.cliches.length ? rev.cliches.join(", ") : "ninguno"}</b> · Filósofos: <b>{rev.filosofos.join(", ") || "ninguno"}</b></p>
            {rev.contraMemoria.map((r, i) => <p key={i} className="st-warn">≈{Math.round(r.similitud * 100)}% con memoria ({r.tipo}): «{r.memoria}» ← «{r.oracion}»</p>)}
            {rev.internas.map((r, i) => <p key={i} className="st-warn">Repetición interna ≈{Math.round(r.similitud * 100)}%: «{r.a}» / «{r.b}»</p>)}
            {!rev.contraMemoria.length && !rev.internas.length && <p className="st-warn">Sin repeticiones léxicas detectadas.</p>}
          </div>
        )}
      </div>
      <div className="st-card">
        <h2>JG Editorial Memory</h2>
        <p className="st-warn">{m.items.length ? `${m.items.length} elementos de guiones aprobados.` : "Vacía: se llena al aprobar guiones en Script Lab."}</p>
        {[["filosofo", "Filósofos usados"], ["cierre", "Cierres"], ["frase", "Frases"]].map(([t, n]) => por(t).length > 0 && (
          <div key={t} style={{ marginTop: 14 }}><label>{n} ({por(t).length})</label><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.55 }}>{por(t).map((i) => <li key={i.id}>{i.texto} <span className="st-warn">· {i.guion_titulo}</span></li>)}</ul></div>
        ))}
      </div>
    </>
  );
}

/* ---------------- Director visual ---------------- */
function Director({ secret, guionId, aviso, alFallar }) {
  const [escenas, setEscenas] = useState(null);
  const [busy, setBusy] = useState(null);
  const [ind, setInd] = useState({});
  const cargar = useCallback(() => guionId && api(secret, `/api/studio/guiones?escenas=${guionId}`).then((d) => setEscenas(d.escenas)).catch(alFallar), [secret, guionId]); // eslint-disable-line
  useEffect(() => { cargar(); }, [cargar]);
  if (!guionId) return <p className="st-warn">Elige un guion en Script Lab y pulsa «Director visual →».</p>;
  const correr = async (clave, body, ok) => { setBusy(clave); try { await api(secret, "/api/studio/guiones", body); if (ok) aviso("ok", ok); await cargar(); } catch (e) { alFallar(e); } finally { setBusy(null); } };
  const total = (escenas || []).reduce((a, e) => a + Number(e.duracion_s), 0);
  const campo = (e, k, label) => (
    <div><label>{label}</label><input defaultValue={e[k]} onBlur={(ev) => ev.target.value !== String(e[k]) && correr("ed" + e.id, { accion: "editar_escena", escenaId: e.id, cambios: { [k]: k === "duracion_s" ? Number(ev.target.value) : ev.target.value } }, "Escena actualizada.")} /></div>
  );
  return (
    <div className="st-card">
      <div className="st-row" style={{ justifyContent: "space-between" }}>
        <h2>Storyboard · guion #{guionId}</h2>
        <button className="st-btn gold" disabled={!!busy} onClick={() => confirm(escenas?.length ? "Esto reemplaza el storyboard actual. ¿Continuar?" : "¿Desglosar con Claude?") && correr("d", { accion: "escenas", guionId }, "Storyboard generado.")}>{busy === "d" ? "Desglosando…" : "Desglosar en escenas con Claude"}</button>
      </div>
      <p className="st-warn">Cada escena debe reforzar lo que se narra (campo «refuerza»). Los prompts se construyen con el estilo visual JG. Aquí no se generan imágenes todavía.</p>
      {escenas && <p className="st-warn">{escenas.length} escenas · {total.toFixed(1)} s</p>}
      {(escenas || []).map((e) => (
        <div className="st-escena" key={e.id}>
          <div className="st-num">{e.orden}</div>
          <div>
            <p style={{ margin: 0, lineHeight: 1.5 }}>«{e.narracion}»</p>
            <div className="st-g">{campo(e, "imagen", "Imagen")}{campo(e, "refuerza", "Refuerza")}{campo(e, "duracion_s", "Duración (s)")}{campo(e, "encuadre", "Encuadre")}{campo(e, "iluminacion", "Iluminación")}{campo(e, "movimiento", "Movimiento")}{campo(e, "transicion", "Transición")}</div>
            <div className="st-prompt">{e.prompt}</div>
            <div className="st-row" style={{ marginTop: 10 }}>
              <input style={{ maxWidth: 360 }} placeholder="Indicación opcional (ej. más cerrado, de día)" value={ind[e.id] || ""} onChange={(x) => setInd({ ...ind, [e.id]: x.target.value })} />
              <button className="st-btn" disabled={!!busy} onClick={() => correr("r" + e.id, { accion: "regenerar_escena", escenaId: e.id, indicacion: ind[e.id] }, "Escena regenerada.")}>{busy === "r" + e.id ? "Regenerando…" : "Sustituir / regenerar"}</button>
              <span className="st-badge">{e.estado}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
