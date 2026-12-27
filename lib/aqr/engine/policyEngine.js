/* ============================================================
   POLICY ENGINE v1.0 — separa "qué tan exigente soy" de "qué pasó en el
   backtest". Antes, cada hipótesis traía sus propios umbrales en la
   config que DESIGN escribe; con Policy Engine esos umbrales viven en un
   módulo aparte, versionado, que DESIGN no puede tocar -- así ninguna
   hipótesis puede, ni por accidente, aflojar su propio examen.

   Principio rector: ser permisivos al descubrir, rigurosos al validar.
   Dos perfiles en esta versión (DISCOVERY, VALIDATION). El perfil
   DEPLOYMENT (capital real) queda deliberadamente fuera: hoy AQR no
   tiene ningún puente a ejecución real (ni IBKR ni eToro ni nada --
   verificado contra el código), así que construir su perfil todavía no
   tiene para qué usarse y quedaría sin probar. Se agrega cuando exista
   ese puente.

   VALIDATE llama a `evaluarConPolicy` y guarda el resultado rico en
   `aqr.policy_evaluations` (lib/aqr/db.js) -- nunca sobreescribe el
   `clasificacion`/`clasificacion_razon` histórico de `backtest_results`,
   que se queda como el registro original (ver blueprint FASE Policy
   Engine, punto 5 y 7). Cambiar un umbral de un perfil en el futuro crea
   una nueva POLICY_VERSION; las evaluaciones viejas conservan la versión
   con la que se corrieron.
   ============================================================ */

export const POLICY_VERSION = "1.0.0";

export const ESTADOS_POLICY = ["PASS", "CONDITIONAL", "FAIL", "INSUFFICIENT_DATA"];

export const PERFILES = {
  DISCOVERY: {
    nombre: "DISCOVERY",
    objetivo: "Identificar anomalías y relaciones estadísticas potencialmente rentables, sin descartar pistas interesantes solo por ser tempranas.",
    dsr_umbral: 0.80,
    placebo_p_valor_umbral: 0.20,
    walkforward_consistencia_minima: 0.50,
    min_trades: 30, // se mide y documenta, no es determinante -- ver evaluarTrades
    min_profit_factor: 1.0,
  },
  VALIDATION: {
    nombre: "VALIDATION",
    objetivo: "Comprobar que la ventaja identificada es reproducible y no depende de condiciones particulares del backtest antes de invertir más investigación en la misma línea.",
    dsr_umbral: 0.9,
    placebo_p_valor_umbral: 0.1,
    walkforward_consistencia_minima: 0.6,
    min_trades: 50, // se mide y documenta, no es determinante -- ver evaluarTrades
    min_profit_factor: 1.1,
  },
};

function evaluarWalkforward(bloques, direccionEsperada) {
  const validos = (Array.isArray(bloques) ? bloques : []).filter((b) => typeof b.sharpe === "number");
  const mismoSigno = validos.filter((b) => (direccionEsperada === "positiva" ? b.sharpe > 0 : b.sharpe < 0)).length;
  const consistencia = validos.length > 0 ? mismoSigno / validos.length : null;
  return { validos: validos.length, mismoSigno, consistencia };
}

/** Trades/profit factor no existían antes de este Policy Engine -- los
 *  backtests históricos (corridos con una versión anterior de
 *  compute/modal/backtest.py) no los tienen en sus métricas guardadas.
 *  No se recalculan silenciosamente: cuando faltan, el criterio se marca
 *  explícitamente como "no evaluable" en vez de fallarlo o inventarlo.
 *
 *  `min_trades` se mide y se documenta pero NO es determinante (ver
 *  criteriosTradesOk más abajo): confirmado en vivo con AQR-011
 *  (GARCH-MIDAS, volatility targeting de ventana expansiva) que una
 *  estrategia legítima puede reestimar su exposición solo una vez por
 *  bloque walk-forward -- "pocos trades" ahí no mide sobreajuste, mide
 *  que la estrategia rebalancea lento por diseño, no por accidente.
 *  profit_factor sí se mantiene determinante: a diferencia del conteo de
 *  trades, mide directamente si la ventaja es rentable neta de costos,
 *  cualquiera sea la frecuencia de rebalanceo. */
function evaluarTrades(m, perfil) {
  if (typeof m.n_trades !== "number") {
    return { evaluable: false, pasaTrades: null, pasaProfitFactor: null };
  }
  const pasaTrades = m.n_trades >= perfil.min_trades;
  let pasaProfitFactor;
  if (m.n_trades === 0) {
    pasaProfitFactor = false; // sin operaciones, sin evidencia de ventaja
  } else if (m.profit_factor === null || m.profit_factor === undefined) {
    pasaProfitFactor = true; // n_trades > 0 y sin pérdidas -- ventaja no acotada
  } else {
    pasaProfitFactor = m.profit_factor >= perfil.min_profit_factor;
  }
  return { evaluable: true, pasaTrades, pasaProfitFactor };
}

/** Cuando DESIGN marcó config.comparacion.requerida (ver design.js/
 *  develop.js/backtest.py), la PREGUNTA REAL de la hipótesis no es "¿es
 *  rentable esta estrategia?" sino "¿el tratamiento pronostica mejor que
 *  el modelo base?" -- confirmado con AQR-011 (GARCH-MIDAS con
 *  sentimiento): pasó DSR/placebo/walk-forward sin que nadie hubiera
 *  corrido nunca el Diebold-Mariano que su propio diseño pedía contra
 *  GARCH sin sentimiento. A diferencia de n_trades, esto SÍ es
 *  determinante: si DESIGN pidió la comparación, un PASS sin ella no
 *  prueba lo que esta hipótesis necesita probar. Mismo umbral de
 *  significancia que el placebo del perfil (DISCOVERY tolerante,
 *  VALIDATION estricto) -- un solo lugar donde vive el rigor, igual que
 *  el resto del Policy Engine. */
function evaluarComparacion(m, perfil) {
  if (!m.comparacion_requerida) return { aplica: false };
  const comp = m.comparacion;
  if (!comp || comp.error || typeof comp.dm_p_valor !== "number") {
    return { aplica: true, evaluable: false, pasa: false, error: comp?.error || "El diseño requiere comparación (Diebold-Mariano) pero no se produjo ningún resultado." };
  }
  const pasa = comp.menor_error === "tratamiento" && comp.dm_p_valor <= perfil.placebo_p_valor_umbral;
  return { aplica: true, evaluable: true, pasa, comp };
}

/** @param {{metricas: object, direccionEsperada: string, perfil: "DISCOVERY"|"VALIDATION"}} args */
export function evaluarConPolicy({ metricas: m, direccionEsperada, perfil: nombrePerfil }) {
  const perfil = PERFILES[nombrePerfil];
  if (!perfil) throw new Error(`Perfil de Policy Engine desconocido: ${nombrePerfil}`);
  const direccion = direccionEsperada === "negativa" ? "negativa" : "positiva";

  if (!m || typeof m.dsr !== "number" || typeof m.placebo_p_valor !== "number") {
    return {
      estado: "INSUFFICIENT_DATA",
      perfil: perfil.nombre,
      policyVersion: POLICY_VERSION,
      parametros: perfil,
      resultados: m || null,
      criteriosCumplidos: [],
      criteriosIncumplidos: [],
      explicacion: "El backtest no produjo métricas completas (DSR/placebo) -- no hay evidencia suficiente para evaluar contra ningún perfil.",
      recomendacion: "Revisar por qué EXPERIMENT no generó métricas completas antes de volver a intentar.",
    };
  }

  const pasaDsr = m.dsr >= perfil.dsr_umbral;
  const pasaPlacebo = m.placebo_p_valor <= perfil.placebo_p_valor_umbral;
  const direccionCorrecta = m.signo_observado === direccion;
  const wf = evaluarWalkforward(m.walkforward_bloques, direccion);
  const pasaWalkforward = wf.consistencia !== null && wf.consistencia >= perfil.walkforward_consistencia_minima;
  const trades = evaluarTrades(m, perfil);
  const comparacion = evaluarComparacion(m, perfil);

  const cumplidos = [];
  const incumplidos = [];
  const notaDsr = `DSR ${m.dsr} ${pasaDsr ? ">=" : "<"} umbral ${perfil.dsr_umbral} (perfil ${perfil.nombre})`;
  (pasaDsr ? cumplidos : incumplidos).push(notaDsr);
  const notaPlacebo = `placebo p=${m.placebo_p_valor} ${pasaPlacebo ? "<=" : ">"} umbral ${perfil.placebo_p_valor_umbral} (perfil ${perfil.nombre})`;
  (pasaPlacebo ? cumplidos : incumplidos).push(notaPlacebo);
  const notaDireccion = `dirección observada "${m.signo_observado}" ${direccionCorrecta ? "coincide" : "NO coincide"} con la esperada "${direccion}"`;
  (direccionCorrecta ? cumplidos : incumplidos).push(notaDireccion);
  const notaWf = wf.consistencia === null
    ? "walk-forward sin bloques válidos para medir consistencia"
    : `walk-forward ${wf.mismoSigno}/${wf.validos} bloques en la dirección esperada (${Math.round(wf.consistencia * 100)}% >= ${Math.round(perfil.walkforward_consistencia_minima * 100)}% requerido para ${perfil.nombre})`;
  (pasaWalkforward ? cumplidos : incumplidos).push(notaWf);

  if (trades.evaluable) {
    const notaTrades = `n_trades=${m.n_trades} ${trades.pasaTrades ? ">=" : "<"} mínimo ${perfil.min_trades} (perfil ${perfil.nombre})`;
    (trades.pasaTrades ? cumplidos : incumplidos).push(notaTrades);
    const notaPf = m.profit_factor === null
      ? `profit_factor no acotado (sin operaciones perdedoras de ${m.n_trades} trades) -- se cuenta como ventaja`
      : `profit_factor ${m.profit_factor} ${trades.pasaProfitFactor ? ">=" : "<"} mínimo ${perfil.min_profit_factor} (perfil ${perfil.nombre})`;
    (trades.pasaProfitFactor ? cumplidos : incumplidos).push(notaPf);
  }

  // min_trades se reporta arriba (cumplidos/incumplidos) pero no entra aquí --
  // no es determinante, solo profit_factor lo es (ver nota en evaluarTrades).
  const criteriosTradesOk = !trades.evaluable || trades.pasaProfitFactor;
  const notaTradesNoEvaluable = trades.evaluable
    ? null
    : "n_trades/profit_factor no disponibles en este backtest (corrió con una versión anterior de backtest.py) -- no se evaluaron ni se penalizaron.";

  if (comparacion.aplica) {
    const notaComparacion = !comparacion.evaluable
      ? `comparación estadística (Diebold-Mariano) requerida por el diseño pero no disponible -- ${comparacion.error}`
      : `Diebold-Mariano: ${comparacion.comp.menor_error === "tratamiento" ? "el tratamiento tiene menor error de pronóstico" : "el modelo base tiene menor o igual error de pronóstico que el tratamiento"} (p=${comparacion.comp.dm_p_valor} ${comparacion.pasa ? "<=" : ">"} umbral ${perfil.placebo_p_valor_umbral} del perfil ${perfil.nombre})`;
    (comparacion.pasa ? cumplidos : incumplidos).push(notaComparacion);
  }
  const comparacionOk = !comparacion.aplica || comparacion.pasa;

  let estado;
  if (!direccionCorrecta || (!pasaDsr && !pasaPlacebo)) {
    estado = "FAIL";
  } else if (pasaDsr && pasaPlacebo && pasaWalkforward && criteriosTradesOk && comparacionOk) {
    estado = "PASS";
  } else {
    estado = "CONDITIONAL";
  }

  const recomendacion =
    estado === "PASS"
      ? perfil.nombre === "DISCOVERY"
        ? "Pasa el filtro de descubrimiento -- re-evaluar contra el perfil VALIDATION antes de considerar la ventaja confirmada."
        : "Pasa el filtro de validación -- no implica autorización para operar con capital real (no existe todavía un perfil DEPLOYMENT en este laboratorio)."
      : estado === "CONDITIONAL"
      ? "Evidencia interesante pero con debilidades (ver criterios incumplidos) -- no autoriza inversión ni cuenta como validación estadística; seguir investigando la misma línea con más datos o un diseño más robusto antes de decidir."
      : estado === "FAIL"
      ? "Evidencia insuficiente o incompatible con la hipótesis -- no vale la pena seguir refinando esta parametrización exacta; considerar una hipótesis distinta."
      : "Sin evidencia suficiente para evaluar.";

  const explicacion = `${estado} contra el perfil ${perfil.nombre}: ${[...cumplidos, ...incumplidos].join("; ")}.${notaTradesNoEvaluable ? " " + notaTradesNoEvaluable : ""}`;

  return {
    estado,
    perfil: perfil.nombre,
    policyVersion: POLICY_VERSION,
    parametros: perfil,
    resultados: m,
    criteriosCumplidos: cumplidos,
    criteriosIncumplidos: incumplidos,
    explicacion,
    recomendacion,
  };
}

/** Mapea el estado nuevo (4 valores) al enum viejo de `hypotheses.estado`
 *  (CHECK constraint fijo en la base, ver lib/aqr/db.js) para que todo lo
 *  que ya lee VALIDATED/REJECTED/MIXED/INCONCLUSIVE -- backlog, Bitácora,
 *  UI, DECIDE -- siga funcionando exactamente igual, sin tocar ese
 *  contrato ni el ciclo de vida de la hipótesis. */
export function estadoPolicyAEstadoHipotesis(estadoPolicy) {
  return (
    { PASS: "VALIDATED", FAIL: "REJECTED", CONDITIONAL: "MIXED", INSUFFICIENT_DATA: "INCONCLUSIVE" }[estadoPolicy] ||
    "INCONCLUSIVE"
  );
}
