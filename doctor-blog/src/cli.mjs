#!/usr/bin/env node
import fs from "node:fs";
import { analizar, textoInforme, markdownInforme } from "./doctor.mjs";

const AYUDA = `Doctor Blog — revisa los enlaces internos de un blog en Markdown.

Uso: node src/cli.mjs [opciones]

  --dir <carpeta>       Carpeta con los .md/.mdx            (por defecto: content/blog)
  --base <prefijo>      Prefijo de la URL de una nota       (por defecto: /blog/)
  --site-url <url>      Tu dominio, para contar enlaces absolutos a tus notas (ej. https://midominio.com)
  --tags <campo>        Campo de etiquetas del frontmatter  (por defecto: tags)
  --categoria <campo>   Campo de categoría                  (por defecto: categoria)
  --titulo <campo>      Campo de título                     (por defecto: titulo)
  --oculta <campo>      Campo que oculta una nota (= true)  (por defecto: oculta)
  --min-tags <n>        Etiquetas en común para sugerir     (por defecto: 2)
  --serie-palabras <n>  No sugerir entre slugs que empiezan igual (series); 0 = no filtrar (por defecto: 3)
  --formato <f>         texto | json | md                   (por defecto: texto)
  --salida <archivo>    Escribe el informe en un archivo
  --max <n>             Filas por sección en texto/md       (por defecto: 15)
  --falla-si-roto       Código de salida 1 si hay enlaces rotos (útil en CI)
`;
const a = process.argv.slice(2);
if (a.includes("-h") || a.includes("--help")) { console.log(AYUDA); process.exit(0); }
const val = (k, d) => { const i = a.indexOf(k); return i >= 0 && a[i + 1] ? a[i + 1] : d; };
const opt = { dir: val("--dir", "content/blog"), base: val("--base", "/blog/"), siteUrl: val("--site-url", ""), campoTags: val("--tags", "tags"),
  campoCategoria: val("--categoria", "categoria"), campoTitulo: val("--titulo", "titulo"), campoOculta: val("--oculta", "oculta"),
  minTags: Number(val("--min-tags", 2)), seriePalabras: Number(val("--serie-palabras", 3)) };
if (!fs.existsSync(opt.dir)) { console.error(`No existe la carpeta ${opt.dir}. Usa --dir.`); process.exit(2); }
const r = analizar(opt);
const max = Number(val("--max", 15));
const f = val("--formato", "texto");
const out = f === "json" ? JSON.stringify(r, null, 2) : f === "md" ? markdownInforme(r, max) : textoInforme(r, max);
const dest = val("--salida", null);
if (dest) fs.writeFileSync(dest, out + "\n"); else console.log(out);
if (a.includes("--falla-si-roto") && r.resumen.enlacesRotos > 0) process.exit(1);
