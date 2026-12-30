import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listModelVersions, listTrainingRuns, listFilasMemoria } from "@/lib/aqr/db";
import { construirMemoria } from "@/lib/aqr/engine/memoria";
import { progresoHaciaEntrenamiento } from "@/lib/aqr/engine/learning";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Model Intelligence — AQR",
  description: "Modelos cuantitativos propios entrenados por AQR: arquitectura, datos, versión y rendimiento fuera de muestra.",
  alternates: { canonical: "/pulso-mercado/aqr/modelos" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/modelos"), title: "Model Intelligence — AQR" },
};

const pct = (x) => (x === null || x === undefined ? "—" : `${Math.round(x * 100)}%`);
const num = (x) => (x === null || x === undefined ? "—" : Number(x).toFixed(2));

function MemoriaEstadistica({ memoria }) {
  const { global, familias, fallas, hipotesis } = memoria;
  return (
    <div className="activo-bloque">
      <h2>Memoria estadística</h2>
      <p className="activo-descripcion">
        Una fila por hipótesis. Es una medición <strong>en paralelo</strong>: usa el DSR con unidades
        consistentes y no cambia ningún veredicto. Los valores con ≈ son aproximaciones de corridas
        anteriores. Éxito en paralelo: {global.exitos} de {global.n} hipótesis ({pct(global.tasa)},
        intervalo 95% {pct(global.bajo)}–{pct(global.alto)}). El intervalo trata las hipótesis como
        independientes, así que es optimista.
      </p>
      <table className="admin-llm-tabla">
        <thead><tr><th>Familia</th><th>Éxitos / n</th><th>Intervalo 95%</th><th>Tasa ajustada</th></tr></thead>
        <tbody>
          {familias.map((f) => (
            <tr key={f.familia}>
              <td>{f.familia}</td><td>{f.exitos} / {f.n}</td><td>{pct(f.bajo)}–{pct(f.alto)}</td><td>{pct(f.tasaAjustada)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="activo-descripcion">
        Corridas sin resultado, por tipo de falla:{" "}
        {Object.entries(fallas).map(([tipo, n]) => `${tipo.replaceAll("_", " ")} ${n}`).join(" · ") || "ninguna"}.
      </p>
      <table className="admin-llm-tabla">
        <thead><tr><th>Hipótesis</th><th>Veredicto</th><th>DSR guardado</th><th>DSR corregido</th><th>Placebo</th><th>Sharpe vs. comprar y mantener</th></tr></thead>
        <tbody>
          {hipotesis.filter((h) => h.etiquetaParalela !== null).map((h) => (
            <tr key={h.hipotesisId}>
              <td>{h.codigo}</td><td>{h.estado}</td><td>{num(h.dsrGuardado)}</td>
              <td>{h.dsrAproximado ? "≈ " : ""}{num(h.dsrCorregido)}</td>
              <td>{num(h.placebo)}</td><td>{num(h.excesoSharpe)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function AqrModelosPage() {
  let progreso = null, versiones = [], corridas = [], memoria = null, errorCarga = null;
  try {
    let filas;
    [progreso, versiones, corridas, filas] = await Promise.all([
      progresoHaciaEntrenamiento(), listModelVersions(20), listTrainingRuns(20), listFilasMemoria(),
    ]);
    memoria = construirMemoria(filas);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Model Intelligence
        </span>
        <h1>Model Intelligence</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/modelos" />
        <p className="activo-descripcion">
          El módulo más importante del proyecto: los modelos cuantitativos propios que AQR entrena con
          el conocimiento acumulado (LightGBM, XGBoost, CatBoost y afines sobre CPU) — su arquitectura,
          dataset de entrenamiento, features, métricas fuera de muestra, versión vigente y{" "}
          <strong>Model Learning History</strong> (qué cambió respecto a la versión anterior).
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && (
          <>
            <div className="rr-callout">
              <strong>Entrenamiento en sombra.</strong> Solo se ajusta un modelo con al menos 60 hipótesis
              informativas (20 positivas y 20 negativas), se valida hacia adelante en el tiempo contra una
              línea base y nunca interviene en un veredicto. Corridas reales acumuladas:{" "}
              <strong>{progreso?.nReales || 0}</strong>.
            </div>

            {memoria && <MemoriaEstadistica memoria={memoria} />}

            <div className="activo-bloque">
              <h2>Model Learning History</h2>
              {versiones.length === 0 ? (
                <p className="activo-descripcion">
                  Sin versiones todavía — ninguna se crea sin superar el mínimo de evidencia real de arriba.
                </p>
              ) : (
                <table className="admin-llm-tabla">
                  <thead><tr><th>Nombre</th><th>Arquitectura</th><th>Estado</th><th>Métricas OOS</th><th>Creado</th></tr></thead>
                  <tbody>
                    {versiones.map((v) => (
                      <tr key={v.id}>
                        <td>{v.nombre}</td><td>{v.arquitectura}</td><td>{v.estado}</td>
                        <td><code>{JSON.stringify(v.metricas_oos)}</code></td>
                        <td>{new Date(v.created_at).toLocaleString("es-MX")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="activo-bloque">
              <h2>Corridas de entrenamiento</h2>
              {corridas.length === 0 ? (
                <p className="activo-descripcion">Sin corridas todavía.</p>
              ) : (
                <table className="admin-llm-tabla">
                  <thead><tr><th>Estado</th><th>Proveedor</th><th>Costo</th><th>Cuándo</th></tr></thead>
                  <tbody>
                    {corridas.map((c) => (
                      <tr key={c.id}>
                        <td>{c.estado}</td>
                        <td>{c.proveedor === "mock" ? <span style={{ color: "#f59e0b" }}>SIMULADO</span> : c.proveedor}</td>
                        <td>${Number(c.costo_usd || 0).toFixed(2)}</td>
                        <td>{new Date(c.created_at).toLocaleString("es-MX")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
