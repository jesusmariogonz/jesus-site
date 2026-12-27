/* ============================================================
   PAPER TRADING — Fase 4 del roadmap de aplicación real a mercados.
   ------------------------------------------------------------
   Modo semi-autónomo, por decisión explícita del usuario (2026-12-27):
   AQR calcula la posición objetivo de HOY de una hipótesis ya
   DEPLOYMENT (todo código, determinista, nunca toca ningún bróker) y
   genera propuestas de operación -- pero la ejecución real en eToro
   (prepare-trade / place-trade) la hace un humano, en el chat, con
   aprobación explícita de cada operación. Nunca la cuenta real de
   eToro, solo la demo (decisión explícita, misma fecha).

   AQR comparte la cuenta demo con otros pilotos (ej. mean-reversion
   manual) -- por eso nunca interpreta el estado completo de la cuenta
   como "suyo": `listPosicionesAbiertas` solo mira el libro propio de
   AQR (aqr.paper_positions, estado EJECUTADA), nunca el portafolio
   entero de eToro. Esto es lo único que garantiza que AQR no proponga
   cerrar o pisar una posición que pertenece a otro piloto.
   ============================================================ */

import { getComputeProvider } from "@/lib/aqr/compute";
import {
  obtenerUltimaEvaluacionPolicyDeExperimento, crearPaperDeployment, obtenerPaperDeploymentPorId,
  registrarSnapshotPesos, listPosicionesAbiertas, crearPropuestaPosicion,
  crearJobComputo, cerrarJobComputo,
} from "@/lib/aqr/db";

function hoyIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Solo se puede activar paper trading sobre un experimento que ya
 *  pasó (PASS) el perfil DEPLOYMENT -- el más estricto del laboratorio,
 *  con reproducciones out-of-sample independientes (Fase 2 y 3). Nunca
 *  se salta este chequeo, ni siquiera desde el admin. */
export async function activarPaperTrading({ experimento, capitalAsignadoUsd }) {
  if (!experimento?.codigo_senal) {
    return { ok: false, error: "El experimento no tiene codigo_senal aceptado." };
  }
  const evaluacion = await obtenerUltimaEvaluacionPolicyDeExperimento(experimento.id, "DEPLOYMENT");
  if (!evaluacion || evaluacion.estado !== "PASS") {
    return {
      ok: false,
      error: `Este experimento no tiene una evaluación PASS contra el perfil DEPLOYMENT (estado actual: ${evaluacion?.estado ?? "ninguna evaluación DEPLOYMENT registrada"}). ` +
        "Paper trading exige el filtro más estricto del laboratorio -- ver lib/aqr/engine/policyEngine.js.",
    };
  }
  if (!capitalAsignadoUsd || capitalAsignadoUsd <= 0) {
    return { ok: false, error: "capitalAsignadoUsd debe ser un número positivo." };
  }
  const deployment = await crearPaperDeployment({
    experimentId: experimento.id, hypothesisId: experimento.hypothesis_id, capitalAsignadoUsd,
  });
  return { ok: true, deployment };
}

/** Le pide a Modal (mismo proveedor que EXPERIMENT) el peso objetivo de
 *  HOY con la señal ya congelada -- ver backtest.py, solo_pesos_actuales.
 *  No corre ningún backtest ni mide nada, solo evalúa la señal con datos
 *  reales hasta el cierre más reciente. */
export async function calcularPesosActuales({ deployment, experimento }) {
  const payload = {
    ...experimento.config,
    codigo_senal: experimento.codigo_senal,
    codigo_comparacion: null,
    periodo_fin: hoyIso(),
    solo_pesos_actuales: true,
  };

  const provider = getComputeProvider();
  const job = await crearJobComputo({ sessionId: null, tipo: "paper_pesos_actuales", proveedor: provider.nombre });
  const inicio = Date.now();
  try {
    const envio = await provider.submitJob({ tipo: "backtest", payload });
    let estado = await provider.getJobStatus(envio.jobId);
    const limiteSondeoMs = 120_000;
    while (estado.estado === "CORRIENDO" && Date.now() - inicio < limiteSondeoMs) {
      await new Promise((r) => setTimeout(r, 3000));
      estado = await provider.getJobStatus(envio.jobId);
    }
    const duracionMs = Date.now() - inicio;
    const costoUsd = estado.costoUsd || 0;
    await cerrarJobComputo(job.id, { estado: estado.estado, duracionMs, costoUsd, error: estado.error });

    if (estado.estado !== "COMPLETADO" || !estado.resultado?.pesos_actuales) {
      return { ok: false, error: estado.error || estado.resultado?.nota || "El job no produjo pesos.", costoUsd };
    }

    const snapshot = await registrarSnapshotPesos({
      deploymentId: deployment.id,
      fechaPesos: estado.resultado.fecha_pesos,
      pesos: estado.resultado.pesos_actuales,
    });
    return { ok: true, snapshot, costoUsd };
  } catch (err) {
    await cerrarJobComputo(job.id, { estado: "ERROR", duracionMs: Date.now() - inicio, costoUsd: 0, error: err.message || String(err) });
    return { ok: false, error: `Excepción al enviar/sondear el job -- ${err.message || String(err)}.` };
  }
}

/** Puro cálculo, sin tocar ningún bróker: compara el peso objetivo del
 *  snapshot contra lo que el libro propio de AQR (nunca el portafolio
 *  entero de eToro) dice que ya está abierto, y propone qué operar para
 *  cerrar la diferencia. Umbral mínimo para no proponer micro-ajustes
 *  de ruido (el mismo principio que la "banda de rebalanceo" que varias
 *  hipótesis ya usan en su propia config). */
export async function generarPropuestas({ deployment, snapshot, umbralMinimoUsd = 50 }) {
  const abiertas = await listPosicionesAbiertas(deployment.id);
  const montoActualPorSymbol = new Map();
  for (const p of abiertas) {
    const signo = p.direccion === "sellShort" ? -1 : 1;
    montoActualPorSymbol.set(p.symbol, (montoActualPorSymbol.get(p.symbol) || 0) + signo * Number(p.monto_usd || 0));
  }

  const capital = Number(deployment.capital_asignado_usd);
  const simbolos = new Set([...Object.keys(snapshot.pesos), ...montoActualPorSymbol.keys()]);
  const propuestas = [];

  for (const symbol of simbolos) {
    const pesoObjetivo = snapshot.pesos[symbol] ?? 0;
    const montoObjetivo = pesoObjetivo * capital;
    const montoActual = montoActualPorSymbol.get(symbol) || 0;
    const diff = montoObjetivo - montoActual;

    if (Math.abs(diff) < umbralMinimoUsd) continue;

    if (montoObjetivo === 0 && montoActual !== 0) {
      // Cerrar del todo -- no es un "buy"/"sellShort" nuevo, es liquidar
      // la posición existente del libro propio de AQR.
      const propuesta = await crearPropuestaPosicion({
        deploymentId: deployment.id, snapshotId: snapshot.id, symbol, direccion: "close",
        montoUsd: Math.abs(montoActual),
        nota: `Cerrar -- peso objetivo pasó a 0 (antes ${montoActual > 0 ? "largo" : "corto"} $${Math.abs(montoActual).toFixed(2)}).`,
      });
      propuestas.push(propuesta);
    } else {
      const direccion = diff > 0 ? "buy" : "sellShort";
      const propuesta = await crearPropuestaPosicion({
        deploymentId: deployment.id, snapshotId: snapshot.id, symbol, direccion,
        montoUsd: Math.abs(diff),
        nota: `Ajuste: objetivo $${montoObjetivo.toFixed(2)} (peso ${(pesoObjetivo * 100).toFixed(1)}%), actual $${montoActual.toFixed(2)}.`,
      });
      propuestas.push(propuesta);
    }
  }

  return { ok: true, propuestas };
}
