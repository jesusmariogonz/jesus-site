/* Registro completo del Research Lab: TODOS los experimentos registrados en
   pulso-research-lab (EXP-000 a EXP-026 + exploratorios), con su veredicto tal
   como está escrito en su documento de resultados — no se recalcula ni se
   "mejora" ningún estado aquí. Fuente de cada fila: el README / RESULTADOS /
   AUDITORIA del experimento en el repo (campo `doc`).

   Los 6 experimentos con página propia en el sitio (EXP-001…005 y el
   exploratorio de cortos) se enlazan a `/pulso-mercado/research/<slug>`
   vía `lib/research/experimentos.js`; el resto enlaza a su documento en
   GitHub. Para sumar uno nuevo: agrega una fila aquí (los contadores y
   filtros de /pulso-mercado/research se calculan solos). */

const REPO = "https://github.com/jesusmariogonz/pulso-research-lab/blob/main/experiments";

// Orden de severidad/relevancia al agrupar por estado.
export const ESTADOS = {
  VALIDATED: { etiqueta: "Validado", color: "#16a34a", orden: 0 },
  PRODUCCION: { etiqueta: "En ejecución (demo)", color: "#0ea5e9", orden: 1 },
  EXPERIMENTAL: { etiqueta: "En curso / exploratorio", color: "#4f8cff", orden: 2 },
  INCONCLUSIVE: { etiqueta: "Inconcluso", color: "#eab308", orden: 3 },
  MIXED: { etiqueta: "Mixto", color: "#7c3aed", orden: 4 },
  REJECTED: { etiqueta: "Rechazado", color: "#dc2626", orden: 5 },
  CLOSED: { etiqueta: "Cerrado sin veredicto", color: "#94a3b8", orden: 6 },
  PROPOSAL: { etiqueta: "Propuesta / bloqueado", color: "#64748b", orden: 7 },
};

export const TEMAS = [
  "Régimen y riesgo",
  "Predictibilidad de retornos",
  "Portafolio y asignación",
  "Factores y anomalías",
  "Gestión de salidas y ejecución",
  "Intradía y futuros",
  "Validación del sistema",
];

export const REGISTRO = [
  // ── Experimentos en ejecución ────────────────────────────────────────────
  {
    id: "EXP-014", nombre: "Ejecución multi-estrategia en eToro (demo)", tema: "Validación del sistema",
    estado: "PRODUCCION", fecha: "2026-12-18", interno: "/pulso-mercado/trading",
    resumen: "Pone a correr juntas, en cuenta demo de eToro, tres estrategias ya investigadas (Reverse Winners, Cortos y la mezcla EXP-008). Es el sistema que hoy vive en Trading Algorítmico.",
    veredicto: "Operando desde el 18-dic-2026; es una prueba prospectiva, no un hallazgo.",
    doc: `${REPO}/EXP-014-etoro-multi-estrategia/PREREGISTRATION.md`,
  },
  {
    id: "EXP-022", nombre: "Replicación prospectiva de los \"casi\"", tema: "Validación del sistema",
    estado: "EXPERIMENTAL", fecha: "2026-12-24",
    resumen: "En vez de recalcular el DSR con menos pruebas (lo que lavaría el sesgo de selección), observa hacia adelante, en demo, los candidatos que quedaron cerca de validarse. P-γ se descontinuó el 24-dic; sigue P-β.",
    veredicto: "En curso; evaluación a 90 días. Sin resultado todavía.",
    doc: `${REPO}/EXP-022-near-miss-replication/PREREGISTRATION.md`,
  },
  {
    id: "EXPLORATORIO", nombre: "Cortos simulados a 5 días (cohortes 1 y 2)", tema: "Predictibilidad de retornos",
    estado: "EXPERIMENTAL", fecha: "2026-12-04", slug: "exploratorio-cortos-5-dias",
    resumen: "Seguimiento en papel de cortos con señales técnicas bajistas, con grupo de control y SPY. La cohorte 1 (DAN, BHF, WAFD) ganó +13.4% neto, pero BHF fue un evento corporativo y la ventana fue bajista para todo el mercado.",
    veredicto: "Sin rigor científico: 3 acciones en una ventana no permiten concluir nada estadístico.",
    doc: `${REPO}/EXPLORATORIO-cortos-5-dias/RESULTADO.md`,
  },

  // ── Inconclusos ─────────────────────────────────────────────────────────
  {
    id: "EXP-001", nombre: "Modelo de emergencia multifactor", tema: "Régimen y riesgo",
    estado: "INCONCLUSIVE", fecha: "2026-11-11", slug: "exp-001-modelo-de-emergencia",
    resumen: "Índice de estrés de mercado con seis señales para reducir la peor caída de una cartera de acciones.",
    veredicto: "Cumple 3 de 4 criterios, pero su ventaja sobre la regla simple SMA200 es indistinguible de la casualidad con solo 3 crisis evaluables.",
    doc: `${REPO}/EXP-001-emergency-model/README.md`,
  },
  {
    id: "EXP-005", nombre: "Reverse Winners", tema: "Predictibilidad de retornos",
    estado: "INCONCLUSIVE", fecha: "2026-11-23", slug: "exp-005-reverse-winners",
    resumen: "Ingeniería inversa de las mayores ganadoras de 30 días sobre 1,501 acciones del S&P 1500 (2010–2026).",
    veredicto: "Supera a los 4 baselines, pero su Deflated Sharpe (0.534; 81 variantes) no llega al 0.95 exigido. Validación forward congelada en curso; hoy opera como una de las tres patas de EXP-014.",
    doc: `${REPO}/EXP-005-reverse-winners/RESULTADOS.md`,
  },
  {
    id: "EXP-008", nombre: "Arquitectura de portafolio y eficiencia de riesgo", tema: "Portafolio y asignación",
    estado: "INCONCLUSIVE", fecha: "2026-12-02",
    resumen: "¿Una asignación entre estrategias complementarias mejora el Calmar/CAGR sin subir el drawdown ni usar leverage? 300 configuraciones, walk-forward, OOS bloqueado.",
    veredicto: "El patrón (más peso a Mean Reversion RSI(2) → mejor Calmar) es consistente, pero 0 de 300 cruza DSR 0.95 (mejor: 0.822). El overlay de régimen empeora el DSR; elegir pesos por ventana rinde peor fuera de muestra que pesos fijos.",
    doc: `${REPO}/EXP-008-portfolio-architecture/RESULTADOS_FINAL.md`,
  },
  {
    id: "EXP-013", nombre: "Regímenes de tasas de interés y macro", tema: "Régimen y riesgo",
    estado: "INCONCLUSIVE", fecha: "2026-12-14",
    resumen: "¿Los regímenes de tasas (nivel × dirección del DGS10) permiten adaptar la exposición de VOO/QQQ/BND/GLD?",
    veredicto: "El Modelo B supera al A en CAGR (+0.38 pp) pero el DSR (0.792) no cruza ningún umbral; 6 de 9 celdas no tuvieron episodios en el locked test. El único \"triunfo\" aislado (BND) lo rechaza su DSR 0.051.",
    doc: `${REPO}/EXP-013-interest-rate-macro-regime-engine/RESULTADOS.md`,
  },
  {
    id: "EXPLORATORIO", nombre: "Mean Reversion RSI(2): walk-forward con datos hasta hoy", tema: "Portafolio y asignación",
    estado: "INCONCLUSIVE", fecha: "2026-12-15",
    resumen: "Zanja (parcialmente) la contradicción entre el ADR 0026 (Sharpe OOS −0.03) y EXP-008 (≈ +0.85), con tres variantes de salida, 119 símbolos y datos congelados con SHA-256.",
    veredicto: "Ninguna variante cumple la regla fijada de antemano. Los datos de hoy respaldan al ADR 0026 (sin ventaja clara), no a EXP-008; los costos (0.2% ida y vuelta) se comen la ventaja bruta.",
    doc: `${REPO}/EXPLORATORIO-mean-reversion-walkforward/RESULTADO.md`,
  },

  // ── Mixtos ──────────────────────────────────────────────────────────────
  {
    id: "EXP-003", nombre: "Validación estadística del motor de trading", tema: "Validación del sistema",
    estado: "MIXED", fecha: "2026-11-20", slug: "exp-003-validacion-motor-produccion",
    resumen: "7 pruebas independientes sobre los 3 buckets del motor de trading anterior (hoy cerrado).",
    veredicto: "Las 2 pruebas de habilidad vs. azar (Deflated Sharpe y placebo) rechazan a los 3 buckets; ninguno es frágil a parámetros, sector o ejecución; riesgo_alto muestra sesgo de supervivencia material (26.21% vs. 11.57% anual).",
    doc: `${REPO}/EXP-003-validacion-motor-produccion/RESULTADOS.md`,
  },

  // ── Rechazados ──────────────────────────────────────────────────────────
  {
    id: "EXP-002", nombre: "Growth-Max Global", tema: "Portafolio y asignación",
    estado: "REJECTED", fecha: "2026-11-13", slug: "exp-002-growth-max-global",
    resumen: "17,280 variantes de asignación con apalancamiento y rotación macro sobre 65 instrumentos globales.",
    veredicto: "La ganadora solo venció al 60/40 en 8.4% de los escenarios (se exigía 80%) en el locked test 2020–2026. A mayor apalancamiento, peor resultado.",
    doc: `${REPO}/EXP-002-growth-max-global/README.md`,
  },
  {
    id: "EXP-004", nombre: "Short Pressure Reversal", tema: "Predictibilidad de retornos",
    estado: "REJECTED", fecha: "2026-11-28", slug: "exp-004-short-pressure-reversal",
    resumen: "Acciones con presión de venta en corto elevada (FINRA) y agotamiento de precio, S&P 1500, 2019–2026.",
    veredicto: "Vence a su mejor baseline en 2 de 3 horizontes, pero DSR 0.27 (140 variantes) y placebo en el percentil 85.7%: no se distingue del azar.",
    doc: `${REPO}/EXP-004-short-pressure-reversal/RESULTADOS.md`,
  },
  {
    id: "EXP-009", nombre: "Estrategias institucionales (Markowitz, Monte Carlo, CVaR, stop-loss…)", tema: "Portafolio y asignación",
    estado: "REJECTED", fecha: "2026-12-09",
    resumen: "Auditoría y validación de 9 estrategias institucionales sobre el universo ETF existente.",
    veredicto: "STR-001/002/003/007 con resultado negativo. Quality & Value (STR-005) y ranking multifactor (STR-008) estuvieron bloqueados por falta de fundamentales gratuitos; STR-005 se reabrió y rechazó en EXP-025.",
    doc: `${REPO}/EXP-009-institutional-strategies-lab/AUDITORIA.md`,
  },
  {
    id: "EXP-010", nombre: "Dividend Compounding Engine", tema: "Factores y anomalías",
    estado: "REJECTED", fecha: "2026-12-11",
    resumen: "Selección y reinversión sistemática de dividendos (1,112 pagadores del S&P 1500, 48 variantes).",
    veredicto: "Pierde contra VIG/SCHD/DGRO y contra su propio buy-and-hold; DSR 0.096 y placebo en el percentil 0.0 (peor que el azar).",
    doc: `${REPO}/EXP-010-dividend-compounding-engine/RESULTADOS.md`,
  },
  {
    id: "EXP-011", nombre: "Motor adaptativo intradía (decisión cada 15 min)", tema: "Intradía y futuros",
    estado: "REJECTED", fecha: "2026-12-12",
    resumen: "5 candidatos (momentum, reversión, ruptura de volatilidad, presión short y selector de régimen) sobre 25 instrumentos.",
    veredicto: "A–D rechazados; D ganó en CAGR crudo pero su DSR (0.0013) lo delata como falso positivo. E (selector) nunca encontró candidato calificado y se quedó en cash: sin evidencia en ninguna dirección.",
    doc: `${REPO}/EXP-011-intraday-adaptive-trading-engine/RESULTADOS.md`,
  },
  {
    id: "EXP-012", nombre: "Futures Alpha Engine (H1 y H2)", tema: "Intradía y futuros",
    estado: "REJECTED", fecha: "2026-12-14",
    resumen: "Momentum diario (H1) e intradía (H2) en 17 instrumentos de futuros, más una tercera hipótesis (carry).",
    veredicto: "DSR 0.163 (H1) y 0.056 (H2), ambos bajo el umbral de rechazo 0.5. La hipótesis 3 (carry) quedó INCONCLUSIVE sin correr: Yahoo borra el histórico de contratos vencidos y no se puede reconstruir carry real sin inventar un sustituto prohibido por el pre-registro.",
    doc: `${REPO}/EXP-012-futures-alpha-engine/RESULTADOS.md`,
  },
  {
    id: "EXP-015", nombre: "Dynamic Profit Taking Engine", tema: "Gestión de salidas y ejecución",
    estado: "REJECTED", fecha: "2026-12-19",
    resumen: "¿Agregar take-profit total o parcial a las 3 estrategias mejora el Calmar y la consistencia OOS?",
    veredicto: "15 variantes × 3 estrategias: ninguna pasa las 3 condiciones; DSR máximo 0.467 (umbral 0.80).",
    doc: `${REPO}/EXP-015-dynamic-profit-taking-engine/RESULTADOS.md`,
  },
  {
    id: "EXP-017", nombre: "Short Squeeze Intelligence", tema: "Predictibilidad de retornos",
    estado: "REJECTED", fecha: "2026-12-20",
    resumen: "¿La escasez de oferta prestable frente a la demanda de recompra anticipa squeezes? 200 small/micro-caps, FINRA + Massive.",
    veredicto: "La ganadora (el umbral más bajo y sin disparador) no supera los 4 baselines; DSR 0.38, PBO 0.95, los vecinos revierten el signo.",
    doc: `${REPO}/EXP-017-short-squeeze-intelligence/RESULTADOS.md`,
  },
  {
    id: "EXP-021", nombre: "Overnight Alpha Engine", tema: "Factores y anomalías",
    estado: "REJECTED", fecha: "2026-12-22",
    resumen: "¿El retorno de cierre a apertura es una ventaja operable distinta del retorno intradía? S&P 1500.",
    veredicto: "El edge bruto existe (+0.134%/noche) pero el costo real (0.2%/noche) lo borra: la ganadora pierde 21.55% en el locked test mientras SPY gana 16.03%.",
    doc: `${REPO}/EXP-021-overnight-alpha-engine/RESULTADOS.md`,
  },
  {
    id: "EXP-023", nombre: "Arbitraje estadístico de pares de ETFs", tema: "Factores y anomalías",
    estado: "REJECTED", fecha: "2026-12-24",
    resumen: "23 pares de ETFs, apostando a la reversión del spread entre pares cointegrados.",
    veredicto: "Solo XLF-XLI pasa la cointegración en discovery y esta se rompe en validation y locked test; DSR 0.113.",
    doc: `${REPO}/EXP-023-statistical-arbitrage-pairs/RESULTADOS.md`,
  },
  {
    id: "EXP-024", nombre: "Cross-Asset Lead-Lag", tema: "Predictibilidad de retornos",
    estado: "REJECTED", fecha: "2026-12-24",
    resumen: "¿El retorno de un activo líder predice el del seguidor al día siguiente? 5 pares, incluido el primer uso de cripto.",
    veredicto: "El mejor par (TLT→XLU) no supera ningún benchmark; DSR 0.042; AMAT→NVDA fue significativo en validation y se rompió en el locked test.",
    doc: `${REPO}/EXP-024-cross-asset-lead-lag/RESULTADOS.md`,
  },
  {
    id: "EXP-025", nombre: "Quality & Value vía Open Source Asset Pricing", tema: "Factores y anomalías",
    estado: "REJECTED", fecha: "2026-12-24",
    resumen: "Reabre la estrategia de fundamentales bloqueada en EXP-009, usando los retornos de factor publicados por OpenAP (1993–2025).",
    veredicto: "La variante ganadora por regla es la peor de las 4 en locked test (CAGR −0.52% vs. SPY +9.79%); DSR 0.186.",
    doc: `${REPO}/EXP-025-quality-value-openap/RESULTADOS.md`,
  },
  {
    id: "EXP-026", nombre: "Réplica internacional de factores (momentum, quality, value)", tema: "Factores y anomalías",
    estado: "REJECTED", fecha: "2026-12-26",
    resumen: "¿Los factores ya rechazados en EE.UU. se comportan distinto en mercados desarrollados ex-EE.UU. y emergentes? Datos Jensen-Kelly-Pedersen.",
    veredicto: "Rechazado en las 2 familias. Emergentes/momentum es el único de los 6 resultados que supera a su benchmark pasivo en locked test (Sharpe 0.297 vs. 0.136), pero su DSR (0.243) no alcanza el umbral.",
    doc: `${REPO}/EXP-026-international-factor-replication/RESULTADOS.md`,
  },

  // ── Cerrados sin veredicto ──────────────────────────────────────────────
  {
    id: "EXP-006", nombre: "Strategy DNA (ingeniería inversa de traders de eToro)", tema: "Predictibilidad de retornos",
    estado: "CLOSED", fecha: "2026-12-03",
    resumen: "Reglas de entrada, sizing y salida de 5 traders, sin copiar sus operaciones.",
    veredicto: "Cerrado: evidencia insuficiente. Sin alfa detectable ni relación efectivo–drawdown; el único patrón sostenido es que un sujeto compra tras caídas.",
    doc: `${REPO}/EXP-006-strategy-dna/CIERRE.md`,
  },
  {
    id: "EXP-016", nombre: "Early Surge Predictability", tema: "Predictibilidad de retornos",
    estado: "CLOSED", fecha: "2026-12-20",
    resumen: "Qué comparten las acciones antes de subidas extraordinarias (caso-control pareado + ML).",
    veredicto: "Cerrado por decisión del usuario: la auditoría mostró que la pregunta central ya es EXP-005, para no duplicar.",
    doc: `${REPO}/EXP-016-early-surge-predictability/AUDITORIA.md`,
  },
  {
    id: "EXPLORATORIO", nombre: "Rotación mensual de ETFs por momentum", tema: "Portafolio y asignación",
    estado: "CLOSED", fecha: "2026-12-21",
    resumen: "3 variantes sin optimizar sobre 19 ETFs líquidos, con SHY como refugio y 0.15% de costo por lado.",
    veredicto: "Solo script y resultados.json, sin informe escrito. En el periodo completo 2007+ las 3 variantes quedan por debajo de SPY en CAGR (3.8–7.8% vs. 10.5%), con menor drawdown.",
    doc: `${REPO}/EXPLORATORIO-rotacion-etf-momentum/resultados.json`,
  },

  // ── Propuestas / bloqueados ─────────────────────────────────────────────
  {
    id: "EXP-007", nombre: "Piloto de ejecución en eToro", tema: "Gestión de salidas y ejecución",
    estado: "PROPOSAL", fecha: "2026-12-02",
    resumen: "Mide si la fricción real de ejecución coincide con el spread estático medido en la factibilidad del motor anterior.",
    veredicto: "Bloqueado a la espera de una key de eToro con escritura; lo cubre en la práctica EXP-014.",
    doc: `${REPO}/EXP-007-etoro-pilot-ejecucion/PREREGISTRATION.md`,
  },
  {
    id: "EXP-018", nombre: "Ideas de la comunidad de AI trading", tema: "Predictibilidad de retornos",
    estado: "PROPOSAL", fecha: "2026-12-21",
    resumen: "5 sub-ideas: Event Intelligence, Alpha Decay, Lead-Lag, PEAD y selector adaptativo.",
    veredicto: "Registrada sin auditar. Lead-Lag se desarrolló como EXP-024 (rechazado) y PEAD como EXP-019; Alpha Decay se solapa con EXP-015 y el selector con EXP-013.",
    doc: `${REPO}/EXP-018-ai-trading-community-ideas/PROPUESTA.md`,
  },
  {
    id: "EXP-019", nombre: "Post-Earnings Announcement Drift (PEAD)", tema: "Factores y anomalías",
    estado: "PROPOSAL", fecha: "2026-12-22",
    resumen: "¿Las acciones con sorpresa positiva de resultados siguen subiendo tras el anuncio?",
    veredicto: "Propuesta sin auditar. Bloqueo de datos no resuelto: faltan estimaciones de analistas point-in-time gratuitas.",
    doc: `${REPO}/EXP-019-post-earnings-announcement-drift/PROPUESTA.md`,
  },
  {
    id: "EXP-020", nombre: "Volatility Compression Breakout", tema: "Predictibilidad de retornos",
    estado: "PROPOSAL", fecha: "2026-12-22",
    resumen: "¿La compresión de volatilidad (squeeze de Bollinger/ATR) anticipa rupturas direccionales operables?",
    veredicto: "Propuesta sin auditar, con dos alertas previas: la entrada se parece a la ruptura de EXP-011 (rechazada) y las salidas a EXP-015 (rechazada).",
    doc: `${REPO}/EXP-020-volatility-compression-breakout/PROPUESTA.md`,
  },
  {
    id: "EXP-000", nombre: "Prueba de extremo a extremo del flujo", tema: "Validación del sistema",
    estado: "CLOSED", fecha: "2026-12-02",
    resumen: "Estadística descriptiva de SPY para verificar que la tubería (código → ejecución aislada → borrador → verificación de cifras) funciona.",
    veredicto: "No es un experimento científico: no tiene hipótesis ni produce ningún hallazgo.",
    doc: `${REPO}/EXP-000-smoke/PREREGISTRATION.md`,
  },
];

export function contarRegistro() {
  const c = {};
  for (const k of Object.keys(ESTADOS)) c[k] = 0;
  for (const r of REGISTRO) c[r.estado] += 1;
  return c;
}
