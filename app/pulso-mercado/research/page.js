import Link from "next/link";
import { absUrl } from "@/lib/site";
import ExperimentosShowcase from "@/components/ExperimentosShowcase";
import ResearchRegistro from "@/components/ResearchRegistro";
import { EXPERIMENTOS } from "@/lib/research/experimentos";
import { REGISTRO, ESTADOS, contarRegistro } from "@/lib/research/registro";
import {
  ESTRATEGIAS_TRADING,
  ESTRATEGIAS_CANDIDATAS,
  COLOR_ESTADO_ESTRATEGIA,
  ETIQUETA_ESTADO_ESTRATEGIA,
} from "@/lib/strategies/catalog";
import { getExperimento } from "@/lib/research/experimentos";
import { getExp005PaperPortfolio } from "@/lib/strategies/paper-portfolio";

export const metadata = {
  title: "Research Lab — Pulso de Mercado",
  description:
    "Todo lo investigado en Pulso de Mercado, ordenado y consultable: registro completo de experimentos con su veredicto, catálogo de estrategias probadas y descartadas, y el camino de la investigación a la ejecución.",
  alternates: { canonical: "/pulso-mercado/research" },
  openGraph: {
    type: "website",
    url: absUrl("/pulso-mercado/research"),
    title: "Research Lab — Pulso de Mercado",
  },
};

// Dominios de investigación propuestos. Cada uno es una categoría de
// preguntas, no todavía un cuerpo de experimentos — se listan sus
// métodos de referencia para que el visitante entienda el tipo de
// trabajo que entra en cada uno conforme se publique.
const DOMINIOS = [
  {
    slug: "volatility-research",
    nombre: "Volatility Research",
    resumen:
      "Cómo se comporta y se puede anticipar la volatilidad: memoria de la volatilidad realizada, agrupamiento de volatilidad y el premio por riesgo de varianza.",
    metodos: ["HAR-RV", "GARCH / EGARCH", "Realized Volatility", "Volatility Clustering"],
  },
  {
    slug: "return-predictability",
    nombre: "Return Predictability",
    resumen:
      "Si el retorno pasado de un activo contiene información útil sobre su retorno futuro, y en qué horizontes y condiciones.",
    metodos: ["Time-Series Momentum", "Cross-Sectional Momentum", "Mean Reversion", "Overnight vs. Intraday"],
  },
  {
    slug: "market-regimes",
    nombre: "Market Regimes",
    resumen:
      "Si los mercados transitan entre estados estadísticamente distintos (ej. alta/baja volatilidad, tendencia/lateral) y si ese estado se puede detectar a tiempo, no solo describir después.",
    metodos: ["Hidden Markov Models", "Gaussian Mixture Models", "Markov Switching", "Change Point Detection"],
  },
  {
    slug: "market-anomalies",
    nombre: "Market Anomalies",
    resumen:
      "Patrones documentados en la literatura (efectos de calendario, anomalía overnight, baja volatilidad) y si sobreviven al aplicarse al universo de activos de este proyecto, con costos reales.",
    metodos: ["Calendar Effects", "Overnight Anomaly", "Low Volatility Anomaly", "Correlation Anomalies"],
  },
  {
    slug: "factor-research",
    nombre: "Factor Research",
    resumen:
      "Qué variables explican de forma sistemática la diferencia de retornos entre activos, más allá de una sola estrategia — factores de riesgo observables y latentes.",
    metodos: ["Risk Factors", "Latent Factors", "IPCA", "Factor Timing"],
  },
  {
    slug: "financial-ml",
    nombre: "Financial Machine Learning",
    resumen:
      "Modelos de aprendizaje automático aplicados a series financieras, con el mismo estándar de validación fuera de muestra que cualquier otro candidato — nunca una caja negra sin auditoría.",
    metodos: ["XGBoost", "Random Forest", "Bayesian Models", "Meta-labeling"],
  },
  {
    slug: "trend-following-funds",
    nombre: "Fondos de seguimiento de tendencia",
    resumen:
      "Cómo se comportan las estrategias sistemáticas de seguimiento de tendencia (CTA / managed futures) frente a acciones y bonos tradicionales — si aportan diversificación real en crisis ('crisis alpha') y si sus reglas, en gran parte públicas, se pueden replicar con instrumentos líquidos.",
    metodos: ["CTA / Managed Futures", "Time-Series Momentum Multi-Activo", "Crisis Alpha", "Replicación de Reglas Públicas"],
  },
  {
    slug: "pattern-recognition",
    nombre: "Patrones reconocibles para subir y bajar",
    resumen:
      "Si patrones de precio visualmente reconocibles (banderas, triángulos, cabeza-hombros, rupturas de rango) tienen poder predictivo real sobre la dirección futura del precio, más allá de la narrativa que se les atribuye después de los hechos.",
    metodos: ["Chart Patterns", "Candlestick Patterns", "Breakout Detection", "Template Matching"],
  },
];

const ETIQUETAS_ESTADO = ["EXPERIMENTAL", "VALIDATED", "REJECTED", "INCONCLUSIVE"];

function Badge({ estado }) {
  return (
    <span
      className="exp-badge"
      style={{
        color: COLOR_ESTADO_ESTRATEGIA[estado],
        borderColor: COLOR_ESTADO_ESTRATEGIA[estado],
        background: `color-mix(in srgb, ${COLOR_ESTADO_ESTRATEGIA[estado]} 12%, var(--surface))`,
      }}
    >
      {ETIQUETA_ESTADO_ESTRATEGIA[estado]}
    </span>
  );
}

export default async function ResearchLabPage() {
  const c = contarRegistro();
  const paper = await getExp005PaperPortfolio();
  const retiradas = ESTRATEGIAS_TRADING.filter((s) => s.estado === "RETIRADA");
  const descartadas = ESTRATEGIAS_TRADING.filter((s) => s.estado === "DESCARTADA");
  const contadores = [
    ["VALIDATED", "Validados"],
    ["INCONCLUSIVE", "Inconclusos"],
    ["MIXED", "Mixtos"],
    ["REJECTED", "Rechazados"],
    ["EXPERIMENTAL", "En curso / exploratorios"],
    ["CLOSED", "Cerrados sin veredicto"],
    ["PROPOSAL", "Propuestas / bloqueados"],
  ];

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado">Pulso de Mercado</Link> · Research Lab
        </span>
        <h1>Research Lab</h1>
        <nav className="trading-subnav" style={{ marginTop: 6, marginBottom: 20 }}>
          <a href="#registro">Registro de experimentos ↓</a>
          <a href="#estrategias">Estrategias probadas ↓</a>
          <a href="#agenda">Agenda de investigación ↓</a>
          <Link href="/pulso-mercado/trading">Trading Algorítmico →</Link>
        </nav>
        <p className="activo-descripcion">
          Aquí vive todo lo que se ha investigado en Pulso de Mercado: {REGISTRO.length} experimentos
          registrados, el catálogo de estrategias que se probaron o se descartaron, y el camino que
          sigue una idea hasta llegar —o no— a ejecución. El estándar es el mismo para todos: un
          hallazgo no cuenta como válido sin validación fuera de muestra, y un resultado negativo se
          documenta igual que uno positivo — es conocimiento, no un fracaso que se oculta. Lo que hoy
          opera (en cuenta demo) está en{" "}
          <Link href="/pulso-mercado/trading">Trading Algorítmico</Link>.
        </p>

        <div className="research-lab-counters">
          {contadores.map(([k, etiqueta]) => (
            <div key={k} className="research-lab-counter">
              <span className="research-lab-counter-valor" style={{ color: ESTADOS[k].color }}>{c[k]}</span>
              <span className="research-lab-counter-etiqueta">{etiqueta}</span>
            </div>
          ))}
        </div>

        <div className="rr-callout">
          <strong>Lectura honesta del tablero:</strong> ninguna hipótesis ha alcanzado la etiqueta{" "}
          <em>Validado</em>. Las más cercanas fueron EXP-008 (mejor DSR 0.822 tras corregir por 300
          configuraciones; umbral 0.95) y EXP-005 (DSR 0.534; umbral 0.95), ambas inconclusas. Los
          rechazos también informan: varios candidatos parecían ganadores en muestra y los atrapó la
          corrección por múltiples pruebas (DSR) o el placebo. Las cifras de estos
          experimentos son resultados de investigación con datos históricos, no rendimientos
          garantizados ni recomendaciones de inversión.
        </div>

        <div className="activo-bloque" id="informes">
          <h2>Informes completos</h2>
          <p className="activo-descripcion">
            Los experimentos con reporte propio en este sitio: pregunta, método, criterios fijados
            antes de ver resultados y veredicto. Pasa el mouse sobre una tarjeta para ver más.
          </p>
          <ExperimentosShowcase experimentos={EXPERIMENTOS} />
        </div>

        <div className="activo-bloque" id="registro">
          <h2>Registro completo de experimentos</h2>
          <p className="activo-descripcion">
            Todos los experimentos de{" "}
            <a href="https://github.com/jesusmariogonz/pulso-research-lab" target="_blank" rel="noopener noreferrer">
              pulso-research-lab
            </a>
            , agrupados por veredicto. Filtra por tema o busca por palabra. Cada fila resume el
            veredicto tal como está escrito en su documento de resultados y enlaza a la fuente.
          </p>
          <ResearchRegistro registro={REGISTRO} />
        </div>

        <div className="activo-bloque" id="estrategias">
          <h2>Estrategias: de la investigación a la ejecución</h2>
          <p className="activo-descripcion">
            Ninguna estrategia salta directo de un hallazgo a capital. Cuatro etapas:
          </p>
          <div className="strategy-pipeline">
            <div className="strategy-pipeline-paso">
              <span className="strategy-pipeline-emoji">🔵</span>
              <strong>Research</strong>
              <span>Un experimento encuentra (o descarta) una señal, con criterios fijados de antemano.</span>
            </div>
            <span className="strategy-pipeline-flecha">→</span>
            <div className="strategy-pipeline-paso">
              <span className="strategy-pipeline-emoji">🟡</span>
              <strong>Candidata</strong>
              <span>El hallazgo se formaliza como una regla concreta de entrada/salida, todavía sin capital.</span>
            </div>
            <span className="strategy-pipeline-flecha">→</span>
            <div className="strategy-pipeline-paso">
              <span className="strategy-pipeline-emoji">🟡</span>
              <strong>Paper Lab</strong>
              <span>Cartera virtual independiente con su propio capital, benchmark y métricas (hoy: EXP-005).</span>
            </div>
            <span className="strategy-pipeline-flecha">→</span>
            <div className="strategy-pipeline-paso">
              <span className="strategy-pipeline-emoji">🟢</span>
              <strong>Ejecución demo</strong>
              <span>
                Cuenta demo de eToro con reglas fijas y bitácora diaria: EXP-014 en{" "}
                <Link href="/pulso-mercado/trading">Trading Algorítmico</Link>. Ninguna ha pasado a dinero real.
              </span>
            </div>
          </div>

          <h3 id="paper" style={{ marginTop: 28 }}>Paper Lab</h3>
          {paper ? (
            <p className="activo-descripcion">
              Cartera virtual de EXP-005 (Reverse Winners) sobre el bucket congelado, sin reoptimizar.
              Al cierre de {paper.historial_diario.at(-1).fecha}: equity{" "}
              <strong>${paper.equity_actual.toFixed(2)}</strong> ({paper.retorno_acumulado_pct >= 0 ? "+" : ""}
              {paper.retorno_acumulado_pct.toFixed(2)}%), {paper.n_posiciones_abiertas} posiciones
              abiertas.{" "}
              <Link href="/pulso-mercado/research/exp-005-reverse-winners#paper">Ver el detalle completo →</Link>
            </p>
          ) : (
            <p className="activo-descripcion">
              La cartera todavía no ha corrido — ver{" "}
              <Link href="/pulso-mercado/research/exp-005-reverse-winners#paper">EXP-005</Link>.
            </p>
          )}

          <h3 style={{ marginTop: 28 }}>Probadas y descartadas</h3>
          <p className="activo-descripcion">
            No se borran: cada una se midió con la misma metodología que las vigentes y se descartó
            por evidencia, no por intuición.
          </p>
          <div className="prose" style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr><th>ID</th><th>Estrategia</th><th>Origen</th><th>Por qué se descartó</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {descartadas.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td><Link href={s.href}>{s.nombre}</Link></td>
                    <td>{s.origen}</td>
                    <td style={{ fontSize: ".85rem" }}>{s.evidencia}</td>
                    <td><Badge estado={s.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginTop: 28 }}>Sistema anterior (3 buckets) — retirado</h3>
          <p className="activo-descripcion">
            Las estrategias del motor de trading previo se cerraron el 18-dic-2026 y fueron
            reemplazadas por EXP-014. Se conservan aquí como registro histórico; su cierre está
            documentado íntegro en la{" "}
            <Link href="/pulso-mercado/trading/bitacora">bitácora</Link>.
          </p>
          <div className="prose" style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr><th>ID</th><th>Estrategia</th><th>Bucket</th><th>Origen</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {retiradas.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>
                      <Link href={s.href}>{s.nombre}</Link>
                      <br />
                      <span style={{ color: "var(--text-dim)", fontSize: ".85rem" }}>{s.resumen}</span>
                    </td>
                    <td>{s.bucket}</td>
                    <td>{s.origen}</td>
                    <td><Badge estado={s.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginTop: 28 }}>Candidatas de investigación</h3>
          <div className="prose" style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr><th>Experimento</th><th>Candidata</th><th>Etapa</th><th>Veredicto</th></tr>
              </thead>
              <tbody>
                {ESTRATEGIAS_CANDIDATAS.map((cand) => {
                  const exp = getExperimento(cand.expSlug);
                  if (!exp) return null;
                  return (
                    <tr key={cand.expSlug}>
                      <td><Link href={`/pulso-mercado/research/${exp.slug}`}>{exp.id}</Link></td>
                      <td>{cand.nombre}</td>
                      <td style={{ fontSize: ".85rem" }}>{cand.etapa}</td>
                      <td>
                        <span className={`exp-estado exp-estado--${exp.estado.toLowerCase()}`}>{exp.estado}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="activo-bloque" id="agenda">
          <h2>Agenda de investigación</h2>
          <p className="activo-descripcion">
            Categorías de preguntas que el laboratorio planea investigar. Listar un dominio aquí no
            implica que ya exista un experimento corrido — es el mapa de lo pendiente, no un
            catálogo de resultados.
          </p>
          <div className="research-domains-grid">
            {DOMINIOS.map((d) => (
              <div key={d.slug} className="research-domain-card">
                <h3>{d.nombre}</h3>
                <p>{d.resumen}</p>
                <div className="research-domain-metodos">
                  {d.metodos.map((m) => (
                    <span key={m} className="research-domain-metodo">{m}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="activo-bloque">
          <h2>Cómo se etiqueta cada resultado</h2>
          <p className="activo-descripcion">
            Para no confundir un resultado experimental con uno probado, cada hallazgo lleva una
            etiqueta visible junto a su fecha y período de datos: <strong>Validado</strong> (supera
            el umbral de significancia fuera de muestra), <strong>Inconcluso</strong> (prometedor
            pero sin cruzar el umbral), <strong>Mixto</strong> (varias pruebas independientes con
            resultados distintos), <strong>Rechazado</strong> (no supera benchmarks o su DSR está
            bajo el umbral de rechazo) y <strong>En curso / exploratorio</strong>. Un hallazgo
            validado no se convierte automáticamente en estrategia de ejecución: debe superar
            además los controles de riesgo y la validación walk-forward de la{" "}
            <Link href="/pulso-mercado/trading/investigacion">Investigación y metodología</Link>.
          </p>
        </div>

        <p style={{ marginTop: 32 }}>
          <Link href="/pulso-mercado">← Volver a Pulso de Mercado</Link>
        </p>
      </div>
    </section>
  );
}
