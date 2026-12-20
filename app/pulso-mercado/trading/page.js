import Link from "next/link";
import { TRADING_DISCLAIMER } from "@/lib/trading/public-snapshot";
import { getExp014Snapshot } from "@/lib/trading/exp014-snapshot";
import Exp014Panel from "@/components/Exp014Panel";
import Exp014Estrategias from "@/components/Exp014Estrategias";
import { absUrl } from "@/lib/site";

export const metadata = {
  title: "Trading Algorítmico — Pulso de Mercado",
  description:
    "EXP-014: tres estrategias cuantitativas (Reverse Winners, Cortos, mezcla EXP-008) ejecutándose en vivo en una cuenta demo de eToro, con resultados auditables y sin dinero real.",
  alternates: { canonical: "/pulso-mercado/trading" },
  openGraph: {
    type: "website",
    url: absUrl("/pulso-mercado/trading"),
    title: "Trading Algorítmico — Pulso de Mercado",
    description: TRADING_DISCLAIMER,
  },
};

function Exp014Explicativo({ resumen }) {
  return (
    <div className="trading-intro">
      <div className="trading-intro-grid">
        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Qué es esto</span>
          <h2>EXP-014: tres estrategias, ejecución real en cuenta demo</h2>
          <p>
            Este es un experimento de ejecución en vivo (sin dinero real: cuenta demo de eToro)
            de tres estrategias ya investigadas por separado en este laboratorio. El capital de
            referencia (${resumen.capitalInicialTotalUSD} USD, ≈$10,000 MXN por pata al tipo de
            cambio del 18-dic-2026) se divide en partes iguales entre las tres. Corre de forma
            desatendida, con tareas programadas que operan y documentan cada día — el detalle
            completo está en la bitácora de decisiones (enlace abajo).
          </p>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Las tres patas</span>
          <h2>Independientes entre sí, con su propio capital</h2>
          <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Pata</th>
                  <th>Estrategia</th>
                  <th>Entradas/salidas</th>
                  <th>Stop</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>EXP-005</td>
                  <td>Reverse Winners — acciones muy volátiles y muy castigadas</td>
                  <td>Diarias al cierre; recálculo y venta los miércoles y viernes</td>
                  <td>ATR(14)×2, nunca retrocede</td>
                </tr>
                <tr>
                  <td>Cortos</td>
                  <td>3 posiciones cortas, 4 filtros mecánicos</td>
                  <td>Cohorte semanal, fijada cada lunes</td>
                  <td>ATR(14)×2.5, solo baja</td>
                </tr>
                <tr>
                  <td>Mezcla EXP-008</td>
                  <td>40% mediano plazo + 20% riesgo alto + 40% mean reversion RSI(2)</td>
                  <td>Según la señal diaria de cada sub-estrategia</td>
                  <td>El de cada sub-estrategia</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">De dónde viene</span>
          <h2>Nada nuevo se inventó para este experimento</h2>
          <p>
            Las tres patas son réplicas de estrategias ya construidas y medidas antes en este
            laboratorio (EXP-005, la serie semanal de Cortos y la mezcla validada de EXP-008) —
            EXP-014 solo las pone a correr juntas, con dinero (simulado) real y en una sola
            cuenta. Reemplaza a los sistemas anteriores de esta página (paper trading de 3
            buckets, motor en vivo de IBKR, pilotos de Mean Reversion), que se cerraron el
            18-dic-2026 — su cierre está documentado íntegro en la bitácora, no se borró nada.
          </p>
          <Link href="/pulso-mercado/trading/bitacora" className="trading-historia-link">
            Ver la bitácora completa, incluyendo el cierre de los sistemas anteriores →
          </Link>
        </div>

        <div className="trading-intro-card">
          <span className="trading-intro-kicker">Qué controla el riesgo</span>
          <h2>Documentación exhaustiva como control compensatorio</h2>
          <p>
            EXP-014 corre sin aprobación por operación (a diferencia de otro piloto de este
            laboratorio que sí la requiere), con la disciplina explícita de documentar cada
            ejecución, cada cambio de regla y cada hallazgo operativo en tiempo real. Las tareas
            programadas operan solas y dejan su rastro en la bitácora; los datos de mercado
            vienen de Yahoo y a veces fallan (el 18-dic una descarga incompleta frenó las
            compras de ese día), y en ese caso el sistema no opera con datos viejos.
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function TradingPublicoPage() {
  const data = getExp014Snapshot();

  return (
    <section className="section">
      <div className="container pulsodash">
        <header className="pulsodash-hero">
          <span className="pulsodash-eyebrow">Pulso de Mercado · The Quantitative Experiment · Strategy Dashboard</span>
          <h1>Trading Algorítmico</h1>
          <p className="pulsodash-tagline">
            EXP-014: tres estrategias de este laboratorio, ejecutándose en vivo en una cuenta
            demo de eToro, documentadas con la misma transparencia que el resto de Pulso de
            Mercado.
          </p>
        </header>

        <div className="trading-disclaimer">{TRADING_DISCLAIMER}</div>

        <div className="activo-bloque" style={{ marginTop: 0 }}>
          <h2>¿Cómo está funcionando el sistema?</h2>
          <Exp014Panel data={data} />
        </div>

        <Exp014Estrategias patas={data.patas} />

        <nav className="trading-subnav">
          <Link href="/pulso-mercado/trading/investigacion">Investigación →</Link>
          <Link href="/pulso-mercado/trading/bitacora">Bitácora de decisiones →</Link>
          <Link href="/pulso-mercado/estrategias">Strategy Lab →</Link>
        </nav>

        <Exp014Explicativo resumen={data.resumen} />
      </div>
    </section>
  );
}
