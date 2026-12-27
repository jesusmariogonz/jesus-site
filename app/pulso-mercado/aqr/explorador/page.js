import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listResearchSources } from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Research Explorer — AQR",
  description: "Papers, repositorios y anomalías de mercado que AQR ha consultado en su etapa DISCOVER.",
  alternates: { canonical: "/pulso-mercado/aqr/explorador" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/explorador"), title: "Research Explorer — AQR" },
};

const ETIQUETA_TIPO = { paper: "Paper académico", repo: "Repositorio", dataset: "Dataset", otro: "Otra fuente" };

export default async function AqrExploradorPage() {
  let fuentes = [];
  let errorCarga = null;
  try {
    fuentes = await listResearchSources(100);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Research Explorer
        </span>
        <h1>Research Explorer</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/explorador" />
        <p className="activo-descripcion">
          Fuentes que AQR consulta en la etapa <strong>DISCOVER</strong> de cada ciclo: papers académicos
          (arXiv, SSRN), repositorios de código y anomalías ya documentadas en la literatura — siempre
          respetando licencia y términos de uso de cada fuente (ver blueprint, plan de seguridad).
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && fuentes.length === 0 && (
          <p className="activo-descripcion">
            Todavía no hay fuentes registradas — se registran al correr un ciclo desde el{" "}
            <Link href="/pulso-mercado/aqr/control">Control Center</Link>.
          </p>
        )}

        {!errorCarga && fuentes.length > 0 && (
          <table className="admin-llm-tabla">
            <thead><tr><th>Título</th><th>Tipo</th><th>Licencia</th><th>Resumen</th><th>Consultada</th></tr></thead>
            <tbody>
              {fuentes.map((f) => (
                <tr key={f.id}>
                  <td>{f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a> : f.titulo}</td>
                  <td>{ETIQUETA_TIPO[f.tipo] || f.tipo}</td>
                  <td>{f.licencia || "—"}</td>
                  <td>{f.resumen || "—"}</td>
                  <td>{new Date(f.created_at).toLocaleDateString("es-MX")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
