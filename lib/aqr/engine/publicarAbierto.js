/* ============================================================
   FASE 5 — Repositorio abierto (aqr-open-research).
   ------------------------------------------------------------
   AQR no genera un solo "modelo de trading": genera estrategias
   individuales (código de señal) que pasan o no pasan el Policy
   Engine. Este módulo publica cada hipótesis con veredicto real
   (REJECTED/MIXED/VALIDATED) tal cual -- ganadoras y perdedoras por
   igual, con su código fuente completo y sus métricas reales -- en
   un repositorio de código abierto. No decide él mismo si publicar:
   eso lo filtra listHipotesisSinPublicar() en lib/aqr/db.js (solo
   hipótesis con al menos un backtest_result con clasificación no
   nula -- un fallo técnico nunca llegó a ser evidencia, no se publica
   como si lo fuera).

   El "hallazgo sintetizado" es la única parte generada por LLM aquí,
   y está deliberadamente acotada: una explicación en prosa de los
   números reales que ya existen, nunca una cifra nueva ni una
   conclusión que esos números no sostengan.
   ============================================================ */

import { elegirModelo } from "@/lib/llm/router";
import { getLlmProvider } from "@/lib/aqr/llm";

const SYSTEM_HALLAZGO = `Eres el investigador cuantitativo de AQR, escribiendo la explicación pública de una hipótesis ya resuelta para un repositorio de código abierto.

Se te da la hipótesis, su configuración de diseño y sus métricas REALES de backtest. Tu única tarea es explicar, en 3-6 frases, en español, qué se probó y por qué el resultado fue el que fue -- citando los números que se te dieron, nunca inventando uno nuevo ni redondeando de forma que cambie la conclusión.

Reglas estrictas:
- Si el veredicto es REJECTED, dilo sin suavizarlo -- el valor de publicar una hipótesis rechazada es mostrar qué no funciona y por qué, no maquillarla.
- Nunca afirmes que algo "funciona" o "es prometedor" si la clasificación real fue REJECTED o si el Sharpe/DSR no lo sostienen.
- Nunca inventes una explicación causal que los datos no prueben (p.ej. "falló porque el mercado estaba en régimen X" si eso no se midió).
- Si hay confirmaciones out-of-sample, menciona cuántas y si sostuvieron o no el resultado original.

Responde ÚNICAMENTE con JSON: {"hallazgo": "..."}`;

export async function sintetizarHallazgo({ hipotesis, config, metricas, veredicto, clasificacion, clasificacionRazon, confirmacionesOos }) {
  const decision = elegirModelo({ tipo: "redaccion_analitica", complejidad: "media" });
  const taskId = globalThis.crypto.randomUUID();
  const contexto = {
    hipotesis: { codigo: hipotesis.codigo, nombre: hipotesis.nombre, descripcion: hipotesis.descripcion, fundamento: hipotesis.fundamento },
    config,
    metricas,
    veredicto,
    clasificacion,
    clasificacionRazon,
    confirmacionesOos: (confirmacionesOos || []).map((c) => ({ periodo: `${c.periodo_desde}..${c.periodo_hasta}`, veredicto: c.veredicto })),
  };
  const r = await getLlmProvider().llamar({
    taskId,
    tipoTarea: "redaccion_analitica",
    tier: decision.tier,
    system: SYSTEM_HALLAZGO,
    messages: [{ role: "user", content: JSON.stringify(contexto, null, 2) }],
    maxTokens: 1500,
    effort: "low",
    razonRouting: decision.razon,
  });
  if (!r.ok) return { ok: false, error: r.error || `API respondió ${r.status}`, costoUsd: r.costoUsd || 0 };
  const inicio = r.text.indexOf("{");
  const fin = r.text.lastIndexOf("}");
  if (inicio === -1 || fin === -1) return { ok: false, error: "Respuesta no interpretable como JSON.", costoUsd: r.costoUsd };
  try {
    const parsed = JSON.parse(r.text.slice(inicio, fin + 1));
    return { ok: true, hallazgo: parsed.hallazgo, costoUsd: r.costoUsd };
  } catch {
    return { ok: false, error: "JSON inválido en la respuesta del modelo.", costoUsd: r.costoUsd };
  }
}

function bloqueCodigo(titulo, codigo) {
  if (!codigo) return "";
  return `**${titulo}:**\n\n\`\`\`python\n${codigo}\n\`\`\`\n\n`;
}

function tablaMetricas(metricas) {
  if (!metricas || typeof metricas !== "object") return "_(sin métricas)_\n";
  const filas = Object.entries(metricas)
    .filter(([, v]) => typeof v === "number" || typeof v === "string")
    .map(([k, v]) => `| ${k} | ${typeof v === "number" ? v.toFixed(4) : v} |`);
  return `| métrica | valor |\n|---|---|\n${filas.join("\n")}\n`;
}

/** Arma el .md completo de una hipótesis para el repo abierto. Función
 *  pura (sin I/O) -- toma exactamente lo que devuelve
 *  obtenerHipotesisParaPublicar() más el hallazgo ya sintetizado. */
export function generarMarkdownHipotesis({ hipotesis, experimentos, resultados, evaluacionesPolicy, confirmacionesOos, hallazgo }) {
  const lineas = [];
  lineas.push(`# ${hipotesis.codigo} -- ${hipotesis.nombre}`);
  lineas.push("");
  lineas.push(`> Generado automáticamente por AQR (Autonomous Quant Researcher) el ${new Date(hipotesis.created_at).toISOString().slice(0, 10)}. Publicado tal cual, sea cual sea el resultado -- ver LICENSE.`);
  lineas.push("");
  lineas.push("## Hipótesis");
  lineas.push("");
  lineas.push(hipotesis.descripcion || "_(sin descripción)_");
  if (hipotesis.fundamento) lineas.push(`\n**Fundamento:** ${hipotesis.fundamento}`);
  if (hipotesis.universo) lineas.push(`\n**Universo:** ${hipotesis.universo}`);
  if (hipotesis.horizonte) lineas.push(`\n**Horizonte:** ${hipotesis.horizonte}`);
  if (hipotesis.riesgos) lineas.push(`\n**Riesgos identificados en el diseño:** ${hipotesis.riesgos}`);
  lineas.push("");

  for (const exp of experimentos) {
    const resultadosExp = resultados.filter((r) => r.experiment_id === exp.id);
    const policyExp = evaluacionesPolicy.filter((p) => p.experiment_id === exp.id);
    const oosExp = confirmacionesOos.filter((c) => c.experiment_id === exp.id);

    lineas.push(`## Experimento #${exp.id}`);
    lineas.push("");
    lineas.push("**Configuración (congelada antes de correr el backtest):**\n");
    lineas.push("```json");
    lineas.push(JSON.stringify(exp.config, null, 2));
    lineas.push("```\n");

    lineas.push(bloqueCodigo("Código de señal", exp.codigo_senal));
    lineas.push(bloqueCodigo("Código de comparación estadística", exp.codigo_comparacion));

    for (const res of resultadosExp) {
      lineas.push(`**Resultado real (proveedor: ${res.proveedor}):**\n`);
      lineas.push(tablaMetricas(res.metricas));
      lineas.push(`\n**Clasificación:** \`${res.clasificacion || res.veredicto || "N/D"}\``);
      if (res.clasificacion_razon) lineas.push(`\n**Razón:** ${res.clasificacion_razon}`);
      lineas.push("");
    }

    if (policyExp.length) {
      lineas.push("**Evaluaciones de Policy Engine por perfil:**\n");
      for (const p of policyExp) lineas.push(`- **${p.perfil}:** \`${p.clasificacion}\` -- ${p.razon || ""}`);
      lineas.push("");
    }

    if (oosExp.length) {
      lineas.push("**Confirmaciones out-of-sample:**\n");
      for (const c of oosExp) {
        lineas.push(`- ${c.periodo_desde}..${c.periodo_hasta}: \`${c.veredicto}\``);
      }
      lineas.push("");
    }
  }

  lineas.push("## Hallazgo");
  lineas.push("");
  lineas.push(hallazgo || "_(sin síntesis disponible)_");
  lineas.push("");
  lineas.push("---");
  lineas.push("");
  lineas.push("_Parte de [AQR Open Research](../README.md). Publicado bajo CC BY-NC 4.0 -- ver [LICENSE](../LICENSE)._");
  lineas.push("");

  return lineas.join("\n");
}
