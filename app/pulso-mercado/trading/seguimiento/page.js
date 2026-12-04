import Link from "next/link";
import { EquityChart } from "@/components/TradingPublicoExplorer";
import { getCortosSeguimiento, getMotoresSeguimiento } from "@/lib/trading/seguimiento";
import { absUrl } from "@/lib/site";

export const metadata = {
  title: "Seguimiento de experimentos — Trading · Pulso de Mercado",
  description:
    "Vista día a día, exploratoria y sin rigor científico, de los motores de trading y de los cortos simulados en papel (3 acciones y Bitcoin).",
  alternates: { canonical: "/pulso-mercado/trading/seguimiento" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/trading/seguimiento"), title: "Seguimiento de experimentos" },
};

const dinero = (n, d = 2) => (n == null ? "—" : `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`);
const pct = (n, signo = true) => (n == null ? "—" : `${signo && n > 0 ? "+" : ""}${n.toFixed(2)}%`);
const color = (n) => (n == null ? undefined : n > 0 ? "#16a34a" : n < 0 ? "#dc2626" : undefined);

function fechaHora(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });
}

function StatCard({ etiqueta, valor, sub, tono }) {
  return (
    <div className="trading-stat-card">
      <span className="trading-stat-etiqueta">{etiqueta}</span>
      <span className="trading-stat-valor" style={{ color: color(tono) }}>{valor}</span>
      {sub && <span className="trading-stat-sub">{sub}</span>}
    </div>
  );
}

export default function SeguimientoPage() {
  const { motores, filas, columnas } = getMotoresSeguimiento();
  const c = getCortosSeguimiento();
  const acc = c.acciones;
  const btc = c.bitcoin;
  const spyPorFecha = new Map((acc.spy_largo?.dias || []).map((d) => [d.fecha, d.retorno_largo_pct]));
  const ctrlPorFecha = new Map((acc.control?.dias || []).map((d) => [d.fecha, d.retorno_corto_bruto_pct]));
  const fechasAcc = [...new Set(acc.seleccion.flatMap((s) => s.dias.map((d) => d.fecha)))].sort();
  const histBtc = (btc.horas || []).map((h) => ({ date: h.ts.replace("T", " ").replace("Z", " UTC"), equity: Math.round((1000 * (1 + h.retorno_corto_bruto_pct / 100)) * 100) / 100 }));
  const promSel = acc.seleccion.length
    ? acc.seleccion.reduce((a, s) => a + s.retorno_bruto_pct, 0) / acc.seleccion.length
    : null;

  return (
    <section className="section">
      <div className="container pulsodash">
        <header className="pulsodash-hero">
          <span className="pulsodash-eyebrow">
            <Link href="/pulso-mercado/trading">Trading Algorítmico</Link> · Seguimiento
          </span>
          <h1>Seguimiento de experimentos</h1>
          <p className="pulsodash-tagline">
            Una vista día con día de los motores y de los cortos simulados de estos 5 días.
          </p>
        </header>

        <div className="trading-disclaimer">
          <strong>Exploratorio, sin rigor científico.</strong> Todo aquí es simulación en papel: no hay dinero real ni
          broker. Con 3 acciones y una sola ventana de 5 días no se puede concluir nada estadístico; un resultado
          bueno o malo no prueba que se pueda anticipar el mercado. Cifras en USD. Los cortos reales pueden perder
          más de lo invertido.
        </div>

        <div className="activo-bloque" style={{ marginTop: 0 }}>
          <h2>Motores, día con día</h2>
          <div className="trading-stat-grid">
            {motores.map((m) => (
              <StatCard
                key={m.id}
                etiqueta={m.titulo}
                valor={dinero(m.equity)}
                tono={m.cambioDiaPct}
                sub={`${m.cambioDiaPct != null ? pct(m.cambioDiaPct) + " vs día anterior · " : ""}${m.retornoAcumuladoPct != null ? pct(m.retornoAcumuladoPct) + " acumulado" : ""}${m.fecha ? " · al " + m.fecha : ""}`}
              />
            ))}
          </div>
          <div className="pulsodash-panel" style={{ marginTop: 16 }}>
            <div className="pulsodash-panel-head">
              <span className="pulsodash-panel-title">Equity por día</span>
              <span className="pulsodash-panel-sub">Paper e IBKR: suma de sus 3 buckets</span>
            </div>
            <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    {columnas.map((n) => (<th key={n}>{n}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {filas.map((f) => (
                    <tr key={f.fecha}>
                      <td>{f.fecha}</td>
                      {f.celdas.map((x, i) => (
                        <td key={i}>
                          {dinero(x.equity)}{" "}
                          <span style={{ color: color(x.cambioPct), fontSize: "0.85em" }}>{x.cambioPct != null ? `(${pct(x.cambioPct)})` : ""}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
              Los motores se actualizan cuando sus rutinas suben datos (apertura, mediodía y cierre). El de hoy puede
              ser un precio de mitad de sesión.
            </p>
          </div>
        </div>

        <div className="activo-bloque">
          <h2>Cortos simulados — 3 acciones</h2>
          <p className="pulsodash-vacio">
            DAN, BHF y WAFD: las 3 acciones que más cumplían señales técnicas bajistas y no están en EXP-005. Corto de
            $1,000 cada una, entrada a la apertura del {acc.entrada_fecha}, salida al cierre del {acc.salida_fecha}, sin stops, 0.1% de
            costo por lado. Un número positivo = el corto gana (la acción bajó).
          </p>
          {acc.ultima_barra_parcial && (
            <p className="pulsodash-vacio">El último día ({acc.ultima_fecha_con_datos}) usa precios de mitad de sesión; se actualiza al cierre.</p>
          )}
          <div className="trading-stat-grid">
            <StatCard etiqueta="Promedio de las 3 (bruto)" valor={pct(promSel)} tono={promSel} sub="antes de costos" />
            <StatCard etiqueta={`Control (${acc.control.n} acciones)`} valor={pct(acc.control.dias.at(-1)?.retorno_corto_bruto_pct ?? null)} tono={acc.control.dias.at(-1)?.retorno_corto_bruto_pct} sub="las otras de la lista, en corto" />
            <StatCard etiqueta="SPY (comprado)" valor={pct(spyPorFecha.get(fechasAcc.at(-1)) ?? null)} tono={spyPorFecha.get(fechasAcc.at(-1))} sub="referencia del mercado" />
          </div>
          <div className="pulsodash-panel" style={{ marginTop: 16 }}>
            <div className="prose" style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Acción</th>
                    <th>Entrada</th>
                    {fechasAcc.map((f) => (<th key={f}>{f.slice(5)}</th>))}
                    <th>Neto (con costos)</th>
                    <th>Mayor alza en contra</th>
                    <th>Mayor baja</th>
                  </tr>
                </thead>
                <tbody>
                  {acc.seleccion.map((s) => {
                    const por = new Map(s.dias.map((d) => [d.fecha, d]));
                    return (
                      <tr key={s.simbolo}>
                        <td><strong>{s.simbolo}</strong></td>
                        <td>{dinero(s.entrada)}</td>
                        {fechasAcc.map((f) => {
                          const d = por.get(f);
                          return (
                            <td key={f} style={{ color: color(d?.retorno_corto_bruto_pct) }}>
                              {d ? `${pct(d.retorno_corto_bruto_pct)}${d.parcial ? " *" : ""}` : "—"}
                            </td>
                          );
                        })}
                        <td style={{ color: color(s.retorno_neto_pct) }}>{pct(s.retorno_neto_pct)}</td>
                        <td>{pct(s.mayor_alza_contra_pct)}</td>
                        <td>{pct(s.mayor_baja_pct)}</td>
                      </tr>
                    );
                  })}
                  <tr>
                    <td>Control</td>
                    <td>—</td>
                    {fechasAcc.map((f) => (<td key={f} style={{ color: color(ctrlPorFecha.get(f)) }}>{pct(ctrlPorFecha.get(f) ?? null)}</td>))}
                    <td colSpan={3}></td>
                  </tr>
                  <tr>
                    <td>SPY (largo)</td>
                    <td>—</td>
                    {fechasAcc.map((f) => (<td key={f} style={{ color: color(spyPorFecha.get(f)) }}>{pct(spyPorFecha.get(f) ?? null)}</td>))}
                    <td colSpan={3}></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
              * precio de mitad de sesión. “Mayor alza en contra” es lo más que subió la acción contra tu corto desde la
              entrada: lo que habría tocado un stop. No modelado: costo de préstamo, dividendos ni disponibilidad real para pedir prestado.
            </p>
          </div>
        </div>

        <div className="activo-bloque">
          <h2>Corto simulado — Bitcoin</h2>
          <p className="pulsodash-vacio">
            Corto de $1,000 con entrada a {dinero(btc.entrada_precio, 0)} (precio al momento del registro, el {btc.entrada_ts.slice(0, 10)}), salida
            a las 18:00 UTC del {btc.salida_ts.slice(0, 10)}. Sin stops, 0.1% por lado.
            {btc.ventana_cerrada ? " La ventana ya cerró." : " La ventana sigue abierta."}
          </p>
          <div className="trading-stat-grid">
            <StatCard etiqueta="Precio actual" valor={dinero(btc.ultimo?.cierre, 0)} sub={btc.ultimo ? btc.ultimo.ts.replace("T", " ").replace("Z", " UTC") : undefined} />
            <StatCard etiqueta="Retorno del corto (bruto)" valor={pct(btc.retorno_bruto_pct)} tono={btc.retorno_bruto_pct} sub="antes de costos" />
            <StatCard etiqueta="Neto (con costos)" valor={pct(btc.retorno_neto_pct)} tono={btc.retorno_neto_pct} />
            <StatCard etiqueta="Mayor alza en contra" valor={pct(btc.mayor_alza_contra_pct)} sub="desde la entrada" />
            <StatCard etiqueta="Mayor baja" valor={pct(btc.mayor_baja_pct)} sub="desde la entrada" />
          </div>
          <div className="pulsodash-panel" style={{ marginTop: 16 }}>
            <div className="pulsodash-panel-head">
              <span className="pulsodash-panel-title">Valor de la posición corta ($1,000 iniciales)</span>
              <span className="pulsodash-panel-sub">por hora, desde la entrada</span>
            </div>
            <div style={{ marginTop: 12 }}>
              <EquityChart history={histBtc} startingCapital={1000} height={160} />
            </div>
            {btc.marcas_diarias?.length > 0 && (
              <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
                <table>
                  <thead>
                    <tr><th>Marca diaria (18:00 UTC)</th><th>Precio</th><th>Retorno del corto (bruto)</th></tr>
                  </thead>
                  <tbody>
                    {btc.marcas_diarias.map((m) => (
                      <tr key={m.ts}>
                        <td>{m.ts.replace("T", " ").replace("Z", " UTC")}</td>
                        <td>{dinero(m.cierre, 0)}</td>
                        <td style={{ color: color(m.retorno_corto_bruto_pct) }}>{pct(m.retorno_corto_bruto_pct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="motor-aviso" style={{ marginTop: 16 }}>
            <strong>Referencia retrospectiva (no cuenta como prueba).</strong> Si se hubiera entrado “en la mañana”
            ({dinero(btc.referencia_retrospectiva.entrada_precio, 0)}, apertura de EE. UU.), el corto iría{" "}
            <strong style={{ color: color(btc.referencia_retrospectiva.retorno_corto_bruto_pct) }}>
              {pct(btc.referencia_retrospectiva.retorno_corto_bruto_pct)}
            </strong>
            . Pero esa caída ya había ocurrido cuando se fijó el experimento, así que no mide si se podía anticipar.
          </div>
        </div>

        <p className="pulsodash-vacio" style={{ marginTop: 24 }}>
          Datos de los cortos generados el {fechaHora(c.generado)} (hora de Ciudad de México). Reglas completas y lista fija en{" "}
          <Link href="https://github.com/jesusmariogonz/pulso-research-lab/tree/main/experiments/EXPLORATORIO-cortos-5-dias">
            el repositorio de investigación
          </Link>
          . {c.etiqueta}.
        </p>

        <nav className="trading-subnav" style={{ marginTop: 28 }}>
          <Link href="/pulso-mercado/trading">← Trading Algorítmico</Link>
          <Link href="/pulso-mercado/trading/bitacora">Bitácora de decisiones →</Link>
        </nav>
      </div>
    </section>
  );
}
