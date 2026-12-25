/* Promoción que acompaña a cada video. El catálogo se DERIVA de lo publicado
   (lib/recursos.js y lib/toolkit.js): si un libro o kit cambia de precio, ruta
   o deja de existir, la promoción lo refleja. Aquí NO se escriben precios. */

import { LIBROS } from "../recursos.js";
import { TOOLKIT_PRODUCTOS } from "../toolkit.js";

export const SITE = "https://jgonzalez.app";

export function catalogo() {
  const libros = LIBROS.filter((l) => l.landingUrl || l.id).map((l) => ({
    id: l.id, tipo: "libro", titulo: l.titulo, gratis: !l.precio,
    url: SITE + (l.landingUrl || `/recursos/${l.id}`), paginas: l.paginas || null,
  }));
  const kits = TOOLKIT_PRODUCTOS.map((p) => ({
    id: p.id, tipo: "kit", titulo: p.nombre, gratis: false, url: `${SITE}/the-toolkit/${p.id}`, paginas: null,
  }));
  return [...libros, ...kits];
}

/* Promo principal por línea editorial. Datos verificados en la página pública
   (revisada en vivo el 25-dic-2026): la landing ofrece la lectura gratuita de las primeras páginas. */
export const PROMOS = {
  control_cognitivo: {
    id: "control-cognitivo-empresarial",
    linea: "B · Liderazgo y carácter",
    vistaPreviaGratis: true,
    frase: "Escribí un libro sobre quién decide de verdad en una organización.",
  },
  biblioteca: { id: null, url: `${SITE}/recursos`, frase: "Libros gratis y recursos en jgonzalez.app/recursos" },
};

export function urlDe(id) {
  const c = catalogo().find((x) => x.id === id);
  if (!c) throw new Error(`Recurso no existe en el catálogo: ${id}`);
  return c.url;
}

const TAGS_BASE = ["#liderazgo", "#toma_de_decisiones"];

/** Texto de publicación por plataforma. `promoId` ∈ claves de PROMOS. */
export function descripcion(plataforma, { gancho, promo = "control_cognitivo", hashtags = [] } = {}) {
  const p = PROMOS[promo];
  if (!p) throw new Error(`Promo desconocida: ${promo}`);
  const libro = p.id ? catalogo().find((c) => c.id === p.id) : null;
  const tags = [...TAGS_BASE, ...hashtags].join(" ");
  const cta = libro
    ? `${p.frase} «${libro.titulo}»${p.vistaPreviaGratis ? " — las primeras páginas se leen gratis" : ""}: ${libro.url.replace("https://", "")}`
    : p.frase;
  const biblio = `Libros gratis y recursos: ${SITE.replace("https://", "")}/recursos`;
  switch (plataforma) {
    case "facebook": return `${gancho}\n\n${cta}\n${biblio}\n\n${tags}`;
    case "tiktok": return `${gancho}\n\n${libro ? `Libro: ${libro.titulo}. ` : ""}Más en jgonzalez.app\n${tags}`;
    case "linkedin": return `${gancho}\n\n${cta}\n\n${biblio}`;
    default: throw new Error(`Plataforma desconocida: ${plataforma}`);
  }
}
