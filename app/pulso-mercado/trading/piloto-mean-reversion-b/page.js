import Link from "next/link";
import { absUrl } from "@/lib/site";
import { getPilotoMeanReversionB } from "@/lib/strategies/piloto-mean-reversion-b";
import PilotoMeanReversionReporte from "@/components/research/PilotoMeanReversionReporte";

export const metadata = {
  title: "Piloto B Mean Reversion RSI(2), variante exploratoria — Trading Algorítmico",
  description:
    "Variante exploratoria en papel ($1,000) de Mean Reversion RSI(2) que entra con prioridad sobre la salida, para juntar muestra más rápido que el piloto A. No es la estrategia validada.",
  alternates: { canonical: "/pulso-mercado/trading/piloto-mean-reversion-b" },
  openGraph: {
    type: "website",
    url: absUrl("/pulso-mercado/trading/piloto-mean-reversion-b"),
    title: "Piloto B Mean Reversion RSI(2), variante exploratoria",
  },
};

export default function PilotoMeanReversionBPage() {
  const d = getPilotoMeanReversionB();
  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/trading">Trading Algorítmico</Link> · Piloto B · Exploratorio, aislado, en papel
        </span>
        <h1>Piloto B — Mean Reversion RSI(2), variante exploratoria</h1>
        <div className="motor-aviso">
          <strong>No es la estrategia validada.</strong> El{" "}
          <Link href="/pulso-mercado/trading/piloto-mean-reversion">piloto A</Link> replica la estrategia tal cual y entra
          poco (unas 4 operaciones al mes, porque la señal de salida pisa a la de entrada). Esta variante B cambia dos
          cosas, ambas declaradas: (1) <strong>entra con prioridad</strong> cuando RSI(2) &lt; 10 y el precio está sobre su
          media de 200 días, aunque la salida original lo pisaría; (2) <strong>sale</strong> cuando RSI(2) &gt; 70, por
          stop ATR (solo sube) o a las 15 sesiones, porque con la salida original ~80% de esas entradas saldrían al día
          siguiente. Todo lo demás es igual: $1,000 virtuales, 2% de riesgo por operación, fricción 0.1% por lado, sin
          tocar IBKR. Si hay más candidatas que efectivo, entra la de menor RSI(2). Sirve para juntar muestra rápido y
          decidir si vale la pena investigarla formalmente; un buen o mal resultado aquí no valida ni invalida la estrategia
          original. El texto de abajo describe el piloto A en general; las reglas de esta variante son las de este recuadro.
        </div>
        {d?.reconstruido && (
          <div className="motor-aviso">
            <strong>Historia reconstruida.</strong> {d.reconstruido.nota} Es una simulación hecha hoy con los
            datos que existían cada día (el piloto solo ve datos hasta esa fecha), no corridas reales, y se
            incluyó para que la prueba arranque con historia desde el {d.reconstruido.desde}. Las entradas y
            salidas se llenan al cierre del día de la señal, igual que en el piloto real. Las filas de la
            historia diaria de ese periodo llevan la marca <code>origen: reconstruido</code> en los datos.
          </div>
        )}
        <div className="trading-disclaimer">
          Capital virtual, sin dinero real. No es asesoría de inversión. Resultados con pocas señales no permiten ninguna
          conclusión estadística.
        </div>

        <div className="activo-bloque" style={{ marginTop: 0 }}>
          <PilotoMeanReversionReporte d={d} />
        </div>

        <nav className="trading-subnav">
          <Link href="/pulso-mercado/trading">← Trading Algorítmico</Link>
          <Link href="/pulso-mercado/trading/piloto-mean-reversion">Piloto A →</Link>
        </nav>
      </div>
    </section>
  );
}
