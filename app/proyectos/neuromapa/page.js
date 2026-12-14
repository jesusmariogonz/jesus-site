import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import NeuromapaGrafo from "@/components/NeuromapaGrafo";
import { absUrl } from "@/lib/site";

export const metadata = {
  title: "Neuromapa del sitio — el mapa de mis notas",
  description:
    "Mapa interactivo de las notas de jgonzalez.app y sus conexiones: enlaces entre notas y afinidad por etiquetas, diseñado para seguir siendo legible con cientos de notas.",
  alternates: { canonical: "/proyectos/neuromapa" },
  openGraph: { type: "article", url: absUrl("/proyectos/neuromapa"), title: "Neuromapa del sitio" },
};

const datos = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/neuromapa-sitio.json"), "utf8"));
const doctor = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/doctor-blog-sitio.json"), "utf8"));
const REPO = "https://github.com/jesusmariogonz/jesus-site";

export default function Neuromapa() {
  const enlaces = datos.aristas.filter((a) => a[2] === 1).length;
  const gEnl = datos.nodos.map(() => 0);
  datos.aristas.forEach(([a, b, e]) => { if (e === 1) { gEnl[a]++; gEnl[b]++; } });
  const sinEnlace = gEnl.filter((g) => g === 0).length;
  const sinNada = datos.nodos.filter((n) => n.g === 0).length;
  const pct = (x) => Math.round((x / datos.nodos.length) * 100);
  const porCat = datos.cats.map((c, i) => {
    const ns = datos.nodos.filter((n) => n.c === i);
    return { c, total: ns.length, aisladas: ns.filter((n) => n.g === 0).length };
  });
  const cat = (c) => porCat.find((x) => x.c === c);
  const op = cat("opinion"), geo = cat("geopolitics");
  return (
    <section className="section">
      <div className="container">
        <p><Link href="/proyectos">← Proyectos</Link></p>
        <header>
          <span className="sql-meta">proyecto independiente · prototipo</span>
          <h1>Neuromapa del sitio</h1>
          <p className="pmap-intro">
            <strong>
              Un blog se lee nota por nota, pero nadie ve el archivo completo. Este mapa lo muestra: {datos.nodos.length} notas,
              qué conversa con qué, y qué quedó aislado.
            </strong>
          </p>
          <p className="pmap-intro">
            La primera lectura ya dice algo que la lista de notas nunca mostró: {sinEnlace} notas ({pct(sinEnlace)} %) ni enlazan
            ni son enlazadas por otra, y los enlaces se concentran en los resúmenes de Pulso de Mercado. Es un archivo
            que por fin se ve a sí mismo.
          </p>
          <p className="pmap-intro">
            La idea nació de <a href="https://github.com/lumiel777/neuromapa" rel="noopener">Neuromapa</a>, un plugin MIT de
            Cristofer Bonifacio que dibuja la memoria de Claude Code como un cerebro 3D y la revisa con un “doctor” de notas
            obsoletas. Aquí se aplica la misma intuición al archivo de este sitio, con código propio: no usa el suyo.
          </p>
        </header>

        <NeuromapaGrafo datos={datos} />

        <div className="prose">
          <h2>Lo que el mapa ya reveló</h2>
          <ul>
            <li><strong>{pct(sinEnlace)} % de las notas son islas editoriales:</strong> {sinEnlace} de {datos.nodos.length} no tienen ningún enlace entrante ni saliente hacia otra nota.</li>
            <li><strong>Los hilos están concentrados:</strong> las notas más enlazadas son los resúmenes semanales y mensuales de Pulso de Mercado.</li>
            <li>
              <strong>Opinión y geopolítica son lo más suelto:</strong> {op.aisladas} de {op.total} notas de opinión y {geo.aisladas} de {geo.total} de
              geopolítica no se conectan con nada, ni por enlace ni por etiquetas. Es una observación sobre el archivo, no un juicio sobre su calidad.
            </li>
            <li>Con los criterios actuales, {sinNada} notas ({pct(sinNada)} %) quedan sin ninguna conexión.</li>
          </ul>
        </div>

        <div className="prose">
          <h2>Doctor Blog: del diagnóstico a la receta</h2>
          <p>
            El mapa muestra el problema; el <strong>Doctor Blog</strong> propone qué hacer. Es una herramienta de línea de
            comandos, sin dependencias y de solo lectura, que revisa los enlaces internos de un blog en Markdown y reporta tres
            cosas: <strong>islas</strong> (notas sin enlaces entrantes ni salientes), <strong>enlaces rotos</strong> y{" "}
            <strong>sugerencias de enlace</strong> con el motivo de cada una. No modifica tus notas.
          </p>
          <p>
            En este sitio: {doctor.resumen.islas} islas de {doctor.resumen.notas} notas; para {doctor.resumen.islasConSugerencia} de
            ellas encontró al menos una nota afín a la que enlazarla, y {doctor.resumen.enlacesRotos} enlaces internos rotos. Ejemplos de lo que sugiere:
          </p>
          <ul>
            {doctor.ejemplos.map((e) => (
              <li key={e.slug}>
                <Link href={`/blog/${e.slug}`}>{e.titulo}</Link> ↔ <Link href={`/blog/${e.sugerencias[0].slug}`}>{e.sugerencias[0].titulo}</Link>{" "}
                <small>(afinidad {e.sugerencias[0].puntaje}; etiquetas en común: {e.sugerencias[0].comunes.slice(0, 4).join(", ")})</small>
              </li>
            ))}
          </ul>
          <p>
            Las sugerencias son una heurística por etiquetas: dos notas con etiquetas parecidas no necesariamente dialogan, y cada par
            necesita criterio editorial. Tampoco está medido que enlazar más mejore lecturas o posicionamiento.
          </p>
          <h3>Úsalo en tu blog</h3>
          <p>
            Es código abierto (MIT), pensado para reutilizarse: funciona con cualquier carpeta de <code>.md</code>/<code>.mdx</code> con
            frontmatter (Next.js, Astro, Hugo, Jekyll, Obsidian…) y los nombres de campos y el prefijo de URL son configurables.
          </p>
          <pre><code>{`git clone ${REPO}.git
cd jesus-site/doctor-blog
node src/cli.mjs --dir ../mi-blog/content --base /blog/ --site-url https://midominio.com`}</code></pre>
          <p>
            Código, README y pruebas en <a href={`${REPO}/tree/main/doctor-blog`}>doctor-blog/</a>. Issues y pull requests bienvenidos.
          </p>
        </div>

        <div className="prose">
          <h2>Cómo se construye</h2>
          <p>
            Un script (<code>scripts/neuromapa-sitio.mjs</code>) lee el frontmatter de <code>content/blog/</code>,
            excluye las notas ocultas y genera <code>data/neuromapa-sitio.json</code> con la semilla de layout fija, así
            que el resultado es reproducible. Hay dos tipos de conexión:
          </p>
          <ul>
            <li><strong>Enlace</strong> ({enlaces}): una nota enlaza a otra con <code>/blog/…</code>. Es un hecho documentado en el texto.</li>
            <li>
              <strong>Tema</strong> ({datos.aristas.length - enlaces}): afinidad por etiquetas (índice de Jaccard ≥ 0.2 y al menos
              2 etiquetas en común), solo las 3 mejores por nota. Es una heurística mía, no una relación editorial: dos notas
              con etiquetas parecidas no necesariamente dialogan.
            </li>
          </ul>
          <h2>Qué se hizo para que no se sature</h2>
          <ul>
            <li>Por defecto solo se dibujan los enlaces explícitos; las conexiones por tema aparecen al explorar una nota (o con el interruptor).</li>
            <li>Etiquetas solo en las 25 notas más conectadas y con zoom; al seleccionar, también las de sus vecinas.</li>
            <li>Al enfocar una nota se atenúa todo lo demás; las categorías se apagan y la búsqueda resalta coincidencias.</li>
            <li>Las posiciones se precalculan: el navegador solo dibuja.</li>
          </ul>
          <h2>Límites</h2>
          <p>
            {datos.nodos.filter((n) => n.g === 0).length} notas no tienen ninguna conexión con los criterios actuales y
            quedan sueltas en su categoría. No se han medido tiempos de dibujo en dispositivos reales, y con una escala de
            miles de notas haría falta agrupar nodos o usar WebGL. Código en <a href={`${REPO}/blob/main/scripts/neuromapa-sitio.mjs`}>el repositorio</a>.
            Se regenera con <code>node scripts/neuromapa-sitio.mjs</code>.
          </p>
        </div>
      </div>
    </section>
  );
}
