import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listExperimentsConResultados } from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Experiment Lab — AQR",
  description: "Backtests y validaciones de AQR: configuración congelada, métricas crudas, reproducibilidad.",
  alternates: { canonical: "/pulso-mercado/aqr/experimentos" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/experimentos"), title: "Experiment Lab — AQR" },
};

export default async function AqrExperimentosPage() {
  let experimentos = [], errorCarga = null;
  try {
    experimentos = await listExperimentsConResultados(50);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Experiment Lab
        </span>
        <h1>Experiment Lab</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/experimentos" />
        <p className="activo-descripcion">
          Cada experimento guarda su configuración completa (activos, periodo, costos de transacción,
          slippage) y el hash del dataset usado, para poder reconstruirlo exacto después — igual
          disciplina que ya exige <code>algo_trading_platform</code> (ADR-0012: &ldquo;una descarga única y
          congelada&rdquo;).
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && experimentos.length === 0 && (
          <p className="activo-descripcion">
            Todavía no hay experimentos — DESIGN crea uno al correr un ciclo desde el{" "}
            <Link href="/pulso-mercado/aqr/control">Control Center</Link>. EXPERIMENT corre contra la Compute
            Provider Interface: hoy siempre <strong>SIMULADO</strong> (sin cuenta de Modal todavía) — ver{" "}
            <a href="/docs/aqr/04-compute-provider.md" target="_blank" rel="noopener noreferrer">cómo activarlo</a>.
          </p>
        )}

        {!errorCarga && experimentos.map((e) => (
          <div className="activo-bloque" key={e.id}>
            <h2>Experimento #{e.id} — {e.hipotesis_codigo}: {e.hipotesis_nombre}</h2>
            <p className="activo-descripcion">Estado: {e.estado} · Creado: {new Date(e.created_at).toLocaleString("es-MX")}</p>
            {e.resultados.length === 0 ? (
              <p className="activo-descripcion">Sin resultados todavía.</p>
            ) : (
              <table className="admin-llm-tabla">
                <thead><tr><th>Corrida</th><th>Proveedor</th><th>Veredicto</th><th>Métricas</th></tr></thead>
                <tbody>
                  {e.resultados.map((r) => (
                    <tr key={r.id}>
                      <td>{new Date(r.created_at).toLocaleString("es-MX")}</td>
                      <td>
                        {r.proveedor === "mock" ? (
                          <span style={{ color: "#f59e0b" }}>SIMULADO</span>
                        ) : (
                          <span style={{ color: "#16a34a" }}>REAL ({r.proveedor})</span>
                        )}
                      </td>
                      <td>{r.veredicto || "—"}</td>
                      <td><code>{r.metricas ? JSON.stringify(r.metricas) : "sin métricas (simulado)"}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
