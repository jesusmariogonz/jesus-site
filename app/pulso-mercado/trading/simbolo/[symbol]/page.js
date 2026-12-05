import Link from "next/link";
import { notFound } from "next/navigation";
import { getTradingSymbols, getTradingSymbolDetail } from "@/lib/trading/public-snapshot";
import { getSimboloInfo } from "@/lib/trading/simbolos-info";
import { absUrl } from "@/lib/site";
import { getExp005PaperPortfolio } from "@/lib/strategies/paper-portfolio";
import { detalleExp005, getBenchmarkSymbolDetail, getBenchmarkSymbols, getExp005Symbols } from "@/lib/trading/exp005-simbolos";

export async function generateStaticParams() {
  const simbolos = new Set([...getTradingSymbols(), ...getBenchmarkSymbols(), ...(await getExp005Symbols())]);
  return [...simbolos].sort().map((symbol) => ({ symbol }));
}

export async function generateMetadata({ params }) {
  const { symbol } = await params;
  const detalle = getTradingSymbolDetail(symbol);
  const exp = detalleExp005(await getExp005PaperPortfolio(), symbol);
  const bench = getBenchmarkSymbolDetail(symbol);
  if (!detalle && !exp && !bench) return { title: "Símbolo" };
  return {
    title: `${symbol} — Trading Algorítmico · Pulso de Mercado`,
    description: `Historial real de operaciones del sistema de trading algorítmico sobre ${symbol}: entradas, salidas, resultado y en qué bucket se opera.`,
    alternates: { canonical: `/pulso-mercado/trading/simbolo/${symbol}` },
    openGraph: {
      type: "website",
      url: absUrl(`/pulso-mercado/trading/simbolo/${symbol}`),
      title: `${symbol} — Trading Algorítmico`,
    },
  };
}

function toneColor(n) {
  if (n === null || n === undefined) return undefined;
  return n > 0 ? "#16a34a" : n < 0 ? "#dc2626" : undefined;
}

export default async function SimboloPage({ params }) {
  const { symbol } = await params;
  const detalle = getTradingSymbolDetail(symbol);
  const exp = detalleExp005(await getExp005PaperPortfolio(), symbol);
  const bench = getBenchmarkSymbolDetail(symbol);
  if (!detalle && !exp && !bench) notFound();

  const { resumen, operaciones, buckets } = detalle || { resumen: null, operaciones: [], buckets: [] };
  const info = getSimboloInfo(symbol);
  const presencia = [
    ...buckets.map((b) => `${b.etiqueta} (Motor ${b.motor === "ibkr" ? "IBKR" : "Paper"})`),
    ...(exp ? ["EXP-005"] : []),
    ...(bench ? ["Benchmark Diversificado"] : []),
  ];

  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/trading">Trading Algorítmico</Link> · Símbolo
        </span>
        <h1>{symbol}</h1>
        {info && <p className="activo-mercado">{info.nombre} · {info.tipo}{info.sector ? ` · ${info.sector}` : ""}</p>}
        <p className="activo-mercado">
          Presente en: {presencia.join(" · ")}
        </p>

        {detalle && (
        <div className="activo-bloque">
          <h2>Resumen en este sistema</h2>
          <div className="highlights-grid">
            <div className="highlight-item">
              <span className="highlight-valor">{resumen.totalOperaciones}</span>
              <span className="highlight-etiqueta">operaciones totales</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-valor">{resumen.abiertas}</span>
              <span className="highlight-etiqueta">abiertas ahora</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-valor">{resumen.cerradas}</span>
              <span className="highlight-etiqueta">cerradas</span>
            </div>
            {resumen.winRatePct !== null && (
              <div className="highlight-item">
                <span className="highlight-valor">{resumen.winRatePct}%</span>
                <span className="highlight-etiqueta">win rate</span>
              </div>
            )}
            {resumen.cerradas > 0 && (
              <div className="highlight-item">
                <span className="highlight-valor" style={{ color: toneColor(resumen.pnlTotal) }}>
                  ${resumen.pnlTotal}
                </span>
                <span className="highlight-etiqueta">P&amp;L realizado total</span>
              </div>
            )}
          </div>
          <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
            {resumen.monedaUSD
              ? "No se pudo obtener el tipo de cambio de hoy — las cifras se muestran en USD (dólares), no en pesos."
              : `Cifras en pesos mexicanos (MXN), convertidas de USD al tipo de cambio del ${resumen.usdMxnRateFecha || "día"}: $${resumen.usdMxnRate} MXN por USD.`}
          </p>
        </div>
        )}

        <div className="activo-bloque">
          <h2>Qué es {symbol}</h2>
          {info ? (
            <p>{info.descripcion}</p>
          ) : (
            <p className="pulsodash-vacio">
              Todavía no hay descripción disponible para este símbolo en esta página.
            </p>
          )}
        </div>

        {detalle && (
        <div className="activo-bloque">
          <h2>Historial de operaciones</h2>
          <div className="prose" style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Estado</th>
                  <th>Motor</th>
                  <th>Bucket</th>
                  <th>Estrategia</th>
                  <th>Entrada</th>
                  <th>Precio entrada</th>
                  <th>Salida</th>
                  <th>Precio salida</th>
                  <th>Precio cierre hoy</th>
                  <th>P&amp;L</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {operaciones.map((o, i) => (
                  <tr key={`${o.entry_date}-${o.estado}-${i}`}>
                    <td>
                      <span className={`trading-badge ${o.estado === "abierta" ? "trading-badge-abierta" : "trading-badge-cerrada"}`}>
                        {o.estado === "abierta" ? "Abierta" : "Cerrada"}
                      </span>
                    </td>
                    <td>{o.motor === "ibkr" ? "IBKR" : "Paper"}</td>
                    <td>{o.bucketEtiqueta}</td>
                    <td>{o.strategy}</td>
                    <td>{o.entry_date}</td>
                    <td>${o.entry_price}</td>
                    <td>{o.estado === "cerrada" ? o.exit_date || "—" : "—"}</td>
                    <td>{o.estado === "cerrada" && o.exit_price != null ? `$${o.exit_price}` : "—"}</td>
                    <td>{o.estado === "abierta" && o.current_price != null ? `$${o.current_price}` : "—"}</td>
                    <td style={{ color: toneColor(o.estado === "cerrada" ? o.pnl : o.unrealized_pnl) }}>
                      {o.estado === "cerrada"
                        ? `$${o.pnl} (${o.pnl_pct}%)`
                        : o.unrealized_pnl != null
                          ? `$${o.unrealized_pnl} (${o.unrealized_pnl_pct}%)`
                          : "— (precio en vivo pendiente)"}
                    </td>
                    <td>{o.estado === "cerrada" ? (o.reason === "stop_hit" ? "Stop" : "Señal") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {exp && (
          <div className="activo-bloque">
            <h2>En EXP-005</h2>
            <p className="pulsodash-vacio">
              Cartera virtual (simulación): sin stop y sin salida por antigüedad; cada viernes se recalcula la
              selección y solo se vende lo que ya no califica, ese mismo viernes al precio de cierre. Cifras en USD,
              brutas: los costos (0.05% de comisión + 0.05% de slippage por lado) se muestran aparte en el
              resumen semanal.
            </p>
            <div className="highlights-grid">
              <div className="highlight-item">
                <span className="highlight-valor">{exp.resumen.total}</span>
                <span className="highlight-etiqueta">posiciones registradas</span>
              </div>
              <div className="highlight-item">
                <span className="highlight-valor">{exp.resumen.abiertas}</span>
                <span className="highlight-etiqueta">abiertas ahora</span>
              </div>
              {exp.resumen.abiertas > 0 && (
                <div className="highlight-item">
                  <span className="highlight-valor">{exp.resumen.pesoEquityPct}%</span>
                  <span className="highlight-etiqueta">peso en la cartera (al {exp.resumen.ultimaFecha})</span>
                </div>
              )}
              <div className="highlight-item">
                <span className="highlight-valor" style={{ color: toneColor(exp.resumen.pnlNoRealizado) }}>
                  ${exp.resumen.pnlNoRealizado}
                </span>
                <span className="highlight-etiqueta">P&amp;L no realizado</span>
              </div>
              {exp.resumen.cerradas > 0 && (
                <div className="highlight-item">
                  <span className="highlight-valor" style={{ color: toneColor(exp.resumen.pnlRealizado) }}>
                    ${exp.resumen.pnlRealizado}
                  </span>
                  <span className="highlight-etiqueta">P&amp;L realizado</span>
                </div>
              )}
            </div>
            <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Estado</th>
                    <th>Compra</th>
                    <th>Precio compra</th>
                    <th>Precio actual / venta</th>
                    <th>Venta</th>
                    <th>Tipo de salida</th>
                    <th>$ invertido</th>
                    <th>P&amp;L</th>
                  </tr>
                </thead>
                <tbody>
                  {exp.operaciones.map((o, i) => {
                    const cerrada = o.estado === "cerrada";
                    return (
                      <tr key={`${o.entry_fecha}-${o.estado}-${i}`}>
                        <td>
                          <span className={`trading-badge ${cerrada ? "trading-badge-cerrada" : "trading-badge-abierta"}`}>
                            {cerrada ? "Cerrada" : o.salida_programada ? "Salida programada" : "Abierta"}
                          </span>
                        </td>
                        <td>{o.entry_fecha}</td>
                        <td>${o.entry_price}</td>
                        <td>${cerrada ? o.exit_price : o.ultimo_precio_conocido}</td>
                        <td>{cerrada ? o.exit_fecha : "—"}</td>
                        <td>
                          {cerrada
                            ? o.exit_tipo === "rebalanceo_viernes"
                              ? "Rebalanceo (ya no califica)"
                              : "Horizonte de 30 sesiones (regla anterior)"
                            : o.salida_programada
                              ? "Programada para la próxima apertura"
                              : "—"}
                        </td>
                        <td>${o.dolares_invertidos}</td>
                        <td style={{ color: toneColor(cerrada ? o.pnl_pct : o.retorno_no_realizado_pct) }}>
                          {cerrada
                            ? `$${o.pnl} (${o.pnl_pct}%)`
                            : `${o.retorno_no_realizado_pct}% no realizado`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {bench && (
          <div className="activo-bloque">
            <h2>En el Benchmark Diversificado</h2>
            <p className="pulsodash-vacio">
              No es una estrategia: es una canasta fija de comprar y mantener (40% SPY / 30% AGG / 20% GLD / 10% VNQ)
              que se compró una sola vez el {bench.fechaInicio} y no se vuelve a tocar, para comparar contra operar
              activamente. {symbol} no tiene operaciones de compra y venta aquí. Cifras en USD.
            </p>
            <div className="highlights-grid">
              <div className="highlight-item">
                <span className="highlight-valor">{bench.pesoPct}%</span>
                <span className="highlight-etiqueta">peso objetivo en la canasta</span>
              </div>
              <div className="highlight-item">
                <span className="highlight-valor">${bench.capitalAsignadoInicial}</span>
                <span className="highlight-etiqueta">capital asignado al inicio (de ${bench.capitalInicial})</span>
              </div>
              {bench.equityActualCanasta != null && (
                <div className="highlight-item">
                  <span className="highlight-valor">${bench.equityActualCanasta}</span>
                  <span className="highlight-etiqueta">equity de toda la canasta al {bench.fechaUltima}</span>
                </div>
              )}
              {bench.retornoCanastaPct != null && (
                <div className="highlight-item">
                  <span className="highlight-valor" style={{ color: toneColor(bench.retornoCanastaPct) }}>
                    {bench.retornoCanastaPct}%
                  </span>
                  <span className="highlight-etiqueta">retorno de la canasta completa</span>
                </div>
              )}
            </div>
            <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
              El rendimiento individual de {symbol} dentro de la canasta no se publica todavía: el motor solo
              exporta el equity de la canasta completa, no el valor de cada componente.
            </p>
            <p>
              Componentes:{" "}
              {bench.componentes.map((c, i) => (
                <span key={c.symbol}>
                  {i > 0 ? " · " : ""}
                  {c.symbol === symbol ? (
                    <strong>{c.symbol} {c.pesoPct}%</strong>
                  ) : (
                    <Link href={`/pulso-mercado/trading/simbolo/${c.symbol}`}>{c.symbol} {c.pesoPct}%</Link>
                  )}
                </span>
              ))}
            </p>
          </div>
        )}

        <p style={{ marginTop: 32 }}>
          <Link href="/pulso-mercado/trading">← Volver a Trading Algorítmico</Link>
        </p>
      </div>
    </section>
  );
}
