import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listResearchDecisions } from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Knowledge Base — AQR",
  description: "Conocimiento acumulado por AQR: aprendizajes positivos y negativos, relaciones entre hipótesis, búsqueda semántica.",
  alternates: { canonical: "/pulso-mercado/aqr/conocimiento" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/conocimiento"), title: "Knowledge Base — AQR" },
};

export default async function AqrConocimientoPage() {
  let decisiones = [], errorCarga = null;
  try {
    decisiones = await listResearchDecisions(20);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Knowledge Base
        </span>
        <h1>Knowledge Base</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/conocimiento" />
        <p className="activo-descripcion">
          Memoria estructurada de todo lo que AQR ha aprendido, incluidos los experimentos fallidos — un
          rechazo documentado aquí evita que AQR vuelva a proponer la misma hipótesis sin saberlo. La
          búsqueda semántica (pgvector sobre <code>research_sources</code> e <code>hypotheses</code>) se
          activa en <strong>FASE 3</strong>, junto con el importador de solo lectura del historial de{" "}
          <a href="https://github.com/jesusmariogonz/pulso-research-lab" target="_blank" rel="noopener noreferrer">
            pulso-research-lab
          </a>{" "}
          (decisión ya tomada: AQR debe conocer esos 26+ experimentos para no re-investigarlos).
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && (
          <div className="activo-bloque">
            <h2>Últimas decisiones de qué investigar después</h2>
            {decisiones.length === 0 ? (
              <p className="activo-descripcion">Todavía no hay decisiones registradas (etapa DECIDE, FASE 3).</p>
            ) : (
              <table className="admin-llm-tabla">
                <thead><tr><th>Siguiente paso</th><th>Razón</th><th>Cuándo</th></tr></thead>
                <tbody>
                  {decisiones.map((d) => (
                    <tr key={d.id}><td>{d.siguiente_paso}</td><td>{d.razon}</td><td>{new Date(d.created_at).toLocaleString("es-MX")}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
