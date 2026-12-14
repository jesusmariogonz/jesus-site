// Lector mínimo de frontmatter YAML, sin dependencias. Soporta lo que usan los blogs
// en Markdown: claves escalares, textos entre comillas, listas con "- item" y listas
// en línea [a, b]. Lo que no entiende (mapas anidados, listas de objetos) lo ignora,
// porque el doctor solo necesita título, fecha, categoría, etiquetas y banderas.
export function separar(texto) {
  const m = texto.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { yaml: m[1], cuerpo: m[2] } : { yaml: "", cuerpo: texto };
}
const limpiar = (v) => {
  v = v.trim();
  if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) {
    return v.slice(1, -1).replace(/''/g, "'");
  }
  if (v === "true") return true;
  if (v === "false") return false;
  return v;
};
export function leerFrontmatter(texto) {
  const { yaml, cuerpo } = separar(texto);
  const datos = {};
  let clave = null;
  for (const linea of yaml.split(/\r?\n/)) {
    const item = linea.match(/^\s+-\s+(.*)$/);
    if (item && clave && Array.isArray(datos[clave])) {
      datos[clave].push(limpiar(item[1]));
      continue;
    }
    const kv = linea.match(/^([A-Za-z0-9_áéíóúñÁÉÍÓÚÑ-]+):\s*(.*)$/);
    if (!kv) continue;
    clave = kv[1];
    const v = kv[2].trim();
    if (v === "") datos[clave] = [];
    else if (v.startsWith("[") && v.endsWith("]")) {
      datos[clave] = v.slice(1, -1).split(",").map(limpiar).filter((x) => x !== "");
    } else datos[clave] = limpiar(v);
  }
  return { datos, cuerpo };
}
