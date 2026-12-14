"use client";

/* Explorador público de Trading Algorítmico (/pulso-mercado/trading).
   Consume el agregado ya sanitizado de lib/trading/public-snapshot.js
   — no lee los JSON del motor directamente ni hace fetch a nada
   privado. Primera fase de 3 módulos (Dashboard, Portafolios,
   Operaciones); Investigación/Código/Bitácora quedan para una
   siguiente fase, una vez revisado qué del otro repo es seguro
   publicar tal cual. */

import { useMemo, useState } from "react";
import Link from "next/link";
import cortosSeg from "@/lib/research/exp-cortos-seguimiento.json";
import cortosCoh from "@/lib/research/exp-cortos-cohortes.json";
const cortos2 = (cortosCoh.cohortes || []).at(-1);
import pilotoB from "@/lib/piloto-mean-reversion-b-snapshot.json";
import ResumenSemanalCard from "@/components/ResumenSemanalCard";

function LinkSimbolo({ symbol }) {
  return (
    <Link href={`/pulso-mercado/trading/simbolo/${symbol}`} className="trading-symbol-link">
      {symbol}
    </Link>
  );
}

function formatFecha(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

function formatSoloFecha(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
}

function pct(n, { signo = true } = {}) {
  if (n === null || n === undefined) return "—";
  const s = signo && n > 0 ? "+" : "";
  return `${s}${n}%`;
}

function dinero(n, { signo = true } = {}) {
  if (n === null || n === undefined) return "—";
  const s = signo && n > 0 ? "+" : "";
  return `${s}$${n}`;
}

function tonoDe(n) {
  if (n === null || n === undefined) return undefined;
  return n > 0 ? "up" : n < 0 ? "down" : undefined;
}

function toneColor(tono) {
  return tono === "up" ? "#16a34a" : tono === "down" ? "#dc2626" : undefined;
}

/* ---------- Dashboard: tarjetas de métrica estilo terminal ---------- */

function StatCard({ etiqueta, valor, tono, sub }) {
  return (
    <div className="trading-stat-card">
      <span className="trading-stat-etiqueta">{etiqueta}</span>
      <span className="trading-stat-valor" style={{ color: toneColor(tono) }}>
        {valor}
      </span>
      {sub && <span className="trading-stat-sub">{sub}</span>}
    </div>
  );
}

export function EquityChart({ history, startingCapital, height = 220 }) {
  const width = 900;
  const pad = { top: 16, right: 16, bottom: 24, left: 16 };

  if (!history?.length) {
    return <p className="pulsodash-vacio">Sin historial todavía — el sistema abrió hoy.</p>;
  }

  const values = history.map((h) => h.equity);
  const min = Math.min(startingCapital, ...values);
  const max = Math.max(startingCapital, ...values);
  const range = max - min || 1;

  const x = (i) =>
    history.length === 1 ? width / 2 : pad.left + (i / (history.length - 1)) * (width - pad.left - pad.right);
  const y = (v) => height - pad.bottom - ((v - min) / range) * (height - pad.top - pad.bottom);

  const linePath = history.map((h, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(h.equity).toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${x(history.length - 1).toFixed(1)},${height - pad.bottom} L${x(0).toFixed(1)},${height - pad.bottom} Z`;
  const baselineY = y(startingCapital);
  const ultimo = history[history.length - 1];
  const subio = ultimo.equity >= startingCapital;
  const color = subio ? "#16a34a" : "#dc2626";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", display: "block" }}>
      <defs>
        <linearGradient id="trading-equity-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={pad.left} x2={width - pad.right} y1={baselineY} y2={baselineY} stroke="var(--line-soft)" strokeWidth="1" strokeDasharray="4 4" />
      <path d={areaPath} fill="url(#trading-equity-fill)" stroke="none" />
      <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" />
      {history.map((h, i) => (
        <circle key={h.date} cx={x(i)} cy={y(h.equity)} r="3.5" fill={color} />
      ))}
      <text x={pad.left} y={height - 4} fontSize="11" fill="var(--ink-soft)">{history[0].date}</text>
      <text x={width - pad.right} y={height - 4} fontSize="11" fill="var(--ink-soft)" textAnchor="end">{ultimo.date}</text>
    </svg>
  );
}

const BUCKET_COLORS = {
  largo_plazo: "#1348d6",
  mediano_plazo: "#0f766e",
  riesgo_alto: "#c2410c",
  blend_spy_gld: "#b8860b",
};

function DonutAsignacion({ distribucion, asignacionReal }) {
  const total = distribucion.reduce((acc, a) => acc + (a.pct || 0), 0) || 100;
  let acumulado = 0;
  const stops = distribucion.map((a) => {
    const inicio = (acumulado / total) * 360;
    acumulado += a.pct || 0;
    const fin = (acumulado / total) * 360;
    return `${BUCKET_COLORS[a.key] || "#999"} ${inicio}deg ${fin}deg`;
  });

  return (
    <div>
      <div className="trading-donut-row">
        <div className="trading-donut" style={{ background: `conic-gradient(${stops.join(", ")})` }}>
          <div className="trading-donut-centro">
            <span>100%</span>
            <span className="trading-donut-centro-label">capital</span>
          </div>
        </div>
        <ul className="trading-donut-legend">
          {distribucion.map((a) => (
            <li key={a.key}>
              <span className="trading-donut-swatch" style={{ background: BUCKET_COLORS[a.key] || "#999" }} />
              <span className="trading-donut-legend-label">{a.etiqueta}</span>
              <span className="trading-donut-legend-valor">
                ${a.monto}
                <span className="trading-donut-legend-objetivo"> · {a.pct !== null ? `${a.pct}%` : "—"}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="pulsodash-vacio" style={{ marginTop: 16, marginBottom: 6 }}>
        Por bucket (cada uno con su cash ocioso incluido) vs. objetivo:
      </p>
      <ul className="trading-donut-legend">
        {asignacionReal.map((a) => (
          <li key={a.key}>
            <span className="trading-donut-swatch" style={{ background: BUCKET_COLORS[a.key] || "#999" }} />
            <span className="trading-donut-legend-label">{a.etiqueta}</span>
            <span className="trading-donut-legend-valor">
              {a.pct !== null ? `${a.pct}%` : "—"}
              <span className="trading-donut-legend-objetivo"> (objetivo {a.objetivoPct}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AvisoMoneda({ resumen }) {
  if (resumen.monedaUSD) {
    return (
      <p className="pulsodash-vacio" style={{ marginBottom: 16 }}>
        No se pudo obtener el tipo de cambio de hoy — las cifras se muestran en USD (dólares),
        no en pesos.
      </p>
    );
  }
  return (
    <p className="pulsodash-vacio" style={{ marginBottom: 16 }}>
      Cifras en pesos mexicanos (MXN), convertidas de USD al tipo de cambio del{" "}
      {resumen.usdMxnRateFecha || "día"}: ${resumen.usdMxnRate} MXN por USD.
    </p>
  );
}

function EstadoSistemaChips({ resumen }) {
  const chips = [
    {
      ok: resumen.datosAlDia,
      textoOk: "Datos al día",
      textoMal: "Datos desactualizados (>30h)",
    },
    {
      ok: !resumen.algunBucketSuspendido,
      textoOk: "Sin buckets suspendidos",
      textoMal: "Al menos un bucket suspendido",
    },
    {
      ok: !resumen.algunCircuitBreakerHoy,
      textoOk: "Sin circuit breaker activo",
      textoMal: "Circuit breaker activado hoy",
    },
  ];
  return (
    <div className="trading-estado-row">
      {chips.map((c, i) => (
        <span key={i} className={`trading-estado-chip ${c.ok ? "ok" : "mal"}`}>
          {c.ok ? "🟢" : "🔴"} {c.ok ? c.textoOk : c.textoMal}
        </span>
      ))}
    </div>
  );
}

function ContribucionRetorno({ contribucionRetorno }) {
  const max = Math.max(1, ...contribucionRetorno.map((c) => Math.abs(c.contribucionPct || 0)));
  return (
    <div className="pulsodash-panel" style={{ marginBottom: 24 }}>
      <div className="pulsodash-panel-head">
        <span className="pulsodash-panel-title">Contribución al retorno total por portafolio</span>
      </div>
      <p className="pulsodash-vacio" style={{ marginTop: 8, marginBottom: 16 }}>
        Cuánto aportó (o restó) cada bucket al retorno TOTAL del portafolio — no es el retorno
        individual de cada bucket, es su peso real dentro del resultado conjunto. Las posiciones de
        cada bucket y el cash ocioso (blend SPY/GLD) se muestran por separado y suman el total.
      </p>
      <div className="trading-contrib-list">
        {contribucionRetorno.map((c) => {
          const valor = c.contribucionPct ?? 0;
          const ancho = Math.min(100, (Math.abs(valor) / max) * 100);
          const positivo = valor >= 0;
          return (
            <div key={c.key} className="trading-contrib-row">
              <span className="trading-contrib-label">{c.etiqueta}</span>
              <div className="trading-contrib-bar-track">
                <div
                  className={`trading-contrib-bar ${positivo ? "pos" : "neg"}`}
                  style={{ width: `${ancho}%` }}
                />
              </div>
              <span className="trading-contrib-valor" style={{ color: toneColor(tonoDe(valor)) }}>
                {pct(valor)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TablaEfectivoYBlend({ efectivoYBlend, fuente }) {
  if (!efectivoYBlend?.length) return null;
  const esIbkr = fuente === "ibkr";
  return (
    <div className="pulsodash-panel" style={{ marginBottom: 24 }}>
      <div className="pulsodash-panel-head">
        <span className="pulsodash-panel-title">Efectivo y cash ocioso (blend SPY/GLD) por bucket</span>
      </div>
      <p className="pulsodash-vacio" style={{ marginTop: 8, marginBottom: 16 }}>
        Mismos números que la dona de arriba, en tabla. &quot;En posiciones&quot; es lo que está
        invertido en la estrategia del bucket (equity − blend{esIbkr ? " − efectivo" : ""}).
        &quot;Blend SPY/GLD&quot; es el cash ocioso ya invertido 50/50 en oro y el índice.
        {esIbkr
          ? " \"Efectivo sin invertir\" es dinero contable de la cuenta que no se alcanzó a meter al blend (puede ser negativo, ver aviso arriba)."
          : " El motor paper no tiene efectivo sin invertir aparte: todo el cash ocioso entra al blend porque admite acciones fraccionarias."}
      </p>
      <div className="prose" style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Bucket</th>
              <th>Equity</th>
              <th>En posiciones</th>
              <th>Blend SPY/GLD</th>
              {esIbkr && <th>Efectivo sin invertir</th>}
            </tr>
          </thead>
          <tbody>
            {efectivoYBlend.map((x) => (
              <tr key={x.key}>
                <td>{x.etiqueta}</td>
                <td>${x.equity}</td>
                <td>${x.posiciones}</td>
                <td>${x.blend}</td>
                {esIbkr && (
                  <td style={{ color: x.efectivoIdle < 0 ? toneColor("down") : undefined }}>
                    {x.efectivoIdle != null ? `$${x.efectivoIdle}` : "—"}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ModuloDashboard({ data, resumenSemanal }) {
  const { resumen } = data;
  return (
    <div>
      <AvisoMoneda resumen={resumen} />

      <div className="trading-cockpit">
        <div className="trading-cockpit-principal">
          <span className="trading-cockpit-etiqueta">Equity actual · {data.fuente === "ibkr" ? "Motor IBKR" : "Paper Trading"}</span>
          <span className="trading-cockpit-valor">${resumen.equityActualTotal}</span>
          <span className="trading-cockpit-sub">de ${resumen.capitalInicialTotal} iniciales</span>
        </div>
        <div className="trading-cockpit-secundarios">
          <StatCard etiqueta="Retorno acumulado" valor={pct(resumen.retornoTotalPct)} tono={tonoDe(resumen.retornoTotalPct)} />
          <StatCard etiqueta="Posiciones abiertas" valor={resumen.totalAbiertas} />
          <StatCard etiqueta="Operaciones cerradas" valor={resumen.totalCerradas} />
        </div>
      </div>
      <EstadoSistemaChips resumen={resumen} />

      <div className="trading-stat-grid" style={{ marginTop: 20 }}>
        <StatCard
          etiqueta="Drawdown máximo"
          valor={pct(resumen.drawdownMaximoPct, { signo: false })}
          sub={resumen.drawdownInconsistente ? "⚠ dato inconsistente, ver abajo" : "peor bucket"}
        />
        <StatCard
          etiqueta="Win rate global"
          valor={resumen.historialSuficienteWinRate ? `${resumen.winRateGlobalPct}%` : "—"}
          sub={resumen.historialSuficienteWinRate ? undefined : "historial insuficiente"}
        />
        <StatCard
          etiqueta="P&L realizado"
          valor={dinero(resumen.pnlRealizadoTotalGlobal)}
          tono={tonoDe(resumen.pnlRealizadoTotalGlobal)}
          sub="solo operaciones ya cerradas"
        />
        <StatCard
          etiqueta="P&L no realizado"
          valor={dinero(resumen.unrealizedPnlTotalGlobal)}
          tono={tonoDe(resumen.unrealizedPnlTotalGlobal)}
          sub="posiciones abiertas, puede revertirse"
        />
      </div>

      <div className="pulsodash-panel" style={{ marginTop: 24, marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Curva de equity combinada · {data.fuente === "ibkr" ? "Motor IBKR" : "Paper Trading"}</span>
          <span className="pulsodash-panel-sub">Última actualización: {formatFecha(data.generatedAt)}</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <EquityChart history={data.historialCombinado} startingCapital={resumen.capitalInicialTotal} />
        </div>
        <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
          Comparación contra SPY (buy &amp; hold): pendiente — el motor todavía no exporta una
          serie diaria de benchmark para el paper trading (sí existe a nivel de backtest, ver
          Investigación).
        </p>
      </div>

      <div className="pulsodash-panel" style={{ marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Distribución de capital — objetivo vs. real</span>
        </div>
        <div style={{ marginTop: 16 }}>
          <DonutAsignacion distribucion={data.distribucionCapital} asignacionReal={data.asignacionReal} />
        </div>
        {data.avisosEfectivoNegativo?.length > 0 && (
          <div className="motor-aviso">
            <strong>⚠ Efectivo negativo en el motor IBKR.</strong> Estos portafolios tienen posiciones por más
            de su capital, porque varias compras se financiaron con un cash ocioso que ya no existe tras la
            reconciliación del 9-nov-2026. La gráfica muestra el capital neto (posiciones + efectivo):
            <ul>
              {data.avisosEfectivoNegativo.map((a) => (
                <li key={a.key}>
                  <strong>{a.etiqueta}</strong>: posiciones por ${a.valorPosiciones}, efectivo ${a.efectivo}, capital neto ${a.capital}
                  {a.veces ? ` (posiciones ≈ ${a.veces}× su capital)` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <TablaEfectivoYBlend efectivoYBlend={data.efectivoYBlend} fuente={data.fuente} />

      <ContribucionRetorno contribucionRetorno={data.contribucionRetorno} />

      <ResumenSemanalCard ultima={resumenSemanal} />

      <div className="pulsodash-panel" style={{ marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">¿Qué haría cambiar el sistema?</span>
        </div>
        <div className="trading-criterios" style={{ marginTop: 12 }}>
          <div>
            <span className="trading-criterios-titulo trading-criterios-no">El sistema NO cambia por</span>
            <ul>
              <li>una operación perdedora individual</li>
              <li>un mal mes aislado</li>
              <li>un desempeño peor al esperado en el corto plazo</li>
            </ul>
          </div>
          <div>
            <span className="trading-criterios-titulo trading-criterios-si">El sistema SÍ se reconsidera si</span>
            <ul>
              <li>el desempeño en vivo diverge de forma sostenida del backtest</li>
              <li>los costos reales de operar superan lo asumido en el modelo</li>
              <li>el drawdown supera la tolerancia histórica documentada</li>
              <li>el comportamiento de las señales cambia de forma estructural</li>
              <li>se detecta un problema de calidad de datos</li>
            </ul>
          </div>
        </div>
      </div>

      {data.pendientesDelMotor?.length > 0 && (
        <div className="pulsodash-panel">
          <div className="pulsodash-panel-head">
            <span className="pulsodash-panel-title">Pendientes del motor</span>
          </div>
          <ul style={{ marginTop: 12, paddingLeft: 20, color: "var(--ink-soft)" }}>
            {data.pendientesDelMotor.map((p) => (
              <li key={p} style={{ marginBottom: 6 }}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------- Portafolios ---------- */

function TablaAbiertasBucket({ posiciones }) {
  if (!posiciones.length) return <p className="pulsodash-vacio">Ninguna posición abierta en este bucket ahora mismo.</p>;
  return (
    <div className="prose" style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>Símbolo</th>
            <th>Estrategia</th>
            <th>Entrada</th>
            <th>Precio entrada</th>
            <th>Precio cierre hoy</th>
            <th>Stop</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {posiciones.map((p, i) => (
            <tr key={`${p.symbol}-${p.entry_date}-${i}`}>
              <td><LinkSimbolo symbol={p.symbol} /></td>
              <td>{p.strategy}</td>
              <td>{p.entry_date}</td>
              <td>${p.entry_price}</td>
              <td>{p.current_price != null ? `$${p.current_price}` : "—"}</td>
              <td>${typeof p.stop_price === "number" ? p.stop_price.toFixed(2) : p.stop_price}</td>
              <td>{p.shares}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BucketDetalleCard({ bucket }) {
  if (!bucket) return null;
  return (
    <div className="pulsodash-panel">
      <div className="pulsodash-panel-head">
        <span className="pulsodash-panel-title">{bucket.etiqueta}</span>
        <span className="pulsodash-panel-sub">Desde {bucket.startDate}</span>
      </div>

      {bucket.suspendido && (
        <div className="postura-aviso error" style={{ margin: "12px 0", padding: 16, borderRadius: 8 }}>
          <strong>Bucket suspendido</strong> desde {bucket.suspendidoDesde}: {bucket.suspendidoRazon}.
          No se liquidó nada — solo se bloquearon nuevas compras hasta reautorizar.
        </div>
      )}
      {!bucket.suspendido && bucket.circuitBreakerHoy && (
        <div className="postura-aviso error" style={{ margin: "12px 0", padding: 16, borderRadius: 8 }}>
          <strong>Límite de pérdida diaria alcanzado hoy</strong> — sin nuevas compras hasta la próxima sesión.
        </div>
      )}

      <div className="highlights-grid" style={{ margin: "16px 0 20px" }}>
        <div className="highlight-item">
          <span className="highlight-valor">${bucket.startingCapital}</span>
          <span className="highlight-etiqueta">capital asignado</span>
        </div>
        <div className="highlight-item">
          <span className="highlight-valor">${bucket.equityActual}</span>
          <span className="highlight-etiqueta">equity actual</span>
        </div>
        <div className="highlight-item">
          <span className="highlight-valor" style={{ color: toneColor(tonoDe(bucket.retornoAcumuladoPct)) }}>
            {pct(bucket.retornoAcumuladoPct)}
          </span>
          <span className="highlight-etiqueta">retorno acumulado</span>
        </div>
        <div className="highlight-item">
          <span className="highlight-valor">{pct(bucket.drawdownPct, { signo: false })}</span>
          <span className="highlight-etiqueta">
            drawdown{bucket.drawdownInconsistente ? " ⚠" : ""}
          </span>
        </div>
        {!bucket.esInformativo && (
          <div className="highlight-item">
            <span className="highlight-valor">{bucket.posicionesAbiertas.length} / {bucket.totalCerradas}</span>
            <span className="highlight-etiqueta">abiertas / cerradas</span>
          </div>
        )}
        {bucket.totalCerradas >= 5 && bucket.winRatePct !== null && (
          <div className="highlight-item">
            <span className="highlight-valor">{bucket.winRatePct}%</span>
            <span className="highlight-etiqueta">win rate</span>
          </div>
        )}
        {!bucket.esInformativo && (
          <div className="highlight-item">
            <span className="highlight-valor" style={{ color: toneColor(tonoDe(bucket.pnlRealizadoTotal)) }}>
              {dinero(bucket.pnlRealizadoTotal)}
            </span>
            <span className="highlight-etiqueta">P&amp;L realizado</span>
          </div>
        )}
        {!bucket.esInformativo && (
          <div className="highlight-item">
            <span className="highlight-valor" style={{ color: toneColor(tonoDe(bucket.unrealizedPnlTotal)) }}>
              {dinero(bucket.unrealizedPnlTotal)}
            </span>
            <span className="highlight-etiqueta">P&amp;L no realizado</span>
          </div>
        )}
      </div>

      {bucket.meta && (
        <p className="pulsodash-vacio" style={{ marginBottom: bucket.drawdownInconsistente ? 8 : 20 }}>
          Estrategia: {bucket.meta.estrategia} · riesgo por operación: {bucket.meta.riesgoPorOperacion} ·
          límite de pérdida diaria: {bucket.meta.limitePerdidaDiaria} · drawdown de revisión: {bucket.meta.drawdownRevision}.
        </p>
      )}
      {bucket.drawdownInconsistente && (
        <p className="pulsodash-vacio" style={{ marginBottom: 20, color: "#d97706" }}>
          ⚠ El equity de este bucket está por debajo de su capital inicial, pero el motor
          reportó 0% de drawdown — es una inconsistencia conocida en el cálculo del motor
          (ver Investigación), no un error de esta página.
        </p>
      )}

      <h3 style={{ fontSize: "0.95rem", marginBottom: 8 }}>Curva de equity</h3>
      <EquityChart history={bucket.historialDiario} startingCapital={bucket.startingCapital} height={160} />

      {bucket.esInformativo ? (
        <p className="pulsodash-vacio" style={{ marginTop: 20 }}>
          {bucket.key === "benchmark_diversificado"
            ? "No se muestra un detalle de compras/ventas aquí porque no las hay: esta canasta se compró una sola vez el día de arranque y no ha vuelto a tocarse. La curva de equity de arriba es real, día por día, y refleja solo el movimiento del mercado, no decisiones del motor."
            : "No se muestra un detalle de compras/ventas individuales aquí: a diferencia de los buckets de arriba, el registro histórico de movimientos del blend en este motor quedó incompleto, así que listar operaciones específicas sería fabricar datos. La curva de equity de arriba sí es real, día por día, desde que arrancó."}
        </p>
      ) : (
        <>
          <h3 style={{ fontSize: "0.95rem", margin: "24px 0 8px" }}>
            Posiciones abiertas en {bucket.etiqueta} ({bucket.posicionesAbiertas.length})
          </h3>
          <TablaAbiertasBucket posiciones={bucket.posicionesAbiertas} />
        </>
      )}
    </div>
  );
}

function ModuloPortafolios({ data }) {
  const opciones = data.bucketsConBlend || data.buckets;
  const [seleccion, setSeleccion] = useState(opciones[0]?.key || null);
  const bucket = opciones.find((b) => b.key === seleccion) || opciones[0];

  return (
    <div>
      <div className="trading-tabs" style={{ marginBottom: 24 }}>
        {opciones.map((b) => (
          <button
            key={b.key}
            type="button"
            className={`trading-tab${seleccion === b.key ? " activo" : ""}`}
            onClick={() => setSeleccion(b.key)}
          >
            {b.etiqueta}
          </button>
        ))}
      </div>

      <BucketDetalleCard bucket={bucket} />

      <div className="pulsodash-panel" style={{ marginTop: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Comparación entre buckets</span>
        </div>
        <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Bucket</th>
                <th>Equity</th>
                <th>Retorno</th>
                <th>Drawdown</th>
                <th>Abiertas</th>
                <th>Cerradas</th>
                <th>Win rate</th>
              </tr>
            </thead>
            <tbody>
              {(data.bucketsConBlend || data.buckets).map((b) => (
                <tr key={b.key} style={b.esInformativo ? { opacity: 0.85 } : undefined}>
                  <td>{b.etiqueta}</td>
                  <td>${b.equityActual}</td>
                  <td style={{ color: toneColor(tonoDe(b.retornoAcumuladoPct)) }}>{pct(b.retornoAcumuladoPct)}</td>
                  <td>{pct(b.drawdownPct, { signo: false })}{b.drawdownInconsistente ? " ⚠" : ""}</td>
                  <td>{b.posicionesAbiertas.length}</td>
                  <td>{b.esInformativo ? "—" : b.totalCerradas}</td>
                  <td>{!b.esInformativo && b.totalCerradas >= 5 && b.winRatePct !== null ? `${b.winRatePct}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.blend && (
          <p className="pulsodash-vacio" style={{ marginTop: 8 }}>
            "{data.blend.etiqueta}" no es un bucket de trading (no abre ni cierra posiciones) —
            es el cash ocioso de los buckets de arriba, invertido en 50% SPY / 50% GLD en vez de
            quedarse parado. Su equity ya está incluido dentro del de cada bucket real, así que no
            se suma al total del portafolio arriba — solo se muestra para ver su desempeño por
            separado.
          </p>
        )}
        {data.benchmarkDiversificado && (
          <p className="pulsodash-vacio" style={{ marginTop: 8 }}>
            "{data.benchmarkDiversificado.etiqueta}" tampoco es un bucket de trading — es dinero
            aparte, comprado una sola vez y nunca tocado, para responder "¿valió la pena operar
            activamente, contra simplemente comprar y mantener la misma cantidad invertida de
            otra forma?". Arrancó el {data.benchmarkDiversificado.startDate} con el mismo equity
            que tenían ese día las 3 canastas del motor en vivo juntas — tampoco suma al total del
            portafolio de arriba.
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------- Operaciones: historial unificado abiertas + cerradas ---------- */

function ModuloOperaciones({ data }) {
  const [filtroBucket, setFiltroBucket] = useState("todos");
  const [filtroEstado, setFiltroEstado] = useState("todas");

  const filas = useMemo(() => {
    return data.historialOperaciones.filter((p) => {
      if (filtroBucket !== "todos" && p.bucketEtiqueta !== filtroBucket) return false;
      if (filtroEstado !== "todas" && p.estado !== filtroEstado) return false;
      return true;
    });
  }, [data.historialOperaciones, filtroBucket, filtroEstado]);

  if (!data.historialOperaciones.length) {
    return <p className="pulsodash-vacio">Todavía no hay movimientos registrados.</p>;
  }

  return (
    <div>
      <div className="trading-export-row">
        <a href="/api/trading/exportar" className="trading-export-btn" download>
          ⬇ Descargar historial completo (Excel)
        </a>
        <span className="pulsodash-vacio" style={{ marginTop: 0 }}>
          Incluye historial diario por bucket, todas las operaciones cerradas y las posiciones
          abiertas de hoy — cifras en USD, la moneda nativa del motor.
        </span>
      </div>

      <div className="trading-tabs" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <button type="button" className={`trading-tab${filtroEstado === "todas" ? " activo" : ""}`} onClick={() => setFiltroEstado("todas")}>
          Todas ({data.historialOperaciones.length})
        </button>
        <button type="button" className={`trading-tab${filtroEstado === "abierta" ? " activo" : ""}`} onClick={() => setFiltroEstado("abierta")}>
          Abiertas ({data.historialOperaciones.filter((p) => p.estado === "abierta").length})
        </button>
        <button type="button" className={`trading-tab${filtroEstado === "cerrada" ? " activo" : ""}`} onClick={() => setFiltroEstado("cerrada")}>
          Cerradas ({data.historialOperaciones.filter((p) => p.estado === "cerrada").length})
        </button>
      </div>

      <div className="trading-tabs" style={{ marginBottom: 24, flexWrap: "wrap" }}>
        <button type="button" className={`trading-tab${filtroBucket === "todos" ? " activo" : ""}`} onClick={() => setFiltroBucket("todos")}>
          Todos los buckets
        </button>
        {data.buckets.map((b) => (
          <button
            key={b.key}
            type="button"
            className={`trading-tab${filtroBucket === b.etiqueta ? " activo" : ""}`}
            onClick={() => setFiltroBucket(b.etiqueta)}
          >
            {b.etiqueta}
          </button>
        ))}
      </div>

      <div className="pulsodash-panel">
        <div className="prose" style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Símbolo</th>
                <th>Tipo</th>
                <th>Bucket</th>
                <th>Entrada</th>
                <th>Precio entrada</th>
                <th>Stop inicial</th>
                <th>Salida</th>
                <th>Precio salida</th>
                <th>Precio cierre hoy</th>
                <th>Trailing stop actual</th>
                <th>P&amp;L</th>
                <th>Rendimiento</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((p, i) => (
                <tr key={`${p.symbol}-${p.entry_date}-${p.estado}-${i}`}>
                  <td>
                    <span className={`trading-badge ${p.estado === "abierta" ? "trading-badge-abierta" : "trading-badge-cerrada"}`}>
                      {p.estado === "abierta" ? "Abierta" : "Cerrada"}
                    </span>
                  </td>
                  <td><LinkSimbolo symbol={p.symbol} /></td>
                  <td>{p.asset_type ?? "—"}</td>
                  <td>{p.bucketEtiqueta}</td>
                  <td>{p.entry_date}</td>
                  <td>{p.entry_price != null ? `$${p.entry_price}` : "—"}</td>
                  <td>{p.initial_stop_price != null ? `$${p.initial_stop_price}` : "—"}</td>
                  <td>{p.estado === "cerrada" ? p.exit_date || "—" : "—"}</td>
                  <td>{p.estado === "cerrada" && p.exit_price != null ? `$${p.exit_price}` : "—"}</td>
                  <td>{p.estado === "abierta" && p.current_price != null ? `$${p.current_price}` : "—"}</td>
                  <td>{p.stop_price != null ? `$${p.stop_price}` : "—"}</td>
                  <td style={{ color: toneColor(tonoDe(p.estado === "cerrada" ? p.pnl : p.unrealized_pnl)) }}>
                    {p.estado === "cerrada"
                      ? `$${p.pnl}`
                      : p.unrealized_pnl != null
                        ? `$${p.unrealized_pnl}`
                        : "— (precio en vivo pendiente)"}
                  </td>
                  <td style={{ color: toneColor(tonoDe(p.estado === "cerrada" ? p.pnl_pct : p.unrealized_pnl_pct)) }}>
                    {p.estado === "cerrada"
                      ? `${p.pnl_pct}%`
                      : p.unrealized_pnl_pct != null
                        ? `${p.unrealized_pnl_pct}%`
                        : "—"}
                  </td>
                  <td>{p.estado === "cerrada" ? (p.reason === "stop_hit" ? "Stop" : "Señal") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="pulsodash-vacio" style={{ marginTop: 16 }}>
        El historial conserva todas las operaciones, abiertas y cerradas, ganadoras y perdedoras —
        nunca se ocultan las pérdidas ni se recalculan resultados ya cerrados. El P&amp;L de las
        posiciones abiertas es no realizado (marcado al precio del último cierre procesado, no en
        tiempo real intradía) — se confirma solo cuando la posición cierra.
      </p>

      {data.blendMovimientos?.length > 0 && (
        <div className="pulsodash-panel" style={{ marginTop: 32 }}>
          <div className="pulsodash-panel-head">
            <span className="pulsodash-panel-title">Cash ocioso (blend SPY/GLD) — compras y ventas</span>
          </div>
          <p className="pulsodash-vacio" style={{ marginTop: 8 }}>
            Cada vez que un bucket abre una posición, vende blend para financiarla; cuando la
            cierra, compra blend con el producto. &quot;Registrado&quot; viene del libro de
            movimientos del motor (existe desde el 6-nov-2026); &quot;reconstruido&quot; se deriva
            de la entrada/salida de la posición correspondiente, con su mismo monto, para
            completar lo anterior. No incluye la inversión inicial del capital.
          </p>
          <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Bucket</th>
                  <th>Movimiento</th>
                  <th>Monto</th>
                  <th>Motivo</th>
                  <th>Origen</th>
                </tr>
              </thead>
              <tbody>
                {data.blendMovimientos.map((m, i) => (
                  <tr key={`${m.fecha}-${m.bucket}-${m.motivo}-${i}`}>
                    <td>{m.fecha}</td>
                    <td>{m.bucket}</td>
                    <td>{m.tipo === "compra" ? "Compra de blend" : "Venta de blend"}</td>
                    <td>${m.monto}</td>
                    <td>{m.motivo}</td>
                    <td>{m.origen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Shell ---------- */

function TabsNav({ tab, setTab }) {
  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "portafolios", label: "Portafolios" },
    { id: "operaciones", label: "Operaciones" },
  ];
  return (
    <nav className="trading-tabs trading-tabs-principal">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`trading-tab${tab === t.id ? " activo" : ""}`}
          onClick={() => setTab(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}

const RAZON_CIERRE_LABEL = {
  stop_hit: "tocó el stop",
  signal_exit: "señal de salida de la estrategia",
};

const RAZON_DESCARTE_LABEL = {
  cross_sectional_filter: "no pasó el filtro de fuerza relativa",
  stop_invalido: "dato de stop inconsistente ese día",
  capital_insuficiente: "señal real, pero el capital no alcanza para 1 acción con el riesgo máximo permitido",
  efectivo_insuficiente: "señal real, pero no había efectivo disponible para financiar la compra",
  simbolo_reservado_blend: "SPY/GLD están reservados para el cash ocioso: el motor IBKR no los compra como estrategia",
  mercado_cerrado: "la corrida fue fuera del horario de mercado: las entradas nuevas no se mandan",
  entradas_bloqueadas_riesgo: "entradas bloqueadas por un control de riesgo (límite diario o suspensión)",
};

/* "¿Qué decidió hoy el motor?" — lo primero que se ve al abrir un motor.
   Solo usa lo que el motor realmente exporta: compras (posiciones con
   fecha de entrada de hoy), ventas (cierres del día) y lo que mantiene.
   NO muestra "confianza" ni "score": el motor no los calcula y esta
   capa no los inventa. Los candidatos con señal que no entraron solo
   existen en el motor paper y desde el 10-nov-2026. */
function DecisionHoy({ data }) {
  const filas = [];
  let mantiene = 0;
  let descartadosTotal = null;
  let ordenesFallidas = 0;
  let breakers = 0;
  let fecha = null;

  data.buckets.forEach((b) => {
    const d = b.decisionHoy;
    if (!d) return;
    fecha = fecha && fecha > d.fecha ? fecha : d.fecha;
    mantiene += d.mantiene;
    ordenesFallidas += (d.ordenesFallidas || []).length;
    if (d.circuitBreaker) breakers += 1;
    if (Array.isArray(d.descartados)) descartadosTotal = (descartadosTotal || 0) + d.descartados.length;
    d.compras.forEach((p) =>
      filas.push({ tipo: "COMPRAR", bucket: b.etiqueta, symbol: p.symbol, estrategia: p.strategy, precio: p.entry_price, detalle: `${p.shares} acc. · stop ${p.stop_price}` })
    );
    d.ventas.forEach((p) =>
      filas.push({ tipo: "VENDER", bucket: b.etiqueta, symbol: p.symbol, estrategia: p.strategy, precio: p.exit_price, detalle: `${pct(p.pnl_pct)} · ${RAZON_CIERRE_LABEL[p.reason] || p.reason}` })
    );
    (d.descartados || []).forEach((c) =>
      filas.push({ tipo: "SIN ENTRADA", bucket: b.etiqueta, symbol: c.symbol, estrategia: c.strategy, precio: null, detalle: RAZON_DESCARTE_LABEL[c.reason] || c.reason })
    );
  });

  if (!fecha) return null;
  const compras = filas.filter((f) => f.tipo === "COMPRAR").length;
  const ventas = filas.filter((f) => f.tipo === "VENDER").length;
  const icono = { COMPRAR: "🟢", VENDER: "🔴", "SIN ENTRADA": "⚪" };

  return (
    <div className="motor-decision">
      <div className="motor-decision-head">
        <span className="motor-decision-kicker">Decisión del motor · {formatSoloFecha(fecha)}</span>
        <div className="motor-decision-conteo">
          <span>🟢 COMPRAR <strong>{compras}</strong></span>
          <span>🔴 VENDER <strong>{ventas}</strong></span>
          <span>🟡 MANTENER <strong>{mantiene}</strong></span>
          {descartadosTotal !== null ? (
            <span>⚪ SEÑAL SIN ENTRADA <strong>{descartadosTotal}</strong></span>
          ) : (
            <span title="Este motor empezó a registrar las señales sin entrada después de esta corrida.">⚪ SEÑAL SIN ENTRADA <strong>aún no registrado</strong></span>
          )}
        </div>
      </div>
      {filas.length === 0 ? (
        <p className="motor-decision-vacio">
          El motor corrió y no encontró señal de entrada ni de salida: sin movimientos. Mantiene {mantiene} posiciones abiertas.
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="motor-decision-tabla">
            <thead>
              <tr><th>Acción</th><th>Símbolo</th><th>Portafolio</th><th>Estrategia</th><th>Precio</th><th>Detalle</th></tr>
            </thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={`${f.tipo}-${f.symbol}-${i}`}>
                  <td><strong>{icono[f.tipo]} {f.tipo}</strong></td>
                  <td><LinkSimbolo symbol={f.symbol} /></td>
                  <td>{f.bucket}</td>
                  <td>{f.estrategia || "—"}</td>
                  <td>{f.precio != null ? `$${f.precio}` : "—"}</td>
                  <td>{f.detalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="motor-decision-riesgo">
        <span>{breakers > 0 ? "🔴" : "🟢"} Límite de pérdida diaria: {breakers > 0 ? `activado en ${breakers} portafolio(s)` : "sin activar"}</span>
        <span>{data.resumen.algunBucketSuspendido ? "🔴 Hay portafolios suspendidos" : "🟢 Sin portafolios suspendidos"}</span>
        {data.fuente === "ibkr" && (
          <span>{ordenesFallidas > 0 ? `🔴 ${ordenesFallidas} orden(es) fallida(s)` : "🟢 Sin órdenes fallidas"}</span>
        )}
      </div>
    </div>
  );
}

function PanelMotor({ data, nota, resumenSemanal }) {
  const [tab, setTab] = useState("dashboard");
  return (
    <div className="motor-panel">
      {nota && <p className="motor-nota">{nota}</p>}
      <DecisionHoy data={data} />
      <TabsNav tab={tab} setTab={setTab} />
      <div style={{ marginTop: 24 }}>
        {tab === "dashboard" && <ModuloDashboard data={data} resumenSemanal={resumenSemanal} />}
        {tab === "portafolios" && <ModuloPortafolios data={data} />}
        {tab === "operaciones" && <ModuloOperaciones data={data} />}
      </div>
    </div>
  );
}

/* ---------- EXP-005 como motor de Trading ----------
   Mismo panel (Dashboard / Portafolios / Operaciones), mismas tarjetas, gráfica y tablas que
   los otros motores. EXP-005 es una cartera simulada ponderada por dólares: no maneja acciones,
   stops; los costos (0.05% + 0.05% por lado) se contabilizan aparte del equity bruto. Esas columnas NO se muestran en las tablas (no se inventan valores).
   Fuente: paper_portfolio.json de pulso-research-lab (lib/strategies/paper-portfolio.js). */

function diasEntre(desdeIso, hastaIso) {
  const [y1, m1, d1] = desdeIso.split("-").map(Number);
  const [y2, m2, d2] = hastaIso.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

function r2(n) {
  return Math.round(n * 100) / 100;
}

function resumenExp005(d) {
  const hist = d.historial_diario;
  const ultimo = hist[hist.length - 1];
  const previo = hist.length > 1 ? hist[hist.length - 2] : null;
  const invertido = d.equity_actual - d.efectivo;
  return {
    equity: d.equity_actual,
    capitalInicial: d.capital_inicial,
    retornoPct: d.retorno_acumulado_pct,
    retornoDiarioPct: previo && previo.equity > 0 ? r2((ultimo.equity / previo.equity - 1) * 100) : null,
    invertido: r2(invertido),
    efectivo: d.efectivo,
    exposicionPct: d.equity_actual > 0 ? r2((invertido / d.equity_actual) * 100) : 0,
    drawdownActualPct: Math.abs(d.drawdown_pct || 0),
    drawdownMaximoPct: Math.max(0, ...hist.map((h) => Math.abs(h.drawdown_pct || 0))),
    ultimaFecha: ultimo.fecha,
  };
}

function Exp005Dashboard({ d }) {
  const r = resumenExp005(d);
  const hist = d.historial_diario.map((h) => ({ date: h.fecha, equity: h.equity }));
  const rebs = [...(d.rebalanceos || [])].reverse();
  return (
    <div>
      <div className="trading-cockpit">
        <div className="trading-cockpit-principal">
          <span className="trading-cockpit-etiqueta">Equity actual · EXP-005</span>
          <span className="trading-cockpit-valor">${r.equity}</span>
          <span className="trading-cockpit-sub">de ${r.capitalInicial} iniciales</span>
        </div>
        <div className="trading-cockpit-secundarios">
          <StatCard etiqueta="Retorno acumulado" valor={pct(r.retornoPct)} tono={tonoDe(r.retornoPct)} />
          <StatCard etiqueta="Posiciones abiertas" valor={d.n_posiciones_abiertas} />
          <StatCard etiqueta="Operaciones cerradas" valor={d.n_posiciones_cerradas} />
        </div>
      </div>

      <div className="trading-stat-grid" style={{ marginTop: 20 }}>
        <StatCard etiqueta="Rendimiento diario" valor={pct(r.retornoDiarioPct)} tono={tonoDe(r.retornoDiarioPct)} sub={`al cierre del ${r.ultimaFecha}`} />
        <StatCard etiqueta="Capital invertido" valor={`$${r.invertido}`} sub={`exposición ${r.exposicionPct}%`} />
        <StatCard etiqueta="Efectivo disponible" valor={`$${r.efectivo}`} />
        <StatCard etiqueta="Drawdown actual" valor={pct(r.drawdownActualPct, { signo: false })} />
        <StatCard etiqueta="Drawdown máximo" valor={pct(r.drawdownMaximoPct, { signo: false })} />
        <StatCard
          etiqueta="Win rate"
          valor={d.win_rate_pct != null ? `${d.win_rate_pct}%` : "—"}
          sub={d.win_rate_pct != null ? undefined : "sin operaciones cerradas todavía"}
        />
        <StatCard etiqueta="P&L realizado" valor={dinero(d.pnl_realizado_total)} tono={tonoDe(d.pnl_realizado_total)} sub="solo operaciones ya cerradas" />
        <StatCard etiqueta="P&L no realizado" valor={dinero(d.pnl_no_realizado_total)} tono={tonoDe(d.pnl_no_realizado_total)} sub="posiciones abiertas, puede revertirse" />
      </div>

      <div className="pulsodash-panel" style={{ marginTop: 24, marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Curva de equity · EXP-005</span>
          <span className="pulsodash-panel-sub">Última actualización: {formatFecha(d.ultima_actualizacion)}</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <EquityChart history={hist} startingCapital={r.capitalInicial} />
        </div>
      </div>

      <div className="pulsodash-panel" style={{ marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Estado del motor</span>
        </div>
        <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
          <table>
            <tbody>
              <tr><td>Estado del motor</td><td>Simulación (cartera virtual; no coloca órdenes, sin broker conectado)</td></tr>
              <tr><td>Última evaluación</td><td>{formatFecha(d.ultima_actualizacion)} (cierre del {r.ultimaFecha})</td></tr>
              <tr><td>Último rebalanceo</td><td>{d.ultimo_rebalanceo || "—"}</td></tr>
              <tr><td>Próximo rebalanceo</td><td>{d.proximo_rebalanceo || "—"} (viernes, al cierre)</td></tr>
              <tr><td>Regla de salida</td><td>Solo el recálculo del viernes: lo que ya no califica se vende ese mismo viernes al precio de cierre. Sin stop y sin salida por antigüedad.</td></tr>
            </tbody>
          </table>
        </div>
        <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
          Sin trailing stop ni límite de pérdida por posición: una acción puede perder mucho entre dos
          viernes. Cartera virtual: el equity y el P&L mostrados son brutos; los costos (0.05% de comisión + 0.05% de slippage por lado) se contabilizan aparte. Selección de acciones: el bucket de
          EXP-005 (veredicto de investigación original: INCONCLUSIVE).
        </p>
      </div>

      <div className="pulsodash-panel">
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Registro de recálculos</span>
        </div>
        {rebs.length === 0 ? (
          <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
            Todavía no hay ningún recálculo registrado. El primero es el viernes {d.proximo_rebalanceo || "—"}.
          </p>
        ) : (
          <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Calificaban</th>
                  <th>Se mantienen</th>
                  <th>Salida programada</th>
                  <th>Símbolos programados</th>
                </tr>
              </thead>
              <tbody>
                {rebs.map((x) => (
                  <tr key={x.fecha}>
                    <td>{x.fecha}</td>
                    <td>{x.n_califican_hoy}</td>
                    <td>{x.mantenidas.length}</td>
                    <td>{x.salidas_programadas.length}</td>
                    <td>{x.salidas_programadas.join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Exp005Portafolio({ d }) {
  const r = resumenExp005(d);
  const posiciones = [...d.posiciones_abiertas]
    .map((p) => {
      const valor = p.dolares_invertidos * (p.ultimo_precio_conocido / p.entry_price);
      return { ...p, valor, pesoPct: r.equity > 0 ? (valor / r.equity) * 100 : 0, dias: diasEntre(p.entry_fecha, r.ultimaFecha) };
    })
    .sort((a, b) => b.valor - a.valor);
  return (
    <div>
      <div className="trading-stat-grid">
        <StatCard etiqueta="Posiciones abiertas" valor={posiciones.length} />
        <StatCard etiqueta="Exposición total" valor={`${r.exposicionPct}%`} />
        <StatCard etiqueta="Efectivo disponible" valor={`$${r.efectivo}`} />
        <StatCard etiqueta="Salidas programadas" valor={posiciones.filter((p) => p.salida_programada).length} sub="se ejecutan a la próxima apertura" />
      </div>
      <div className="pulsodash-panel" style={{ marginTop: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Posiciones abiertas</span>
          <span className="pulsodash-panel-sub">Precios al cierre del {r.ultimaFecha}</span>
        </div>
        {posiciones.length === 0 ? (
          <p className="pulsodash-vacio" style={{ marginTop: 12 }}>Ninguna posición abierta ahora mismo.</p>
        ) : (
          <div className="prose" style={{ overflowX: "auto", marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Símbolo</th>
                  <th>Entrada</th>
                  <th>Días en cartera</th>
                  <th>Precio entrada</th>
                  <th>Precio actual</th>
                  <th>Valor</th>
                  <th>Peso</th>
                  <th>Rendimiento</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {posiciones.map((p, i) => (
                  <tr key={`${p.ticker}-${p.entry_fecha}-${i}`}>
                    <td><LinkSimbolo symbol={p.ticker} /></td>
                    <td>{p.entry_fecha}</td>
                    <td>{p.dias}</td>
                    <td>${p.entry_price}</td>
                    <td>${p.ultimo_precio_conocido}</td>
                    <td>${r2(p.valor)}</td>
                    <td>{r2(p.pesoPct)}%</td>
                    <td style={{ color: toneColor(tonoDe(p.retorno_no_realizado_pct)) }}>{pct(p.retorno_no_realizado_pct)}</td>
                    <td>{p.salida_programada ? `Salida programada (decidida ${p.salida_decidida_fecha})` : "Mantener"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Exp005Operaciones({ d }) {
  const [filtro, setFiltro] = useState("todas");
  const filas = [
    ...d.posiciones_abiertas.map((p) => ({ ...p, estado: "abierta", orden: p.entry_fecha })),
    ...d.posiciones_cerradas.map((p) => ({ ...p, estado: "cerrada", orden: p.exit_fecha })),
  ]
    .filter((f) => filtro === "todas" || f.estado === filtro)
    .sort((a, b) => (a.orden < b.orden ? 1 : -1));
  if (!d.posiciones_abiertas.length && !d.posiciones_cerradas.length) {
    return <p className="pulsodash-vacio">Todavía no hay movimientos registrados.</p>;
  }
  const n = (e) => (e === "todas" ? d.posiciones_abiertas.length + d.posiciones_cerradas.length : e === "abierta" ? d.posiciones_abiertas.length : d.posiciones_cerradas.length);
  return (
    <div>
      <div className="trading-tabs" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        {["todas", "abierta", "cerrada"].map((e) => (
          <button key={e} type="button" className={`trading-tab${filtro === e ? " activo" : ""}`} onClick={() => setFiltro(e)}>
            {e === "todas" ? "Todas" : e === "abierta" ? "Abiertas" : "Cerradas"} ({n(e)})
          </button>
        ))}
      </div>
      <div className="pulsodash-panel">
        <div className="prose" style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Símbolo</th>
                <th>Compra</th>
                <th>Precio compra</th>
                <th>Venta</th>
                <th>Precio venta</th>
                <th>Tipo de salida</th>
                <th>Dif. vs referencia</th>
                <th>$ invertido</th>
                <th>P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f, i) => {
                const cerrada = f.estado === "cerrada";
                const tipo = cerrada
                  ? f.exit_tipo === "rebalanceo_viernes"
                    ? `Rebalanceo (${f.exit_motivo === "ya_no_califica" ? "ya no califica" : f.exit_motivo || "—"})`
                    : "Horizonte de 30 sesiones (regla anterior)"
                  : f.salida_programada
                    ? "Programada para la próxima apertura"
                    : "—";
                return (
                  <tr key={`${f.ticker}-${f.entry_fecha}-${i}`}>
                    <td>{cerrada ? "⚪ Cerrada" : f.salida_programada ? "🟠 Salida programada" : "🟡 Abierta"}</td>
                    <td><LinkSimbolo symbol={f.ticker} /></td>
                    <td>{f.entry_fecha}</td>
                    <td>${f.entry_price}</td>
                    <td>{cerrada ? f.exit_fecha : "—"}</td>
                    <td>{cerrada ? `$${f.exit_price}` : "—"}</td>
                    <td>{tipo}</td>
                    <td>{cerrada && f.diferencia_vs_referencia_pct != null ? pct(f.diferencia_vs_referencia_pct) : "—"}</td>
                    <td>${f.dolares_invertidos}</td>
                    <td style={{ color: toneColor(tonoDe(cerrada ? f.pnl_pct : f.retorno_no_realizado_pct)) }}>
                      {cerrada ? `${dinero(f.pnl)} (${pct(f.pnl_pct)})` : `${pct(f.retorno_no_realizado_pct)} no realizado`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PanelExp005({ d }) {
  const [tab, setTab] = useState("dashboard");
  return (
    <div className="motor-panel">
      <p className="motor-nota">
        Cartera virtual con el bucket de selección de EXP-005 (Reverse Winners). Sin stop y sin salida por
        antigüedad: cada viernes se recalcula la selección y solo se vende lo que ya no califica, ese mismo
        viernes al precio de cierre. Es una simulación: no coloca órdenes ni está conectada a ningún broker.
        Desde el {d.fecha_inicio}; el historial es corto.
      </p>
      <TabsNav tab={tab} setTab={setTab} />
      <div style={{ marginTop: 24 }}>
        {tab === "dashboard" && <Exp005Dashboard d={d} />}
        {tab === "portafolios" && <Exp005Portafolio d={d} />}
        {tab === "operaciones" && <Exp005Operaciones d={d} />}
      </div>
    </div>
  );
}

const MOTORES = [
  {
    id: "paper",
    titulo: "Motor Paper",
    sub: "Simulación diaria sobre precios de cierre",
    nota: "Motor simulado: no coloca órdenes. Es el experimento original, con todo el historial.",
  },
  {
    id: "ibkr",
    titulo: "Motor IBKR",
    sub: "Órdenes reales en una cuenta paper de Interactive Brokers",
    nota:
      "Mismas estrategias, pero ejecutadas con órdenes reales en una cuenta paper (simulada) de Interactive Brokers: " +
      "los precios de llenado, el efectivo y las posiciones pueden diferir del motor paper. Empezó el 4-nov-2026, " +
      "así que el historial todavía es muy corto.",
  },
];

export default function TradingPublicoExplorer({ data, dataIbkr, dataExp005, resumenSemanal }) {
  const [motor, setMotor] = useState("paper");
  const datos = { paper: data, ibkr: dataIbkr };
  // Solo existe en el snapshot del motor paper (ADR 0039) — el motor IBKR
  // todavía no lo trackea. No es un tercer motor con estrategia propia: es
  // la misma plata de las 3 canastas, comprada una vez y nunca tocada, para
  // comparar "operar activamente" contra "comprar y mantener". Se muestra
  // aparte, con su propio botón, para poder darle seguimiento igual de
  // detallado que a los motores reales sin mezclarlo con ellos.
  const benchmark = data?.benchmarkDiversificado || null;
  const activoBenchmark = motor === "benchmark";
  const activoExp005 = motor === "exp005";
  const resExp = dataExp005 ? resumenExp005(dataExp005) : null;

  return (
    <div>
      <div className="motor-switch" role="tablist" aria-label="Motor de trading">
        {MOTORES.map((m) => {
          const d = datos[m.id];
          const activo = motor === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={activo}
              className={`motor-boton${activo ? " activo" : ""}`}
              onClick={() => setMotor(activo ? null : m.id)}
            >
              <span className="motor-boton-titulo">{m.titulo}</span>
              <span className="motor-boton-sub">{m.sub}</span>
              {d && (
                <span className="motor-boton-cifras">
                  <strong>${d.resumen.equityActualTotal}</strong>
                  <span className={`motor-boton-ret ${tonoDe(d.resumen.retornoTotalPct)}`}>{pct(d.resumen.retornoTotalPct)}</span>
                </span>
              )}
              <span className="motor-boton-flecha">{activo ? "▲ Ocultar" : "▼ Ver dashboard"}</span>
            </button>
          );
        })}
        {dataExp005 && (
          <button
            type="button"
            role="tab"
            aria-selected={activoExp005}
            className={`motor-boton${activoExp005 ? " activo" : ""}`}
            onClick={() => setMotor(activoExp005 ? null : "exp005")}
          >
            <span className="motor-boton-titulo">EXP-005</span>
            <span className="motor-boton-sub">Cartera simulada, recálculo y salida cada viernes</span>
            <span className="motor-boton-cifras">
              <strong>${resExp.equity}</strong>
              <span className={`motor-boton-ret ${tonoDe(resExp.retornoPct)}`}>{pct(resExp.retornoPct)}</span>
            </span>
            <span className="motor-boton-flecha">{activoExp005 ? "▲ Ocultar" : "▼ Ver dashboard"}</span>
          </button>
        )}
        <Link href="/pulso-mercado/research/exploratorio-cortos-5-dias" className="motor-boton" style={{ textDecoration: "none" }}>
          <span className="motor-boton-titulo">Experimento de cortos</span>
          <span className="motor-boton-sub">Serie semanal (5,000 MXN de papel por cohorte): {(cortos2?.seleccion || cortos2?.plan || []).map((p) => p.simbolo).join(", ")}, con trailing stop</span>
          {cortos2?.cartera ? (
            <span className="motor-boton-cifras">
              <strong>{cortos2.cartera.pnl_con_stop_usd >= 0 ? "+" : "−"}${Math.abs(cortos2.cartera.pnl_con_stop_usd).toFixed(2)}</strong>
              <span className={`motor-boton-ret ${tonoDe(cortos2.cartera.pnl_con_stop_pct)}`}>{pct(cortos2.cartera.pnl_con_stop_pct)}</span>
            </span>
          ) : (
            <span className="motor-boton-sub">Entra a la apertura del {cortos2?.entrada_fecha || "14-dic"}; salida el viernes {cortos2?.salida_fecha || "18-dic"}</span>
          )}
          {cortosSeg?.cartera && (
            <span className="motor-boton-sub">Cohorte 1 (DAN, BHF, WAFD, cerrada el 12-10): {cortosSeg.cartera.pnl_con_stop_usd >= 0 ? "+" : "−"}${Math.abs(cortosSeg.cartera.pnl_con_stop_usd).toFixed(2)} ({pct(cortosSeg.cartera.pnl_con_stop_pct)})</span>
          )}
          <span className="motor-boton-flecha">Ver cada posición →</span>
        </Link>
        {pilotoB?.fecha_inicio && (
          <Link href="/pulso-mercado/trading/piloto-mean-reversion-b" className="motor-boton" style={{ textDecoration: "none" }}>
            <span className="motor-boton-titulo">Piloto B Mean Reversion</span>
            <span className="motor-boton-sub">Variante exploratoria en papel ($1,000): RSI(2), entrada con prioridad</span>
            <span className="motor-boton-cifras">
              <strong>${Number(pilotoB.equity_actual).toFixed(2)}</strong>
              <span className={`motor-boton-ret ${tonoDe(pilotoB.retorno_acumulado_pct)}`}>{pct(pilotoB.retorno_acumulado_pct)}</span>
            </span>
            <span className="motor-boton-sub">
              {pilotoB.posiciones_abiertas?.length || 0} abiertas · {pilotoB.posiciones_cerradas?.length || 0} cerradas
              {pilotoB.reconstruido ? ` · historia reconstruida del ${pilotoB.reconstruido.desde} al ${pilotoB.reconstruido.hasta}` : ""}
            </span>
            <span className="motor-boton-flecha">Ver posiciones →</span>
          </Link>
        )}
        {benchmark && (
          <button
            type="button"
            role="tab"
            aria-selected={activoBenchmark}
            className={`motor-boton${activoBenchmark ? " activo" : ""}`}
            onClick={() => setMotor(activoBenchmark ? null : "benchmark")}
          >
            <span className="motor-boton-titulo">Benchmark Diversificado</span>
            <span className="motor-boton-sub">Comprar y mantener: 40% SPY / 30% AGG / 20% GLD / 10% VNQ</span>
            <span className="motor-boton-cifras">
              <strong>${benchmark.equityActual}</strong>
              <span className={`motor-boton-ret ${tonoDe(benchmark.retornoAcumuladoPct)}`}>{pct(benchmark.retornoAcumuladoPct)}</span>
            </span>
            <span className="motor-boton-flecha">{activoBenchmark ? "▲ Ocultar" : "▼ Ver detalle"}</span>
          </button>
        )}
      </div>
      {motor && motor !== "benchmark" && motor !== "exp005" && datos[motor] && (
        <PanelMotor key={motor} data={datos[motor]} nota={MOTORES.find((m) => m.id === motor).nota} resumenSemanal={resumenSemanal} />
      )}
      {activoExp005 && dataExp005 && <PanelExp005 key="exp005" d={dataExp005} />}
      {activoBenchmark && benchmark && (
        <div className="motor-panel">
          <p className="motor-nota">
            No es un cuarto bucket ni un motor con estrategia propia: es la misma cantidad de
            dinero que tenían las 3 canastas del motor paper el {benchmark.startDate}, invertida
            una sola vez en esta canasta fija y nunca tocada después — para responder "¿valió la
            pena operar activamente, o hubiera dado igual comprar y mantener?". Solo existe en el
            motor paper; el motor IBKR todavía no lo trackea.
          </p>
          <p className="motor-nota">
            Componentes de la canasta:{" "}
            {[["SPY", 40], ["AGG", 30], ["GLD", 20], ["VNQ", 10]].map(([sym, w], i) => (
              <span key={sym}>
                {i > 0 ? " · " : ""}
                <LinkSimbolo symbol={sym} /> {w}%
              </span>
            ))}
          </p>
          <BucketDetalleCard bucket={benchmark} />
        </div>
      )}
    </div>
  );
}
