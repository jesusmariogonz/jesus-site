// Genera data/neuromapa-sitio.json: el grafo de notas de jgonzalez.app.
// Nodos = notas visibles de content/blog. Aristas:
//   - "enlace": la nota enlaza a otra con ](/blog/slug) (misma regla que doctor-blog/)
//   - "tema":   afinidad por etiquetas (Jaccard >= 0.2 y >= 2 etiquetas en común),
//               solo las 3 mejores por nota, para no saturar el mapa.
// Las posiciones se precalculan aquí (fuerzas con semilla fija) para que el
// navegador no gaste tiempo en un layout y el resultado sea reproducible.
// Uso: node scripts/neuromapa-sitio.mjs
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const dir = path.join(process.cwd(), "content/blog");
const notas = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
  const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
  if (data.oculta === true) continue;
  const fecha = data.fecha instanceof Date ? data.fecha.toISOString().slice(0, 10) : String(data.fecha ?? "");
  notas.push({
    id: f.replace(/\.md$/, ""),
    t: String(data.titulo ?? f),
    c: String(data.categoria ?? "otra"),
    d: fecha,
    tags: (data.tags ?? []).map((x) => String(x).toLowerCase().trim()),
    body: content,
  });
}
const idx = new Map(notas.map((n, i) => [n.id, i]));

const aristas = new Map(); // "a|b" -> {a,b,k:'enlace'|'tema',w}
const poner = (a, b, k, w) => {
  if (a === b) return;
  const [x, y] = a < b ? [a, b] : [b, a];
  const key = `${x}|${y}`;
  const e = aristas.get(key);
  if (!e) aristas.set(key, { a: x, b: y, k, w });
  else if (k === "enlace") { e.k = "enlace"; e.w = Math.max(e.w, w); }
};

notas.forEach((n, i) => {
  const vistos = new Set();
  for (const m of n.body.matchAll(/\]\((?:https:\/\/jgonzalez\.app)?\/blog\/([A-Za-z0-9_-]+)\/?(?=[)#?\s"'])/g)) {
    const j = idx.get(m[1]);
    if (j !== undefined && !vistos.has(j)) { vistos.add(j); poner(i, j, "enlace", 1); }
  }
});

const sets = notas.map((n) => new Set(n.tags));
notas.forEach((n, i) => {
  const cand = [];
  notas.forEach((m, j) => {
    if (i === j) return;
    let inter = 0;
    for (const t of sets[i]) if (sets[j].has(t)) inter++;
    if (inter < 2) return;
    const jac = inter / (sets[i].size + sets[j].size - inter);
    if (jac >= 0.2) cand.push([j, jac]);
  });
  cand.sort((p, q) => q[1] - p[1]).slice(0, 3).forEach(([j, w]) => poner(i, j, "tema", +w.toFixed(2)));
});

const E = [...aristas.values()];
const grado = new Array(notas.length).fill(0);
E.forEach((e) => { grado[e.a]++; grado[e.b]++; });

// --- layout con semilla fija (mulberry32) ---
let s = 20261214;
const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cats = [...new Set(notas.map((n) => n.c))].sort();
const centro = Object.fromEntries(cats.map((c, k) => [c, [Math.cos((k / cats.length) * 2 * Math.PI) * 420, Math.sin((k / cats.length) * 2 * Math.PI) * 420]]));
const P = notas.map((n) => ({ x: centro[n.c][0] + (rnd() - 0.5) * 200, y: centro[n.c][1] + (rnd() - 0.5) * 200, vx: 0, vy: 0 }));
for (let it = 0; it < 300; it++) {
  const cool = 1 - it / 300;
  for (let i = 0; i < P.length; i++) {
    for (let j = i + 1; j < P.length; j++) {
      let dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d2 = dx * dx + dy * dy + 0.01;
      if (d2 > 90000) continue;
      const f = 900 / d2; const d = Math.sqrt(d2);
      dx = (dx / d) * f; dy = (dy / d) * f;
      P[i].vx += dx; P[i].vy += dy; P[j].vx -= dx; P[j].vy -= dy;
    }
  }
  for (const e of E) {
    const a = P[e.a], b = P[e.b];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) + 0.01;
    const f = (d - 40) * (e.k === "enlace" ? 0.02 : 0.008);
    a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
  }
  P.forEach((p, i) => {
    const [cx, cy] = centro[notas[i].c];
    p.vx += (cx - p.x) * 0.004; p.vy += (cy - p.y) * 0.004;
    p.x += Math.max(-8, Math.min(8, p.vx)) * cool; p.y += Math.max(-8, Math.min(8, p.vy)) * cool;
    p.vx *= 0.6; p.vy *= 0.6;
  });
}

const out = {
  generado: "2026-12-14",
  cats,
  nodos: notas.map((n, i) => ({ id: n.id, t: n.t, c: cats.indexOf(n.c), d: n.d, g: grado[i], x: Math.round(P[i].x), y: Math.round(P[i].y) })),
  aristas: E.map((e) => [e.a, e.b, e.k === "enlace" ? 1 : 0, e.w]),
};
fs.writeFileSync(path.join(process.cwd(), "data/neuromapa-sitio.json"), JSON.stringify(out));
const nl = E.filter((e) => e.k === "enlace").length;
console.log(`${out.nodos.length} notas · ${E.length} conexiones (${nl} enlaces, ${E.length - nl} por tema) · ${cats.length} categorías · sin conexión: ${grado.filter((g) => g === 0).length}`);
