import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listHypotheses, contarHipotesisPorEstado } from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Hypothesis Lab — AQR",
  description: "Registro de hipótesis cuantitativas de AQR: estado, evidencia y experimentos asociados.",
  alternates: { canonical: "/pulso-mercado/aqr/hipotesis" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/hipotesis"), title: "Hypothesis Lab — AQR" },
};

const COLOR_ESTADO = {
  PROPOSED: "#64748b", DESIGNED: "#0ea5e9", EXPERIMENTAL: "#4f8cff",
  VALIDATED: "#16a34a", REJECTED: "#dc2626", INCONCLUSIVE: "#eab308", MIXED: "#7c3aed",
};

export default async function AqrHipotesisPage() {
  let hipotesis = [], conteo = {}, errorCarga = null;
  try {
    [hipotesis, conteo] = await Promise.all([listHypotheses(100), contarHipotesisPorEstado()]);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Hypothesis Lab
        </span>
        <h1>Hypothesis Lab</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/hipotesis" />
        <p className="activo-descripcion">
          Cada hipótesis que AQR formula queda aquí con su fundamento, universo, horizonte y métrica de
          éxito fijados <em>antes</em> de correr el experimento — mismo estándar que ya usa{" "}
          <Link href="/pulso-mercado/research">Research Lab</Link>: un hallazgo no cuenta sin validación
          fuera de muestra, y un rechazo se documenta igual que un acierto.
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && (
          <>
            <div className="research-lab-counters">
              {Object.entries(conteo).map(([k, n]) => (
                <div key={k} className="research-lab-counter">
                  <span className="research-lab-counter-valor" style={{ color: COLOR_ESTADO[k] }}>{n}</span>
                  <span className="research-lab-counter-etiqueta">{k}</span>
                </div>
              ))}
            </div>

            {hipotesis.length === 0 ? (
              <p className="activo-descripcion">
                Todavía no hay hipótesis registradas — se formulan con Claude al correr un ciclo desde el{" "}
                <Link href="/pulso-mercado/aqr/control">Control Center</Link> (una fuente no siempre deriva
                en una hipótesis testeable: AQR lo dice cuando descarta una, no fuerza una débil).
              </p>
            ) : (
              <table className="admin-llm-tabla">
                <thead><tr><th>Código</th><th>Nombre</th><th>Universo</th><th>Horizonte</th><th>Estado</th></tr></thead>
                <tbody>
                  {hipotesis.map((h) => (
                    <tr key={h.id}>
                      <td><code>{h.codigo}</code></td>
                      <td>{h.nombre}</td>
                      <td>{h.universo || "—"}</td>
                      <td>{h.horizonte || "—"}</td>
                      <td>
                        <span className="exp-badge" style={{
                          color: COLOR_ESTADO[h.estado],
                          borderColor: COLOR_ESTADO[h.estado],
                          background: `color-mix(in srgb, ${COLOR_ESTADO[h.estado]} 12%, var(--surface))`,
                        }}>
                          {h.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </section>
  );
}
