"use client";

/* Control Center de AQR — /pulso-mercado/aqr/control. Clave propia
   (AQR_CONTROL_SECRET) guardada solo en sessionStorage, mismo patrón que
   /admin/llm y /admin/moderacion pero sin compartir su clave: este panel
   puede pausar investigación y cambiar límites, así que tiene su
   propio secreto (ver blueprint FASE 1 §8). Ya no hay presupuesto
   mensual editable -- el límite real es el saldo de la cuenta del
   proveedor LLM activo (quitado 2026-12-28). */

import { useEffect, useState } from "react";
import Link from "next/link";

const CLAVE_STORAGE = "aqr_control_secret";
const usd = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function AqrControlPage() {
  const [secret, setSecret] = useState("");
  const [listo, setListo] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [corriendoCiclo, setCorriendoCiclo] = useState(false);
  const [resultadoCiclo, setResultadoCiclo] = useState(null);

  const [post, setPost] = useState({ texto: "", url: "" });
  const [evaluando, setEvaluando] = useState(false);
  const [veredicto, setVeredicto] = useState(null);

  async function enviarAlBuzon(e) {
    e.preventDefault();
    setEvaluando(true);
    setVeredicto(null);
    try {
      const res = await fetch("/api/aqr/control", {
        method: "POST",
        headers: { "x-admin-secret": secret, "Content-Type": "application/json" },
        body: JSON.stringify({ buzon: post }),
      });
      const json = await res.json().catch(() => null);
      setVeredicto(json || { ok: false, error: `La API respondió ${res.status}.` });
      if (json?.ok) setPost({ texto: "", url: "" });
    } catch (err) {
      setVeredicto({ ok: false, error: err.message || "No se pudo enviar." });
    } finally {
      setEvaluando(false);
    }
  }

  useEffect(() => {
    const g = sessionStorage.getItem(CLAVE_STORAGE);
    if (g) { setSecret(g); setListo(true); }
  }, []);

  async function cargar(s) {
    setError(null);
    try {
      const res = await fetch("/api/aqr/control", { headers: { "x-admin-secret": s } });
      if (res.status === 401) {
        setError("Clave incorrecta.");
        sessionStorage.removeItem(CLAVE_STORAGE);
        setListo(false);
        return;
      }
      setData(await res.json());
    } catch {
      setError("No se pudo cargar el estado de AQR.");
    }
  }

  useEffect(() => {
    if (listo) cargar(secret);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo]);

  async function actualizar(parcial) {
    setGuardando(true);
    setError(null);
    try {
      const res = await fetch("/api/aqr/control", {
        method: "POST",
        headers: { "x-admin-secret": secret, "Content-Type": "application/json" },
        body: JSON.stringify(parcial),
      });
      if (!res.ok) throw new Error();
      await cargar(secret);
    } catch {
      setError("No se pudo guardar el cambio.");
    } finally {
      setGuardando(false);
    }
  }

  async function ejecutarCiclo() {
    setCorriendoCiclo(true);
    setResultadoCiclo(null);
    setError(null);
    try {
      const res = await fetch("/api/aqr/ciclo", {
        method: "POST",
        headers: { "x-admin-secret": secret },
      });
      const json = await res.json().catch(() => null);
      setResultadoCiclo(json || { ok: false, error: `La API respondió ${res.status}.` });
      await cargar(secret);
    } catch (e) {
      setResultadoCiclo({ ok: false, error: e.message || "No se pudo ejecutar el ciclo." });
    } finally {
      setCorriendoCiclo(false);
    }
  }

  if (!listo) {
    return (
      <div className="container admin-login">
        <h1>AQR — Control Center</h1>
        <form onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem(CLAVE_STORAGE, secret); setListo(true); }}>
          <input type="password" placeholder="Clave de control de AQR" value={secret}
            onChange={(e) => setSecret(e.target.value)} autoFocus />
          <button type="submit">Entrar</button>
        </form>
        {error && <p className="postura-aviso error">{error}</p>}
      </div>
    );
  }

  const c = data?.config;
  const consumo = data?.consumoMes || 0;
  const saldoDeepSeek = data?.saldoRealDeepSeek;

  return (
    <div className="container admin-moderacion">
      <span className="pulsodash-eyebrow">
        <Link href="/pulso-mercado/aqr">AQR</Link> · Control Center
      </span>
      <h1>Control Center</h1>
      <p className="admin-moderacion-sub">
        Aquí se pausa o activa la investigación autónoma y se fijan sus límites. No ejecuta código ni
        toca dinero real — ver{" "}
        <a href="/docs/aqr/01-architecture-blueprint.md" target="_blank" rel="noopener noreferrer">
          el blueprint
        </a>{" "}
        §8 (plan de seguridad).
      </p>
      {error && <p className="postura-aviso error">{error}</p>}
      {!data && !error && <p>Cargando…</p>}
      {data && (
        <>
          <h2 className="admin-moderacion-seccion">Estado</h2>
          <table className="admin-llm-tabla">
            <tbody>
              <tr>
                <td>Investigación autónoma</td>
                <td>
                  <strong style={{ color: c.pausado ? "#dc2626" : "#16a34a" }}>
                    {c.pausado ? "PAUSADA" : "ACTIVA"}
                  </strong>{" "}
                  <button disabled={guardando} onClick={() => actualizar({ pausado: !c.pausado })}>
                    {c.pausado ? "Activar" : "Pausar"}
                  </button>
                </td>
              </tr>
              <tr>
                <td>Consumo del mes (informativo, ya no limita nada)</td>
                <td>{usd(consumo)}</td>
              </tr>
              <tr>
                <td>Saldo real en DeepSeek</td>
                <td>
                  {saldoDeepSeek
                    ? <>{usd(saldoDeepSeek.saldoUsd)} {!saldoDeepSeek.disponible && <strong style={{ color: "#dc2626" }}> (cuenta no disponible)</strong>}</>
                    : <em>No se pudo consultar (¿proveedor activo no es DeepSeek, o sin DEEPSEEK_API_KEY?)</em>}
                </td>
              </tr>
              <tr>
                <td>Sesiones (completadas / en curso / saltadas por presupuesto / error)</td>
                <td>
                  {data.sesionesPorEstado.COMPLETADO} / {data.sesionesPorEstado.EN_CURSO} /{" "}
                  {data.sesionesPorEstado.SALTADO_PRESUPUESTO} / {data.sesionesPorEstado.ERROR}
                </td>
              </tr>
            </tbody>
          </table>

          <h2 className="admin-moderacion-seccion">Proveedor de cómputo (Compute Provider Interface)</h2>
          <table className="admin-llm-tabla">
            <thead><tr><th>Proveedor</th><th>Estado</th></tr></thead>
            <tbody>
              {(data.proveedoresComputo || []).map((p) => (
                <tr key={p.nombre}>
                  <td>{p.nombre}</td>
                  <td>
                    {p.nombre === "mock" ? (
                      <span style={{ color: "#f59e0b" }}>SIMULADO — prueba de interfaz, nunca un backtest real</span>
                    ) : p.disponible ? (
                      <span style={{ color: "#16a34a" }}>REAL — activo</span>
                    ) : (
                      <span style={{ color: "#6b7280" }}>PENDIENTE DE INFRAESTRUCTURA — sin MODAL_ENDPOINT_URL (ver docs/aqr/04-compute-provider.md)</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="admin-moderacion-seccion">Proveedor de razonamiento (LLM Provider Interface)</h2>
          <p className="admin-moderacion-sub">
            HYPOTHESIZE, DESIGN y DECIDE usan el modelo de aquí abajo. DISCOVER se queda siempre en Claude — su
            respaldo de búsqueda depende de una herramienta exclusiva de Anthropic.
          </p>
          <table className="admin-llm-tabla">
            <thead><tr><th>Proveedor</th><th>Estado</th></tr></thead>
            <tbody>
              {(data.proveedoresLlm || []).map((p) => (
                <tr key={p.nombre}>
                  <td>{p.nombre}</td>
                  <td>
                    {p.disponible ? (
                      <span style={{ color: "#16a34a" }}>DISPONIBLE{p.nombre === (data.proveedorLlmActivo || "anthropic") ? " — activo" : ""}</span>
                    ) : (
                      <span style={{ color: "#6b7280" }}>PENDIENTE — falta DEEPSEEK_API_KEY</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="admin-moderacion-seccion">Ejecutar un ciclo de investigación</h2>
          <p className="admin-moderacion-sub">
            Corre DISCOVER → HYPOTHESIZE → DESIGN → EXPERIMENT → DECIDE una sola vez, ahora mismo. EXPERIMENT y el
            razonamiento corren contra los proveedores de arriba.
          </p>
          <button disabled={corriendoCiclo || c.pausado} onClick={ejecutarCiclo}>
            {corriendoCiclo ? "Ejecutando…" : "Ejecutar ciclo manual"}
          </button>
          {c.pausado && <p className="postura-aviso">Activa la investigación autónoma arriba antes de correr un ciclo.</p>}
          {resultadoCiclo && (
            <div className="rr-callout" style={{ marginTop: "1rem" }}>
              {resultadoCiclo.saltado && <p>Ciclo saltado: {resultadoCiclo.razon}</p>}
              {resultadoCiclo.error && !resultadoCiclo.saltado && <p className="postura-aviso error">Error: {resultadoCiclo.error}</p>}
              {resultadoCiclo.etapas && (
                <ul>
                  {Object.entries(resultadoCiclo.etapas).map(([etapa, r]) => (
                    <li key={etapa}>
                      <strong>{etapa.toUpperCase()}</strong>:{" "}
                      {r.ok === false ? `no corrió — ${r.razon || r.error || "sin detalle"}` : (
                        <>
                          {r.simulado && <span style={{ color: "#f59e0b" }}>SIMULADO</span>}
                          {r.real && !r.simulado && <span style={{ color: "#16a34a" }}>REAL</span>}
                          {r.fuenteDescubrimiento && ` (fuente: ${r.fuenteDescubrimiento}${r.arxivError ? `, arXiv falló: ${r.arxivError}` : ""})`}
                          {r.viable === false && ` — hipótesis descartada: ${r.razon}`}
                          {r.hipotesis && ` — ${r.hipotesis.codigo}: ${r.hipotesis.nombre}`}
                          {r.experimento && ` — experimento #${r.experimento.id}`}
                          {r.decision && ` — ${r.decision.siguiente_paso}`}
                          {r.advertencia && <em> ({r.advertencia})</em>}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <h2 className="admin-moderacion-seccion">Buzón de ideas</h2>
          <p className="admin-moderacion-sub">
            Pega el texto de una publicación. Si trae una regla que se pueda probar, queda como hipótesis y el
            siguiente ciclo la corre. El texto no se publica.
          </p>
          <form onSubmit={enviarAlBuzon}>
            <textarea rows={8} style={{ width: "100%" }} placeholder="Texto de la publicación" value={post.texto}
              onChange={(e) => setPost({ ...post, texto: e.target.value })} />
            <input type="url" style={{ width: "100%", margin: "0.5rem 0" }} placeholder="Enlace (opcional)"
              value={post.url} onChange={(e) => setPost({ ...post, url: e.target.value })} />
            <button type="submit" disabled={evaluando || !post.texto.trim()}>
              {evaluando ? "Evaluando…" : "Evaluar"}
            </button>
          </form>
          {veredicto && (
            <div className="rr-callout" style={{ marginTop: "1rem" }}>
              {!veredicto.ok && <p className="postura-aviso error">Error: {veredicto.error}</p>}
              {veredicto.ok && veredicto.viable && <p>Registrada: <strong>{veredicto.hipotesis.codigo}</strong> — {veredicto.hipotesis.nombre}</p>}
              {veredicto.ok && !veredicto.viable && <p>No se puede probar: {veredicto.razon}</p>}
            </div>
          )}

          <h2 className="admin-moderacion-seccion">Límites</h2>
          <table className="admin-llm-tabla">
            <tbody>
              <tr>
                <td>Experimentos máx. por mes</td>
                <td>
                  <input
                    type="number" min="0" step="1" defaultValue={c.limite_experimentos_mes ?? ""} placeholder="Sin límite"
                    onBlur={(e) => {
                      // Vacío = sin límite (null), no cero.
                      const v = e.target.value.trim() === "" ? null : Number(e.target.value);
                      if (v !== (c.limite_experimentos_mes ?? null)) actualizar({ limite_experimentos_mes: v });
                    }}
                  />
                </td>
              </tr>
              <tr>
                <td>Duración máx. por ciclo (minutos)</td>
                <td>
                  <input
                    type="number" min="0" step="1" defaultValue={c.limite_ciclo_minutos}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (v !== c.limite_ciclo_minutos) actualizar({ limite_ciclo_minutos: v });
                    }}
                  />
                </td>
              </tr>
            </tbody>
          </table>

          <h2 className="admin-moderacion-seccion">Jobs de cómputo recientes</h2>
          <table className="admin-llm-tabla">
            <thead><tr><th>Tipo</th><th>Proveedor</th><th>Estado</th><th>Duración</th><th>Costo</th><th>Cuándo</th></tr></thead>
            <tbody>
              {data.jobsRecientes.map((j) => (
                <tr key={j.id}>
                  <td>{j.tipo}</td>
                  <td>{j.proveedor}</td>
                  <td>{j.estado}</td>
                  <td>{j.duracion_ms ? `${Math.round(j.duracion_ms / 1000)}s` : "—"}</td>
                  <td>{usd(j.costo_usd)}</td>
                  <td>{new Date(j.created_at).toLocaleString("es-MX")}</td>
                </tr>
              ))}
              {data.jobsRecientes.length === 0 && (
                <tr><td colSpan={6}>Aún no se ha ejecutado ningún job de cómputo (el Research Engine llega en FASE 3).</td></tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
