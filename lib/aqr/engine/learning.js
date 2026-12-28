/* ============================================================
   Learning Engine (FASE 4) — construcción de dataset, featurización,
   etiquetado y entrenamiento real vía la misma Compute Provider
   Interface que usa EXPERIMENT.
   ------------------------------------------------------------
   Pasar MINIMO_EXPERIMENTOS_REALES (el conteo bruto de backtests en un
   proveedor real) es condición necesaria, no suficiente: también se
   exige evidencia "informativa" (se descartan fallas técnicas, que no
   son evidencia sobre la hipótesis, solo sobre un bug) y balanceada
   (ambas clases con un mínimo de ejemplos) antes de ajustar nada. Con
   pocas decenas de experimentos, cualquier modelo complejo sobreajusta
   de inmediato — por eso el lado de Modal (training.py) usa un
   LightGBM deliberadamente poco expresivo (pocos árboles, muy poca
   profundidad) y nunca promueve un CANDIDATO que no supere, fuera de
   muestra, la línea base trivial de predecir siempre la clase
   mayoritaria.

   Nunca entrena con menos del mínimo de observaciones reales — mejor no
   entrenar que entrenar con ruido y llamarlo "modelo".
   ============================================================ */

import { neon } from "@neondatabase/serverless";
import {
  ensureAqrSchema,
  contarExperimentosReales,
  crearDataset,
  crearTrainingRun,
  cerrarTrainingRun,
  crearModelVersion,
  obtenerModelVersionMasReciente,
  obtenerUltimoDataset,
} from "@/lib/aqr/db";
import { getComputeProvider } from "@/lib/aqr/compute";
import { PERFILES } from "@/lib/aqr/engine/policyEngine";

export const MINIMO_EXPERIMENTOS_REALES = 20;
// Tras excluir fallas técnicas (que no dicen nada sobre la hipótesis,
// solo sobre un bug de código), y exigiendo un mínimo de cada clase —
// de lo contrario un modelo "perfecto" solo estaría memorizando la
// clase mayoritaria.
export const MINIMO_FILAS_INFORMATIVAS = 15;
export const MINIMO_POR_CLASE = 4;

const NOMBRES_POSIBLES = ["DATABASE_URL", "STORAGE_URL", "STORAGE_DATABASE_URL", "STORAGE_POSTGRES_URL", "POSTGRES_URL"];
function sql() {
  const url = NOMBRES_POSIBLES.map((n) => process.env[n]).find(Boolean);
  if (!url) throw new Error("Falta la variable de conexión a Postgres.");
  return neon(url);
}

/** Traduce una fila cruda (config del experimento + métricas medidas) a
 *  features + etiqueta. Devuelve null si la fila es una falla técnica
 *  (sin métricas numéricas) — eso no es evidencia, es un bug. La
 *  etiqueta reusa el umbral DISCOVERY del Policy Engine (el más
 *  permisivo) para no inventar un criterio de éxito nuevo aquí. */
function featurizar(fila) {
  const m = fila.metricas;
  if (!m || typeof m.dsr !== "number") return null;

  const config = fila.config || {};
  const universo = Array.isArray(config.universo) ? config.universo : [];
  const parametros = config.parametros && typeof config.parametros === "object" ? config.parametros : {};
  const seriesMacro = Array.isArray(config.series_macro) ? config.series_macro : [];
  const perfil = PERFILES.DISCOVERY;

  const direccionOk = !m.direccion_esperada || !m.signo_observado || m.signo_observado === m.direccion_esperada;
  const label = (
    (m.dsr ?? 0) >= perfil.dsr_umbral &&
    (m.placebo_p_valor ?? 1) <= perfil.placebo_p_valor_umbral &&
    direccionOk
  ) ? 1 : 0;

  return {
    experimentId: fila.experiment_id,
    createdAt: fila.created_at,
    label,
    features: {
      n_universo: universo.length,
      frecuencia: typeof config.frecuencia === "string" ? config.frecuencia : "desconocida",
      tiene_macro: seriesMacro.length > 0 ? 1 : 0,
      n_series_macro: seriesMacro.length,
      comparacion_requerida: config?.comparacion?.requerida ? 1 : 0,
      n_parametros: Object.keys(parametros).length,
      walkforward_bloques_n: Array.isArray(m.walkforward_bloques) ? m.walkforward_bloques.length : 0,
      costo_transaccion_pct: typeof config.costo_transaccion_pct === "number" ? config.costo_transaccion_pct : null,
      slippage_pct: typeof config.slippage_pct === "number" ? config.slippage_pct : null,
      n_trades: typeof m.n_trades === "number" ? m.n_trades : null,
      vol_anualizada: typeof m.vol_anualizada === "number" ? m.vol_anualizada : null,
    },
  };
}

/** Construye filas de entrenamiento a partir de experimentos REALES
 *  (proveedor != 'mock') ya resueltos: el JOIN crudo, más la
 *  featurización/etiquetado filtrando fallas técnicas. */
export async function construirDatasetEntrenamiento() {
  await ensureAqrSchema();
  const db = sql();
  const filasCrudas = await db`
    SELECT e.id AS experiment_id, e.config, b.metricas, b.veredicto, b.proveedor, b.created_at
    FROM aqr.experiments e
    JOIN aqr.backtest_results b ON b.experiment_id = e.id
    WHERE b.proveedor != 'mock'
    ORDER BY b.created_at ASC
  `;
  const filas = filasCrudas.map(featurizar).filter(Boolean);
  const nPositivos = filas.filter((f) => f.label === 1).length;
  const nNegativos = filas.length - nPositivos;

  return {
    n: filasCrudas.length,
    filas,
    nInformativas: filas.length,
    nPositivos,
    nNegativos,
    mensaje: filasCrudas.length === 0
      ? "0 experimentos reales disponibles (los resultados simulados se excluyen a propósito). Esperando a que EXPERIMENT corra en un proveedor real."
      : `${filasCrudas.length} experimentos reales acumulados, ${filas.length} informativos (excluye fallas técnicas): ${nPositivos} positivos / ${nNegativos} negativos.`,
  };
}

/** Solicita un entrenamiento vía la Compute Provider Interface — SOLO si
 *  hay evidencia real, informativa y balanceada suficiente. Persiste el
 *  dataset y la corrida siempre (éxito o no); solo crea un
 *  model_version (CANDIDATO, nunca ACTIVO) si el ajuste de hecho supera
 *  la línea base trivial fuera de muestra. */
export async function solicitarEntrenamiento() {
  const dataset = await construirDatasetEntrenamiento();

  if (dataset.n < MINIMO_EXPERIMENTOS_REALES) {
    return {
      ok: false,
      pendiente: true,
      razon: `Se requieren al menos ${MINIMO_EXPERIMENTOS_REALES} experimentos reales para entrenar (hay ${dataset.n}). ${dataset.mensaje}`,
    };
  }

  if (
    dataset.nInformativas < MINIMO_FILAS_INFORMATIVAS ||
    dataset.nPositivos < MINIMO_POR_CLASE ||
    dataset.nNegativos < MINIMO_POR_CLASE
  ) {
    return {
      ok: false,
      pendiente: true,
      razon: `Se pasó el mínimo bruto de ${MINIMO_EXPERIMENTOS_REALES}, pero la evidencia útil sigue siendo insuficiente: ` +
        `${dataset.nInformativas} filas informativas (mínimo ${MINIMO_FILAS_INFORMATIVAS}), ${dataset.nPositivos} positivas y ` +
        `${dataset.nNegativos} negativas (mínimo ${MINIMO_POR_CLASE} de cada clase). Mejor no entrenar que ajustar algo con una clase ` +
        `casi vacía y llamarlo "modelo".`,
    };
  }

  // Entrenar es gratis (LightGBM sobre unas pocas decenas de filas),
  // pero correrlo sobre EXACTAMENTE los mismos datos que la última vez
  // no agrega nada -- solo ensucia aqr.datasets/training_runs con
  // corridas idénticas. El cron semanal (ver .github/workflows/
  // aqr-entrenar.yml) depende de este chequeo para poder llamarse de
  // más sin costo: si DISCOVER no produjo evidencia informativa nueva
  // desde la última corrida, se reporta y no se escribe nada.
  const ultimoDataset = await obtenerUltimoDataset();
  if (ultimoDataset && ultimoDataset.n_filas === dataset.nInformativas) {
    return {
      ok: false,
      pendiente: true,
      razon: `Sin evidencia informativa nueva desde la última corrida (${dataset.nInformativas} filas, igual que el dataset #${ultimoDataset.id} del ${new Date(ultimoDataset.created_at).toISOString().slice(0, 10)}) -- no se reentrena sobre los mismos datos.`,
    };
  }

  const provider = getComputeProvider();
  const datasetRow = await crearDataset({
    nombre: `dataset-${new Date().toISOString().slice(0, 10)}-${dataset.nInformativas}filas`,
    descripcion: `${dataset.nInformativas} experimentos reales informativos (${dataset.nPositivos} positivos / ${dataset.nNegativos} negativos). Etiqueta: umbral DISCOVERY del Policy Engine v${await import("@/lib/aqr/engine/policyEngine").then((m) => m.POLICY_VERSION)}.`,
    nFilas: dataset.nInformativas,
    ventanaInicio: dataset.filas[0]?.createdAt ? new Date(dataset.filas[0].createdAt).toISOString().slice(0, 10) : null,
    ventanaFin: dataset.filas.at(-1)?.createdAt ? new Date(dataset.filas.at(-1).createdAt).toISOString().slice(0, 10) : null,
  });

  const trainingRun = await crearTrainingRun({ datasetId: datasetRow.id, proveedor: provider.nombre });
  const inicio = Date.now();
  try {
    const envio = await provider.submitJob({
      tipo: "training",
      payload: { filas: dataset.filas.map(({ features, label }) => ({ features, label })) },
    });
    let estado = await provider.getJobStatus(envio.jobId);
    const limiteSondeoMs = 120_000;
    while (estado.estado === "CORRIENDO" && Date.now() - inicio < limiteSondeoMs) {
      await new Promise((r) => setTimeout(r, 3000));
      estado = await provider.getJobStatus(envio.jobId);
    }
    const duracionMs = Date.now() - inicio;
    const costoJob = estado.costoUsd || 0;

    if (estado.estado !== "COMPLETADO") {
      const error = estado.error || "El job de entrenamiento siguió corriendo más allá del tiempo de sondeo de este request.";
      await cerrarTrainingRun(trainingRun.id, { estado: "ERROR", duracionMs, costoUsd: costoJob, error });
      return { ok: false, error, trainingRunId: trainingRun.id, datasetId: datasetRow.id };
    }

    const resultado = estado.resultado || {};
    if (resultado.error) {
      await cerrarTrainingRun(trainingRun.id, { estado: "ERROR", duracionMs, costoUsd: costoJob, error: resultado.error });
      return { ok: true, promovido: false, resultado, trainingRunId: trainingRun.id, datasetId: datasetRow.id };
    }

    let modelVersion = null;
    if (resultado.supera_baseline) {
      const padre = await obtenerModelVersionMasReciente();
      modelVersion = await crearModelVersion({
        parentVersionId: padre?.id ?? null,
        nombre: `lightgbm-${new Date().toISOString().slice(0, 10)}`,
        arquitectura: resultado.arquitectura || "lightgbm",
        datasetId: datasetRow.id,
        hiperparametros: resultado.hiperparametros || {},
        metricasOos: resultado.metricas_val || {},
        estado: "CANDIDATO",
        proveedor: provider.nombre,
      });
    }

    await cerrarTrainingRun(trainingRun.id, {
      estado: "COMPLETADO",
      modelVersionId: modelVersion?.id ?? null,
      duracionMs,
      costoUsd: costoJob,
      error: null,
    });

    return {
      ok: true,
      promovido: !!modelVersion,
      modelVersionId: modelVersion?.id ?? null,
      resultado,
      trainingRunId: trainingRun.id,
      datasetId: datasetRow.id,
    };
  } catch (err) {
    await cerrarTrainingRun(trainingRun.id, { estado: "ERROR", error: err.message || String(err) });
    throw err;
  }
}

/** Para la UI de Model Intelligence: cuánto falta para poder entrenar
 *  (solo el gate bruto — el gate fino de balance/informatividad se
 *  evalúa en solicitarEntrenamiento, que es el que de verdad decide). */
export async function progresoHaciaEntrenamiento() {
  const nReales = await contarExperimentosReales();
  return {
    nReales,
    minimo: MINIMO_EXPERIMENTOS_REALES,
    listo: nReales >= MINIMO_EXPERIMENTOS_REALES,
  };
}
