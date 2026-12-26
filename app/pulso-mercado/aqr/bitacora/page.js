import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { listBitacora } from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Research Log — AQR",
  description: "Historial cronológico y auditable de toda la actividad de AQR: sesiones, decisiones y jobs de cómputo.",
  alternates: { canonical: "/pulso-mercado/aqr/bitacora" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/bitacora"), title: "Research Log — AQR" },
};

const ETIQUETA_TIPO = { sesion: "Ciclo de investigación", decision: "Decisión (DECIDE)", job: "Job de cómputo" };

export default async function AqrBitacoraPage() {
  let eventos = [], errorCarga = null;
  try {
    eventos = await listBitacora(100);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Research Log
        </span>
        <h1>Research Log</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/bitacora" />
        <p className="activo-descripcion">
          Cada ciclo, cada decisión de qué investigar después y cada job de cómputo real, en una sola
          línea de tiempo auditable — nada que AQR haga queda sin registro aquí.
        </p>

        {errorCarga && (
          <div className="rr-callout"><strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}</div>
        )}

        {!errorCarga && eventos.length === 0 && (
          <p className="activo-descripcion">
            Todavía no hay actividad registrada — corre un ciclo desde el{" "}
            <Link href="/pulso-mercado/aqr/control">Control Center</Link> para que aparezca aquí.
          </p>
        )}

        {!errorCarga && eventos.length > 0 && (
          <table className="admin-llm-tabla">
            <thead><tr><th>Cuándo</th><th>Tipo</th><th>Qué pasó</th><th>Detalle</th></tr></thead>
            <tbody>
              {eventos.map((e, i) => (
                <tr key={`${e.tipo}-${e.id}-${i}`}>
                  <td>{new Date(e.cuando).toLocaleString("es-MX")}</td>
                  <td>{ETIQUETA_TIPO[e.tipo] || e.tipo}</td>
                  <td>{e.titulo}</td>
                  <td>{e.detalle || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
