/* Resumen semanal de EXP-014 (cuenta demo de eToro). Las cifras las genera
   scripts/exp014_resumen_semanal.py (pulso-research-lab); la narrativa y las
   notas por activo las agrega la rutina del viernes con fuentes. Aquí solo se
   presenta lo que trae el JSON. */

const color = (n) => (n > 0 ? "#16a34a" : n < 0 ? "#dc2626" : undefined);
const sg = (n) => (n > 0 ? "+" : "");
const usd = (n) => (n == null ? "—" : `${n < 0 ? "-" : sg(n)}$${Math.abs(n).toFixed(2)}`);
const pct = (n) => (n == null ? "—" : `${sg(n)}${n.toFixed(2)}%`);
const fecha = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }).replace(" de ", " ");
};

export default function ResumenSemanalEtoro({ resumen }) {
  const r = resumen.resumen;
  const m = resumen.mercado || {};
  return (
    <>
      <div className="trading-stat-grid">
        <div className="trading-stat-card">
          <span className="trading-stat-etiqueta">Equity (eToro demo)</span>
          <span className="trading-stat-valor">${r.equity_fin_usd.toFixed(2)}</span>
          <span className="trading-stat-sub">{r.posiciones_abiertas} posiciones abiertas</span>
        </div>
        <div className="trading-stat-card">
          <span className="trading-stat-etiqueta">Semana</span>
          <span className="trading-stat-valor" style={{ color: color(r.pnl_semana_usd) }}>{usd(r.pnl_semana_usd)}</span>
          <span className="trading-stat-sub">{pct(r.pnl_semana_pct)} · base: {resumen.base_semana}</span>
        </div>
        <div className="trading-stat-card">
          <span className="trading-stat-etiqueta">Desde el inicio</span>
          <span className="trading-stat-valor" style={{ color: color(r.retorno_desde_inicio_pct) }}>{pct(r.retorno_desde_inicio_pct)}</span>
          <span className="trading-stat-sub">capital inicial ${r.capital_inicial_usd.toFixed(2)}</span>
        </div>
      </div>

      {m.narrativa?.length > 0 && (
        <>
          <h2>El mercado en la semana</h2>
          <ul>{m.narrativa.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </>
      )}
      {m.dias?.length > 0 && (
        <div className="prose" style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Día</th><th>SPY</th><th>QQQ</th><th>IWM</th><th>GLD</th><th>Qué pasó</th></tr></thead>
            <tbody>
              {m.dias.map((d) => (
                <tr key={d.fecha}>
                  <td>{fecha(d.fecha)}</td>
                  {["spy_pct", "qqq_pct", "iwm_pct", "gld_pct"].map((k) => (
                    <td key={k} style={{ color: color(d[k]) }}>{pct(d[k])}</td>
                  ))}
                  <td>{d.texto || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {resumen.patas.map((p) => (
        <section key={p.id}>
          <h2>{p.nombre}</h2>
          <p>
            Equity ${p.equity_usd.toFixed(2)} ·{" "}
            <span style={{ color: color(p.pnl_semana_usd) }}>{usd(p.pnl_semana_usd)} ({pct(p.pnl_semana_pct)}) en la semana</span>{" "}
            · efectivo ${p.cash_usd.toFixed(2)}
          </p>
          {p.posiciones.length === 0 ? (
            <p className="pulsodash-vacio">{p.nota_estado || "Sin posiciones abiertas."}</p>
          ) : (
            <div className="prose" style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr><th>Activo</th><th>Invertido</th><th>P&amp;L semana</th><th>P&amp;L total</th><th>Stop</th><th>Dist. al stop</th><th>Nota</th></tr>
                </thead>
                <tbody>
                  {p.posiciones.map((x) => (
                    <tr key={x.symbol}>
                      <td><strong>{x.symbol}</strong>{x.nueva_esta_semana ? " (nueva)" : ""}</td>
                      <td>${x.invertido_usd.toFixed(2)}</td>
                      <td style={{ color: color(x.pnl_semana_usd) }}>{usd(x.pnl_semana_usd)}</td>
                      <td style={{ color: color(x.pnl_usd) }}>{usd(x.pnl_usd)} ({pct(x.pnl_pct)})</td>
                      <td>{x.stop ?? "—"}</td>
                      <td>{x.distancia_stop_pct != null ? `${x.distancia_stop_pct.toFixed(1)}%` : "—"}</td>
                      <td>{resumen.notas_activos?.[x.symbol] || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}

      {m.fuentes?.length > 0 && (
        <>
          <h2>Fuentes</h2>
          <ul>{m.fuentes.map((f, i) => <li key={i}><a href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a></li>)}</ul>
        </>
      )}
    </>
  );
}
