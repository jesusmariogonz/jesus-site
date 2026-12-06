import Link from "next/link";
import { absUrl } from "@/lib/site";
import { getPilotoMeanReversion } from "@/lib/strategies/piloto-mean-reversion";
import PilotoMeanReversionReporte from "@/components/research/PilotoMeanReversionReporte";

export const metadata = {
  title: "Piloto Mean Reversion RSI(2) — Trading Algorítmico",
  description:
    "Piloto forward, aislado y en papel ($1,000) de Mean Reversion RSI(2): posiciones abiertas, señales diarias y P&L real, día por día, separado de los 3 buckets de producción.",
  alternates: { canonical: "/pulso-mercado/trading/piloto-mean-reversion" },
  openGraph: {
    type: "website",
    url: absUrl("/pulso-mercado/trading/piloto-mean-reversion"),
    title: "Piloto Mean Reversion RSI(2) — Trading Algorítmico",
  },
};

export default function PilotoMeanReversionPage() {
  const d = getPilotoMeanReversion();
  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/trading">Trading Algorítmico</Link> · Piloto · Forward, aislado, en papel
        </span>
        <h1>Piloto Mean Reversion RSI(2)</h1>
        <p className="activo-descripcion">
          Motor nuevo y separado de los 3 buckets de producción (ADR 0044): $1,000 virtuales,
          simulación en papel, sin tocar IBKR. Mide hacia adelante si esta estrategia se
          comporta como un walk-forward reciente (EXP-008) sugiere, después de que la misma
          estrategia se revirtiera de producción en 2026-11 por el resultado opuesto.
        </p>
        <div className="trading-disclaimer">
          Capital virtual, sin dinero real. No es asesoría de inversión. Resultados con pocas
          señales no permiten ninguna conclusión estadística — ver la sección 1 abajo.
        </div>

        <div className="activo-bloque" style={{ marginTop: 0 }}>
          <PilotoMeanReversionReporte d={d} />
        </div>

        <nav className="trading-subnav">
          <Link href="/pulso-mercado/trading">← Trading Algorítmico</Link>
          <Link href="/pulso-mercado/trading/bitacora">Bitácora de decisiones →</Link>
        </nav>
      </div>
    </section>
  );
}
