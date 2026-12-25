// Genera experiments/TWO-002/context_research_lab.md a partir del catálogo REAL del Research Lab del sitio
// (lib/research/experimentos.js). Copia los campos tal cual; no resume ni agrega cifras.
// Uso (desde la raíz del repositorio del sitio): node project-two/scripts/build_market_context.mjs
import fs from "node:fs";
import { EXPERIMENTOS } from "../../lib/research/experimentos.js";

const ESTADO = { EXPERIMENTAL: "en curso", VALIDATED: "validado", REJECTED: "rechazado", INCONCLUSIVE: "inconcluso", MIXED: "mixto" };
const L = ["CONTEXTO: RESEARCH LAB DE jgonzalez.app (experimentos publicados por el autor del sitio; fecha de corte 2026-12-24).",
           "Son datos reales de ese laboratorio. No hay otras cifras disponibles: no inventes ninguna.", ""];
for (const e of EXPERIMENTOS) {
  L.push(`### ${e.id} · ${e.nombre} · estado: ${ESTADO[e.estado] || e.estado} (${e.fecha})`,
         `Hallazgo: ${e.hallazgo}`, "");
}
const out = L.join("\n").trim() + "\n";
fs.mkdirSync("project-two/experiments/TWO-002", { recursive: true });
fs.writeFileSync("project-two/experiments/TWO-002/context_research_lab.md", out);
console.log(`${EXPERIMENTOS.length} experimentos · ${out.length} caracteres`);
