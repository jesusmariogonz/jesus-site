/* ============================================================
   DECIDE — qué investigar después y por qué. Cierra el ciclo
   DISCOVER→DECIDE: con el estado actual del conocimiento acumulado
   (conteos por estado, aprendizajes recientes), Claude razona la
   siguiente dirección considerando potencial estadístico, evidencia
   acumulada, costo computacional, novedad, diversificación frente a lo
   ya investigado y riesgo de sobreajuste — los mismos criterios que
   pide el encargo original.
   ============================================================ */

import { elegirModelo } from "@/lib/llm/router";
import { getLlmProvider } from "@/lib/aqr/llm";
import { registrarDecision, obtenerResumenHipotesisPasadas } from "@/lib/aqr/db";
import { DOMINIOS } from "@/lib/aqr/engine/discover";

const SYSTEM = `Eres el investigador cuantitativo de AQR, en la etapa DECIDE de su ciclo de investigación.
Con el estado actual del laboratorio (cuántas hipótesis hay en cada estado, aprendizajes recientes), decide la
dirección de investigación del siguiente ciclo. Considera: potencial estadístico de la línea, evidencia ya
acumulada a favor o en contra, costo computacional (preferir CPU sobre lo que requeriría GPU o datos costosos),
novedad (evitar repetir una línea ya rechazada sin una razón nueva), diversificación frente a lo ya investigado, y
riesgo de sobreajuste si se insiste en la misma familia de hipótesis.

Recibes también TODAS las hipótesis ya probadas con su resultado. Antes de recomendar una línea, búscala ahí: no la
llames nueva si ya se probó (con ese nombre u otro muy parecido), y si aun así la recomiendas, cita los códigos y di
qué sería distinto de verdad.

El siguiente ciclo busca fuentes en UN dominio de esta lista (usa el id exacto del que corresponda a tu recomendación):
${DOMINIOS.map((d) => `- ${d.id}: ${d.openAlexQuery}`).join("\n")}

Responde ÚNICAMENTE con JSON:
{
  "dominio": "id exacto de la lista, o null si ninguno corresponde",
  "siguiente_paso": "una frase accionable (ej. 'Explorar anomalías de volumen en small-caps' o 'Pausar return-predictability, saturado de rechazos; priorizar market-regimes')",
  "razon": "2-4 frases citando los criterios de arriba con los números reales que se te dieron, no genéricas"
}`;

function historialTexto(historial) {
  return historial
    .map((h) => `${h.codigo} ${h.clasificacion}: ${h.nombre} [${(h.universo || "N/D").slice(0, 60)}]`)
    .join("\n") || "(ninguna todavía)";
}

async function intentarDecision({ resumenEstado, historial, tier, razonRouting }) {
  const taskId = globalThis.crypto.randomUUID();
  const r = await getLlmProvider().llamar({
    taskId,
    tipoTarea: "investigacion_multipaso",
    tier,
    system: SYSTEM,
    messages: [{ role: "user", content: `Estado actual del laboratorio:\n${JSON.stringify(resumenEstado, null, 2)}\n\nHipótesis ya probadas:\n${historialTexto(historial)}` }],
    // Con todo el historial, el razonamiento ya no cabe en 6000 (sesión 262).
    maxTokens: 16000,
    effort: "low",
    razonRouting,
  });

  if (!r.ok) return { ok: false, error: r.error || `API respondió ${r.status}`, costoUsd: r.costoUsd || 0 };
  if (r.stopReason === "max_tokens") {
    return { ok: false, error: "Respuesta cortada por límite de tokens (maxTokens insuficiente para el razonamiento extendido del modelo).", costoUsd: r.costoUsd };
  }

  const inicio = r.text.indexOf("{");
  const fin = r.text.lastIndexOf("}");
  if (inicio === -1 || fin === -1) {
    return { ok: false, error: "Respuesta del modelo no se pudo interpretar como JSON.", costoUsd: r.costoUsd };
  }

  try {
    const parsed = JSON.parse(r.text.slice(inicio, fin + 1));
    return { ok: true, parsed, costoUsd: r.costoUsd };
  } catch {
    return { ok: false, error: "JSON inválido en la respuesta del modelo.", costoUsd: r.costoUsd };
  }
}

/** @param {{sessionId: number, resumenEstado: object}} args */
export async function decidirSiguientePaso({ sessionId, resumenEstado }) {
  const perfil = { tipo: "investigacion_multipaso", complejidad: "alta", razonamiento: true, costoError: "medio" };
  const decision = elegirModelo(perfil);

  // DeepSeek en modo "thinking" a veces deja la respuesta final vacía o sin
  // JSON interpretable -- un glitch transitorio del modelo, no un problema
  // de la lógica de DECIDE (el mismo estado y prompt, reintentado, suele
  // salir bien). No hay nada que perder reintentando una vez antes de
  // rendirse: a diferencia de DEVELOP/EXPERIMENT, DECIDE no cambia ningún
  // estado de hipótesis si falla, solo se queda sin recomendación.
  const historial = await obtenerResumenHipotesisPasadas(1000);
  let costoAcumulado = 0;
  let intento = await intentarDecision({ resumenEstado, historial, tier: decision.tier, razonRouting: decision.razon });
  costoAcumulado += intento.costoUsd || 0;

  if (!intento.ok && (intento.error === "Respuesta del modelo no se pudo interpretar como JSON." || intento.error === "JSON inválido en la respuesta del modelo.")) {
    intento = await intentarDecision({ resumenEstado, historial, tier: decision.tier, razonRouting: `${decision.razon} (reintento tras respuesta no interpretable)` });
    costoAcumulado += intento.costoUsd || 0;
  }

  if (!intento.ok) {
    return { ok: false, error: intento.error, costoUsd: costoAcumulado };
  }

  // Un id inventado se descarta: DISCOVER cae a su selección de siempre.
  const dominio = DOMINIOS.some((d) => d.id === intento.parsed.dominio) ? intento.parsed.dominio : null;
  const dec = await registrarDecision({ sessionId, siguientePaso: intento.parsed.siguiente_paso, razon: intento.parsed.razon, dominio });
  return { ok: true, decision: dec, costoUsd: costoAcumulado };
}
