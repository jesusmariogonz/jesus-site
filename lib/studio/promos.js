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

/* Tipos de promoción: la promo NO tiene que ser siempre un libro. Cada una
   trae su URL y dos frases: `voz` (cómo se dice, "punto") y `texto` (cómo se
   escribe). Datos tomados del sitio publicado y verificados el 26-dic-2026:
   - perfil: app/sobre-mi (metadata) dice "Data, Analytics & AI Solutions Architect".
   - proyectos: lib/proyectos.js declara casos reales anonimizados por confidencialidad.
   - libro_5min: la landing ofrece el manual gratis; libro_cognitivo: lectura gratuita
     de las primeras páginas. Sin precios en ninguna frase. */
export const PROMOS = {
  sitio: {
    tipo: "sitio", url: SITE, id: null,
    voz: "Más ideas sobre tecnología, datos y decisiones, en jgonzalez punto app.",
    texto: "Más ideas sobre tecnología, datos y decisiones en jgonzalez.app",
  },
  perfil_ia: {
    tipo: "perfil", url: `${SITE}/sobre-mi`, id: null,
    voz: "Soy arquitecto de soluciones de datos e inteligencia artificial. Lo que hago está en jgonzalez punto app, sobre mí.",
    texto: "Soy arquitecto de soluciones de datos e IA. Más sobre mi trabajo: jgonzalez.app/sobre-mi",
  },
  proyectos: {
    tipo: "proyecto", url: `${SITE}/proyectos`, id: null,
    voz: "Casos reales de datos e inteligencia artificial, anonimizados, en jgonzalez punto app, proyectos.",
    texto: "Casos reales de datos e IA (anonimizados): jgonzalez.app/proyectos",
  },
  biblioteca: {
    tipo: "recurso", url: `${SITE}/recursos`, id: null,
    voz: "Libros gratis y recursos, en jgonzalez punto app.",
    texto: "Libros gratis y recursos: jgonzalez.app/recursos",
  },
  toolkit: {
    tipo: "kit", url: `${SITE}/the-toolkit`, id: null,
    voz: "Kits y plantillas de datos, en jgonzalez punto app, The Toolkit.",
    texto: "Kits y plantillas de datos: jgonzalez.app/the-toolkit",
  },
  libro_5min: {
    tipo: "libro", id: "los-primeros-5-minutos-revelan-tu-seniority",
    voz: "Escribí un manual gratis de diez páginas sobre los primeros cinco minutos de una reunión. Está en jgonzalez punto app.",
    texto: "Manual gratis de 10 páginas sobre los primeros 5 minutos de una reunión",
  },
  libro_cognitivo: {
    tipo: "libro", id: "control-cognitivo-empresarial", vistaPreviaGratis: true,
    voz: "Escribí un libro sobre quién decide de verdad en una organización: Control Cognitivo Empresarial. Las primeras páginas son gratis en jgonzalez punto app.",
    texto: "Escribí un libro sobre quién decide de verdad en una organización: «Control Cognitivo Empresarial» — las primeras páginas se leen gratis",
  },
};
// compatibilidad con la versión anterior
PROMOS.control_cognitivo = PROMOS.libro_cognitivo;

/* Preferencias por línea editorial; `sugerirPromo` evita repetir las últimas. */
const PREFERENCIAS = {
  "A": ["sitio", "biblioteca", "perfil_ia"],
  "B": ["libro_cognitivo", "perfil_ia", "proyectos", "libro_5min"],
  "C": ["libro_5min", "sitio", "biblioteca"],
  "IA": ["perfil_ia", "proyectos", "toolkit", "sitio"],
};
export function sugerirPromo(linea = "", ultimas = []) {
  const k = /^IA/i.test(linea) ? "IA" : (linea.trim()[0] || "").toUpperCase();
  const lista = PREFERENCIAS[k] || ["sitio", "biblioteca", "perfil_ia"];
  const evitar = new Set(ultimas.slice(-2));
  return lista.find((x) => !evitar.has(x)) || lista[0];
}

export function urlDe(id) {
  const c = catalogo().find((x) => x.id === id);
  if (!c) throw new Error(`Recurso no existe en el catálogo: ${id}`);
  return c.url;
}

export function urlPromo(clave) {
  const p = PROMOS[clave];
  if (!p) throw new Error(`Promo desconocida: ${clave}`);
  return p.id ? urlDe(p.id) : p.url;
}

const TAGS_BASE = ["#liderazgo", "#toma_de_decisiones"];

/** Texto de publicación por plataforma. `promo` ∈ claves de PROMOS. */
export function descripcion(plataforma, { gancho, promo = "libro_cognitivo", hashtags = [], tagsBase = TAGS_BASE } = {}) {
  const p = PROMOS[promo];
  if (!p) throw new Error(`Promo desconocida: ${promo}`);
  const url = urlPromo(promo).replace("https://", "");
  const tags = [...tagsBase, ...hashtags].join(" ");
  const cta = p.id ? `${p.texto}: ${url}` : p.texto;
  const biblio = promo === "biblioteca" ? "" : `\nLibros gratis y recursos: ${SITE.replace("https://", "")}/recursos`;
  switch (plataforma) {
    case "facebook": return `${gancho}\n\n${cta}${biblio}\n\n${tags}`;
    case "tiktok": return `${gancho}\n\nMás en jgonzalez.app\n${tags}`;
    case "linkedin": return `${gancho}\n\n${cta}${biblio}`;
    default: throw new Error(`Plataforma desconocida: ${plataforma}`);
  }
}
