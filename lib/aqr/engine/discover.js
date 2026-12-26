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
import { elegirModelo } from "@/lib/llm/router";
import { llamarClaude } from "@/lib/llm/cliente";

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
  { id: "liquidity-microstructure", query: 'cat:q-fin.TR AND abs:liquidity' },
];

function elegirDominio(dominioForzado) {
  if (dominioForzado) {
    const match = DOMINIOS.find((d) => d.id === dominioForzado);
    if (match) return match;
  }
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

const SYSTEM_BUSQUEDA_WEB = `Eres el investigador de AQR en la etapa DISCOVER. arXiv no tiene nada nuevo que ofrecer en este
tema ahora mismo (falló, o ya no tiene papers recientes sin ver), así que buscas en la web con tu herramienta de
búsqueda. Busca papers o artículos recientes y reales sobre finanzas cuantitativas en el tema dado.

Reglas estrictas:
- SOLO puedes reportar una fuente cuya URL haya aparecido literalmente en los resultados de tu propia búsqueda.
  Nunca inventes una URL o un título que no hayas visto en los resultados.
- Si la búsqueda no encontró nada relevante, repórtalo vacío — no fuerces resultados.

Después de buscar, responde ÚNICAMENTE con JSON:
{"fuentes": [{"titulo": "...", "url": "...", "resumen": "de qué trata, en 1-2 frases, basado en lo que viste"}]}`;

/** Fallback cuando arXiv falla (rate limit, caído): usa el tool de
 *  búsqueda web de Claude para encontrar fuentes reales. Cada URL que
 *  Claude reporta se valida contra las URLs que de verdad devolvió la
 *  búsqueda (defensa adicional contra alucinación, no solo el prompt). */
async function buscarFuentesWeb({ dominio, maxResultados, existentes }) {
  const perfil = { tipo: "analisis_datos", complejidad: "media" };
  const decision = elegirModelo(perfil);
  const taskId = globalThis.crypto.randomUUID();

  const r = await llamarClaude({
    taskId,
    tipoTarea: "analisis_datos",
    tier: decision.tier,
    system: SYSTEM_BUSQUEDA_WEB,
    messages: [{
      role: "user",
      content: `Busca hasta ${maxResultados} papers/artículos recientes (idealmente últimos 2-3 meses) sobre: ${dominio.query.replace(/cat:[\w.]+ AND /, "")}.`,
    }],
    maxTokens: 1500,
    razonRouting: decision.razon,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }],
  });

  if (!r.ok) {
    return { papers: [], costoUsd: r.costoUsd || 0, error: r.error || `API respondió ${r.status}` };
  }

  const urlsReales = new Set(
    (r.content || [])
      .filter((b) => b.type === "web_search_tool_result")
      .flatMap((b) => (Array.isArray(b.content) ? b.content : []))
      .filter((c) => c.type === "web_search_result" && c.url)
      .map((c) => c.url)
  );

  const inicio = r.text.indexOf("{");
  const fin = r.text.lastIndexOf("}");
  if (inicio === -1 || fin === -1) {
    return { papers: [], costoUsd: r.costoUsd, error: "Respuesta sin JSON interpretable." };
  }
  let parsed;
  try {
    parsed = JSON.parse(r.text.slice(inicio, fin + 1));
  } catch {
    return { papers: [], costoUsd: r.costoUsd, error: "JSON inválido." };
  }

  const papers = (parsed.fuentes || [])
    .filter((f) => f.url && urlsReales.has(f.url) && !existentes.has(f.url))
    .slice(0, maxResultados);

  return { papers, costoUsd: r.costoUsd, error: null };
}

/** Corre la etapa DISCOVER de un ciclo real: elige un dominio, consulta
 *  arXiv, y registra como fuentes nuevas las que no existían ya (dedupe
 *  por URL vía `existentes`). Si arXiv falla, cae a búsqueda web vía
 *  Claude (marcado explícitamente como tal). Devuelve las insertadas. */
export async function descubrirFuentes({ sessionId, maxResultados = 3, existentes = new Set(), dominioForzado = null }) {
  const dominio = elegirDominio(dominioForzado);
  const params = new URLSearchParams({
    search_query: dominio.query,
    sortBy: "submittedDate",
    sortOrder: "descending",
    start: "0",
    max_results: String(maxResultados * 3), // margen para los que ya existan
  });

  let papers = [];
  let fuenteDescubrimiento = "arxiv";
  let costoLlmUsd = 0;
  let arxivError = null;

  try {
    const res = await fetch(`${ARXIV_API}?${params.toString()}`, {
      headers: { "User-Agent": "AQR-jgonzalez.app (investigación cuantitativa, uso de la API pública de arXiv)" },
    });
    if (!res.ok) throw new Error(`arXiv API respondió ${res.status}`);
    const xml = await res.text();
    papers = parsearFeedArxiv(xml).filter((p) => !existentes.has(p.url)).slice(0, maxResultados);
  } catch (err) {
    arxivError = err.message || String(err);
  }

  // Antes el respaldo de búsqueda web solo se activaba si arXiv tiraba
  // error -- pero arXiv puede responder perfectamente bien y aun así no
  // tener NADA nuevo en un dominio (su cola de papers recientes ya se
  // agotó, visto en vivo varios ciclos seguidos en market-regimes y
  // financial-ml). Esa situación amerita el mismo respaldo: cualquier
  // vez que no haya papers nuevos, no solo cuando arXiv falla.
  if (papers.length === 0) {
    const web = await buscarFuentesWeb({ dominio, maxResultados, existentes });
    costoLlmUsd = web.costoUsd;
    if (web.papers.length > 0) {
      papers = web.papers;
      fuenteDescubrimiento = "web_search (claude)";
    } else if (web.error && arxivError) {
      // Ni arXiv (con error real) ni la búsqueda web funcionaron: se
      // reporta el error de arXiv (la causa original), no se inventa
      // ningún resultado.
      throw new Error(`${arxivError}; respaldo de búsqueda web también falló: ${web.error}`);
    }
    // Cualquier otro caso (arXiv funcionó bien pero sin nada nuevo, y la
    // búsqueda web tampoco encontró nada) no es un error: se deja
    // papers=[] y el ciclo lo reporta como "sin fuente nueva", igual que
    // siempre.
  }

  const insertadas = [];
  for (const p of papers) {
    const fuente = await registrarFuente({
      sessionId,
      titulo: p.titulo,
      url: p.url,
      tipo: "paper",
      licencia: fuenteDescubrimiento === "arxiv"
        ? "arXiv.org — metadata pública vía API oficial, solo resumen y enlace"
        : "Hallado vía búsqueda web de Claude (arXiv no tenía nada nuevo en este tema) — URL verificada contra el resultado real de búsqueda",
      resumen: p.resumen,
    });
    insertadas.push(fuente);
  }
  return {
    dominio: dominio.id, encontrados: papers.length, insertadas,
    fuenteDescubrimiento, costoLlmUsd, arxivError,
  };
}
