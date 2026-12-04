/* Capa de lectura de la página /pulso-mercado/trading/seguimiento (exploratoria).
   Todo en USD, directo de los snapshots que ya sincronizan las rutinas; no inventa nada:
   si un dato no existe en una fecha, queda como null y la página lo muestra como "—". */

import paper from "@/lib/paper-trading-snapshot.json";
import ibkr from "@/lib/trading-snapshot-vivo.json";
import exp005 from "@/lib/exp005-snapshot.json";
import cortos from "@/lib/seguimiento-cortos.json";

const TRES = ["largo_plazo", "mediano_plazo", "riesgo_alto"];

function sumaBuckets(snap) {
  const porFecha = new Map();
  let capital = 0;
  TRES.forEach((k) => {
    const b = snap?.buckets?.[k];
    if (!b) return;
    capital += b.starting_capital || 0;
    (b.daily_history || []).forEach((h) => porFecha.set(h.date, (porFecha.get(h.date) || 0) + h.equity));
  });
  return { porFecha, capital: capital || null };
}

function serieDeUnBucket(snap, key) {
  const b = snap?.buckets?.[key];
  const porFecha = new Map((b?.daily_history || []).map((h) => [h.date, h.equity]));
  return { porFecha, capital: b?.starting_capital ?? null };
}

export function getMotoresSeguimiento() {
  const motores = [
    { id: "paper", titulo: "Motor Paper", ...sumaBuckets(paper), actualizado: paper.generated_at },
    { id: "ibkr", titulo: "Motor IBKR", ...sumaBuckets(ibkr), actualizado: ibkr.generated_at },
    { id: "bench", titulo: "Benchmark Diversificado", ...serieDeUnBucket(paper, "benchmark_diversificado"), actualizado: paper.generated_at },
    {
      id: "exp005",
      titulo: "EXP-005",
      porFecha: new Map((exp005.historial_diario || []).map((h) => [h.fecha, h.equity])),
      capital: exp005.capital_inicial ?? null,
      actualizado: exp005.ultima_actualizacion,
    },
  ];
  const fechas = [...new Set(motores.flatMap((m) => [...m.porFecha.keys()]))].sort();
  const ultimas = fechas.slice(-8);
  return {
    motores: motores.map((m) => {
      const eq = [...m.porFecha.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
      const ult = eq[eq.length - 1];
      const prev = eq[eq.length - 2];
      return {
        id: m.id,
        titulo: m.titulo,
        actualizado: m.actualizado,
        equity: ult ? ult[1] : null,
        fecha: ult ? ult[0] : null,
        capital: m.capital,
        retornoAcumuladoPct: ult && m.capital ? ((ult[1] / m.capital - 1) * 100) : null,
        cambioDiaPct: ult && prev ? ((ult[1] / prev[1] - 1) * 100) : null,
      };
    }),
    filas: [...ultimas].reverse().map((f) => ({
      fecha: f,
      celdas: motores.map((m) => {
        const hoy = m.porFecha.get(f);
        const idx = fechas.indexOf(f);
        let prevVal = null;
        for (let i = idx - 1; i >= 0; i--) {
          if (m.porFecha.has(fechas[i])) { prevVal = m.porFecha.get(fechas[i]); break; }
        }
        return { equity: hoy ?? null, cambioPct: hoy != null && prevVal != null ? (hoy / prevVal - 1) * 100 : null };
      }),
    })),
    columnas: motores.map((m) => m.titulo),
  };
}

export function getCortosSeguimiento() {
  return cortos;
}
