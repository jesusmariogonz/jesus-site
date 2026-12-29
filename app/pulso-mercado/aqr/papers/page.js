import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { getAqrPapers } from "@/lib/aqrPapers";

export const metadata = {
  title: "Papers — AQR",
  description:
    "Papers científicos generados por AQR (Autonomous Quant Researcher): preprints de métodos construidos a partir de los resultados reales y acumulados del pipeline, con descripción detallada, resultados y descarga en PDF.",
  alternates: { canonical: "/pulso-mercado/aqr/papers" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/papers"), title: "Papers — AQR" },
};

function fmtFecha(f) {
  return f ? new Date(f).toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" }) : "—";
}

export default function AqrPapersPage() {
  const papers = getAqrPapers();

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Papers
        </span>
        <h1>Papers</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/papers" />
        <p className="activo-descripcion">
          Papers científicos que el propio proceso de AQR genera a partir de su historial acumulado de
          hipótesis, experimentos y veredictos reales — no resúmenes de un paper externo (eso vive en cada
          ficha de{" "}
          <a href="https://github.com/jesusmariogonz/aqr-open-research" target="_blank" rel="noopener noreferrer">
            aqr-open-research
          </a>
          ), sino análisis propios de métodos, construidos por la síntesis interpretativa semanal que lee el
          historial completo del pipeline en busca de patrones. Cada uno se publica con su descripción
          completa, los resultados reales que encontró (si los hay) y el PDF para descargar.
        </p>

        <div className="research-lab-counters">
          <div className="research-lab-counter">
            <span className="research-lab-counter-valor">{papers.length}</span>
            <span className="research-lab-counter-etiqueta">
              {papers.length === 1 ? "Paper publicado" : "Papers publicados"}
            </span>
          </div>
        </div>

        {papers.length === 0 ? (
          <p className="activo-descripcion">Todavía no se ha publicado ningún paper.</p>
        ) : (
          <div className="activo-bloque">
            {papers.map((p) => (
              <article key={p.slug} className="aqr-paper-card">
                <div className="aqr-paper-card-meta">
                  <span className="aqr-paper-card-estado">{p.estado}</span>
                  <span>{fmtFecha(p.fecha)}</span>
                  {p.autores && <span>{p.autores}</span>}
                </div>
                <h2 className="aqr-paper-card-titulo">
                  <Link href={`/pulso-mercado/aqr/papers/${p.slug}`}>{p.titulo}</Link>
                </h2>
                {p.tituloOriginal && p.tituloOriginal !== p.titulo && (
                  <p className="aqr-paper-card-titulo-original">{p.tituloOriginal}</p>
                )}
                <p className="activo-descripcion">{p.resumen}</p>
                <p className="aqr-paper-card-acciones">
                  <Link className="btn" href={`/pulso-mercado/aqr/papers/${p.slug}`}>
                    Leer descripción completa
                  </Link>{" "}
                  {p.pdf && (
                    <a className="btn ghost" href={p.pdf} download style={{ marginLeft: 10 }}>
                      Descargar PDF
                    </a>
                  )}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
