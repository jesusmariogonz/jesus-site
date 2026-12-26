/* ============================================================
   DESIGN — convierte una hipótesis PROPOSED en una configuración de
   experimento congelada: universo, periodo, parámetros, costos de
   transacción/slippage, metodología y criterios estadísticos de
   validación. Esto es lo que, una vez exista un proveedor de cómputo
   real, se le manda tal cual a EXPERIMENT — nada se decide después,
   para evitar p-hacking por diseño.
   ============================================================ */

import { elegirModelo } from "@/lib/llm/router";
import { getLlmProvider } from "@/lib/aqr/llm";
import { crearExperimento, actualizarEstadoHipotesis } from "@/lib/aqr/db";
import { SERIES_MACRO_DISPONIBLES, DESCRIPCION_SERIES_MACRO } from "@/lib/aqr/engine/catalogoMacro";

const SYSTEM = `Eres el investigador cuantitativo de AQR. Dada una hipótesis ya formulada, diseña el experimento que
la pondría a prueba — este diseño se congela antes de ver ningún resultado (pre-registro), así que sé específico
y conservador: nada de parámetros vagos que se puedan ajustar después para forzar un resultado positivo.

Además de precio/volumen diario, hay disponible un catálogo FIJO de series macro point-in-time (nunca el valor
final revisado -- el valor tal cual se conocía cada día, para no meter look-ahead bias):
${SERIES_MACRO_DISPONIBLES.map((s) => `  - ${s}: ${DESCRIPCION_SERIES_MACRO[s]}`).join("\n")}
Solo usa estos códigos EXACTOS si la hipótesis de verdad los necesita (ej. un filtro de régimen por volatilidad
implícita, o condicionar la señal al ciclo económico) -- la mayoría de hipótesis de precio/volumen no necesita
ninguno, y forzarlo sin que aporte es el mismo error que un parámetro vago.

El universo por defecto es una CANASTA de 10-30 símbolos líquidos de EE.UU. -- nunca un solo ticker, salvo que la
hipótesis sea literalmente sobre un instrumento específico y nombrado (ej. "el VIX predice su propio nivel futuro",
no "las acciones del S&P 500" descrito de forma genérica). Un solo ticker da muy poco poder estadístico: una señal
real y un ruido indistinguible producen el mismo resultado ambiguo (ni se valida ni se rechaza con confianza), así
que casi siempre hay que elegir una canasta de acciones o ETFs representativos del universo que la hipótesis describe,
nunca uno solo "para simplificar".

Responde ÚNICAMENTE con JSON:
{
  "universo": ["canasta de 10-30 tickers líquidos de EE.UU. (nunca uno solo, salvo instrumento específico nombrado en la hipótesis)"],
  "periodo_inicio": "YYYY-MM-DD",
  "periodo_fin": "YYYY-MM-DD",
  "frecuencia": "ej. 'diaria'",
  "parametros": { "...": "parámetros específicos de la estrategia, ej. ventana de momentum, umbral de RSI" },
  "series_macro": ["lista de códigos EXACTOS del catálogo de arriba que la hipótesis necesita, o [] si no necesita ninguno"],
  "costo_transaccion_pct": 0.1,
  "slippage_pct": 0.05,
  "metodologia": "walk-forward, out-of-sample bloqueado, qué se congela antes de ver resultados",
  "criterios_estadisticos": "explicación en prosa de los umbrales de abajo y por qué, para que quede legible en la bitácora",
  "dsr_umbral": 0.95,
  "placebo_p_valor_umbral": 0.05,
  "direccion_esperada": "positiva o negativa — el signo del efecto que la hipótesis predice",
  "walkforward_bloques": 4
}

"dsr_umbral", "placebo_p_valor_umbral", "direccion_esperada" y "walkforward_bloques" son los umbrales EXACTOS que
VALIDATE usará para clasificar el resultado (VALIDATED/REJECTED/INCONCLUSIVE/MIXED) una vez corra el backtest real
— se fijan aquí, antes de ver ningún número, y nadie los cambia después para forzar un resultado. "direccion_esperada"
debe ser "positiva" o "negativa" exactamente, nunca otro valor.

El periodo debe terminar antes de hoy (datos históricos reales, nunca futuros) y cubrir al menos 3 años para
permitir walk-forward real.`;

/** @param {{sessionId: number, hipotesis: object}} args */
export async function disenarExperimento({ hipotesis }) {
  const perfil = { tipo: "diseno_experimento", complejidad: "alta", razonamiento: true, costoError: "alto" };
  const decision = elegirModelo(perfil);
  const taskId = globalThis.crypto.randomUUID();

  const r = await getLlmProvider().llamar({
    taskId,
    tipoTarea: "diseno_experimento",
    tier: decision.tier,
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Hipótesis ${hipotesis.codigo} — ${hipotesis.nombre}\n` +
        `Descripción: ${hipotesis.descripcion}\n` +
        `Fundamento: ${hipotesis.fundamento || "—"}\n` +
        `Universo sugerido: ${hipotesis.universo || "—"}\n` +
        `Horizonte: ${hipotesis.horizonte || "—"}\n` +
        `Métrica de éxito: ${hipotesis.metrica_exito || "—"}\n` +
        `Riesgos ya identificados: ${hipotesis.riesgos || "—"}`,
    }],
    maxTokens: 14000,
    effort: "low",
    razonRouting: decision.razon,
  });

  if (!r.ok) {
    return { ok: false, error: r.error || `API respondió ${r.status}`, costoUsd: r.costoUsd || 0 };
  }
  if (r.stopReason === "max_tokens") {
    return { ok: false, error: "Respuesta cortada por límite de tokens (maxTokens insuficiente para el razonamiento extendido del modelo).", costoUsd: r.costoUsd };
  }

  const inicio = r.text.indexOf("{");
  const fin = r.text.lastIndexOf("}");
  if (inicio === -1 || fin === -1) {
    return { ok: false, error: "Respuesta del modelo no se pudo interpretar como JSON.", costoUsd: r.costoUsd };
  }

  let config;
  try {
    config = JSON.parse(r.text.slice(inicio, fin + 1));
  } catch {
    return { ok: false, error: "JSON inválido en la respuesta del modelo.", costoUsd: r.costoUsd };
  }

  // Defensa en profundidad, mismo principio que el resto del pipeline
  // (DEVELOP + el AST de backtest.py nunca confían ciegamente en lo que
  // devuelve el LLM): cualquier código que el modelo haya inventado o mal
  // escrito se descarta aquí, antes de que el config llegue a Modal.
  if (Array.isArray(config.series_macro)) {
    config.series_macro = config.series_macro.filter((s) => SERIES_MACRO_DISPONIBLES.includes(s));
  } else {
    config.series_macro = [];
  }

  const experimento = await crearExperimento({ hypothesisId: hipotesis.id, config, datasetHash: null });
  await actualizarEstadoHipotesis(hipotesis.id, "DESIGNED");

  return { ok: true, experimento, costoUsd: r.costoUsd };
}
