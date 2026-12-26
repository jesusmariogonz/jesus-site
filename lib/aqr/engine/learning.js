/* ============================================================
   Learning Engine (FASE 4, scaffolding construido en FASE 3) —
   construcción de dataset, y solicitud de entrenamiento vía la misma
   Compute Provider Interface que usa EXPERIMENT.
   ------------------------------------------------------------
   Esto es arquitectura real, no un plan en un documento: el código
   corre hoy mismo y hace exactamente lo que dice — simplemente no
   produce ningún modelo todavía porque exige evidencia REAL (proveedor
   != 'mock') y, sin Modal configurado, esa evidencia es cero. En
   cuanto EXPERIMENT empiece a correr en Modal, este mismo código
   empieza a construir datasets reales sin que haya que reescribirlo.

   Nunca entrena con menos del mínimo de observaciones reales — mejor no
   entrenar que entrenar con ruido y llamarlo "modelo".
   ============================================================ */

import { neon } from "@neondatabase/serverless";
import { ensureAqrSchema, contarExperimentosReales } from "@/lib/aqr/db";
import { getComputeProvider } from "@/lib/aqr/compute";

export const MINIMO_EXPERIMENTOS_REALES = 20;

const NOMBRES_POSIBLES = ["DATABASE_URL", "STORAGE_URL", "STORAGE_DATABASE_URL", "STORAGE_POSTGRES_URL", "POSTGRES_URL"];
function sql() {
  const url = NOMBRES_POSIBLES.map((n) => process.env[n]).find(Boolean);
  if (!url) throw new Error("Falta la variable de conexión a Postgres.");
  return neon(url);
}

/** Construye filas de entrenamiento a partir de experimentos REALES
 *  (proveedor != 'mock') ya resueltos. Cada fila: features derivadas de
 *  la configuración del experimento + las métricas que de verdad se
 *  midieron. Vacío mientras no exista evidencia real — eso es correcto,
 *  no un bug. */
export async function construirDatasetEntrenamiento() {
  await ensureAqrSchema();
  const db = sql();
  const filas = await db`
    SELECT e.id AS experiment_id, e.config, b.metricas, b.veredicto, b.proveedor, b.created_at
    FROM aqr.experiments e
    JOIN aqr.backtest_results b ON b.experiment_id = e.id
    WHERE b.proveedor != 'mock'
    ORDER BY b.created_at ASC
  `;
  return {
    filas,
    n: filas.length,
    mensaje: filas.length === 0
      ? "0 experimentos reales disponibles (los resultados simulados se excluyen a propósito). Esperando a que EXPERIMENT corra en un proveedor real."
      : `${filas.length} experimentos reales disponibles.`,
  };
}

/** Solicita un entrenamiento vía la Compute Provider Interface — SOLO si
 *  hay evidencia real suficiente. Nunca produce un model_version a
 *  partir de datos simulados o insuficientes. */
export async function solicitarEntrenamiento() {
  const dataset = await construirDatasetEntrenamiento();
  if (dataset.n < MINIMO_EXPERIMENTOS_REALES) {
    return {
      ok: false,
      pendiente: true,
      razon: `Se requieren al menos ${MINIMO_EXPERIMENTOS_REALES} experimentos reales para entrenar (hay ${dataset.n}). ` +
        `${dataset.mensaje}`,
    };
  }

  const provider = getComputeProvider();
  const envio = await provider.submitJob({ tipo: "training", payload: { nFilas: dataset.n } });
  const estado = await provider.getJobStatus(envio.jobId);
  return {
    ok: true,
    simulado: provider.nombre === "mock",
    proveedor: provider.nombre,
    resultado: estado.resultado,
    advertencia: provider.advertencia,
  };
}

/** Para la UI de Model Intelligence: cuánto falta para poder entrenar. */
export async function progresoHaciaEntrenamiento() {
  const nReales = await contarExperimentosReales();
  return {
    nReales,
    minimo: MINIMO_EXPERIMENTOS_REALES,
    listo: nReales >= MINIMO_EXPERIMENTOS_REALES,
  };
}
