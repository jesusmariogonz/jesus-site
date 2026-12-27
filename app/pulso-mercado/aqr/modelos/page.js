import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listModelVersions, listTrainingRuns } from "@/lib/aqr/db";
import { progresoHaciaEntrenamiento } from "@/lib/aqr/engine/learning";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Model Intelligence — AQR",
  description: "Modelos cuantitativos propios entrenados por AQR: arquitectura, datos, versión y rendimiento fuera de muestra.",
  alternates: { canonical: "/pulso-mercado/aqr/modelos" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/modelos"), title: "Model Intelligence — AQR" },
};

export default async function AqrModelosPage() {
  let progreso = null, versiones = [], corridas = [], errorCarga = null;
  try {
    [progreso, versiones, corridas] = await Promise.all([
      progresoHaciaEntrenamiento(), listModelVersions(20), listTrainingRuns(20),
    ]);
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
              <strong>Arquitectura lista, esperando evidencia real.</strong> El esquema de{" "}
              <code>model_versions</code>/<code>training_runs</code> y el pipeline de dataset
              (<code>lib/aqr/engine/learning.js</code>) ya corren — solo exigen evidencia{" "}
              <strong>real</strong> (proveedor de cómputo ≠ mock) antes de entrenar nada, para no llamar
              &ldquo;modelo&rdquo; a algo entrenado con ruido simulado. Progreso:{" "}
              <strong>{progreso?.nReales || 0} / {progreso?.minimo}</strong> experimentos reales
              acumulados. {progreso?.listo
                ? "Ya hay evidencia suficiente para intentar un primer entrenamiento."
                : "Activa Modal (ver docs/aqr/04-compute-provider.md) y corre ciclos para acumular los que faltan."}
            </div>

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
