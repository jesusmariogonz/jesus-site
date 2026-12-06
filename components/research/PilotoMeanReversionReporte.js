import Link from "next/link";
import { EquityChart } from "@/components/TradingPublicoExplorer";

/* Reporte público del piloto de Mean Reversion RSI(2) (ADR 0044, algo_trading_platform).
   Toda cifra sale de lib/piloto-mean-reversion-snapshot.json, que genera
   src/paper_trading/pilot_mean_reversion.py::exportar_dashboard() en cada tick diario
   (9:50am ET, días hábiles). Motor nuevo y 100% aislado de los 3 buckets de producción:
   capital propio de $1,000, simulación en papel (nunca toca IBKR). Existe porque un
   walk-forward de 2026-12-06 (EXP-008, pulso-research-lab) encontró el resultado OPUESTO
   al que motivó revertir esta misma estrategia en producción en 2026-11 (ADR 0026/0027) —
   contradicción que no se pudo resolver con datos retroactivos porque esa auditoría nunca
   guardó un snapshot de precios. Este piloto genera evidencia nueva hacia adelante. */

const REPO = "https://github.com/jesusmariogonz/algo_trading_platform";
const ADR = `${REPO}/blob/main/docs/adr/0044-piloto-aislado-mean-reversion-rsi2.md`;
const ARCHIVO = `${REPO}/blob/main/src/paper_trading/pilot_mean_reversion.py`;
const REPO_PRL = "https://github.com/jesusmariogonz/pulso-research-lab";
const EXP008 = `${REPO_PRL}/blob/main/experiments/EXP-008-portfolio-architecture/RESULTADOS_GRILLA.md`;

const pct = (v, d = 2) => (v == null ? "—" : `${v > 0 ? "+" : ""}${Number(v).toFixed(d)}%`);
const usd = (v, d = 2) => (v == null ? "—" : `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`);
const col = (v) => (v == null ? undefined : v > 0 ? "#16a34a" : v < 0 ? "#dc2626" : undefined);
const ts = (s) => (s ? s.replace("T", " ").replace("Z", " UTC") : "—");

function Tabla({ cab, filas, densa }) {
  return (
    <div className="prose" style={{ overflowX: "auto" }}>
      <table className={densa ? "exp-tabla-densa" : undefined}>
        <thead><tr>{cab.map((x) => <th key={x}>{x}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <tr key={i}>{f.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Sec({ id, n, titulo, children }) {
  return <section id={id} className="exp-sec"><h2>{n}. {titulo}</h2>{children}</section>;
}

function Dato({ valor, etiqueta, tono }) {
  return (
    <div className="highlight-item">
      <span className="highlight-valor" style={{ color: col(tono), fontSize: "clamp(1.1rem, 5vw, 1.6rem)", overflowWrap: "anywhere" }}>{valor}</span>
      <span className="highlight-etiqueta">{etiqueta}</span>
    </div>
  );
}

const MOTIVO = { stop_hit: "Trailing stop", signal_exit: "Señal de salida (RSI alto)" };
const DESCARTE = { stop_invalido: "Stop inválido", capital_insuficiente: "Riesgo por operación insuficiente", efectivo_insuficiente: "Sin efectivo disponible" };

export default function PilotoMeanReversionReporte({ d }) {
  if (!d) {
    return <p className="pulsodash-vacio">El piloto todavía no corre su primer tick.</p>;
  }

  const empezoHoy = d.historial_diario.length === 0;
  const hist = d.historial_diario.map((h) => ({ date: h.fecha, equity: h.equity }));
  const cerradas = [...d.posiciones_cerradas].reverse();
  const senales = [...d.senales_diarias].reverse();
  const invertido = d.posiciones_abiertas.reduce((t, p) => t + p.ultimo_precio * p.shares, 0);
  const pnlNoRealizado = d.posiciones_abiertas.reduce((t, p) => t + p.pnl_no_realizado_usd, 0);

  return (
    <article className="exp-reporte">
      <nav className="exp-toc" aria-label="Contenido del reporte">
        <strong>Contenido</strong>
        {[
          ["ficha", "Ficha técnica"], ["posiciones", "Posiciones abiertas"], ["senales", "Señales diarias (candidatas)"],
          ["cerradas", "Operaciones cerradas"], ["lectura", "1 · Cómo leer este reporte"], ["aislamiento", "2 · Por qué es un motor aparte"],
        ].map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
      </nav>

      <section id="ficha" className="exp-sec">
        <h2>Ficha técnica</h2>
        <Tabla cab={["Campo", "Valor"]} filas={[
          ["Identificador / estado", <><strong>Piloto</strong> · <span className="exp-badge">FORWARD, AISLADO</span> · simulación en papel, $1,000</>],
          ["Estrategia", "Mean Reversion RSI(2): compra en sobreventa extrema (RSI(2) muy bajo) con tendencia de fondo alcista, sale con RSI alto o trailing stop (ATR)."],
          ["Universo", "119 símbolos (config/universe_mean_reversion.txt, unión de Mediano Plazo + Riesgo Alto)."],
          ["Capital inicial", <>{usd(d.capital_inicial, 0)} virtuales, nuevos — nunca sacados de los 3 buckets de producción. Inicio: {d.fecha_inicio}.</>],
          ["Riesgo por operación", "2% del equity, igual que el parámetro original (ADR 0019)."],
          ["Por qué existe", <>Un walk-forward de 2026-12-06 (<Link href={EXP008}>EXP-008</Link>, pulso-research-lab) encontró el resultado opuesto al que motivó revertir esta estrategia de producción en 2026-11 — ver <Link href={ADR}>ADR 0044</Link>.</>],
        ]} />
        <p className="activo-descripcion" style={{ marginTop: 12 }}>
          {empezoHoy
            ? "Todavía no corrió su primer tick real: arranca en la apertura del próximo día hábil. Las cifras de abajo son el punto de partida."
            : `Datos generados el ${ts(d.generado)}, con el cierre del ${d.historial_diario.at(-1)?.fecha}.`}
        </p>
      </section>

      <div className="highlights-grid" style={{ marginBottom: 24 }}>
        <Dato valor={usd(d.equity_actual)} etiqueta={`equity actual (de ${usd(d.capital_inicial, 0)} iniciales)`} tono={d.equity_actual - d.capital_inicial} />
        <Dato valor={pct(d.retorno_acumulado_pct)} etiqueta="retorno acumulado" tono={d.retorno_acumulado_pct} />
        <Dato valor={usd(d.cash)} etiqueta="efectivo disponible" />
        <Dato valor={String(d.posiciones_abiertas.length)} etiqueta="posiciones abiertas" />
      </div>

      <div className="pulsodash-panel" style={{ marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Curva de equity</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <EquityChart history={hist} startingCapital={d.capital_inicial} />
        </div>
      </div>

      <section id="posiciones" className="exp-sec">
        <h2>Posiciones abiertas</h2>
        {d.posiciones_abiertas.length === 0 ? (
          <p className="pulsodash-vacio">Ninguna posición abierta ahora mismo.</p>
        ) : (
          <>
            <div className="highlights-grid">
              <Dato valor={usd(invertido)} etiqueta="capital invertido" />
              <Dato valor={`${usd(pnlNoRealizado)}`} etiqueta="P&L no realizado" tono={pnlNoRealizado} />
            </div>
            <Tabla densa cab={["Símbolo", "Entrada", "Precio entrada", "Último precio", "Acciones", "Stop", "Distancia al stop", "P&L no realizado"]} filas={
              d.posiciones_abiertas.map((p) => [
                <strong key="s">{p.symbol}</strong>,
                p.entry_date,
                usd(p.entry_price),
                usd(p.ultimo_precio),
                p.shares,
                usd(p.stop_price),
                <span key="d" style={{ color: col(-p.distancia_al_stop_pct) }}>{pct(p.distancia_al_stop_pct)}</span>,
                <span key="p" style={{ color: col(p.pnl_no_realizado_usd) }}>{usd(p.pnl_no_realizado_usd)} ({pct(p.pnl_no_realizado_pct)})</span>,
              ])
            } />
          </>
        )}
      </section>

      <section id="senales" className="exp-sec">
        <h2>Señales diarias (qué calificó cada día)</h2>
        {senales.length === 0 ? (
          <p className="pulsodash-vacio">Todavía no hay ningún tick registrado.</p>
        ) : (
          <Tabla densa cab={["Fecha", "Entraron", "Salieron", "Descartadas (calificaban, no entraron)"]} filas={
            senales.map((s) => [
              s.fecha,
              s.entradas.length ? s.entradas.map((e) => e.symbol).join(", ") : "—",
              s.salidas.length ? s.salidas.map((e) => `${e.symbol} (${MOTIVO[e.reason] || e.reason})`).join(", ") : "—",
              s.descartadas.length ? s.descartadas.map((e) => `${e.symbol} (${DESCARTE[e.reason] || e.reason})`).join(", ") : "—",
            ])
          } />
        )}
        <p className="activo-descripcion" style={{ marginTop: 12 }}>
          "Descartadas" son acciones que sí dieron señal de compra ese día pero no entraron
          — casi siempre porque el capital disponible ($1,000) ya no alcanza para ninguna
          acción más al 2% de riesgo por operación. No es una limitación de la estrategia,
          es una consecuencia del tamaño pequeño del piloto.
        </p>
      </section>

      <section id="cerradas" className="exp-sec">
        <h2>Operaciones cerradas (últimas {cerradas.length})</h2>
        {cerradas.length === 0 ? (
          <p className="pulsodash-vacio">Todavía no se cerró ninguna operación.</p>
        ) : (
          <Tabla densa cab={["Símbolo", "Entrada", "Salida", "Motivo", "P&L"]} filas={
            cerradas.map((p, i) => [
              <strong key="s">{p.symbol}</strong>,
              `${p.entry_date} · ${usd(p.entry_price)}`,
              `${p.exit_date} · ${usd(p.exit_price)}`,
              MOTIVO[p.reason] || p.reason,
              <span key="p" style={{ color: col(p.pnl) }}>{usd(p.pnl)} ({pct(p.pnl_pct)})</span>,
            ])
          } />
        )}
      </section>

      <Sec id="lectura" n="1" titulo="Cómo leer este reporte">
        <p>
          Es un piloto <strong>forward, en papel</strong>: capital virtual de $1,000, sin
          dinero real ni broker. No es una recomendación de inversión. El criterio de
          lectura es el mismo que para EXP-004/005/007: hacen falta mínimo 20-30 señales
          ejecutadas antes de sacar cualquier conclusión — esta estrategia opera horizontes
          de 2 a 15 sesiones, así que puede tardar semanas en acumular eso. Ningún resultado
          de este piloto reabre automáticamente el bucket de producción.
        </p>
      </Sec>

      <Sec id="aislamiento" n="2" titulo="Por qué es un motor aparte">
        <ul>
          <li>
            Mean Reversion RSI(2) ya operó como 4° bucket de producción (ADR 0019, 35% del
            capital) y se revirtió (ADR 0026/0027) tras un walk-forward con Sharpe OOS
            promedio negativo. El bucket de producción (13/10/7 entre Largo Plazo, Mediano
            Plazo y Riesgo Alto) nunca se tocó para crear este piloto.
          </li>
          <li>
            Este motor no importa la configuración compartida que usa el motor en vivo
            contra IBKR — es imposible que esto se filtre a dinero real o paper de broker
            sin una decisión explícita separada.
          </li>
          <li>
            Guarda un snapshot fechado de los precios que usa cada día (algo que la
            auditoría de 2026-11 nunca hizo), para que una futura revisión sí pueda
            comparar "los datos de entonces" contra "los datos de hoy".
          </li>
        </ul>
        <p className="activo-descripcion" style={{ marginTop: 12 }}>
          Reglas fijadas en <Link href={ADR}>ADR 0044</Link> y código en{" "}
          <Link href={ARCHIVO}>{ARCHIVO.replace("https://github.com/", "")}</Link> del
          repositorio <Link href={REPO}>algo_trading_platform</Link>.
        </p>
      </Sec>
    </article>
  );
}
