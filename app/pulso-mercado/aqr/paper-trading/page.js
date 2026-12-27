import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listPaperDeployments, listSnapshotsPesos, listPaperPositions } from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Paper Trading — AQR",
  description: "Fase 4 de AQR: posición objetivo y propuestas de operación contra la cuenta DEMO de eToro.",
  alternates: { canonical: "/pulso-mercado/aqr/paper-trading" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/paper-trading"), title: "Paper Trading — AQR" },
};

const COLOR_ESTADO_POSICION = {
  PROPUESTA: "#f59e0b",
  EJECUTADA: "#16a34a",
  CERRADA: "#737373",
  RECHAZADA: "#dc2626",
  EXPIRADA: "#dc2626",
};

export default async function AqrPaperTradingPage() {
  let deployments = [], detalles = {}, errorCarga = null;
  try {
    deployments = await listPaperDeployments();
    for (const d of deployments) {
      const [snapshots, posiciones] = await Promise.all([listSnapshotsPesos(d.id), listPaperPositions(d.id)]);
      detalles[d.id] = { snapshots, posiciones };
    }
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Paper Trading
        </span>
        <h1>Paper Trading</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/paper-trading" />
        <p className="activo-descripcion">
          Fase 4 del roadmap de aplicación real. Modo <strong>semi-autónomo</strong>, por decisión explícita del
          usuario: AQR calcula la posición objetivo de cada hipótesis activa (código determinista, sin tocar
          ningún bróker) y genera propuestas de operación aquí abajo — pero cada operación se ejecuta en el
          chat, con aprobación humana explícita, contra la cuenta <strong>DEMO</strong> de eToro. Nunca la cuenta
          real, nunca sin esa aprobación. Solo entra aquí un experimento que ya tenga <strong>PASS</strong> contra
          el perfil DEPLOYMENT (el más estricto del laboratorio — ver{" "}
          <Link href="/pulso-mercado/aqr/experimentos">Experiment Lab</Link>).
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && deployments.length === 0 && (
          <p className="activo-descripcion">
            Todavía no hay ningún deployment de paper trading activo — se activa desde el{" "}
            <Link href="/pulso-mercado/aqr/control">Control Center</Link> una vez que un experimento alcanza PASS
            contra el perfil DEPLOYMENT.
          </p>
        )}

        {!errorCarga && deployments.map((d) => {
          const { snapshots, posiciones } = detalles[d.id];
          const ultimoSnapshot = snapshots[0];
          return (
            <div className="activo-bloque" key={d.id}>
              <h2>Deployment #{d.id} — {d.hipotesis_codigo}: {d.hipotesis_nombre}</h2>
              <p className="activo-descripcion">
                Estado: <strong>{d.estado}</strong> · Capital asignado: ${Number(d.capital_asignado_usd).toLocaleString("es-MX")} ·
                Activado: {new Date(d.activada_at).toLocaleString("es-MX")}
              </p>

              {ultimoSnapshot ? (
                <details open style={{ marginBottom: "1rem" }}>
                  <summary>Último peso objetivo calculado ({ultimoSnapshot.fecha_pesos})</summary>
                  <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.85em", background: "#0a0a0a0d", padding: "0.75rem", borderRadius: "6px" }}>
                    <code>{JSON.stringify(ultimoSnapshot.pesos, null, 2)}</code>
                  </pre>
                </details>
              ) : (
                <p className="activo-descripcion">Todavía no se ha calculado ningún peso objetivo para este deployment.</p>
              )}

              {posiciones.length === 0 ? (
                <p className="activo-descripcion">Sin posiciones ni propuestas todavía.</p>
              ) : (
                <table className="admin-llm-tabla">
                  <thead><tr><th>Creada</th><th>Símbolo</th><th>Dirección</th><th>Monto USD</th><th>Estado</th><th>Nota</th></tr></thead>
                  <tbody>
                    {posiciones.map((p) => (
                      <tr key={p.id}>
                        <td>{new Date(p.created_at).toLocaleString("es-MX")}</td>
                        <td>{p.symbol}</td>
                        <td>{p.direccion}</td>
                        <td>{p.monto_usd ? `$${Number(p.monto_usd).toLocaleString("es-MX")}` : "—"}</td>
                        <td><span style={{ color: COLOR_ESTADO_POSICION[p.estado] || "#737373" }}>{p.estado}</span></td>
                        <td style={{ fontSize: "0.85em", color: "#737373" }}>{p.nota || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
