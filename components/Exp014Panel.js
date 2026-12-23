"use client";

/* Panel público de EXP-014 (/pulso-mercado/trading). Reemplaza al
   explorador de los 3 buckets retirados (paper/IBKR) — ver
   CIERRE-SISTEMAS-ANTERIORES.md en pulso-research-lab. Reutiliza las
   clases CSS del dashboard anterior (trading-cockpit, pulsodash-panel,
   trading-tabs, motor-boton) para mantener el mismo look, pero NO
   importa TradingPublicoExplorer.js — ese archivo sigue vivo porque
   otras páginas (Exp005PaperPortfolio, PilotoMeanReversionReporte)
   todavía usan su export nombrado EquityChart. */

import { useState } from "react";
import Link from "next/link";

function pct(n, { signo = true } = {}) {
  if (n === null || n === undefined) return "—";
  const s = signo && n > 0 ? "+" : "";
  return `${s}${n}%`;
}

function dinero(n, { signo = true } = {}) {
  if (n === null || n === undefined) return "—";
  const s = signo && n > 0 ? "+" : n < 0 ? "-" : "";
  return `${s}$${Math.abs(n)}`;
}

function mxn(n) {
  return n === null || n === undefined ? "—" : `$${Number(n).toLocaleString("es-MX")}`;
}

function dineroMx(n) {
  if (n === null || n === undefined) return "—";
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}$${Math.abs(Number(n)).toLocaleString("es-MX")}`;
}

function tonoDe(n) {
  if (n === null || n === undefined) return undefined;
  return n > 0 ? "up" : n < 0 ? "down" : undefined;
}

function toneColor(tono) {
  return tono === "up" ? "#16a34a" : tono === "down" ? "#dc2626" : undefined;
}

function formatFecha(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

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

function ESTADO_LABEL(pata) {
  if (pata.estado === "activa") return "🟢 Activa";
  if (pata.estado === "esperando_cohorte") return "🟡 Esperando cohorte";
  if (pata.estado === "sin_senal") return "🟡 Sin señal hoy";
  return pata.estado;
}

function TarjetaPata({ pata }) {
  return (
    <div className="motor-boton" style={{ cursor: "default" }}>
      <span className="motor-boton-titulo">{pata.nombre}</span>
      <span className="motor-boton-sub">{ESTADO_LABEL(pata)}</span>
      <span className="motor-boton-cifras">
        <strong>${pata.equityActualUSD}</strong>
        <span className={`motor-boton-ret ${tonoDe(pata.retornoPct)}`}>{pct(pata.retornoPct)}</span>
      </span>
      {pata.notaEstado && <span className="motor-boton-sub">{pata.notaEstado}</span>}
    </div>
  );
}

function ModuloDashboard({ data }) {
  const { resumen, patas } = data;
  return (
    <div>
      <div className="trading-cockpit">
        <div className="trading-cockpit-principal">
          <span className="trading-cockpit-etiqueta">Valor actual · EXP-014 (3 patas)</span>
          <span className="trading-cockpit-valor">${resumen.equityActualTotalUSD}</span>
          <span className="trading-cockpit-sub">
            {resumen.equityActualTotalMXN != null ? `≈ ${mxn(resumen.equityActualTotalMXN)} MXN · ` : ""}de ${resumen.capitalInicialTotalUSD} iniciales
            {resumen.capitalInicialTotalMXN != null ? ` (≈ ${mxn(resumen.capitalInicialTotalMXN)} MXN)` : ""}
          </span>
        </div>
        <div className="trading-cockpit-secundarios">
          {resumen.pnlDiaUSD != null && (
            <StatCard
              etiqueta="Hoy"
              valor={`${dinero(resumen.pnlDiaUSD)} USD`}
              tono={tonoDe(resumen.pnlDiaUSD)}
              sub={`≈ ${dineroMx(resumen.pnlDiaMXN)} MXN · vs. cierre previo`}
            />
          )}
          {resumen.pnlTotalUSD != null && (
            <StatCard
              etiqueta="Desde el inicio"
              valor={`${dinero(resumen.pnlTotalUSD)} USD`}
              tono={tonoDe(resumen.pnlTotalUSD)}
              sub={`≈ ${dineroMx(resumen.pnlTotalMXN)} MXN · ${pct(resumen.retornoTotalPct)}`}
            />
          )}
          {resumen.invertidoUSD != null && (
            <StatCard etiqueta="Invertido" valor={`$${resumen.invertidoUSD}`} sub={`≈ ${mxn(resumen.invertidoMXN)} MXN`} />
          )}
          <StatCard etiqueta="Posiciones abiertas" valor={resumen.totalAbiertas} />
          <StatCard etiqueta="Operaciones cerradas" valor={resumen.totalCerradas} sub={resumen.pnlRealizadoUSD != null ? `P&L realizado ${dinero(resumen.pnlRealizadoUSD)} USD` : undefined} tono={tonoDe(resumen.pnlRealizadoUSD)} />
        </div>
      </div>
      {resumen.fxMXNPorUSD != null && (
        <p className="pulsodash-vacio" style={{ marginTop: 8 }}>
          Pesos al tipo de cambio de referencia del experimento (${resumen.fxMXNPorUSD} MXN por dólar, 10,000 MXN por pata); no es el tipo de cambio del día.
        </p>
      )}

      <div className="pulsodash-panel" style={{ marginTop: 24, marginBottom: 24 }}>
        <div className="pulsodash-panel-head">
          <span className="pulsodash-panel-title">Las 3 patas</span>
          <span className="pulsodash-panel-sub">Última actualización: {formatFecha(data.generatedAt)}</span>
        </div>
        <div className="motor-switch" role="list" style={{ marginTop: 12 }}>
          {patas.map((p) => (
            <TarjetaPata key={p.id} pata={p} />
          ))}
        </div>
      </div>

      <p className="pulsodash-vacio">
        Estos datos se actualizan con tareas programadas en la apertura y al cierre del mercado;
        la fecha de arriba dice cuándo se tomó el último dato. Si un día no se actualiza, la
        bitácora de EXP-014 dice por qué.
      </p>
    </div>
  );
}

function TablaPosiciones({ pata }) {
  if (!pata.posiciones?.length) {
    return (
      <p className="pulsodash-vacio">
        {pata.notaEstado || "Sin posiciones abiertas todavía en esta pata."}
      </p>
    );
  }
  return (
    <div className="prose" style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>Símbolo</th>
            <th>Unidades</th>
            <th>Precio entrada</th>
            <th>Precio actual</th>
            <th>Invertido</th>
            <th>P&amp;L</th>
            <th>Stop</th>
          </tr>
        </thead>
        <tbody>
          {pata.posiciones.map((p) => (
            <tr key={p.symbol}>
              <td>
                <Link href={`/pulso-mercado/trading/simbolo/${p.symbol}`} className="trading-symbol-link">
                  {p.symbol}
                </Link>
                {p.direccion === "corto" ? " ▼ corto" : ""}
              </td>
              <td>{p.units}</td>
              <td>${p.openRate}</td>
              <td>${p.currentRate}</td>
              <td>${p.invertido}</td>
              <td style={{ color: toneColor(tonoDe(p.pnl)) }}>
                {dinero(p.pnl)} ({pct(p.pnlPct)})
              </td>
              <td>${p.stopLossRate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ModuloPortafolios({ data }) {
  return (
    <div>
      {data.patas.map((pata) => (
        <div key={pata.id} className="pulsodash-panel" style={{ marginBottom: 24 }}>
          <div className="pulsodash-panel-head">
            <span className="pulsodash-panel-title">{pata.nombre}</span>
            <span className="pulsodash-panel-sub">
              ${pata.equityActualUSD} · {pct(pata.retornoPct)} · {ESTADO_LABEL(pata)}
            </span>
          </div>
          <p className="pulsodash-vacio" style={{ marginTop: 8 }}>{pata.descripcion}</p>
          <div style={{ marginTop: 12 }}>
            <TablaPosiciones pata={pata} />
          </div>
        </div>
      ))}
    </div>
  );
}

function TabsNav({ tab, setTab }) {
  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "portafolios", label: "Portafolios" },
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

export default function Exp014Panel({ data }) {
  const [tab, setTab] = useState("dashboard");
  return (
    <div>
      <TabsNav tab={tab} setTab={setTab} />
      <div style={{ marginTop: 20 }}>
        {tab === "dashboard" && <ModuloDashboard data={data} />}
        {tab === "portafolios" && <ModuloPortafolios data={data} />}
      </div>
    </div>
  );
}
