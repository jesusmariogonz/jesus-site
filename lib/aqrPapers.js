/* ============================================================
   Papers científicos generados por el proceso de AQR (Autonomous
   Quant Researcher) — distinto de content/blog: esto no es
   editorial, son preprints de métodos construidos a partir de los
   resultados acumulados del pipeline (ver lib/aqr/engine/publicarAbierto.js
   para las fichas por hipótesis individual, que viven en el repo
   aqr-open-research, no aquí). Mismo patrón de lectura que
   lib/posts.js (gray-matter sobre content/<carpeta>), simplificado:
   sin campos editoriales (postura, tags, mundo, etc.) que no aplican.
   ============================================================ */

import fs from "fs";
import path from "path";
import matter from "gray-matter";

const papersDir = path.join(process.cwd(), "content", "aqr-papers");

export function getAqrPapers() {
  if (!fs.existsSync(papersDir)) return [];
  return fs
    .readdirSync(papersDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const raw = fs.readFileSync(path.join(papersDir, f), "utf8");
      const { data, content } = matter(raw);
      return {
        slug,
        titulo: data.titulo || slug,
        tituloOriginal: data.tituloOriginal || data.titulo || slug,
        fecha: data.fecha || "2026-01-01",
        autores: data.autores || "",
        // "preprint" | "en-revision" | "publicado" — solo informativo,
        // no cambia nada del renderizado.
        estado: data.estado || "preprint",
        pdf: data.pdf || null,
        fuenteRepo: data.fuenteRepo || null,
        resumen: data.resumen || "",
        hallazgos: Array.isArray(data.hallazgos) ? data.hallazgos : [],
        content,
      };
    })
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

export function getAqrPaper(slug) {
  return getAqrPapers().find((p) => p.slug === slug) || null;
}
