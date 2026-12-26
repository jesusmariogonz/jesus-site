/* ============================================================
   DISCOVER — investigación real de fuentes públicas.
   ------------------------------------------------------------
   Consulta la API pública de arXiv (gratuita, sin autenticación,
   https://info.arxiv.org/help/api/index.html) y guarda los papers
   encontrados en aqr.research_sources. Solo se indexa metadata pública
   (título, resumen, link de vuelta a arXiv) — nunca se reproduce el
   PDF completo, respetando los términos de uso de la API.

   Dominios alineados con los ya usados en /pulso-mercado/research
   (lib/research/registro.js TEMAS) para que el conocimiento de AQR y el
   del Research Lab manual hablen el mismo lenguaje.
   ============================================================ */

import { registrarFuente } from "@/lib/aqr/db";

const ARXIV_API = "https://export.arxiv.org/api/query";

export const DOMINIOS = [
  { id: "volatility-research", query: 'cat:q-fin.ST AND abs:volatility' },
  { id: "return-predictability", query: 'cat:q-fin.ST AND abs:momentum' },
  { id: "mean-reversion", query: 'cat:q-fin.ST AND abs:"mean reversion"' },
  { id: "market-regimes", query: 'cat:q-fin.ST AND abs:regime' },
  { id: "market-anomalies", query: 'cat:q-fin.ST AND abs:anomaly' },
  { id: "factor-research", query: 'cat:q-fin.PM AND abs:factor' },
  { id: "financial-ml", query: 'cat:q-fin.ST AND abs:"machine learning"' },
  { id: "portfolio-construction", query: 'cat:q-fin.PM AND abs:portfolio' },
];

function elegirDominio() {
  return DOMINIOS[Math.floor(Math.random() * DOMINIOS.length)];
}

function decodeXmlEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extraer(tag, bloque) {
  const m = bloque.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decodeXmlEntities(m[1]) : null;
}

/** Parser mínimo del Atom feed de arXiv — no se agrega una dependencia
 *  XML completa solo para extraer título/id/resumen de un formato fijo. */
function parsearFeedArxiv(xml) {
  const entradas = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  return entradas.map((e) => ({
    titulo: extraer("title", e),
    url: (extraer("id", e) || "").replace(/^http:/, "https:"),
    resumen: extraer("summary", e),
    publicado: extraer("published", e),
  })).filter((p) => p.titulo && p.url);
}

/** Corre la etapa DISCOVER de un ciclo real: elige un dominio, consulta
 *  arXiv, y registra como fuentes nuevas las que no existían ya (dedupe
 *  por URL vía `existentes`). Devuelve las fuentes insertadas. */
export async function descubrirFuentes({ sessionId, maxResultados = 3, existentes = new Set() }) {
  const dominio = elegirDominio();
  const params = new URLSearchParams({
    search_query: dominio.query,
    sortBy: "submittedDate",
    sortOrder: "descending",
    start: "0",
    max_results: String(maxResultados * 3), // margen para los que ya existan
  });

  const res = await fetch(`${ARXIV_API}?${params.toString()}`, {
    headers: { "User-Agent": "AQR-jgonzalez.app (investigación cuantitativa, uso de la API pública de arXiv)" },
  });
  if (!res.ok) {
    throw new Error(`arXiv API respondió ${res.status}`);
  }
  const xml = await res.text();
  const papers = parsearFeedArxiv(xml).filter((p) => !existentes.has(p.url)).slice(0, maxResultados);

  const insertadas = [];
  for (const p of papers) {
    const fuente = await registrarFuente({
      sessionId,
      titulo: p.titulo,
      url: p.url,
      tipo: "paper",
      licencia: "arXiv.org — metadata pública vía API oficial, solo resumen y enlace",
      resumen: p.resumen,
    });
    insertadas.push(fuente);
  }
  return { dominio: dominio.id, encontrados: papers.length, insertadas };
}
