/* Páginas por símbolo para los motores que no tienen las posiciones en el formato del
   motor paper/IBKR: EXP-005 (cartera virtual ponderada por dólares) y el Benchmark
   Diversificado (canasta comprar y mantener). No se inventan columnas: EXP-005 no maneja
   acciones, stops, comisión ni slippage, y el benchmark no abre ni cierra operaciones. */

import paperTradingJson from "@/lib/paper-trading-snapshot.json";
import { getExp005PaperPortfolio } from "@/lib/strategies/paper-portfolio";

// Mismas ponderaciones que el motor (ADR 0039) y que el botón del benchmark.
export const BENCHMARK_COMPONENTES = [
  { symbol: "SPY", pesoPct: 40 },
  { symbol: "AGG", pesoPct: 30 },
  { symbol: "GLD", pesoPct: 20 },
  { symbol: "VNQ", pesoPct: 10 },
];

const r2 = (n) => Math.round(n * 100) / 100;

export function getBenchmarkSymbols() {
  return BENCHMARK_COMPONENTES.map((c) => c.symbol);
}

export function getBenchmarkSymbolDetail(symbol) {
  const comp = BENCHMARK_COMPONENTES.find((c) => c.symbol === symbol);
  const b = paperTradingJson?.buckets?.benchmark_diversificado;
  if (!comp || !b) return null;
  const hist = b.daily_history || [];
  const ultimo = hist[hist.length - 1];
  return {
    symbol,
    pesoPct: comp.pesoPct,
    capitalInicial: b.starting_capital,
    capitalAsignadoInicial: r2((b.starting_capital * comp.pesoPct) / 100),
    fechaInicio: b.start_date,
    equityActualCanasta: ultimo?.equity ?? null,
    retornoCanastaPct: ultimo?.cumulative_return_pct ?? null,
    fechaUltima: ultimo?.date ?? null,
    componentes: BENCHMARK_COMPONENTES,
  };
}

export async function getExp005Symbols() {
  const d = await getExp005PaperPortfolio();
  if (!d) return [];
  return [...new Set([...d.posiciones_abiertas, ...d.posiciones_cerradas].map((p) => p.ticker))];
}

export function detalleExp005(d, symbol) {
  if (!d) return null;
  const abiertas = d.posiciones_abiertas.filter((p) => p.ticker === symbol).map((p) => ({ ...p, estado: "abierta" }));
  const cerradas = d.posiciones_cerradas.filter((p) => p.ticker === symbol).map((p) => ({ ...p, estado: "cerrada" }));
  const operaciones = [...abiertas, ...cerradas].sort((a, b) => {
    const fa = a.estado === "cerrada" ? a.exit_fecha : a.entry_fecha;
    const fb = b.estado === "cerrada" ? b.exit_fecha : b.entry_fecha;
    return fa < fb ? 1 : fa > fb ? -1 : 0;
  });
  if (!operaciones.length) return null;
  const ganadoras = cerradas.filter((o) => o.pnl > 0).length;
  const invertidoAbierto = abiertas.reduce((a, o) => a + o.dolares_invertidos * (o.ultimo_precio_conocido / o.entry_price), 0);
  return {
    operaciones,
    resumen: {
      total: operaciones.length,
      abiertas: abiertas.length,
      cerradas: cerradas.length,
      ganadoras,
      winRatePct: cerradas.length ? r2((ganadoras / cerradas.length) * 100) : null,
      pnlRealizado: r2(cerradas.reduce((a, o) => a + (o.pnl || 0), 0)),
      pnlNoRealizado: r2(abiertas.reduce((a, o) => a + o.dolares_invertidos * (o.ultimo_precio_conocido / o.entry_price - 1), 0)),
      valorAbierto: r2(invertidoAbierto),
      pesoEquityPct: d.equity_actual > 0 ? r2((invertidoAbierto / d.equity_actual) * 100) : null,
      ultimaFecha: d.historial_diario[d.historial_diario.length - 1]?.fecha,
    },
  };
}
