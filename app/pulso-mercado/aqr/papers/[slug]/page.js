import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";
import { getAqrPapers, getAqrPaper } from "@/lib/aqrPapers";

export function generateStaticParams() {
  return getAqrPapers().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const paper = getAqrPaper(slug);
  if (!paper) return {};
  return {
    title: `${paper.titulo} — AQR`,
    description: paper.resumen,
    alternates: { canonical: `/pulso-mercado/aqr/papers/${slug}` },
    openGraph: {
      type: "article",
      url: absUrl(`/pulso-mercado/aqr/papers/${slug}`),
      title: paper.titulo,
      description: paper.resumen,
    },
  };
}

function fmtFecha(f) {
  return f ? new Date(f).toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" }) : "—";
}

export default async function AqrPaperDetallePage({ params }) {
  const { slug } = await params;
  const paper = getAqrPaper(slug);
  if (!paper) notFound();

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> ·{" "}
          <Link href="/pulso-mercado/aqr/papers">Papers</Link>
        </span>
        <AqrSubnav activo="/pulso-mercado/aqr/papers" />

        <div className="aqr-paper-header">
          <div className="aqr-paper-card-meta">
            <span className="aqr-paper-card-estado">{paper.estado}</span>
            <span>{fmtFecha(paper.fecha)}</span>
            {paper.autores && <span>{paper.autores}</span>}
          </div>
          <h1>{paper.titulo}</h1>
          {paper.tituloOriginal && paper.tituloOriginal !== paper.titulo && (
            <p className="aqr-paper-card-titulo-original">{paper.tituloOriginal}</p>
          )}
          <p className="aqr-paper-card-acciones">
            {paper.pdf && (
              <a className="btn" href={paper.pdf} download>
                Descargar PDF
              </a>
            )}{" "}
            {paper.pdf && (
              <a className="btn ghost" href={paper.pdf} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 10 }}>
                Ver PDF
              </a>
            )}{" "}
            {paper.fuenteRepo && (
              <a
                className="btn ghost"
                href={paper.fuenteRepo}
                target="_blank"
                rel="noopener noreferrer"
                style={{ marginLeft: 10 }}
              >
                Ver fuente (.tex) en GitHub
              </a>
            )}
          </p>
        </div>

        {paper.hallazgos.length > 0 && (
          <div className="activo-bloque">
            <h2>Resultados principales</h2>
            <ul>
              {paper.hallazgos.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="activo-bloque aqr-paper-prose">
          <div className="prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{paper.content}</ReactMarkdown>
          </div>
        </div>

        <p className="aqr-paper-card-acciones" style={{ marginTop: 24 }}>
          {paper.pdf && (
            <a className="btn" href={paper.pdf} download>
              Descargar PDF
            </a>
          )}
        </p>
      </div>
    </section>
  );
}
