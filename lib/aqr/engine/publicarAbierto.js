/* ============================================================
   FASE 5 — Open repository (aqr-open-research).
   ------------------------------------------------------------
   AQR does not generate a single "trading model": it generates
   individual strategies (signal code) that pass or fail the Policy
   Engine. This module publishes every hypothesis with a real
   verdict (REJECTED/MIXED/VALIDATED) as-is -- winners and losers
   alike, with its full source code and real metrics -- into a
   public open-source repository. It does not decide what to
   publish itself: that filter lives in listHipotesisSinPublicar()
   in lib/aqr/db.js (only hypotheses with at least one
   backtest_result with a non-null classification -- a technical
   failure never became evidence, so it is never published as if it
   had).

   Everything published is translated to English (the rest of AQR's
   internal reasoning and UI stays in Spanish; only the public
   artifact is English, so it can be read faithfully by any system
   or community member regardless of language). The "finding" is the
   only genuinely new text an LLM generates here, and it is
   deliberately bounded: a plain-language explanation of numbers that
   already exist, never a new figure and never a conclusion those
   numbers don't support. Everything else is a literal translation of
   real, already-stored text -- not a new claim.
   ============================================================ */

import { elegirModelo } from "@/lib/llm/router";
import { getLlmProvider } from "@/lib/aqr/llm";

const SYSTEM = `You are AQR's quantitative researcher, preparing the public, English-language version of an already-resolved hypothesis for an open-source repository.

You are given: the hypothesis, its design configuration, its REAL backtest metrics, and a list of short Spanish text fragments that need literal English translation (not summarization, not embellishment -- a faithful translation of what they already say).

Two jobs, both grounded strictly in the data you are given:

1. "finding": 3-6 sentences in English explaining what was tested and why the result came out the way it did, citing the real numbers given to you. Never invent a number. Never round in a way that changes the conclusion. If the verdict is REJECTED, say so without softening it -- the point of publishing a rejected hypothesis is showing what doesn't work and why. Never claim something "works" or "is promising" if the classification was REJECTED or Sharpe/DSR don't support it. Never invent a causal explanation the data doesn't prove. If there are out-of-sample confirmations, say how many and whether they held up the original result.

2. "translations": for each {id, text} given to you, return {id, text_en} with a faithful English translation of that exact text -- same meaning, same level of hedging, no additions or omissions.

Respond ONLY with JSON: {"finding": "...", "translations": [{"id": "...", "text_en": "..."}, ...]}`;

function recolectarTextos({ hipotesis, resultados, evaluacionesPolicy }) {
  const items = [];
  const add = (id, text) => { if (text) items.push({ id, text }); };
  add("hyp_nombre", hipotesis.nombre);
  add("hyp_descripcion", hipotesis.descripcion);
  add("hyp_fundamento", hipotesis.fundamento);
  add("hyp_universo", hipotesis.universo);
  add("hyp_horizonte", hipotesis.horizonte);
  add("hyp_riesgos", hipotesis.riesgos);
  resultados.forEach((r, i) => add(`result_${i}_razon`, r.clasificacion_razon));
  evaluacionesPolicy.forEach((p, i) => add(`policy_${i}_razon`, p.razon));
  return items;
}

/** One LLM call per hypothesis: produces the English "finding" plus a
 *  literal translation of every Spanish free-text field that will be
 *  published, matched back by `id` (not position -- robust against
 *  the model reordering its output). */
export async function generarContenidoIngles({ hipotesis, experimentos, resultados, evaluacionesPolicy, confirmacionesOos }) {
  const decision = elegirModelo({ tipo: "redaccion_analitica", complejidad: "media" });
  const taskId = globalThis.crypto.randomUUID();
  const textos = recolectarTextos({ hipotesis, resultados, evaluacionesPolicy });
  const contexto = {
    hypothesis: { code: hipotesis.codigo, name: hipotesis.nombre },
    experiments: experimentos.map((e) => ({ id: e.id, config: e.config })),
    results: resultados.map((r) => ({ experiment_id: r.experiment_id, metrics: r.metricas, verdict: r.veredicto, classification: r.clasificacion })),
    policy_evaluations: evaluacionesPolicy.map((p) => ({ experiment_id: p.experiment_id, profile: p.perfil, classification: p.clasificacion })),
    oos_confirmations: (confirmacionesOos || []).map((c) => ({ experiment_id: c.experiment_id, period: `${c.periodo_desde}..${c.periodo_hasta}`, verdict: c.veredicto })),
    texts_to_translate: textos,
  };
  const r = await getLlmProvider().llamar({
    taskId,
    tipoTarea: "redaccion_analitica",
    tier: decision.tier,
    system: SYSTEM,
    messages: [{ role: "user", content: JSON.stringify(contexto, null, 2) }],
    maxTokens: 8000,
    effort: "low",
    razonRouting: decision.razon,
  });
  if (!r.ok) return { ok: false, error: r.error || `API respondió ${r.status}`, costoUsd: r.costoUsd || 0 };
  if (r.stopReason === "max_tokens") {
    return { ok: false, error: "Respuesta cortada por límite de tokens (maxTokens insuficiente para esta hipótesis).", costoUsd: r.costoUsd };
  }
  const inicio = r.text.indexOf("{");
  const fin = r.text.lastIndexOf("}");
  if (inicio === -1 || fin === -1) return { ok: false, error: `Respuesta no interpretable como JSON. Texto: ${r.text.slice(0, 300)}`, costoUsd: r.costoUsd };
  try {
    const parsed = JSON.parse(r.text.slice(inicio, fin + 1));
    const traducciones = {};
    for (const t of parsed.translations || []) traducciones[t.id] = t.text_en;
    return { ok: true, finding: parsed.finding, traducciones, costoUsd: r.costoUsd };
  } catch (err) {
    return { ok: false, error: `JSON inválido en la respuesta del modelo: ${err.message}. Texto: ${r.text.slice(0, 300)}`, costoUsd: r.costoUsd };
  }
}

function codeBlock(title, code) {
  if (!code) return "";
  return `**${title}:**\n\n\`\`\`python\n${code}\n\`\`\`\n\n`;
}

function metricsTable(metricas) {
  if (!metricas || typeof metricas !== "object") return "_(no metrics)_\n";
  const rows = Object.entries(metricas)
    .filter(([, v]) => typeof v === "number" || typeof v === "string")
    .map(([k, v]) => `| ${k} | ${typeof v === "number" ? v.toFixed(4) : v} |`);
  return `| metric | value |\n|---|---|\n${rows.join("\n")}\n`;
}

/** Builds the full English .md for one hypothesis. Pure function (no
 *  I/O) -- takes exactly what obtenerHipotesisParaPublicar() returns,
 *  plus the already-generated finding/translations from
 *  generarContenidoIngles(). Falls back to the raw (Spanish) text for
 *  any field the translation step didn't cover, rather than dropping
 *  it -- an untranslated fragment is still more useful than silence. */
export function generarMarkdownHipotesis({ hipotesis, experimentos, resultados, evaluacionesPolicy, confirmacionesOos, finding, traducciones = {} }) {
  const t = (id, fallback) => traducciones[id] || fallback;
  const lineas = [];
  lineas.push(`# ${hipotesis.codigo} -- ${t("hyp_nombre", hipotesis.nombre)}`);
  lineas.push("");
  lineas.push(`> Auto-generated by AQR (Autonomous Quant Researcher) on ${new Date(hipotesis.created_at).toISOString().slice(0, 10)}. Published as-is, regardless of outcome -- see LICENSE.`);
  lineas.push("");
  lineas.push("## Hypothesis");
  lineas.push("");
  lineas.push(t("hyp_descripcion", hipotesis.descripcion) || "_(no description)_");
  if (hipotesis.fundamento) lineas.push(`\n**Rationale:** ${t("hyp_fundamento", hipotesis.fundamento)}`);
  if (hipotesis.universo) lineas.push(`\n**Universe:** ${t("hyp_universo", hipotesis.universo)}`);
  if (hipotesis.horizonte) lineas.push(`\n**Horizon:** ${t("hyp_horizonte", hipotesis.horizonte)}`);
  if (hipotesis.riesgos) lineas.push(`\n**Risks identified at design time:** ${t("hyp_riesgos", hipotesis.riesgos)}`);
  lineas.push("");

  for (const exp of experimentos) {
    const resultadosExp = resultados.filter((r) => r.experiment_id === exp.id);
    const policyExp = evaluacionesPolicy.filter((p) => p.experiment_id === exp.id);
    const oosExp = (confirmacionesOos || []).filter((c) => c.experiment_id === exp.id);

    lineas.push(`## Experiment #${exp.id}`);
    lineas.push("");
    lineas.push("**Configuration (frozen before the backtest ran):**\n");
    lineas.push("```json");
    lineas.push(JSON.stringify(exp.config, null, 2));
    lineas.push("```\n");

    lineas.push(codeBlock("Signal code", exp.codigo_senal));
    lineas.push(codeBlock("Statistical comparison code", exp.codigo_comparacion));

    resultadosExp.forEach((res, i) => {
      lineas.push(`**Real result (provider: ${res.proveedor}):**\n`);
      lineas.push(metricsTable(res.metricas));
      lineas.push(`\n**Classification:** \`${res.clasificacion || res.veredicto || "N/A"}\``);
      if (res.clasificacion_razon) lineas.push(`\n**Reason:** ${t(`result_${i}_razon`, res.clasificacion_razon)}`);
      lineas.push("");
    });

    if (policyExp.length) {
      lineas.push("**Policy Engine evaluations by profile:**\n");
      policyExp.forEach((p, i) => {
        lineas.push(`- **${p.perfil}:** \`${p.clasificacion}\` -- ${t(`policy_${i}_razon`, p.razon || "")}`);
      });
      lineas.push("");
    }

    if (oosExp.length) {
      lineas.push("**Out-of-sample confirmations:**\n");
      for (const c of oosExp) lineas.push(`- ${c.periodo_desde}..${c.periodo_hasta}: \`${c.veredicto}\``);
      lineas.push("");
    }
  }

  lineas.push("## Finding");
  lineas.push("");
  lineas.push(finding || "_(no synthesis available)_");
  lineas.push("");
  lineas.push("---");
  lineas.push("");
  lineas.push("_Part of [AQR Open Research](../README.md). Published under CC BY-NC 4.0 -- see [LICENSE](../LICENSE)._");
  lineas.push("");

  return lineas.join("\n");
}
