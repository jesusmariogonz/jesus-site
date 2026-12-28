/* ============================================================
   DISCOVER — investigación real de fuentes públicas.
   ------------------------------------------------------------
   Cinco fuentes, en orden de prioridad (la primera que tenga algo
   nuevo gana, nunca se combinan dentro del mismo ciclo):
   0. Experimentos internos de jgonzalez.app (gratuita, cero red --
      lee la bitácora real de decisiones del motor de trading
      algorítmico, lib/trading/decisiones.js). Va primero: es evidencia
      propia ya pagada (con capital real o paper) sobre qué funcionó y
      qué no en este mismo universo de mercado, así que formalizarla con
      el rigor de AQR (walk-forward, placebo, DSR) suma más que un paper
      genérico la primera vez que se consulta.
   1. arXiv (gratuita, sin autenticación, solo q-fin —
      https://info.arxiv.org/help/api/index.html).
   2. OpenAlex (gratuita, sin autenticación, catálogo académico abierto
      mucho más amplio que arXiv -- incluye SSRN, NBER, papers de bancos
      centrales y journals de finanzas indexados — https://openalex.org/).
      Se usa antes que la búsqueda web porque no cuesta tokens de LLM.
   3. Semantic Scholar (gratuita, sin autenticación -- catálogo
      independiente de OpenAlex, con su propio ranking de relevancia e
      indexación de preprints/actas de conferencia que a veces OpenAlex
      no cubre todavía — https://api.semanticscholar.org/). Misma idea
      que agregar OpenAlex como segunda fuente: cobertura más amplia sin
      costar tokens de LLM.
   4. Búsqueda web de Claude (cuesta LLM) — solo si las anteriores no
      tienen nada nuevo.
   En las fuentes públicas se indexa solo metadata (título, resumen,
   enlace) — nunca se reproduce el PDF/texto completo. La fuente interna
   es contenido propio del mismo sitio, así que no aplica esa restricción.

   Dominios alineados con los ya usados en /pulso-mercado/research
   (lib/research/registro.js TEMAS) para que el conocimiento de AQR y el
   del Research Lab manual hablen el mismo lenguaje.
   ============================================================ */

import { registrarFuente } from "@/lib/aqr/db";
import { elegirModelo } from "@/lib/llm/router";
import { llamarClaude } from "@/lib/llm/cliente";
import { DECISIONES } from "@/lib/trading/decisiones";

const ARXIV_API = "https://export.arxiv.org/api/query";
const OPENALEX_API = "https://api.openalex.org/works";
const SEMANTIC_SCHOLAR_API = "https://api.semanticscholar.org/graph/v1/paper/search";

export const DOMINIOS = [
  { id: "volatility-research", query: 'cat:q-fin.ST AND abs:volatility', openAlexQuery: "stock market volatility forecasting" },
  { id: "return-predictability", query: 'cat:q-fin.ST AND abs:momentum', openAlexQuery: "stock momentum return predictability" },
  { id: "mean-reversion", query: 'cat:q-fin.ST AND abs:"mean reversion"', openAlexQuery: "mean reversion stock returns" },
  { id: "market-regimes", query: 'cat:q-fin.ST AND abs:regime', openAlexQuery: "market regime detection" },
  { id: "market-anomalies", query: 'cat:q-fin.ST AND abs:anomaly', openAlexQuery: "stock market anomaly" },
  { id: "factor-research", query: 'cat:q-fin.PM AND abs:factor', openAlexQuery: "equity factor investing" },
  { id: "financial-ml", query: 'cat:q-fin.ST AND abs:"machine learning"', openAlexQuery: "machine learning stock market prediction" },
  { id: "portfolio-construction", query: 'cat:q-fin.PM AND abs:portfolio', openAlexQuery: "portfolio construction optimization" },
  { id: "liquidity-microstructure", query: 'cat:q-fin.TR AND abs:liquidity', openAlexQuery: "market microstructure liquidity" },
  { id: "seasonality-calendar", query: 'cat:q-fin.ST AND abs:seasonality', openAlexQuery: "stock market seasonality calendar effects" },
  { id: "cross-asset-momentum", query: 'cat:q-fin.PM AND abs:"cross-asset"', openAlexQuery: "cross asset momentum trend following" },
  { id: "etf-flows", query: 'cat:q-fin.TR AND abs:"fund flows"', openAlexQuery: "ETF fund flows predictability" },
  { id: "sentiment-text", query: 'cat:q-fin.ST AND abs:sentiment', openAlexQuery: "investor sentiment stock returns" },
  // Agregado 2026-12-28 a pedido del usuario, para investigar reglas de
  // stop-loss/control de riesgo con evidencia real antes de diseñar la
  // capa de salvaguarda universal en paperTrading.js -- q-fin.RM es la
  // categoría de arXiv de Risk Management. Ajustado el mismo día: la
  // query original (solo cat:q-fin.RM AND abs:"stop loss") traía puros
  // papers de seguros/actuaría (reaseguro, pricing de seguros climáticos),
  // porque q-fin.RM cubre explícitamente riesgo de seguros y "stop-loss"
  // ahí también es un término de contratos de reaseguro, no de trading --
  // se confirmó corriendo el ciclo real (sessionId 107, 2026-12-28): los
  // 5 papers encontrados fueron todos de ese tipo y HYPOTHESIZE los
  // descartó. Ahora exige contexto de trading/portafolio (trading,
  // portfolio o drawdown en el abstract) y excluye "insurance", y suma
  // q-fin.TR/q-fin.PM como categorías alternativas por si el paper
  // relevante está catalogado ahí en vez de en q-fin.RM.
  {
    id: "stop-loss-risk-management",
    query: '(cat:q-fin.RM OR cat:q-fin.TR OR cat:q-fin.PM) AND abs:"stop loss" AND (abs:trading OR abs:portfolio OR abs:drawdown) ANDNOT abs:insurance',
    openAlexQuery: "stop loss trading strategy portfolio drawdown risk management",
  },
  // Agregado 2026-12-28 a pedido del usuario: literatura de trading
  // algorítmico en general (diseño de estrategia, ejecución, backtesting
  // sistemático) -- distinto de financial-ml (predicción vía ML) y de
  // stop-loss-risk-management (control de riesgo específico), que ya
  // cubrían piezas puntuales pero no el tema completo. q-fin.TR es la
  // categoría de arXiv de Trading and Market Microstructure.
  { id: "algorithmic-trading", query: 'cat:q-fin.TR AND abs:"algorithmic trading"', openAlexQuery: "algorithmic trading strategy backtesting" },
  // Agregado 2026-12-28 a pedido del usuario: commodities/materias
  // primas como dominio propio de investigación -- el universo
  // investable de AQR ya incluye commodities (habilitado antes), pero
  // DISCOVER no tenía ningún dominio que buscara literatura específica
  // sobre ellas. Sin categoría arXiv dedicada a commodities, así que se
  // busca en las tres categorías q-fin donde suele aparecer esta
  // literatura (ST, TR, PR). Probado en vivo contra la API real de
  // arXiv: trae papers directamente aplicables (forecasting de futuros
  // de commodities, roll de contratos, estacionalidad).
  {
    id: "commodities",
    query: "(cat:q-fin.ST OR cat:q-fin.TR OR cat:q-fin.PR) AND (abs:commodity OR abs:commodities)",
    openAlexQuery: "commodity futures price forecasting trading strategy",
  },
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

/** OpenAlex no da el resumen en texto plano (por licencias de los
 *  editores originales) -- lo da como "índice invertido" (palabra ->
 *  posiciones donde aparece). Se reconstruye la oración reordenando por
 *  posición; es exactamente el dato que publica OpenAlex bajo CC0 para
 *  este uso, no una forma de evadir ningún límite de licencia. */
function reconstruirResumenOpenAlex(indiceInvertido) {
  if (!indiceInvertido || typeof indiceInvertido !== "object") return null;
  const posiciones = [];
  for (const [palabra, idxs] of Object.entries(indiceInvertido)) {
    for (const i of idxs) posiciones[i] = palabra;
  }
  const texto = posiciones.filter(Boolean).join(" ").trim();
  return texto || null;
}

/* IDs de ADR (lib/trading/decisiones.js) con un hallazgo cuantitativo
   real y formalizable como hipótesis (señal, universo, filtro o regla
   de riesgo con evidencia a favor o en contra) -- se excluyen a propósito
   los que son puro bugfix/infra (ej. 0021 bug de fechas de yfinance, 0031
   TIF de IBKR, 0035 reconciliación) porque no son una hipótesis de mercado
   que AQR pueda re-probar, solo deuda técnica ya resuelta en ese otro
   sistema. Cada uno es una pista de qué podría funcionar (o ya se sabe
   que no) en el mismo universo de mercado, para que AQR la formalice y
   la someta a su propio rigor (walk-forward + placebo + DSR), que es más
   estricto que el que tenía el sistema original cuando se tomó la decisión. */
const ADR_IDS_RELEVANTES = [
  "0004", "0006", "0007", "0010", "0013", "0016", "0018",
  "0019", "0025", "0026", "0027", "0033", "0034",
];

/** Fuente 0, antes que cualquier búsqueda externa: la bitácora de
 *  decisiones real del motor de trading algorítmico de jgonzalez.app
 *  (ADR = Architecture Decision Record, con cifras documentadas, nunca
 *  inventadas -- ver lib/trading/decisiones.js). No es una búsqueda en
 *  red: es contenido propio ya cargado en el bundle, así que no puede
 *  fallar por red y no cuesta nada. Se autolimita sola: una vez que las
 *  ~13 entradas relevantes ya están registradas como fuente (sus URLs
 *  están en `existentes`), esta función no devuelve nada más y el ciclo
 *  cae naturalmente a arXiv como si no existiera. */
function buscarFuentesInternas({ maxResultados, existentes }) {
  const candidatas = ADR_IDS_RELEVANTES
    .map((id) => DECISIONES.find((d) => d.id === id))
    .filter(Boolean)
    .map((d) => ({
      titulo: `ADR ${d.id} (jgonzalez.app) — ${d.titulo}`,
      url: `https://jgonzalez.app/pulso-mercado/trading/bitacora#adr-${d.id}`,
      resumen: `Estado: ${d.estado}. ${d.resumen}`,
    }))
    .filter((f) => !existentes.has(f.url))
    .slice(0, maxResultados);
  return { papers: candidatas, error: null };
}

/** Segunda fuente, antes de pagar por búsqueda web: catálogo académico
 *  abierto (gratuito, sin autenticación) con cobertura mucho más amplia
 *  que arXiv -- SSRN, NBER, bancos centrales, journals de finanzas. */
async function buscarFuentesOpenAlex({ dominio, maxResultados, existentes }) {
  // OJO: NUNCA pongas sort=publication_date:desc junto con `search` -- OpenAlex
  // solo clasifica por relevancia (coincidencia real con la búsqueda) cuando no
  // se pide ningún `sort` explícito; pedir orden por fecha DESCARTA por completo
  // ese ranking y devuelve los papers más recientes que compartan cualquier
  // palabra suelta con la búsqueda, sin importar si tratan del tema. Confirmado
  // en vivo: "stock market anomaly" con sort de fecha trajo papers de pronóstico
  // de inventarios y de la Ley de Okun; sin sort trajo puros papers de verdad
  // sobre anomalías bursátiles. Para seguir priorizando investigación reciente
  // sin perder relevancia, se filtra por fecha en vez de ordenar por fecha.
  const haceTresAnios = new Date();
  haceTresAnios.setFullYear(haceTresAnios.getFullYear() - 3);
  const fechaMinima = haceTresAnios.toISOString().slice(0, 10);

  const params = new URLSearchParams({
    search: dominio.openAlexQuery || dominio.id,
    per_page: String(maxResultados * 3),
    filter: `has_abstract:true,from_publication_date:${fechaMinima}`,
  });
  try {
    const res = await fetch(`${OPENALEX_API}?${params.toString()}`, {
      headers: { "User-Agent": "AQR-jgonzalez.app (investigación cuantitativa, uso de la API pública de OpenAlex)" },
    });
    if (!res.ok) throw new Error(`OpenAlex API respondió ${res.status}`);
    const data = await res.json();
    const papers = (data.results || [])
      .map((w) => ({
        titulo: w.title || w.display_name || null,
        url: w.primary_location?.landing_page_url || (w.doi ? `https://doi.org/${w.doi.replace(/^https?:\/\/doi\.org\//, "")}` : w.id) || null,
        resumen: reconstruirResumenOpenAlex(w.abstract_inverted_index),
      }))
      .filter((p) => p.titulo && p.url && p.resumen && !existentes.has(p.url))
      .slice(0, maxResultados);
    return { papers, error: null };
  } catch (err) {
    return { papers: [], error: err.message || String(err) };
  }
}

/** Tercera fuente, antes de pagar por búsqueda web: Semantic Scholar,
 *  otro catálogo académico abierto gratuito, con su propio índice
 *  (distinto del de OpenAlex -- no es un espejo) que a veces encuentra
 *  preprints o actas de conferencia recientes que OpenAlex todavía no
 *  indexó. Filtra por año como OpenAlex (no hay forma de pedir "últimos
 *  N días" en su API de búsqueda), y descarta resultados sin resumen. */
async function buscarFuentesSemanticScholar({ dominio, maxResultados, existentes }) {
  const haceTresAnios = new Date().getFullYear() - 3;
  const params = new URLSearchParams({
    query: dominio.openAlexQuery || dominio.id,
    year: `${haceTresAnios}-`,
    fields: "title,abstract,externalIds,openAccessPdf,url",
    limit: String(maxResultados * 3),
  });
  try {
    const res = await fetch(`${SEMANTIC_SCHOLAR_API}?${params.toString()}`, {
      headers: { "User-Agent": "AQR-jgonzalez.app (investigación cuantitativa, uso de la API pública de Semantic Scholar)" },
    });
    if (!res.ok) throw new Error(`Semantic Scholar API respondió ${res.status}`);
    const data = await res.json();
    const papers = (data.data || [])
      .map((w) => ({
        titulo: w.title || null,
        // DOI primero (enlace estable y citable) -- si no hay, la propia
        // página de Semantic Scholar del paper, que siempre existe.
        url: (w.externalIds?.DOI ? `https://doi.org/${w.externalIds.DOI}` : null) || w.url || null,
        resumen: w.abstract || null,
      }))
      .filter((p) => p.titulo && p.url && p.resumen && !existentes.has(p.url))
      .slice(0, maxResultados);
    return { papers, error: null };
  } catch (err) {
    return { papers: [], error: err.message || String(err) };
  }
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

  // Fuente 0, antes que nada: la bitácora de decisiones real del motor de
  // trading algorítmico de jgonzalez.app (ver nota arriba). Es
  // domain-agnostic (no se filtra por `dominio`, a diferencia de las
  // fuentes externas) porque las ~13 entradas relevantes son evidencia
  // puntual de este sitio, no un catálogo organizado por tema académico.
  let papers = [];
  let fuenteDescubrimiento = null;
  let costoLlmUsd = 0;
  let arxivError = null;

  const interna = buscarFuentesInternas({ maxResultados, existentes });
  if (interna.papers.length > 0) {
    papers = interna.papers;
    fuenteDescubrimiento = "interno_jgonzalez";
  }

  const params = new URLSearchParams({
    search_query: dominio.query,
    sortBy: "submittedDate",
    sortOrder: "descending",
    start: "0",
    max_results: String(maxResultados * 3), // margen para los que ya existan
  });

  if (papers.length === 0) {
    fuenteDescubrimiento = "arxiv";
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
  }

  // Si arXiv no tuvo nada nuevo (falló, o simplemente se le agotó la
  // cola de papers recientes en ese dominio), se prueba OpenAlex antes
  // de pagar por búsqueda web -- mismo costo (cero, gratis y sin
  // autenticación) pero cobertura mucho más amplia que arXiv.
  let openAlexError = null;
  if (papers.length === 0) {
    const oa = await buscarFuentesOpenAlex({ dominio, maxResultados, existentes });
    if (oa.papers.length > 0) {
      papers = oa.papers;
      fuenteDescubrimiento = "openalex";
    } else {
      openAlexError = oa.error;
    }
  }

  // Tercera opción, todavía gratis: Semantic Scholar, catálogo
  // independiente de OpenAlex -- se intenta antes de pagar por búsqueda
  // web por el mismo motivo que OpenAlex se intenta antes que la web.
  let semanticScholarError = null;
  if (papers.length === 0) {
    const ss = await buscarFuentesSemanticScholar({ dominio, maxResultados, existentes });
    if (ss.papers.length > 0) {
      papers = ss.papers;
      fuenteDescubrimiento = "semantic_scholar";
    } else {
      semanticScholarError = ss.error;
    }
  }

  // Última opción, la única que cuesta tokens de LLM: búsqueda web de
  // Claude. Solo se llega aquí si ninguna de las tres anteriores tuvo nada.
  if (papers.length === 0) {
    const web = await buscarFuentesWeb({ dominio, maxResultados, existentes });
    costoLlmUsd = web.costoUsd;
    if (web.papers.length > 0) {
      papers = web.papers;
      fuenteDescubrimiento = "web_search (claude)";
    } else if (web.error && arxivError && openAlexError && semanticScholarError) {
      // Las cuatro fuentes fallaron de verdad (no "sin nada nuevo", sino
      // error real en las cuatro): se reporta todo, no se inventa ningún
      // resultado.
      throw new Error(`arXiv: ${arxivError}; OpenAlex: ${openAlexError}; Semantic Scholar: ${semanticScholarError}; búsqueda web: ${web.error}`);
    }
    // Cualquier otro caso (alguna fuente funcionó bien pero sin nada
    // nuevo, ninguna encontró nada) no es un error: se deja papers=[] y
    // el ciclo lo reporta como "sin fuente nueva", igual que siempre.
  }

  const insertadas = [];
  for (const p of papers) {
    const fuente = await registrarFuente({
      sessionId,
      titulo: p.titulo,
      url: p.url,
      tipo: fuenteDescubrimiento === "interno_jgonzalez" ? "otro" : "paper",
      licencia: fuenteDescubrimiento === "interno_jgonzalez"
        ? "Contenido propio de jgonzalez.app — bitácora de decisiones real del motor de trading algorítmico, con cifras documentadas (nunca inventadas) sobre lo que funcionó o no en producción/paper"
        : fuenteDescubrimiento === "arxiv"
        ? "arXiv.org — metadata pública vía API oficial, solo resumen y enlace"
        : fuenteDescubrimiento === "openalex"
        ? "OpenAlex — metadata pública vía API oficial (openalex.org), solo resumen y enlace"
        : fuenteDescubrimiento === "semantic_scholar"
        ? "Semantic Scholar — metadata pública vía API oficial (semanticscholar.org), solo resumen y enlace"
        : "Hallado vía búsqueda web de Claude (ninguna de las otras fuentes tenía nada nuevo en este tema) — URL verificada contra el resultado real de búsqueda",
      resumen: p.resumen,
    });
    insertadas.push(fuente);
  }
  return {
    dominio: dominio.id, encontrados: papers.length, insertadas,
    fuenteDescubrimiento, costoLlmUsd, arxivError, openAlexError, semanticScholarError,
  };
}
