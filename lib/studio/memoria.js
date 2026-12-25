/* JG Editorial Memory — funciones puras (sin red ni base de datos).
   Detecta repeticiones LÉXICAS (mismas frases o mismas palabras de
   contenido). La redundancia de IDEA con palabras distintas no se
   detecta aquí: la evalúa Claude en la rúbrica (campo `redundancias`). */

const STOP = new Set(("a al algo ante así aun aunque cada como con cual cuando de del desde donde el ella ellos en entre es esa ese eso esta este esto estos fue ha han hay la las le les lo los me mi mis más mucho muy ni no nos o otra otro para pero por porque que quien se sea si sin sobre su sus también te tu tus un una uno unos y ya yo").split(" "));

export function normalizar(t = "") {
  return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function oraciones(t = "") {
  return (String(t).match(/[^.!?¿?]+[.!?]?/g) || []).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3);
}

const palabrasContenido = (t) => normalizar(t).split(" ").filter((w) => w.length > 2 && !STOP.has(w));
const conjunto = (arr) => new Set(arr);

function trigramas(t) {
  const w = normalizar(t).split(" ").filter(Boolean);
  const out = [];
  for (let i = 0; i + 2 < w.length; i++) out.push(w.slice(i, i + 3).join(" "));
  return out;
}

function jaccard(a, b) {
  const A = conjunto(a), B = conjunto(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Similitud 0..1 entre dos oraciones: el máximo entre trigramas (frase casi copiada)
 *  y palabras de contenido (misma idea con otras palabras de relleno). */
export function similitud(a, b) {
  if (normalizar(a) === normalizar(b)) return 1;
  return Math.max(jaccard(trigramas(a), trigramas(b)), jaccard(palabrasContenido(a), palabrasContenido(b)));
}

/** Compara un texto nuevo contra la memoria (items {id,tipo,texto}). */
export function detectarRedundancias(texto, items, umbral = 0.5) {
  const res = [];
  for (const o of oraciones(texto)) {
    for (const it of items) {
      const s = similitud(o, it.texto);
      if (s >= umbral) res.push({ oracion: o, memoria: it.texto, tipo: it.tipo, id: it.id, similitud: Number(s.toFixed(2)) });
    }
  }
  return res.sort((x, y) => y.similitud - x.similitud);
}

/** Pares de oraciones muy parecidas dentro del mismo guion. */
export function redundanciaInterna(texto, umbral = 0.5) {
  const os = oraciones(texto), res = [];
  for (let i = 0; i < os.length; i++)
    for (let j = i + 1; j < os.length; j++) {
      const s = similitud(os[i], os[j]);
      if (s >= umbral) res.push({ a: os[i], b: os[j], similitud: Number(s.toFixed(2)) });
    }
  return res;
}

const FILOSOFOS = ["Séneca", "Marco Aurelio", "Epicteto", "Aristóteles", "Platón", "Sócrates", "Nietzsche", "Kierkegaard", "Montaigne", "Schopenhauer"];

export function filosofosCitados(texto) {
  const n = normalizar(texto);
  return FILOSOFOS.filter((f) => n.includes(normalizar(f)));
}

/** Qué se guarda en la memoria al aprobar un guion. */
export function extraerMemoria(segmentos = []) {
  const items = [];
  for (const s of segmentos) {
    if (s.rol === "cierre") items.push({ tipo: "cierre", texto: s.texto });
    for (const o of oraciones(s.texto)) items.push({ tipo: "frase", texto: o });
  }
  for (const f of filosofosCitados(segmentos.map((s) => s.texto).join(" "))) items.push({ tipo: "filosofo", texto: f });
  const vistos = new Set();
  return items.filter((i) => { const k = i.tipo + "|" + normalizar(i.texto); if (vistos.has(k)) return false; vistos.add(k); return true; });
}

/** Resumen compacto para inyectar en el prompt de generación. */
export function resumenParaPrompt(items, max = 40) {
  const por = (t) => items.filter((i) => i.tipo === t).map((i) => i.texto);
  const filos = por("filosofo"), cuenta = {};
  filos.forEach((f) => (cuenta[f] = (cuenta[f] || 0) + 1));
  return {
    cierresUsados: por("cierre").slice(-12),
    frasesUsadas: por("frase").slice(-max),
    filosofosUsados: cuenta,
    total: items.length,
  };
}
