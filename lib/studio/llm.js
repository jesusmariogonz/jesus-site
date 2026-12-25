/* Capa de generación del estudio. Toda llamada a Claude pasa por
   lib/llm/cliente.js (registro de costos y latencia existente). `llm` es
   inyectable para pruebas con respuestas de ejemplo (fixtures). */

import { ENFOQUES, RUBRICA, CLICHES, ROLES, extraerJson, validarGuion, validarEvaluacion, consolidarEvaluacion,
  validarEscenas, construirPromptEscena, textoDeSegmentos, estimarDuracionS } from "./esquemas.js";
import { resumenParaPrompt, redundanciaInterna, filosofosCitados } from "./memoria.js";

async function llamar(llm, o) {
  const f = llm || (await import("../llm/cliente.js")).llamarClaude;
  const r = await f(o);
  if (!r.ok) throw new Error(r.error || `Claude respondió ${r.status}: ${String(r.errorBody).slice(0, 200)}`);
  return r.text;
}

const REGLAS_JG = `Eres el guionista de JG: voz sobria, inteligente y humana, con criterio (tecnología, negocios, filosofía aplicada). No eres coach ni motivación genérica.
REGLAS INNEGOCIABLES:
- Nunca inventes citas ni atribuyas frases sin obra y pasaje verificables. Si no estás seguro, es PARÁFRASIS y se marca como tal. Máximo UN filósofo por pieza (o ninguno si la reflexión es original).
- Distingue en el campo "cita" entre cita textual, paráfrasis o ninguna. Lo demás es reflexión original: no se la atribuyas a nadie.
- Prohibidos los clichés: ${CLICHES.join("; ")}, y cualquier variante.
- Frases cortas, con silencios, sin signos de exclamación, sin "hoy te voy a contar", sin tono de locutor.
- Estructura obligatoria en segmentos con rol: ${ROLES.join(" → ")}. Hook ≤3 s (una pregunta o afirmación que abra tensión). El cierre debe dejar una frase que alguien querría compartir y un aprendizaje claro, sin repetir lo ya dicho.
- Longitud total: 90 a 140 palabras (≈ 40-55 s de voz).
Responde SOLO con JSON válido.`;

export async function generarVersion({ concepto, enfoque, memoria = [], llm } = {}) {
  if (!ENFOQUES[enfoque]) throw new Error(`Enfoque desconocido: ${enfoque}`);
  const mem = resumenParaPrompt(memoria);
  const user = `Concepto: ${concepto.titulo}
Línea editorial: ${concepto.linea || "(libre)"}
Premisa: ${concepto.premisa || "(el guionista la propone)"}
Enfoque de esta versión (${enfoque}): ${ENFOQUES[enfoque]}

MEMORIA EDITORIAL (no repitas estas ideas, frases ni cierres; evita saturar los filósofos ya usados):
${JSON.stringify(mem)}

Devuelve JSON con esta forma exacta:
{"titulo": string,
 "segmentos": [{"rol": "hook"|"identificacion"|"reflexion"|"idea_central"|"cierre", "texto": string}],
 "cita": {"tipo": "cita"|"parafrasis"|"ninguna", "autor": string|null, "obra": string|null, "pasaje": string|null},
 "notas": string  /* decisiones de diseño y qué parte es interpretación propia */ }`;
  const texto = await llamar(llm, { taskId: `studio-guion-${Date.now()}`, tipoTarea: "redaccion_analitica", tier: "sonnet",
    system: REGLAS_JG, messages: [{ role: "user", content: user }], maxTokens: 1800, razonRouting: "guion de video, calidad narrativa" });
  const g = extraerJson(texto);
  const v = validarGuion(g);
  if (!v.ok) throw new Error("Guion inválido: " + v.errores.join(" | "));
  return { titulo: g.titulo, segmentos: g.segmentos, cita: g.cita || { tipo: "ninguna" }, notas: g.notas || null, enfoque };
}

export async function evaluarGuion({ guion, memoria = [], llm } = {}) {
  const rubrica = Object.entries(RUBRICA).map(([k, v]) => `- ${k} (0-${v.max}): ${v.desc}`).join("\n");
  const system = `Eres editor jefe de JG. Evalúas guiones con severidad: un guion genérico NO se aprueba. Sé específico y cita frases concretas en tus notas. No inventes mérito.
Responde SOLO JSON: {"criterios": {"<criterio>": {"puntos": número, "nota": string}}, "redundancias": [string], "riesgos": [string], "mejoras": [string]}
"redundancias": ideas que se repiten aunque con palabras distintas. "riesgos": afirmaciones no verificables, citas dudosas, tono de cliché.
Criterios:
${rubrica}`;
  const user = `GUION:\n${guion.segmentos.map((s) => `[${s.rol}] ${s.texto}`).join("\n")}\nCITA: ${JSON.stringify(guion.cita || { tipo: "ninguna" })}\nMEMORIA (ya usado antes): ${JSON.stringify(resumenParaPrompt(memoria))}`;
  const texto = await llamar(llm, { taskId: `studio-eval-${Date.now()}`, tipoTarea: "estrategia", tier: "opus",
    system, messages: [{ role: "user", content: user }], maxTokens: 1500, razonRouting: "evaluación editorial de guion" });
  const e = extraerJson(texto);
  const v = validarEvaluacion(e);
  if (!v.ok) throw new Error("Evaluación inválida: " + v.errores.join(" | "));
  const consolidada = consolidarEvaluacion(e, guion);
  // Comprobaciones deterministas, independientes del modelo:
  consolidada.chequeos = {
    redundanciaInterna: redundanciaInterna(textoDeSegmentos(guion.segmentos)),
    filosofos: filosofosCitados(textoDeSegmentos(guion.segmentos)),
  };
  if (consolidada.chequeos.filosofos.length > 1) consolidada.bloqueos.push(`Más de un filósofo (${consolidada.chequeos.filosofos.join(", ")}).`);
  if (consolidada.bloqueos.length) consolidada.veredicto = "rechazar";
  return consolidada;
}

const SYSTEM_DIRECTOR = `Eres el director visual de JG. Descompones un guion en ESCENAS independientes para video vertical 9:16.
REGLAS: cada escena debe REFORZAR lo que se narra en ese momento (campo "refuerza": qué idea concreta apoya la imagen); prohibido usar imágenes bonitas solo de relleno. Personas siempre sin rostro identificable (de espaldas, siluetas, manos). Sin texto ni logos en la imagen. Varía encuadre y ritmo; cierra con un plano que deje respirar.
Cada escena: {"segmento": índice (1..n) del segmento del guion, "narracion": texto narrado durante la escena, "imagen": descripción visual en inglés, concreta, "refuerza": string, "duracion_s": 2-12, "encuadre": string, "iluminacion": string, "movimiento": string (movimiento de cámara/paralaje), "transicion": "fade"|"zoom"|"slide"|"blur"|"flash"|"corte"}.
La suma de duracion_s debe aproximar la duración de la narración. Responde SOLO JSON: {"escenas": [...]}`;

export async function desglosarEscenas({ guion, llm } = {}) {
  const est = estimarDuracionS(textoDeSegmentos(guion.segmentos));
  const user = `GUION (${est} s de narración estimada):\n${guion.segmentos.map((s, i) => `${i + 1}. [${s.rol}] ${s.texto}`).join("\n")}`;
  const texto = await llamar(llm, { taskId: `studio-escenas-${Date.now()}`, tipoTarea: "redaccion_analitica", tier: "sonnet",
    system: SYSTEM_DIRECTOR, messages: [{ role: "user", content: user }], maxTokens: 2500, razonRouting: "storyboard" });
  const { escenas } = extraerJson(texto);
  const v = validarEscenas(escenas, guion);
  if (!v.ok) throw new Error("Escenas inválidas: " + v.errores.join(" | "));
  return escenas.map((e) => ({ ...e, prompt: construirPromptEscena(e) }));
}

export async function regenerarEscena({ guion, escena, indicacion = "", llm } = {}) {
  const user = `GUION:\n${guion.segmentos.map((s, i) => `${i + 1}. [${s.rol}] ${s.texto}`).join("\n")}
ESCENA A REEMPLAZAR: ${JSON.stringify({ segmento: escena.segmento, narracion: escena.narracion, imagen: escena.imagen, duracion_s: Number(escena.duracion_s) })}
INDICACIÓN DEL DIRECTOR: ${indicacion || "propón una alternativa claramente distinta que refuerce la misma idea"}
Responde SOLO JSON: {"escena": {...mismos campos...}} con la misma duración aproximada.`;
  const texto = await llamar(llm, { taskId: `studio-escena1-${Date.now()}`, tipoTarea: "redaccion_analitica", tier: "sonnet",
    system: SYSTEM_DIRECTOR, messages: [{ role: "user", content: user }], maxTokens: 900, razonRouting: "regenerar una escena" });
  const { escena: nueva } = extraerJson(texto);
  const v = validarEscenas([nueva, nueva, nueva, nueva]);
  if (!v.ok) throw new Error("Escena inválida: " + v.errores.slice(0, 3).join(" | "));
  return { ...nueva, prompt: construirPromptEscena(nueva) };
}
