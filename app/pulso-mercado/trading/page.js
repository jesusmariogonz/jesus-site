import Link from "next/link";
import { getTradingPublicSnapshot, TRADING_DISCLAIMER } from "@/lib/trading/public-snapshot";
import TradingPublicoExplorer from "@/components/TradingPublicoExplorer";
import { getUltimaSemana } from "@/lib/trading/resumen-semanal";
import { getExp005PaperPortfolio } from "@/lib/strategies/paper-portfolio";
import { absUrl } from "@/lib/site";

export const metadata = {
  title: "Trading Algorítmico — Pulso de Mercado",
  description:
    "Laboratorio público de investigación cuantitativa: backtesting, paper trading diario y gestión de riesgo de un sistema de inversión algorítmica, con resultados auditables y sin dinero real.",
  alternates: { canonical: "/pulso-mercado/trading" },
  openGraph: {
    type: "website",
    url: absUrl("/pulso-mercado/trading"),
    title: "Trading Algorítmico — Pulso de Mercado",
    description: TRADING_DISCLAIMER,
  },
};

function BloqueExplicativo({ resumen }) {
  const capitalTexto = resumen.monedaUSD
    ? "USD 1,000"
    : `$${resumen.capitalInicialTotal.toLocaleString("es-MX", { minimumFractionDigits: 2 })} MXN (equivalente a USD 1,000 al tipo de cambio del ${resumen.usdMxnRateFecha})`;
  return (
    <div className="trading-intro">
      <div className="trading-intro-grid">
        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Qué es esto</span>
          <h2>Un experimento de inversión cuantitativa, en público</h2>
          <p>
            Este es un proyecto personal: un sistema de trading sistemático que decide cuándo
            comprar y vender sin intervención manual diaria, siguiendo reglas fijas en vez de
            intuición. Aquí documento cómo se construyó, cómo se prueba y qué resultados reales
            va dando — con las ganancias y las pérdidas por igual. No es un servicio de señales
            ni una recomendación de inversión: es la bitácora pública de cómo investigo si un
            sistema así funciona antes de considerar arriesgar dinero real en él.
          </p>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Cómo está construido hoy</span>
          <h2>Tres portafolios de producción, cada uno con ID propio</h2>
          <p>
            El capital de referencia ({capitalTexto}) se divide en tres "buckets" <strong>🟢
            EN PRODUCCIÓN</strong>, cada uno con su propia estrategia, universo y límites de
            riesgo. Una estrategia candidata que todavía está en investigación o validación
            (como las de <Link href="/pulso-mercado/estrategias">Strategy Lab</Link>) no entra
            aquí como un cuarto bucket hasta que supere su propia etapa de prueba — nunca se
            mezcla capital de producción con capital de prueba.
          </p>
          <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Bucket</th>
                  <th>Asignación</th>
                  <th>Universo</th>
                  <th>Estrategia</th>
                  <th>Riesgo/op.</th>
                  <th>Límite diario</th>
                  <th>Drawdown revisión</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>LP-001</code></td>
                  <td>Largo Plazo</td>
                  <td>43.33%</td>
                  <td>26 ETFs</td>
                  <td>Time-Series Momentum + filtro cross-sectional (percentil ≥70)</td>
                  <td>2%</td>
                  <td>1%</td>
                  <td>6%</td>
                </tr>
                <tr>
                  <td><code>MP-001</code></td>
                  <td>Mediano Plazo</td>
                  <td>33.33%</td>
                  <td>74 símbolos</td>
                  <td>Trend Following + Momentum/Breakout</td>
                  <td>2%</td>
                  <td>1.5%</td>
                  <td>10%</td>
                </tr>
                <tr>
                  <td><code>RA-001</code></td>
                  <td>Riesgo Alto</td>
                  <td>23.33%</td>
                  <td>45 símbolos</td>
                  <td>Trend Following + Momentum/Breakout</td>
                  <td>5%</td>
                  <td>2%</td>
                  <td>15%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Cómo se construyó</span>
          <h2>37 decisiones de diseño, ninguna de un día para otro</h2>
          <p>
            El diseño actual no salió completo desde el día uno — cada cambio se probó contra el
            motor completo antes de adoptarse, incluyendo el cambio de mayor impacto medido en
            todo el proyecto (trailing stop + cash invertido en el índice: +0.23% → +17.75% en 22
            meses) y un bucket que llegó a operar con capital real y se revirtió después (Mean
            Reversion RSI(2), ver abajo).
          </p>
          <Link href="/pulso-mercado/trading/bitacora" className="trading-historia-link">
            Ver las 37 decisiones completas en la Bitácora →
          </Link>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Resultado de las pruebas</span>
          <h2>Lo último que se midió, con fricción real incluida</h2>
          <p>
            Último backtest completo con los 3 buckets actuales (tras revertir Mean Reversion),
            sobre 36 meses de datos reales congelados, con 0.05% de comisión + 0.05% de slippage
            por lado (costos reales de operar, no un escenario optimista) y el split de
            producción 43.33/33.33/23.33:
          </p>
          <ul>
            <li><strong>+34.00%</strong> de retorno neto acumulado en el período.</li>
            <li><strong>12.91%</strong> de drawdown máximo.</li>
            <li>
              Mean Reversion RSI(2) llegó a probarse con los 4 buckets reales (+43.61% retorno,
              11.75% drawdown) pero esa cifra no sobrevivió una validación walk-forward más
              estricta ni resultó reproducible en una corrida posterior — se descartó y el
              sistema volvió a esta configuración de 3 buckets (ver timeline arriba y
              Bitácora de decisiones para el detalle completo).
            </li>
          </ul>
          <p style={{ marginTop: 10 }}>
            Esto es backtesting — una simulación sobre precios ya conocidos, no el resultado del
            paper trading diario de abajo. Las dos mediciones nunca se combinan en un mismo
            gráfico en esta página. Los 3 buckets actuales se restauraron el 5-nov-2026 tras
            revertir Mean Reversion — el paper trading diario con esta configuración todavía
            tiene muy poco historial propio. Este número tampoco incluye todavía el filtro de
            cross-sectional momentum agregado a Largo Plazo el 6-nov-2026 (ver{" "}
            <Link href="/pulso-mercado/trading/bitacora">Bitácora</Link>, ADR 0034) — no se ha
            vuelto a correr el backtest oficial de 36 meses con esa pieza incluida.
          </p>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Qué controla el riesgo</span>
          <h2>El sistema se detiene solo cuando algo sale mal</h2>
          <p>
            Si la pérdida del día supera el límite diario de su bucket, se bloquean nuevas
            compras el resto de la sesión — pero nunca se bloquea cerrar una posición ya abierta.
            Si el drawdown desde el máximo histórico supera el umbral de revisión, el bucket
            completo queda suspendido (sin liquidar nada) hasta reautorización manual. Nada de
            esto se desactiva para "dejar correr" una buena racha.
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function TradingPublicoPage() {
  const data = getTradingPublicSnapshot("paper");
  const dataIbkr = getTradingPublicSnapshot("ibkr");
  const dataExp005 = await getExp005PaperPortfolio();

  return (
    <section className="section">
      <div className="container pulsodash">
        <header className="pulsodash-hero">
          <span className="pulsodash-eyebrow">Pulso de Mercado · The Quantitative Experiment · Strategy Dashboard</span>
          <h1>Trading Algorítmico</h1>
          <p className="pulsodash-tagline">
            Un experimento público de inversión cuantitativa: estrategias sistemáticas,
            gestión de riesgo, resultados de backtesting y paper trading diario,
            documentados con la misma transparencia que el resto de Pulso de Mercado.
          </p>
        </header>

        <div className="trading-disclaimer">{TRADING_DISCLAIMER}</div>

        <div className="activo-bloque" style={{ marginTop: 0 }}>
          <h2>¿Cómo está funcionando el sistema?</h2>
          <TradingPublicoExplorer data={data} dataIbkr={dataIbkr} dataExp005={dataExp005} resumenSemanal={getUltimaSemana()} />
        </div>

        <nav className="trading-subnav">
          <Link href="/pulso-mercado/trading/piloto-mean-reversion">Piloto Mean Reversion RSI(2) →</Link>
          <Link href="/pulso-mercado/trading/piloto-mean-reversion-b">Piloto B (variante exploratoria) →</Link>
          <Link href="/pulso-mercado/trading/investigacion">Investigación →</Link>
          <Link href="/pulso-mercado/trading/bitacora">Bitácora de decisiones →</Link>
          <Link href="/pulso-mercado/estrategias">Strategy Lab →</Link>
        </nav>

        <BloqueExplicativo resumen={data.resumen} />
      </div>
    </section>
  );
}
