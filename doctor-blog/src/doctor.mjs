import fs from "node:fs";
import path from "node:path";
import { leerFrontmatter } from "./frontmatter.mjs";

export const OPCIONES = {
  dir: "content/blog",        // carpeta con los .md / .mdx
  base: "/blog/",             // prefijo de la URL de una nota; slug = nombre del archivo
  siteUrl: "",                // ej. "https://midominio.com": los enlaces absolutos solo cuentan si empiezan así
  campoTitulo: "titulo",
  campoTags: "tags",
  campoCategoria: "categoria",
  campoOculta: "oculta",      // si vale true, la nota se ignora
  minTags: 2,                 // etiquetas en común para sugerir un enlace
  minJaccard: 0.2,
  sugerenciasPorNota: 3,
  seriePalabras: 3,           // no sugerir entre notas cuyo slug empieza igual (series recurrentes); 0 = no filtrar
};

const norm = (s) => String(s).toLowerCase().trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function cargarNotas(opt) {
  const o = { ...OPCIONES, ...opt };
  const notas = [];
  notas.ocultas = new Set(); // existen como página, pero no entran al análisis
  for (const f of fs.readdirSync(o.dir).filter((x) => /\.mdx?$/.test(x)).sort()) {
    const { datos, cuerpo } = leerFrontmatter(fs.readFileSync(path.join(o.dir, f), "utf8"));
    if (datos[o.campoOculta] === true) { notas.ocultas.add(f.replace(/\.mdx?$/, "")); continue; }
    const tags = Array.isArray(datos[o.campoTags]) ? datos[o.campoTags] : [];
    notas.push({
      slug: f.replace(/\.mdx?$/, ""),
      titulo: datos[o.campoTitulo] ? String(datos[o.campoTitulo]) : "",
      categoria: datos[o.campoCategoria] ? String(datos[o.campoCategoria]) : "",
      tags: [...new Set(tags.map(norm))],
      cuerpo,
    });
  }
  return notas;
}

export function analizar(opt = {}, notasDadas) {
  const o = { ...OPCIONES, ...opt };
  const notas = notasDadas ?? cargarNotas(o);
  const porSlug = new Map(notas.map((n, i) => [n.slug, i]));
  const sitio = o.siteUrl ? `(?:${esc(o.siteUrl.replace(/\/$/, ""))})?` : "";
  // Sin siteUrl solo se leen enlaces relativos (/blog/slug): un enlace a https://otro.com/blog/x NO es una nota tuya.
  const reBase = new RegExp(`\\]\\(${sitio}${esc(o.base)}([A-Za-z0-9_\\-]+)\\/?(?=[)#?\\s"'])`, "g"); // el slug termina en ) # ? o espacio: así /blog/foto.jpg o /blog/carpeta/x no cuentan
  const ocultas = notas.ocultas ?? new Set();
  const reWiki = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;

  const enlaces = new Set(); // "a>b"
  const rotos = [];
  notas.forEach((n, i) => {
    const destinos = new Set();
    for (const m of n.cuerpo.matchAll(reBase)) destinos.add(m[1]);
    for (const m of n.cuerpo.matchAll(reWiki)) destinos.add(m[1].trim());
    for (const d of destinos) {
      const j = porSlug.get(d);
      if (j === undefined && ocultas.has(d)) continue;
      if (j === undefined) rotos.push({ desde: n.slug, hacia: d });
      else if (j !== i) enlaces.add(`${i}>${j}`);
    }
  });

  const entrantes = new Array(notas.length).fill(0);
  const salientes = new Array(notas.length).fill(0);
  for (const e of enlaces) { const [a, b] = e.split(">").map(Number); salientes[a]++; entrantes[b]++; }
  const enlazadas = (a, b) => enlaces.has(`${a}>${b}`) || enlaces.has(`${b}>${a}`);

  const prefijo = (slug) => slug.split("-").slice(0, o.seriePalabras).join("-");
  const sets = notas.map((n) => new Set(n.tags));
  const sugerir = (i) => {
    const cand = [];
    for (let j = 0; j < notas.length; j++) {
      if (j === i || enlazadas(i, j)) continue;
      if (o.seriePalabras > 0 && prefijo(notas[i].slug) === prefijo(notas[j].slug)) continue;
      const comunes = [...sets[i]].filter((t) => sets[j].has(t));
      if (comunes.length < o.minTags) continue;
      const jac = comunes.length / (sets[i].size + sets[j].size - comunes.length);
      if (jac < o.minJaccard) continue;
      const misma = notas[i].categoria && notas[i].categoria === notas[j].categoria;
      cand.push({ slug: notas[j].slug, titulo: notas[j].titulo, puntaje: +Math.min(1, jac + (misma ? 0.05 : 0)).toFixed(2), comunes });
    }
    return cand.sort((p, q) => q.puntaje - p.puntaje).slice(0, o.sugerenciasPorNota);
  };

  const islas = [];
  notas.forEach((n, i) => {
    if (entrantes[i] === 0 && salientes[i] === 0) islas.push({ slug: n.slug, titulo: n.titulo, categoria: n.categoria, sugerencias: sugerir(i) });
  });
  const incompletas = notas.filter((n) => !n.titulo || n.tags.length === 0)
    .map((n) => ({ slug: n.slug, falta: [!n.titulo && "título", n.tags.length === 0 && "etiquetas"].filter(Boolean) }));

  return {
    resumen: {
      notas: notas.length,
      enlacesInternos: enlaces.size,
      islas: islas.length,
      islasConSugerencia: islas.filter((x) => x.sugerencias.length).length,
      sinEntrantes: entrantes.filter((x) => x === 0).length,
      enlacesRotos: rotos.length,
      incompletas: incompletas.length,
    },
    islas,
    rotos,
    incompletas,
    opciones: { base: o.base, minTags: o.minTags, minJaccard: o.minJaccard },
  };
}

export function textoInforme(r, max = 15) {
  const s = r.resumen;
  const L = [];
  L.push("DOCTOR BLOG", "");
  L.push(`Notas revisadas:          ${s.notas}`);
  L.push(`Enlaces internos:         ${s.enlacesInternos}`);
  L.push(`Islas (sin enlaces):      ${s.islas}  (${((s.islas / Math.max(1, s.notas)) * 100).toFixed(0)} %)`);
  L.push(`  …con sugerencia:        ${s.islasConSugerencia}`);
  L.push(`Sin enlaces entrantes:    ${s.sinEntrantes}`);
  L.push(`Enlaces rotos:            ${s.enlacesRotos}`);
  L.push(`Con título o tags vacíos: ${s.incompletas}`, "");
  if (r.rotos.length) {
    L.push("ENLACES ROTOS");
    r.rotos.slice(0, max).forEach((x) => L.push(`  ${x.desde} → ${x.hacia}`));
    L.push("");
  }
  const con = r.islas.filter((x) => x.sugerencias.length).sort((a, b) => b.sugerencias[0].puntaje - a.sugerencias[0].puntaje);
  if (con.length) {
    L.push(`ISLAS CON SUGERENCIA (las ${Math.min(max, con.length)} más claras)`);
    con.slice(0, max).forEach((x) => {
      L.push(`  ${x.slug}`);
      x.sugerencias.forEach((g) => L.push(`      ↔ ${g.slug}  [${g.puntaje}] comparten: ${g.comunes.join(", ")}`));
    });
    L.push("");
  }
  L.push("Las sugerencias son una heurística por etiquetas: revisa cada par antes de enlazarlo.");
  return L.join("\n");
}

export function markdownInforme(r, max = 25) {
  const s = r.resumen;
  const L = ["# Informe de Doctor Blog", ""];
  L.push(`- Notas: **${s.notas}** · enlaces internos: **${s.enlacesInternos}** · islas: **${s.islas}** · enlaces rotos: **${s.enlacesRotos}**`, "");
  if (r.rotos.length) { L.push("## Enlaces rotos", ""); r.rotos.forEach((x) => L.push(`- \`${x.desde}\` → \`${x.hacia}\``)); L.push(""); }
  L.push("## Islas con sugerencia de enlace", "");
  r.islas.filter((x) => x.sugerencias.length).slice(0, max).forEach((x) => {
    L.push(`### ${x.titulo || x.slug}`, `\`${x.slug}\``, "");
    x.sugerencias.forEach((g) => L.push(`- ${g.titulo || g.slug} (\`${g.slug}\`) — puntaje ${g.puntaje}; etiquetas: ${g.comunes.join(", ")}`));
    L.push("");
  });
  L.push("> Las sugerencias son una heurística por etiquetas, no una relación editorial. Revísalas.");
  return L.join("\n");
}
