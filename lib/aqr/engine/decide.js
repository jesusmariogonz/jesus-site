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
import { registrarDecision } from "@/lib/aqr/db";

const SYSTEM = `Eres el investigador cuantitativo de AQR, en la etapa DECIDE de su ciclo de investigación.
Con el estado actual del laboratorio (cuántas hipótesis hay en cada estado, aprendizajes recientes), decide la
dirección de investigación del siguiente ciclo. Considera: potencial estadístico de la línea, evidencia ya
acumulada a favor o en contra, costo computacional (preferir CPU sobre lo que requeriría GPU o datos costosos),
novedad (evitar repetir una línea ya rechazada sin una razón nueva), diversificación frente a lo ya investigado, y
riesgo de sobreajuste si se insiste en la misma familia de hipótesis.

Responde ÚNICAMENTE con JSON:
{
  "siguiente_paso": "una frase accionable (ej. 'Explorar anomalías de volumen en small-caps' o 'Pausar return-predictability, saturado de rechazos; priorizar market-regimes')",
  "razon": "2-4 frases citando los criterios de arriba con los números reales que se te dieron, no genéricas"
}`;

/** @param {{sessionId: number, resumenEstado: object}} args */
export async function decidirSiguientePaso({ sessionId, resumenEstado }) {
  const perfil = { tipo: "investigacion_multipaso", complejidad: "alta", razonamiento: true, costoError: "medio" };
  const decision = elegirModelo(perfil);
  const taskId = globalThis.crypto.randomUUID();

  const r = await getLlmProvider().llamar({
    taskId,
    tipoTarea: "investigacion_multipaso",
    tier: decision.tier,
    system: SYSTEM,
    messages: [{ role: "user", content: `Estado actual del laboratorio:\n${JSON.stringify(resumenEstado, null, 2)}` }],
    maxTokens: 6000,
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

  let parsed;
  try {
    parsed = JSON.parse(r.text.slice(inicio, fin + 1));
  } catch {
    return { ok: false, error: "JSON inválido en la respuesta del modelo.", costoUsd: r.costoUsd };
  }

  const dec = await registrarDecision({ sessionId, siguientePaso: parsed.siguiente_paso, razon: parsed.razon });
  return { ok: true, decision: dec, costoUsd: r.costoUsd };
}
