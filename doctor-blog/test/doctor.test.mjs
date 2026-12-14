import test from "node:test";
import assert from "node:assert/strict";
import { analizar } from "../src/doctor.mjs";
import { leerFrontmatter } from "../src/frontmatter.mjs";

const r = analizar({ dir: new URL("./fixture", import.meta.url).pathname });

test("frontmatter: escalares, comillas y listas", () => {
  const { datos } = leerFrontmatter("---\ntitulo: 'Hola'\ntags: [a, b]\noculta: true\nl:\n  - x\n  - y\n---\ncuerpo");
  assert.equal(datos.titulo, "Hola"); assert.deepEqual(datos.tags, ["a", "b"]);
  assert.equal(datos.oculta, true); assert.deepEqual(datos.l, ["x", "y"]);
});
test("ignora notas ocultas", () => assert.equal(r.resumen.notas, 3));
test("detecta el enlace roto", () => assert.deepEqual(r.rotos, [{ desde: "a", hacia: "no-existe" }]));
test("cuenta enlaces internos reales", () => assert.equal(r.resumen.enlacesInternos, 1));
test("la nota sin enlaces es isla y sugiere a la afín", () => {
  const c = r.islas.find((x) => x.slug === "c");
  assert.ok(c); assert.equal(c.sugerencias[0].slug, "a");
});
test("no sugiere pares ya enlazados", () => {
  const b = r.islas.find((x) => x.slug === "b");
  assert.equal(b, undefined); // b recibe un enlace de a: no es isla
});

test("no confunde imágenes ni enlaces absolutos de otros sitios con notas", async () => {
  const { analizar: an } = await import("../src/doctor.mjs");
  const notas = [{ slug: "x", titulo: "X", categoria: "", tags: [], cuerpo: "![f](/blog/foto.jpg) [o](https://otro.com/blog/algo/) [i](/blog/carpeta/img.png)" }];
  assert.equal(an({}, notas).rotos.length, 0);
});

test("no sugiere entre notas de una misma serie (slug con el mismo comienzo)", async () => {
  const { analizar: an } = await import("../src/doctor.mjs");
  const mk = (slug) => ({ slug, titulo: slug, categoria: "a", tags: ["x", "y"], cuerpo: "" });
  const r2 = an({}, [mk("semana-en-mercados-01"), mk("semana-en-mercados-02"), mk("otra-nota-distinta")]);
  assert.equal(r2.islas.find((i) => i.slug === "semana-en-mercados-01").sugerencias.some((g) => g.slug === "semana-en-mercados-02"), false);
});
