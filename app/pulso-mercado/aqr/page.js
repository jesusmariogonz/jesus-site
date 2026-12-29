import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import {
  contarSesionesPorEstado,
  contarHipotesisPorEstado,
  listResearchSessions,
  getControlSettings,
} from "@/lib/aqr/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "AQR — Autonomous Quant Researcher",
  description:
    "El investigador cuantitativo autónomo de Pulso de Mercado: estado del ciclo de investigación, hipótesis activas, experimentos y modelos — con conocimiento acumulado y auditable.",
  alternates: { canonical: "/pulso-mercado/aqr" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr"), title: "AQR — Autonomous Quant Researcher" },
};

function fmtFecha(f) {
  return f ? new Date(f).toLocaleString("es-MX") : "—";
}

export default async function AqrDashboardPage() {
  let sesiones, hipotesis, ultimasSesiones, config, errorCarga;
  try {
    [sesiones, hipotesis, ultimasSesiones, config] = await Promise.all([
      contarSesionesPorEstado(),
      contarHipotesisPorEstado(),
      listResearchSessions(5),
      getControlSettings(),
    ]);
  } catch (err) {
    errorCarga = err.message || String(err);
  }

  const totalHipotesis = hipotesis ? Object.values(hipotesis).reduce((a, b) => a + b, 0) : 0;
  const totalSesiones = sesiones ? Object.values(sesiones).reduce((a, b) => a + b, 0) : 0;

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado">Pulso de Mercado</Link> · AQR
        </span>
        <h1>AQR — Autonomous Quant Researcher</h1>
        <AqrSubnav activo="/pulso-mercado/aqr" />
        <p className="activo-descripcion">
          Investigador cuantitativo autónomo: investiga hipótesis, las prueba con rigor estadístico,
          acumula lo aprendido y entrena sus propios modelos — Claude orquesta la investigación, pero el
          modelo cuantitativo que acumula y mejora es propio, no Claude. Diseño completo en{" "}
          <a href="/docs/aqr/01-architecture-blueprint.md" target="_blank" rel="noopener noreferrer">
            el blueprint de arquitectura
          </a>
          . Está en <strong>FASE 3 (Research Engine)</strong>: DISCOVER (arXiv), HYPOTHESIZE, DESIGN y DECIDE
          ya corren de verdad (disparo manual desde el{" "}
          <Link href="/pulso-mercado/aqr/control">Control Center</Link>). EXPERIMENT corre contra un proveedor
          de cómputo <strong>SIMULADO</strong> mientras no haya cuenta de Modal — nunca se presenta un
          resultado simulado como un backtest real. El entrenamiento de modelos propios (FASE 4) está en
          <Link href="/pulso-mercado/aqr/modelos"> Model Intelligence</Link>: con arquitectura lista, pendiente de
          suficiente evidencia real.
        </p>

        {errorCarga && (
          <div className="rr-callout">
            <strong>No se pudo conectar a la base de datos de AQR.</strong> {errorCarga}
          </div>
        )}

        {!errorCarga && (
          <>
            <div className="research-lab-counters">
              <div className="research-lab-counter">
                <span className="research-lab-counter-valor">
                  {config?.pausado === false ? "ACTIVA" : "PAUSADA"}
                </span>
                <span className="research-lab-counter-etiqueta">Investigación autónoma</span>
              </div>
              <div className="research-lab-counter">
                <span className="research-lab-counter-valor">{totalSesiones}</span>
                <span className="research-lab-counter-etiqueta">Ciclos de investigación ejecutados</span>
              </div>
              <div className="research-lab-counter">
                <span className="research-lab-counter-valor">{totalHipotesis}</span>
                <span className="research-lab-counter-etiqueta">Hipótesis registradas</span>
              </div>
              <div className="research-lab-counter">
                <span className="research-lab-counter-valor">{hipotesis?.VALIDATED || 0}</span>
                <span className="research-lab-counter-etiqueta">Modelos/estrategias validados</span>
              </div>
            </div>

            <div className="activo-bloque" id="ultimo-ciclo">
              <h2>Último ciclo</h2>
              {ultimasSesiones.length === 0 ? (
                <p className="activo-descripcion">
                  Todavía no se ha ejecutado ningún ciclo DISCOVER→DECIDE. Se activa manualmente desde el{" "}
                  <Link href="/pulso-mercado/aqr/control">Control Center</Link>.
                </p>
              ) : (
                <table className="admin-llm-tabla">
                  <thead><tr><th>#</th><th>Estado</th><th>Etapa</th><th>Disparado por</th><th>Inicio</th><th>Fin</th></tr></thead>
                  <tbody>
                    {ultimasSesiones.map((s) => (
                      <tr key={s.id}>
                        <td>{s.id}</td><td>{s.estado}</td><td>{s.etapa_actual || "—"}</td>
                        <td>{s.disparado_por}</td><td>{fmtFecha(s.started_at)}</td><td>{fmtFecha(s.finished_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="activo-bloque">
              <h2>Los 8 módulos</h2>
              <p className="activo-descripcion">
                <Link href="/pulso-mercado/aqr/explorador">Research Explorer</Link> (fuentes consultadas) ·{" "}
                <Link href="/pulso-mercado/aqr/hipotesis">Hypothesis Lab</Link> (hipótesis) ·{" "}
                <Link href="/pulso-mercado/aqr/experimentos">Experiment Lab</Link> (backtests) ·{" "}
                <Link href="/pulso-mercado/aqr/modelos">Model Intelligence</Link> (modelos propios) ·{" "}
                <Link href="/pulso-mercado/aqr/conocimiento">Knowledge Base</Link> (conocimiento acumulado) ·{" "}
                <Link href="/pulso-mercado/aqr/bitacora">Research Log</Link> (bitácora completa) ·{" "}
                <Link href="/pulso-mercado/aqr/papers">Papers</Link> (preprints de métodos generados por AQR,
                con descripción completa y descarga en PDF) ·{" "}
                <Link href="/pulso-mercado/aqr/control">Control Center</Link> (pausar, presupuesto, límites).
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
