// Corre Doctor Blog sobre este sitio y guarda un resumen para /proyectos/neuromapa.
// Uso: node scripts/doctor-blog-sitio.mjs
import fs from "node:fs";
import { analizar } from "../doctor-blog/src/doctor.mjs";

const r = analizar({ dir: "content/blog", base: "/blog/", siteUrl: "https://jgonzalez.app" });
const ejemplos = r.islas
  .filter((x) => x.sugerencias.length)
  .sort((a, b) => b.sugerencias[0].puntaje - a.sugerencias[0].puntaje)
  .slice(0, 6);
fs.writeFileSync("data/doctor-blog-sitio.json", JSON.stringify({ generado: "2026-12-14", resumen: r.resumen, ejemplos }, null, 1));
console.log(r.resumen);
