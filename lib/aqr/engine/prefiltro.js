/* ============================================================
   Prefiltro de fuentes, sin IA: descarta las que piden datos que AQR no
   tiene (o que no tratan de mercados) antes de gastar una llamada de
   HYPOTHESIZE. A propósito es angosto y mira casi solo el TÍTULO: un
   falso descarte cuesta una idea, un falso aprobado solo unos centavos
   (HYPOTHESIZE lo vuelve a revisar). Módulo puro.
   ============================================================ */

const REGLAS = [
  ["trata de seguros, no de mercados", "titulo", /\b(?<!portfolio )(re)?insurance\b|\bactuarial\b|\bseguros?\b|reaseguro/i],
  ["requiere datos intradía de alta frecuencia", "titulo", /intra[- ]?day|intradía|high[- ]frequency|tick[- ](level|data|by)/i],
  ["requiere datos de opciones", "titulo", /implied volatility surface|\boption(s)? (pricing|market|chain)|\bshort[- ]put\b|covered call|\bopciones\b/i],
  ["requiere el libro de órdenes", "todo", /limit[- ]order[- ]book|\border book\b|libro de órdenes/i],
  ["requiere el libro de órdenes", "titulo", /order[- ]flow|market[- ]making/i],
];

/** Devuelve el motivo del descarte, o null si la fuente merece revisión.
 *  Las fuentes internas del sitio nunca se filtran. */
export function motivoDescarteSinIA(fuente) {
  if (fuente?.tipo === "otro") return null;
  const titulo = fuente?.titulo || "";
  const todo = `${titulo} ${fuente?.resumen || ""}`;
  const regla = REGLAS.find(([, donde, re]) => re.test(donde === "titulo" ? titulo : todo));
  return regla ? regla[0] : null;
}

/** Alterna pendiente, nueva, pendiente, nueva...: se vacía lo atrasado sin
 *  dejar de seguir la dirección que pidió DECIDE para las nuevas. */
export function intercalar(pendientes, nuevas) {
  const salida = [];
  for (let i = 0; i < Math.max(pendientes.length, nuevas.length); i++) {
    if (pendientes[i]) salida.push(pendientes[i]);
    if (nuevas[i]) salida.push(nuevas[i]);
  }
  return salida;
}
