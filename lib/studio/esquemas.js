/* Esquemas, reglas editoriales y validadores (puros: se prueban sin red). */

import { normalizar } from "./memoria.js";

export const ROLES = ["hook", "identificacion", "reflexion", "idea_central", "cierre"];

export const ENFOQUES = {
  filosofico: "Parte de una idea filosófica (máximo UN filósofo, o ninguno) y la baja a una situación actual concreta.",
  emocional: "Parte de la experiencia íntima: lo que se siente, el cuerpo, la hora, el detalle. La idea llega al final.",
  provocador: "Abre contradiciendo una creencia común. Tono directo, sin agresividad ni descalificar a nadie.",
  narrativo: "Cuenta una escena breve con un personaje sin nombre y un momento de decisión; la reflexión sale de la escena.",
};

/* Rúbrica de 100 puntos (brief, sección 8). */
export const RUBRICA = {
  hook: { max: 15, desc: "Fuerza del hook (≤3 s): ¿obliga a quedarse?" },
  originalidad: { max: 15, desc: "Originalidad: ¿suena a frase reciclada o tiene una distinción propia?" },
  profundidad: { max: 15, desc: "Profundidad del mensaje: psicológica o filosófica, no obvia." },
  narrativa: { max: 15, desc: "Calidad narrativa: tensión, giro, resolución, lenguaje humano." },
  identificacion: { max: 10, desc: "Identificación emocional: ¿el espectador se reconoce?" },
  retencion: { max: 10, desc: "Potencial de retención: ritmo, curiosidad abierta, cierre." },
  conversacion: { max: 10, desc: "Capacidad de generar conversación y compartidos." },
  marca: { max: 10, desc: "Coherencia con la marca JG (sobria, criterio, sin motivación vacía)." },
};
export const UMBRAL_APROBACION = 80;

export const CLICHES = [
  "nunca te rindas", "cree en ti", "tu puedes lograrlo todo", "el exito depende de ti", "sal de tu zona de confort",
  "todo es posible", "persigue tus suenos", "tu unico limite eres tu", "la mejor version de ti", "donde hay voluntad",
];

export function detectarCliches(texto) {
  const n = normalizar(texto);
  return CLICHES.filter((c) => n.includes(c));
}

export function textoDeSegmentos(segmentos = []) {
  return segmentos.map((s) => s.texto).join(" ");
}

export const palabras = (t) => (String(t).trim() ? String(t).trim().split(/\s+/).length : 0);
/** Ritmo observado en las muestras: ≈2.4 palabras por segundo de narración. */
export const estimarDuracionS = (t) => Number((palabras(t) / 2.4).toFixed(1));

/** Extrae el primer objeto JSON de la respuesta del modelo (tolera ```json ... ```). */
export function extraerJson(texto = "") {
  const limpio = String(texto).replace(/```json|```/gi, "");
  const ini = limpio.indexOf("{"), fin = limpio.lastIndexOf("}");
  if (ini < 0 || fin <= ini) throw new Error("La respuesta del modelo no contiene JSON.");
  return JSON.parse(limpio.slice(ini, fin + 1));
}

export function validarGuion(g) {
  const errores = [];
  if (!g || typeof g !== "object") return { ok: false, errores: ["No es un objeto."] };
  if (!g.titulo || typeof g.titulo !== "string") errores.push("Falta titulo.");
  if (!Array.isArray(g.segmentos) || g.segmentos.length < 4) errores.push("Se requieren al menos 4 segmentos.");
  else {
    g.segmentos.forEach((s, i) => {
      if (!ROLES.includes(s.rol)) errores.push(`Segmento ${i + 1}: rol inválido (${s.rol}).`);
      if (!s.texto || palabras(s.texto) < 2) errores.push(`Segmento ${i + 1}: texto vacío.`);
    });
    const roles = g.segmentos.map((s) => s.rol);
    if (roles[0] !== "hook") errores.push("El primer segmento debe ser el hook.");
    if (roles[roles.length - 1] !== "cierre") errores.push("El último segmento debe ser el cierre.");
    const total = palabras(textoDeSegmentos(g.segmentos));
    if (total < 70 || total > 170) errores.push(`Longitud fuera de rango (${total} palabras; objetivo 90-140).`);
    const hook = palabras(g.segmentos[0]?.texto || "");
    if (hook > 22) errores.push(`El hook es demasiado largo (${hook} palabras; máximo 22).`);
  }
  const c = g.cita;
  if (c && c.tipo && c.tipo !== "ninguna") {
    if (!["cita", "parafrasis"].includes(c.tipo)) errores.push("cita.tipo debe ser cita, parafrasis o ninguna.");
    if (!c.autor || !c.obra) errores.push("Toda cita o paráfrasis requiere autor y obra.");
  }
  return { ok: errores.length === 0, errores };
}

export function validarEvaluacion(e) {
  const errores = [];
  if (!e?.criterios) return { ok: false, errores: ["Falta criterios."] };
  for (const [k, def] of Object.entries(RUBRICA)) {
    const p = e.criterios[k]?.puntos;
    if (typeof p !== "number" || p < 0 || p > def.max) errores.push(`Criterio ${k}: puntos fuera de 0-${def.max}.`);
  }
  return { ok: errores.length === 0, errores };
}

/** El total SIEMPRE se recalcula en servidor; nunca se confía en la suma del modelo. */
export function consolidarEvaluacion(e, guion) {
  const total = Object.keys(RUBRICA).reduce((a, k) => a + Math.round(e.criterios[k].puntos), 0);
  const cliches = detectarCliches(textoDeSegmentos(guion.segmentos));
  const bloqueos = [];
  if (cliches.length) bloqueos.push(`Cliché vetado: ${cliches.join(", ")}`);
  if (guion.cita && guion.cita.tipo !== "ninguna" && guion.cita.tipo && !guion.cita.pasaje) bloqueos.push("Cita sin pasaje verificable.");
  let veredicto = total >= UMBRAL_APROBACION ? "aprobar" : total >= 65 ? "reescribir" : "rechazar";
  if (bloqueos.length) veredicto = "rechazar";
  return { ...e, total, bloqueos, veredicto, umbral: UMBRAL_APROBACION };
}

export const CAMPOS_ESCENA = ["segmento", "narracion", "imagen", "refuerza", "duracion_s", "encuadre", "iluminacion", "movimiento", "transicion"];

export function validarEscenas(escenas, guion) {
  const errores = [];
  if (!Array.isArray(escenas) || escenas.length < 4) return { ok: false, errores: ["Se requieren al menos 4 escenas."] };
  escenas.forEach((e, i) => {
    for (const c of CAMPOS_ESCENA) if (e[c] === undefined || e[c] === "" || e[c] === null) errores.push(`Escena ${i + 1}: falta ${c}.`);
    if (typeof e.duracion_s !== "number" || e.duracion_s < 2 || e.duracion_s > 12) errores.push(`Escena ${i + 1}: duracion_s debe estar entre 2 y 12.`);
    if (e.refuerza && e.refuerza.trim().length < 8) errores.push(`Escena ${i + 1}: 'refuerza' no explica qué idea del texto apoya la imagen.`);
  });
  if (guion) {
    const est = estimarDuracionS(textoDeSegmentos(guion.segmentos));
    const suma = escenas.reduce((a, e) => a + (Number(e.duracion_s) || 0), 0);
    if (suma < est * 0.85 || suma > est * 1.35) errores.push(`La suma de duraciones (${suma.toFixed(1)} s) no cuadra con la narración estimada (${est} s).`);
  }
  return { ok: errores.length === 0, errores };
}

export const ESTILO_VISUAL = "Cinematic vertical photograph 9:16, documentary style, film grain, muted navy and teal tones with restrained warm gold accents, shallow depth of field, moody and contemplative, no text, no logos, no watermark.";

export function construirPromptEscena(e) {
  return [e.imagen, `Camera: ${e.encuadre}.`, `Lighting: ${e.iluminacion}.`, ESTILO_VISUAL].join(" ");
}
