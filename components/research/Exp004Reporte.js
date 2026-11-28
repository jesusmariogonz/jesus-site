import r from "@/lib/research/exp004-resultados.json";

/* Reporte técnico de EXP-004. Toda cifra sale de exp004-resultados.json,
   copia fiel de experiments/EXP-004-short-pressure-reversal/run_real/results.json
   en pulso-research-lab (commit de la corrida real, ver sección de
   reproducibilidad). */

const REPO = "https://github.com/jesusmariogonz/pulso-research-lab";
const EXP_DIR = `${REPO}/blob/main/experiments/EXP-004-short-pressure-reversal`;

const pct = (v, d = 2) => (v == null ? "—" : `${(v * 100).toFixed(d)}%`);
const num = (v, d = 3) => (v == null ? "—" : v.toFixed(d));

const BASELINE_NOMBRE = {
  baseline_buy_hold: "Buy & Hold",
  baseline_caida_simple: "Caída simple (-10% a 5d)",
  baseline_price_exhaustion: "Solo agotamiento de precio",
  baseline_short_pressure: "Solo presión short",
  baseline_combo_ingenuo: "Combo ingenuo (umbrales fijos)",
};

function Tabla({ cab, filas }) {
  return (
    <div className="prose" style={{ overflowX: "auto" }}>
      <table>
        <thead><tr>{cab.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
function Sec({ id, n, titulo, children }) {
  return <section id={id} className="exp-sec"><h2>{n}. {titulo}</h2>{children}</section>;
}
function Label({ v }) {
  const color = v === "VALIDATED" ? "#16a34a" : v === "REJECTED" ? "#dc2626" : "#eab308";
  return <strong style={{ color }}>{v}</strong>;
}

export default function Exp004Reporte() {
  const horizontes = ["5", "10", "20"];
  const baselines = Object.keys(BASELINE_NOMBRE);
  const boot = r.comparacion_bootstrap_vs_mejor_baseline;
  const vecinos = r.sensibilidad_vecinos;

  return (
    <article className="exp-reporte">
      <nav className="exp-toc" aria-label="Contenido del reporte">
        <strong>Contenido</strong>
        {[
          ["ficha", "Ficha técnica"], ["abstract", "1 · Resumen ejecutivo"],
          ["metodo", "2 · Método"], ["resultado", "3 · Resultado en el locked test"],
          ["rechazo", "4 · Por qué se rechaza"], ["robustez", "5 · Robustez"],
          ["limitaciones", "6 · Limitaciones"], ["repro", "7 · Reproducibilidad"],
        ].map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
      </nav>

      <section id="ficha" className="exp-sec">
        <h2>Ficha técnica</h2>
        <Tabla cab={["Campo", "Valor"]} filas={[
          ["Identificador / estado", <><strong>EXP-004</strong> · <Label v={r.label} /></>],
          ["Pregunta", "¿Un bucket de acciones con presión de venta en corto elevada + agotamiento de precio reciente, confirmado por reglas de reversión técnica, supera a baselines simples fuera de muestra?"],
          ["Universo", <>{r.n_simbolos_universo} símbolos del S&amp;P 1500 ({r.n_simbolos_con_datos} con datos — <code>CWEN-A</code> sin archivo)</>],
          ["Periodo", <>discovery {r.fechas_t0.discovery} fechas de corte · validación {r.fechas_t0.validation} · locked test {r.fechas_t0.locked} ({r.fechas_t0.total} en total, 2019–2026)</>],
          ["Grilla", <>{r.n_variantes_grid_total} variantes fijas (5 umbrales de presión short × 4 de agotamiento × 7 configuraciones de confirmación) — {r.n_variantes_sobreviven_filtro_soporte} pasaron el filtro de soporte en discovery</>],
          ["Variante ganadora", <code>{r.variant_id_ganador}</code>],
          ["Código", "escrito vía DeepSeek (contrato + tests por módulo), revisado a mano módulo por módulo antes de correr sobre datos reales"],
        ]} />
      </section>

      <Sec id="abstract" n="1" titulo="Resumen ejecutivo">
        <p>
          El bucket descubierto (presión short en el percentil 75+, agotamiento de precio en el percentil
          20 o menos, con dos de las cinco reglas de confirmación de reversión) le ganó a su mejor baseline
          en 2 de 3 horizontes y en el {pct(boot.frac_supera_baseline, 1)} de 10,000 réplicas de bootstrap —
          pero se <Label v="REJECTED" /> porque esa ventaja no sobrevive dos pruebas diseñadas específicamente
          para distinguir una señal real de ruido amplificado por haber probado {r.n_trials_dsr} variantes: el
          Deflated Sharpe Ratio ({num(r.dsr)}) y un placebo contra 1,000 carteras aleatorias del mismo tamaño.
        </p>
      </Sec>

      <Sec id="metodo" n="2" titulo="Método">
        <p>
          Grilla <strong>fija y pre-registrada</strong> (no discovery libre): 5 umbrales de presión short ×
          4 de agotamiento de precio × 7 configuraciones de confirmación = 140 variantes. En discovery
          (2019–2022) se exige ≥30 señales y ≤20% de concentración en un solo ticker; de las 16 que
          sobrevivieron ese filtro, se elige la ganadora en validación (2023–2024) por mejor retorno medio a
          10 días. El locked test (2024-07 a 2026-11) nunca se toca hasta fijar la variante ganadora.
        </p>
      </Sec>

      <Sec id="resultado" n="3" titulo="Resultado en el locked test">
        <Tabla cab={["Horizonte", "Media", "Mediana", "% positivo"]} filas={horizontes.map((h) => {
          const m = r.metricas_locked.ganador[h];
          return [`${h}d`, pct(m.media), pct(m.mediana), pct(m.frac_positivo, 1)];
        })} />
        <p>
          <strong>{r.n_horizontes_superados} de 3 horizontes</strong> superan a la mejor baseline de cada uno
          (horizonte principal 10d: <em>{BASELINE_NOMBRE[r.mejor_baseline_10d]}</em>). Comparación completa
          contra los 4 baselines distintos (el 5º es idéntico al de agotamiento de precio por diseño del
          pre-registro):
        </p>
        <Tabla cab={["Baseline", "Media 10d", "% positivo 10d"]} filas={baselines.filter((b) => b !== "baseline_combo_ingenuo").map((b) => {
          const m = r.metricas_locked[b]?.["10"];
          return [BASELINE_NOMBRE[b], pct(m?.media), pct(m?.frac_positivo, 1)];
        })} />
      </Sec>

      <Sec id="rechazo" n="4" titulo="Por qué se rechaza">
        <p>El pre-registro fija <Label v="REJECTED" /> si se cumple <strong>cualquiera</strong> de estas condiciones — aquí se cumplen dos a la vez:</p>
        <Tabla cab={["Prueba", "Resultado", "Umbral de rechazo"]} filas={[
          ["Deflated Sharpe Ratio (corregido por 140 variantes probadas)", num(r.dsr), "≤ 0.50 → rechazo (el umbral de validación es 0.95)"],
          ["Percentil del retorno real vs. 1,000 placebos aleatorios", pct(r.placebo.percentil_real_vs_placebo, 1), "no distingue → rechazo (se exige distinguirse claramente del azar)"],
        ]} />
        <p>
          El bootstrap de bloques sí favorece al bucket ({pct(boot.frac_supera_baseline, 1)} de las réplicas,
          intervalo de confianza 95% de la diferencia de medias: [{pct(boot.ic_inferior)}, {pct(boot.ic_superior)}]),
          pero no alcanza el 80% exigido para validar, y ninguna métrica simple compensa que la señal no se
          distinga del azar una vez corregida por el tamaño real de la búsqueda.
        </p>
      </Sec>

      <Sec id="robustez" n="5" titulo="Robustez">
        <Tabla cab={["Prueba", "Resultado"]} filas={[
          ["PBO (CSCV, 10 particiones, 15 variantes)", `${pct(r.pbo, 1)} de las particiones invierten cuál variante habría ganado`],
          ["Concentración máxima por ticker", `${pct(r.concentracion.frac_max_ticker, 1)} (${r.concentracion.ticker_max}) — dentro del límite de 20%`],
          ["Leave-one-ticker-out", `0 reversiones de signo en ${Object.keys(r.leave_one_ticker_out.detalle).length} tickers — robusto en este frente`],
          ["Sensibilidad a vecinos en la grilla", vecinos.vecino_destruye_mas_50pct ? "fragilidad real: un vecino destruye más del 50% del retorno sin cambiar de signo" : "estable frente a vecinos"],
        ]} />
        <p>
          Con las confirmaciones fijas en A+D, subir el umbral de presión short de 0.75 a 0.80 hace caer el
          retorno medio de {pct(r.metricas_locked.ganador["10"].media)} a {pct(vecinos.short_pressure?.[0]?.media)} —
          una caída de más de la mitad sin invertir el signo. Es la señal más clara de que el resultado no es
          robusto a pequeños cambios de parámetros vecinos.
        </p>
      </Sec>

      <Sec id="limitaciones" n="6" titulo="Limitaciones">
        <ul>
          {r.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
        <p>
          No se descarta que exista una señal débil real — el bucket venció a sus baselines en la mayoría de
          las métricas simples — pero no pasa la barra de rigor fijada antes de ver los datos. No se recomienda
          avanzar a Paper Portfolio con esta configuración exacta.
        </p>
      </Sec>

      <Sec id="repro" n="7" titulo="Reproducibilidad">
        <p>
          Pre-registro, contrato de implementación y bitácora completa en{" "}
          <a href={`${EXP_DIR}/PREREGISTRATION.md`}>PREREGISTRATION.md</a>,{" "}
          <a href={`${EXP_DIR}/IMPLEMENTATION_SPEC.md`}>IMPLEMENTATION_SPEC.md</a> y{" "}
          <a href={`${EXP_DIR}/LOG.md`}>LOG.md</a>. Resultado completo (este reporte es una transcripción fiel)
          en <a href={`${EXP_DIR}/RESULTADOS.md`}>RESULTADOS.md</a> y{" "}
          <a href={`${EXP_DIR}/run_real/results.json`}>run_real/results.json</a>, reproducible con
          {" "}<code>python -m prl.short_pressure.exp004</code> sobre los parámetros por defecto.
        </p>
      </Sec>
    </article>
  );
}
