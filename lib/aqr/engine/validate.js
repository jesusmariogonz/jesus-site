/* ============================================================
   VALIDATE — clasifica un resultado real de EXPERIMENT contra los
   umbrales que DESIGN pre-registró, ANTES de correr nada.
   ------------------------------------------------------------
   A propósito no usa un LLM: es una comparación de números contra
   umbrales fijos, y un LLM puede leer mal una cifra o "suavizar" un
   resultado negativo. Esto es aritmética determinista — mismo input,
   mismo veredicto, siempre, auditable línea por línea.

   Nunca corre sobre resultados simulados (mock) ni sobre métricas
   nulas sin marcarlas INCONCLUSIVE — jamás VALIDATED/REJECTED sin
   evidencia real.
   ============================================================ */

import { actualizarEstadoHipotesis, actualizarClasificacionResultado } from "@/lib/aqr/db";

/** @param {{hipotesis: object, experimento: object, resultado: object}} args */
export async function validarResultado({ hipotesis, experimento, resultado }) {
  const m = resultado?.metricas;
  const config = experimento?.config || {};

  if (!m || typeof m.dsr !== "number" || typeof m.placebo_p_valor !== "number") {
    const razon = resultado?.veredicto || "El backtest no produjo métricas completas (dsr/placebo) — sin evidencia suficiente para clasificar.";
    await actualizarEstadoHipotesis(hipotesis.id, "INCONCLUSIVE");
    if (resultado?.id) await actualizarClasificacionResultado(resultado.id, { clasificacion: "INCONCLUSIVE", razon });
    return { ok: true, clasificacion: "INCONCLUSIVE", razon };
  }

  const dsrUmbral = Number(config.dsr_umbral ?? 0.95);
  const placeboUmbral = Number(config.placebo_p_valor_umbral ?? 0.05);
  const direccionEsperada = config.direccion_esperada === "negativa" ? "negativa" : "positiva";

  const pasaDsr = m.dsr >= dsrUmbral;
  const pasaPlacebo = m.placebo_p_valor <= placeboUmbral;
  const direccionCorrecta = m.signo_observado === direccionEsperada;

  const bloques = Array.isArray(m.walkforward_bloques) ? m.walkforward_bloques : [];
  const bloquesValidos = bloques.filter((b) => typeof b.sharpe === "number");
  const bloquesMismoSigno = bloquesValidos.filter((b) =>
    direccionEsperada === "positiva" ? b.sharpe > 0 : b.sharpe < 0
  ).length;
  const mayoriaConsistente = bloquesValidos.length > 0 && bloquesMismoSigno / bloquesValidos.length >= 0.5;

  const detalle =
    `DSR ${m.dsr} ${pasaDsr ? ">=" : "<"} umbral ${dsrUmbral}; ` +
    `placebo p=${m.placebo_p_valor} ${pasaPlacebo ? "<=" : ">"} umbral ${placeboUmbral} ` +
    `(N=${m.n_pruebas_usado_dsr ?? "?"} pruebas acumuladas); ` +
    `dirección observada "${m.signo_observado}" ${direccionCorrecta ? "coincide" : "NO coincide"} con la esperada "${direccionEsperada}"; ` +
    `consistencia walk-forward ${bloquesMismoSigno}/${bloquesValidos.length} bloques en la dirección esperada.`;

  let clasificacion;
  if (pasaDsr && pasaPlacebo && direccionCorrecta && mayoriaConsistente) {
    clasificacion = "VALIDATED";
  } else if (!direccionCorrecta || (!pasaDsr && !pasaPlacebo)) {
    clasificacion = "REJECTED";
  } else {
    clasificacion = "MIXED";
  }

  const razon = `${clasificacion}: ${detalle}`;
  await actualizarEstadoHipotesis(hipotesis.id, clasificacion);
  if (resultado?.id) await actualizarClasificacionResultado(resultado.id, { clasificacion, razon });
  return { ok: true, clasificacion, razon };
}
