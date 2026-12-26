/* ============================================================
   Orquestador de un ciclo DISCOVER → HYPOTHESIZE → DESIGN → EXPERIMENT
   → DECIDE. FASE 3: disparado manualmente (Control Center o
   POST /api/aqr/ciclo) — la activación programada autónoma es FASE 5.

   Respeta control_settings en todo momento: si está pausado, o si el
   presupuesto/límite de experimentos del mes ya se agotó, el ciclo se
   salta sin gastar nada y queda registrado como tal (nunca corre
   "gratis" de todos modos).

   EXPERIMENT corre contra el Compute Provider Interface
   (lib/aqr/compute): hoy siempre resuelve en el proveedor mock
   (SIMULADO) salvo que AQR_COMPUTE_PROVIDER=modal y Modal esté
   configurado — ver docs/aqr/04-compute-provider.md.
   ============================================================ */

import {
  getControlSettings,
  getConsumoMes,
  contarExperimentosDelMes,
  contarHipotesisPorEstado,
  contarPruebasParaDsr,
  listLearningRecords,
  listResearchSourceUrls,
  crearSesion,
  actualizarSesion,
  actualizarEstadoExperimento,
  actualizarEstadoHipotesis,
  registrarAprendizaje,
  crearJobComputo,
  cerrarJobComputo,
  registrarResultado,
} from "@/lib/aqr/db";
import { descubrirFuentes } from "./discover";
import { formularHipotesis } from "./hypothesize";
import { disenarExperimento } from "./design";
import { desarrollarSenal } from "./develop";
import { validarResultado } from "./validate";
import { decidirSiguientePaso } from "./decide";
import { getComputeProvider } from "@/lib/aqr/compute";

/** Corre un ciclo completo. Devuelve un reporte de qué pasó en cada
 *  etapa (incluida la que no corrió, y por qué) — para que el Control
 *  Center y el log muestren exactamente qué fue real, simulado o
 *  pendiente, nunca una pantalla en blanco ni un dato inventado. */
export async function correrCiclo({ disparadoPor = "manual" } = {}) {
  const config = await getControlSettings();
  const etapas = {};

  if (config?.pausado) {
    return { ok: false, saltado: true, razon: "La investigación autónoma está pausada en el Control Center.", etapas };
  }

  const consumoMes = await getConsumoMes();
  if (consumoMes >= (config?.presupuesto_mensual_usd ?? 0)) {
    return {
      ok: false, saltado: true,
      razon: `Presupuesto del mes agotado (consumido $${consumoMes.toFixed(2)} de $${config.presupuesto_mensual_usd}).`,
      etapas,
    };
  }

  const sessionId = await crearSesion(disparadoPor);
  let costoLlmAcumulado = 0;
  let costoComputeAcumulado = 0;

  try {
    // ---------- DISCOVER ----------
    await actualizarSesion(sessionId, { etapa_actual: "DISCOVER" });
    const existentes = await listResearchSourceUrls();
    const discover = await descubrirFuentes({ sessionId, maxResultados: 3, existentes });
    costoLlmAcumulado += discover.costoLlmUsd || 0;
    etapas.discover = { ok: true, real: true, ...discover };

    if (discover.insertadas.length === 0) {
      await registrarAprendizaje({
        sessionId, tipo: "nota",
        contenido: `DISCOVER (dominio ${discover.dominio}) no encontró fuentes nuevas que no estuvieran ya registradas.`,
      });
      etapas.hypothesize = { ok: true, real: false, razon: "No hubo fuente nueva de la cual partir." };
    } else {
      // ---------- HYPOTHESIZE (sobre la primera fuente nueva) ----------
      await actualizarSesion(sessionId, { etapa_actual: "HYPOTHESIZE" });
      const conteoHipotesis = await contarHipotesisPorEstado();
      const totalHipotesis = Object.values(conteoHipotesis).reduce((a, b) => a + b, 0);
      const hyp = await formularHipotesis({
        sessionId, fuente: discover.insertadas[0], siguienteNumero: totalHipotesis + 1,
      });
      costoLlmAcumulado += hyp.costoUsd || 0;
      etapas.hypothesize = { ok: hyp.ok, real: true, viable: hyp.viable, razon: hyp.razon, error: hyp.error, hipotesis: hyp.hipotesis };

      if (hyp.ok && hyp.viable) {
        // ---------- DESIGN ----------
        await actualizarSesion(sessionId, { etapa_actual: "DESIGN" });
        const experimentosDelMes = await contarExperimentosDelMes();
        if (experimentosDelMes >= (config?.limite_experimentos_mes ?? Infinity)) {
          etapas.design = { ok: false, real: false, razon: `Límite de ${config.limite_experimentos_mes} experimentos/mes alcanzado.` };
        } else {
          const design = await disenarExperimento({ hipotesis: hyp.hipotesis });
          costoLlmAcumulado += design.costoUsd || 0;
          etapas.design = { ok: design.ok, real: true, error: design.error, experimento: design.experimento };

          if (design.ok) {
            // ---------- DEVELOP (solo con proveedor real — generar
            // código de señal para un backtest que nunca va a correr en
            // el mock sería gastar presupuesto de LLM para nada) ----------
            const provider = getComputeProvider();
            let payloadExperimento = design.experimento.config;
            let numeroPruebaDsr = 1;
            if (provider.nombre !== "mock") {
              await actualizarSesion(sessionId, { etapa_actual: "DEVELOP" });
              const develop = await desarrollarSenal({ hipotesis: hyp.hipotesis, experimento: design.experimento });
              costoLlmAcumulado += develop.costoUsd || 0;
              etapas.develop = { ok: develop.ok, real: true, error: develop.error, notas: develop.notas };
              if (develop.ok) {
                numeroPruebaDsr = (await contarPruebasParaDsr()) + 1;
                payloadExperimento = { ...design.experimento.config, codigo_senal: develop.codigo, n_pruebas_dsr: numeroPruebaDsr };
                await actualizarEstadoHipotesis(hyp.hipotesis.id, "EXPERIMENTAL");
              }
            }

            // ---------- EXPERIMENT (Compute Provider Interface) ----------
            await actualizarSesion(sessionId, { etapa_actual: "EXPERIMENT" });
            await actualizarEstadoExperimento(design.experimento.id, "CORRIENDO");

            if (provider.nombre !== "mock" && !etapas.develop?.ok) {
              // DEVELOP falló -- no tiene sentido mandar un job sin código
              // de señal real; se registra como ERROR, nunca se corre la
              // plantilla genérica vieja a escondidas.
              await actualizarEstadoExperimento(design.experimento.id, "ERROR");
              await actualizarEstadoHipotesis(hyp.hipotesis.id, "INCONCLUSIVE");
              etapas.experiment = { ok: false, real: true, proveedor: provider.nombre, error: `DEVELOP no produjo código de señal válido: ${etapas.develop?.error}` };
            } else {
              const job = await crearJobComputo({ sessionId, tipo: "backtest", proveedor: provider.nombre });
              const inicioJob = Date.now();
              try {
                const envio = await provider.submitJob({ tipo: "backtest", payload: payloadExperimento });
                // El mock resuelve al instante; un job real (Modal) corre async —
                // se sondea con límite de tiempo en vez de asumir que ya terminó
                // (lo contrario marcaría como ERROR un job que solo sigue corriendo).
                let estado = await provider.getJobStatus(envio.jobId);
                const limiteSondeoMs = 90_000;
                while (estado.estado === "CORRIENDO" && Date.now() - inicioJob < limiteSondeoMs) {
                  await new Promise((r) => setTimeout(r, 3000));
                  estado = await provider.getJobStatus(envio.jobId);
                }
                const duracionMs = Date.now() - inicioJob;
                const costoJob = estado.costoUsd || 0;
                costoComputeAcumulado += costoJob;
                await cerrarJobComputo(job.id, { estado: estado.estado, duracionMs, costoUsd: costoJob, error: estado.error });

                if (estado.estado === "CORRIENDO") {
                  // Se agotó el sondeo pero el job sigue vivo en el proveedor —
                  // no es un error, solo no terminó a tiempo para este ciclo.
                  etapas.experiment = {
                    ok: true, real: provider.nombre !== "mock", simulado: provider.nombre === "mock",
                    proveedor: provider.nombre, pendiente: true,
                    nota: `El job (${envio.jobId}) seguía corriendo tras ${Math.round(limiteSondeoMs / 1000)}s de sondeo — no se forzó un resultado.`,
                  };
                } else {
                  const resultado = await registrarResultado({
                    experimentId: design.experimento.id,
                    metricas: estado.resultado?.metricas ?? null,
                    veredicto: estado.resultado?.nota || (provider.nombre === "mock" ? "SIMULADO — ver nota" : null),
                    proveedor: provider.nombre,
                  });
                  await actualizarEstadoExperimento(design.experimento.id, estado.estado === "COMPLETADO" ? "COMPLETADO" : "ERROR");
                  etapas.experiment = {
                    ok: true, real: provider.nombre !== "mock", simulado: provider.nombre === "mock",
                    proveedor: provider.nombre, advertencia: provider.advertencia, resultado,
                  };

                  // ---------- VALIDATE (determinista, solo sobre
                  // resultados reales -- nunca sobre el mock) ----------
                  if (provider.nombre !== "mock") {
                    await actualizarSesion(sessionId, { etapa_actual: "VALIDATE" });
                    if (estado.estado === "COMPLETADO") {
                      const validacion = await validarResultado({ hipotesis: hyp.hipotesis, experimento: design.experimento, resultado });
                      etapas.validate = { ok: true, real: true, ...validacion };
                    } else {
                      await actualizarEstadoHipotesis(hyp.hipotesis.id, "INCONCLUSIVE");
                      etapas.validate = { ok: true, real: true, clasificacion: "INCONCLUSIVE", razon: "El job de cómputo terminó en ERROR -- sin resultado que clasificar." };
                    }
                  }
                }
              } catch (err) {
                await cerrarJobComputo(job.id, { estado: "ERROR", error: err.message || String(err) });
                await actualizarEstadoExperimento(design.experimento.id, "ERROR");
                if (provider.nombre !== "mock") await actualizarEstadoHipotesis(hyp.hipotesis.id, "INCONCLUSIVE");
                etapas.experiment = { ok: false, error: err.message || String(err) };
              }
            }
          }
        }
      } else if (hyp.ok && !hyp.viable) {
        await registrarAprendizaje({
          sessionId, tipo: "nota",
          contenido: `Fuente "${discover.insertadas[0].titulo}" no derivó en hipótesis testeable: ${hyp.razon}`,
        });
      }
    }

    // ---------- DECIDE ----------
    await actualizarSesion(sessionId, { etapa_actual: "DECIDE" });
    const resumenEstado = {
      hipotesis_por_estado: await contarHipotesisPorEstado(),
      consumo_mes_usd: consumoMes + costoLlmAcumulado + costoComputeAcumulado,
      presupuesto_mensual_usd: config?.presupuesto_mensual_usd,
      ultimos_aprendizajes: (await listLearningRecords(5)).map((l) => l.contenido),
    };
    const dec = await decidirSiguientePaso({ sessionId, resumenEstado });
    costoLlmAcumulado += dec.costoUsd || 0;
    etapas.decide = { ok: dec.ok, real: true, error: dec.error, decision: dec.decision };

    await actualizarSesion(sessionId, {
      estado: "COMPLETADO",
      etapa_actual: "COMPLETADO",
      incrementoCostoLlm: costoLlmAcumulado,
      incrementoCostoCompute: costoComputeAcumulado,
      finished_at: new Date().toISOString(),
    });

    return { ok: true, sessionId, etapas };
  } catch (err) {
    await actualizarSesion(sessionId, {
      estado: "ERROR", notas: err.message || String(err),
      incrementoCostoLlm: costoLlmAcumulado, incrementoCostoCompute: costoComputeAcumulado,
      finished_at: new Date().toISOString(),
    });
    return { ok: false, sessionId, error: err.message || String(err), etapas };
  }
}
