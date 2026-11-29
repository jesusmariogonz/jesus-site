import r from "@/lib/research/exp004-resultados.json";
import ap from "@/lib/research/exp004-appendix.json";

/* Reporte técnico de EXP-004. Toda cifra sale de exp004-resultados.json
   (corrida oficial, run_real/results.json en pulso-research-lab) o del
   apéndice EXPLORATORIO (exp004-appendix.json, appendix.py — verificado
   contra results.json antes de calcular nada nuevo, ver sección 9). */

const REPO = "https://github.com/jesusmariogonz/pulso-research-lab";
const EXP_DIR = `${REPO}/blob/main/experiments/EXP-004-short-pressure-reversal`;

const pct = (v, d = 2) => (v == null ? "—" : `${(v * 100).toFixed(d)}%`);
const num = (v, d = 3) => (v == null ? "—" : v.toFixed(d));
const ent = (v) => v.toLocaleString("es-MX");

const BASELINE_NOMBRE = {
  baseline_buy_hold: "Buy & Hold",
  baseline_caida_simple: "Caída simple (-10% a 5d)",
  baseline_price_exhaustion: "Solo agotamiento de precio",
  baseline_short_pressure: "Solo presión short",
  baseline_combo_ingenuo: "Combo ingenuo (umbrales fijos)",
};

function Tabla({ cab, filas, densa }) {
  return (
    <div className="prose" style={{ overflowX: "auto" }}>
      <table className={densa ? "exp-tabla-densa" : undefined}>
        <thead><tr>{cab.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
function Eq({ children }) { return <pre className="exp-eq">{children}</pre>; }
function Sec({ id, n, titulo, children }) {
  return <section id={id} className="exp-sec"><h2>{n}. {titulo}</h2>{children}</section>;
}
function Etiqueta({ tipo }) {
  const txt = tipo === "pre" ? "PRE-REGISTRADO" : "EXPLORATORIO · post-hoc";
  return <span className={`exp-etq exp-etq-${tipo}`}>{txt}</span>;
}
function Label({ v }) {
  const color = v === "VALIDATED" ? "#16a34a" : v === "REJECTED" ? "#dc2626" : "#eab308";
  return <strong style={{ color }}>{v}</strong>;
}

function decodeVariantId(vid) {
  const m = vid.match(/^sp(\d+)_pe(\d+)_conf(.*)$/);
  if (!m) return null;
  const [, sp, pe, conf] = m;
  return {
    sp: Number(sp) / 100,
    pe: Number(pe) / 100,
    confirmaciones: conf === "ninguna" ? [] : conf.split(""),
  };
}

const NOMBRE_CONF = { a: "A (cierre sube vs. ayer)", b: "B (recuperación ≥25% del rango de 10 sesiones)", c: "C (máximo del día sube vs. ayer)", d: "D (volatilidad de 5d a la baja)", e: "E (volumen relativo >1 y cierre sube)" };

export default function Exp004Reporte() {
  const horizontes = ["5", "10", "20"];
  const baselines = Object.keys(BASELINE_NOMBRE);
  const boot = r.comparacion_bootstrap_vs_mejor_baseline;
  const vecinos = r.sensibilidad_vecinos;
  const vg = decodeVariantId(r.variant_id_ganador);
  const ds = ap.dsr_derivacion;
  const sens = ap.sensibilidad_grilla;

  return (
    <article className="exp-reporte">
      <nav className="exp-toc" aria-label="Contenido del reporte">
        <strong>Contenido</strong>
        {[
          ["ficha", "Ficha técnica"], ["abstract", "1 · Resumen técnico"], ["diseno", "2 · Hipótesis y diseño"],
          ["datos", "3 · Datos"], ["senales", "4 · Señales y confirmación"], ["seleccion", "5 · Variante ganadora"],
          ["resultados", "6 · Resultados fuera de muestra"], ["robustez", "7 · Robustez y sensibilidad"],
          ["inferencia", "8 · Inferencia estadística: DSR paso a paso"], ["lectura", "9 · Lectura crítica"],
          ["validez", "10 · Amenazas a la validez"], ["siguiente", "11 · Qué haría falta para validar"],
          ["repro", "12 · Reproducibilidad"],
        ].map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
      </nav>

      <section id="ficha" className="exp-sec">
        <h2>Ficha técnica</h2>
        <Tabla cab={["Campo", "Valor"]} filas={[
          ["Identificador / estado", <><strong>EXP-004</strong> · <Label v={r.label} /> (etiqueta calculada por código)</>],
          ["Pregunta", "¿Un bucket de acciones con presión de venta en corto elevada + agotamiento de precio reciente, confirmado por reglas de reversión técnica, elegido entre 140 variantes con datos de 2019–2022/2023–2024, supera a baselines simples fuera de muestra (2024–2026)?"],
          ["Universo", <>{r.n_simbolos_universo} símbolos del S&amp;P 1500 ({r.n_simbolos_con_datos} con datos — <code>CWEN-A</code> sin archivo)</>],
          ["Muestra", <>discovery 2019-02→2022-12 ({r.fechas_t0.discovery} fechas) · validation → 2024-06 ({r.fechas_t0.validation}, una sola vez) · <strong>locked test</strong> → 2026-11 ({r.fechas_t0.locked}, nunca visto hasta la corrida)</>],
          ["Variantes evaluadas", <>{r.n_variantes_grid_total} (grilla cerrada, pre-registrada: 5 umbrales de presión short × 4 de agotamiento × 7 configuraciones de confirmación) — {r.n_variantes_sobreviven_filtro_soporte} pasaron el filtro de soporte en discovery</>],
          ["Variante ganadora", <code>{r.variant_id_ganador}</code>],
          ["Código de la corrida", <>sin LLM en tiempo de ejecución (<code>prl.short_pressure.exp004.run</code>) · <a href={`${EXP_DIR}/run_real/results.json`}>results.json</a></>],
          ["Bootstrap", "bloques de 2 fechas de corte, 10,000 réplicas, semilla 0"],
        ]} />
      </section>

      <Sec id="abstract" n="1" titulo="Resumen técnico">
        <p>
          Se construye una grilla cerrada de {r.n_variantes_grid_total} variantes que combinan un umbral de presión de venta en corto
          (percentil cross-sectional, datos FINRA), un umbral de agotamiento de precio reciente, y una de 7 configuraciones de reglas de
          confirmación de reversión técnica. Se filtran en discovery (≥30 señales, ≤20% de concentración en un ticker) y, de las{" "}
          {r.n_variantes_sobreviven_filtro_soporte} que sobreviven, se elige la de mayor retorno medio a 10 días en validation.
        </p>
        <p>
          En el <strong>locked test</strong> ({r.fechas_t0.locked} fechas, 2024-07 a 2026-11), la variante ganadora supera a su mejor
          baseline en {r.n_horizontes_superados} de 3 horizontes y en el {pct(boot.frac_supera_baseline, 1)} de 10,000 réplicas de bootstrap
          (se exigía ≥80% para validar). El Deflated Sharpe Ratio sobre el retorno de <strong>validación</strong>, corrigiendo por las{" "}
          {r.n_trials_dsr} variantes probadas, es <strong>{num(r.dsr)}</strong> — por debajo incluso del umbral de rechazo (0.5). El placebo
          contra 1,000 carteras aleatorias del mismo tamaño da un percentil de {pct(r.placebo.percentil_real_vs_placebo, 1)}: no distingue el
          resultado del azar. <strong>Etiqueta: {r.label}</strong>.
        </p>
        <p>
          El análisis exploratorio (secciones 7–9, post-hoc) agrega tres hallazgos no anticipados en el pre-registro: (i) la serie de
          validación del ganador tiene solo <strong>{ds.n} observaciones</strong>, con asimetría y curtosis extremas (sección 8) — una
          muestra demasiado pequeña para que la derivación del DSR sea muy informativa más allá de la propia corrección por {r.n_trials_dsr}{" "}
          intentos; (ii) la variante de <em>mejor</em> desempeño bruto en validación entre las {r.n_variantes_grid_total} (sin filtrar por
          soporte en discovery) no es la ganadora oficial — <code>{sens.mejor_variante}</code> rinde {pct(sens.mejor_media, 1)} vs.{" "}
          {pct(r.metricas_locked.ganador["10"].media)} del ganador — porque nunca pasó el filtro de robustez previa (sección 7); (iii) el
          baseline "combo ingenuo" no generó ninguna señal en todo el locked test (sección 6), consistente con ser una intersección de
          umbrales fijos extremos.
        </p>
      </Sec>

      <Sec id="diseno" n="2" titulo="Hipótesis y diseño">
        <p><Etiqueta tipo="pre" /> Hipótesis, grilla y criterios se fijaron y bloquearon antes de correr nada sobre datos reales (ver <a href={`${EXP_DIR}/PREREGISTRATION.md`}>PREREGISTRATION.md</a>, LOCKED 2026-11-20).</p>
        <ul className="exp-lista">
          <li><strong>H1 (alternativa):</strong> existe una combinación de presión short + agotamiento de precio + confirmación de reversión, dentro de la grilla cerrada, cuyo retorno forward en el locked test es superior al mejor de los baselines, de forma distinguible del azar y consistente en al menos 2 de los 3 horizontes primarios.</li>
          <li><strong>H0 (nula):</strong> ninguna combinación de la grilla supera a los baselines de forma distinguible del azar fuera de muestra.</li>
          <li><strong>H2 (anti-sobreajuste, obligatoria para validar):</strong> la ventaja, si existe, sobrevive la corrección por selección múltiple (DSR sobre las 140 variantes) y es robusta a perturbar el umbral ganador a su vecino inmediato en la grilla.</li>
        </ul>
        <p><strong>Criterio de selección</strong> (discovery+validation, sin tocar el locked test):</p>
        <Eq>{`sobrevivientes = { v en grilla(140) : n_senales_discovery(v) >= 30  y  frac_max_ticker_discovery(v) <= 20% }
ganador = argmax_{v en sobrevivientes} media(retorno_10d_validation(v))`}</Eq>
        <p><strong>Criterio de etiqueta</strong> (orden de prioridad, código <code>evaluation.etiqueta</code>):</p>
        <Eq>{`REJECTED      si  n_horizontes_superados == 0  o  DSR <= 0.5  o  frac_max_ticker > 20%  o  placebo_distingue == False
VALIDATED     si  n_horizontes_superados >= 2  y  frac_bootstrap >= 80%  y  DSR > 0.95
              y  no revierte con vecino  y  no destruye >50% con vecino  y  n_senales_locked >= 20
INCONCLUSIVE  en cualquier otro caso`}</Eq>
        <p>
          En esta corrida: n_horizontes_superados = {r.n_horizontes_superados} (≥1, no activa ese motivo de rechazo), pero DSR = {num(r.dsr)}{" "}
          ≤ 0.5 <strong>y</strong> placebo_distingue = False → <strong>REJECTED</strong> por dos motivos independientes, cualquiera de los
          dos ya bastaba.
        </p>
      </Sec>

      <Sec id="datos" n="3" titulo="Datos">
        <p>
          Precios diarios (<code>yfinance</code>, OHLCV ajustado) para {r.n_simbolos_con_datos} de {r.n_simbolos_universo} símbolos del
          universo. Short volume diario y short interest bi-mensual de FINRA (Reg SHO y OTC biweekly, ambas fuentes gratuitas y sin
          autenticación), verificadas con una petición HTTP real antes de pre-registrar.
        </p>
        <Tabla cab={["Fuente", "Qué da", "Cadencia", "Point-in-time"]} filas={[
          ["FINRA Reg SHO (short volume)", "ShortVolume/TotalVolume por símbolo-día", "Diaria", "Sí — publicación del mismo día"],
          ["FINRA OTC biweekly (short interest)", "days_to_cover, change_pct ya calculados por FINRA", "Bi-mensual (settlement 15 y fin de mes)", "Sí — se usa el último valor PUBLICADO a cada fecha de corte, respetando el lag real de 7 días hábiles tras el settlement (nunca el settlement date directo)"],
          ["yfinance (precios)", "OHLCV", "Diaria", "No aplica (precio de mercado, no un dato sujeto a revisión posterior)"],
        ]} />
        <p>
          <strong>Universo:</strong> constituyentes <em>actuales</em> del S&amp;P 1500 (no point-in-time históricos), misma fuente ya
          verificada en EXP-003 de <code>algo_trading_platform</code> (S&amp;P 500) más las tablas de Wikipedia para S&amp;P 400/600. Esto
          elimina el sesgo de selección manual con hindsight (no se eligen a mano los nombres que ya se sabe que subieron), pero{" "}
          <strong>no elimina el sesgo de supervivencia completo</strong>: una empresa que quebró, fue adquirida o salió de estos 3 índices
          durante 2019–2026 no aparece en ningún lado — se declara explícitamente en el pre-registro, no se reconstruye un universo
          point-in-time histórico (fuera de alcance por costo/tiempo). Detalle en sección 10.
        </p>
        <p>
          <strong>Sobre "short interest / float":</strong> no existe una fuente gratuita de float histórico point-in-time. Se sustituye,
          de forma declarada (no una cifra inventada), por las 3 sub-features que FINRA sí da directamente: <code>days_to_cover</code>,{" "}
          <code>short_interest_change_pct</code> y <code>short_volume_ratio</code> diario.
        </p>
      </Sec>

      <Sec id="senales" n="4" titulo="Señales y confirmación">
        <p><Etiqueta tipo="pre" /> Todas las features se normalizan por percentil cross-sectional dentro del universo, el mismo día (nunca un umbral absoluto). Dos scores agregados:</p>
        <Tabla cab={["Score", "Compuesto de", "Orientación"]} filas={[
          ["SHORT_PRESSURE_SCORE", "short_volume_ratio, su z-score de 20d, days_to_cover, short_interest_change_pct", "percentil alto = más presión short"],
          ["PRICE_EXHAUSTION_SCORE", "14 sub-features de retorno/drawdown/distancia a medias/RSI/volumen/volatilidad", "percentil bajo = más agotado (12 de 14 sub-features invierten su percentil; volatilidad realizada y volumen relativo no, porque un pico de ambos también indica capitulación)"],
        ]} />
        <p>Cinco reglas binarias de confirmación de reversión, evaluadas con el OHLC ya cerrado del día de la señal:</p>
        <Tabla densa cab={["Regla", "Definición"]} filas={[
          ["A", "cierre(hoy) > cierre(ayer)"],
          ["B", "(cierre − mínimo de 10 sesiones) / rango de 10 sesiones ≥ 25% (False, no NaN, si el rango es 0)"],
          ["C", "máximo del día(hoy) > máximo del día(ayer)"],
          ["D", "volatilidad realizada de 5d(hoy) < volatilidad realizada de 5d(ayer)"],
          ["E", "volumen relativo(hoy) > 1 y cierre(hoy) > cierre(ayer)"],
        ]} />
        <p>Las 7 configuraciones de la grilla: ninguna, A, A+C, A+B, A+D, A+E, A+B+C+D+E (todas) — fijas y enumeradas en el pre-registro, no descubiertas.</p>
      </Sec>

      <Sec id="seleccion" n="5" titulo="Variante ganadora">
        {vg && (
          <Tabla cab={["Parámetro", "Valor"]} filas={[
            ["Umbral SHORT_PRESSURE_SCORE", `≥ percentil ${Math.round(vg.sp * 100)}`],
            ["Umbral PRICE_EXHAUSTION_SCORE", `≤ percentil ${Math.round(vg.pe * 100)}`],
            ["Confirmaciones exigidas", vg.confirmaciones.map((c) => NOMBRE_CONF[c]).join(" + ")],
          ]} />
        )}
        <p>
          De las {r.n_variantes_sobreviven_filtro_soporte} variantes que pasaron el filtro de soporte en discovery (≥30 señales, ≤20% de
          concentración en un ticker), esta fue la de mayor retorno medio a 10 días en validación. No es la de mayor umbral de presión
          short posible (0.90–0.95) ni el agotamiento más extremo (0.05): es un punto intermedio con solo 2 de las 5 confirmaciones (A y D).
        </p>
      </Sec>

      <Sec id="resultados" n="6" titulo="Resultados fuera de muestra">
        <p><Etiqueta tipo="pre" /> Métricas completas del ganador en el locked test:</p>
        <Tabla cab={["Horizonte", "Media", "Mediana", "% positivo"]} filas={horizontes.map((h) => {
          const m = r.metricas_locked.ganador[h];
          return [`${h}d`, pct(m.media), pct(m.mediana), pct(m.frac_positivo, 1)];
        })} />
        <p>Comparación contra los baselines en el horizonte principal (10d) — el 5º baseline (price exhaustion sin short pressure) es idéntico al de agotamiento de precio por diseño del pre-registro, reportado una sola vez:</p>
        <Tabla cab={["Baseline", "Media 10d", "% positivo 10d"]} filas={baselines.map((b) => {
          const m = r.metricas_locked[b]?.["10"];
          const sinSenales = m?.media == null;
          return [BASELINE_NOMBRE[b], sinSenales ? "sin señales en locked" : pct(m.media), sinSenales ? "—" : pct(m.frac_positivo, 1)];
        })} />
        <p className="exp-nota">
          "Combo ingenuo" (presión short ≥p90 Y agotamiento ≤p10 Y confirmación A, los 3 a la vez con umbrales fijos de referencia) no
          generó ninguna señal en los {r.fechas_t0.locked} fechas del locked test — es, por construcción, una intersección muy restrictiva.
        </p>
        <p><strong>Verificación del criterio de etiqueta:</strong></p>
        <Tabla cab={["Criterio de rechazo", "Umbral", "Observado", "¿Activa rechazo?"]} filas={[
          ["Horizontes superados", "> 0", r.n_horizontes_superados, "No"],
          ["Deflated Sharpe Ratio", "≤ 0.5", num(r.dsr), "Sí"],
          ["Concentración máxima por ticker", "> 20%", pct(r.concentracion.frac_max_ticker, 1), "No"],
          ["Placebo distingue del azar", "= False", r.placebo.placebo_distingue === false ? "False" : String(r.placebo.placebo_distingue), "Sí"],
        ]} />
      </Sec>

      <Sec id="robustez" n="7" titulo="Robustez y sensibilidad">
        <Tabla cab={["Prueba", "Resultado"]} filas={[
          ["Bootstrap de bloques vs. mejor baseline (10d)", `el bucket supera la media en ${pct(boot.frac_supera_baseline, 1)} de 10,000 réplicas (IC 95% de la diferencia: [${pct(boot.ic_inferior)}, ${pct(boot.ic_superior)}]) — bajo el 80% exigido`],
          ["PBO (CSCV, 10 particiones, 15 variantes)", `${pct(r.pbo, 1)} de las particiones invierten cuál variante habría ganado`],
          ["Concentración máxima por ticker", `${pct(r.concentracion.frac_max_ticker, 1)} (${r.concentracion.ticker_max}) — dentro del límite de 20%`],
          ["Leave-one-ticker-out", `0 reversiones de signo en ${Object.keys(r.leave_one_ticker_out.detalle).length} tickers — robusto en este frente`],
          ["Sensibilidad a vecinos en la grilla", vecinos.vecino_destruye_mas_50pct ? "fragilidad real: un vecino destruye más del 50% del retorno sin cambiar de signo" : "estable frente a vecinos"],
        ]} />
        <p>
          Con las confirmaciones fijas en A+D, subir el umbral de presión short de 0.75 a 0.80 hace caer el retorno medio de{" "}
          {pct(r.metricas_locked.ganador["10"].media)} a {pct(vecinos.short_pressure?.[0]?.media)} — más de la mitad, sin invertir el signo.
        </p>

        <h4>7.1 Sensibilidad completa de las 140 variantes en validación, por dimensión de la grilla <Etiqueta tipo="exp" /></h4>
        <p>
          De las {r.n_variantes_grid_total} variantes, {sens.n_variantes_con_senal_en_validation} tuvieron al menos una señal en
          validación ({sens.n_variantes_sin_senal_en_validation} nunca dispararon). Media de retorno a 10d en validación, agrupada:
        </p>
        <Tabla densa cab={["Umbral de presión short", "n", "Media", "Mediana"]} filas={Object.entries(sens.umbral_short_pressure).map(([k, v]) => [`≥ p${Math.round(Number(k) * 100)}`, v.n, pct(v.media), pct(v.mediana)])} />
        <Tabla densa cab={["Umbral de agotamiento de precio", "n", "Media", "Mediana"]} filas={Object.entries(sens.umbral_price_exhaustion).map(([k, v]) => [`≤ p${Math.round(Number(k) * 100)}`, v.n, pct(v.media), pct(v.mediana)])} />
        <Tabla densa cab={["Nº de confirmaciones exigidas", "n", "Media", "Mediana"]} filas={Object.entries(sens.n_confirmaciones).map(([k, v]) => [k, v.n, pct(v.media), pct(v.mediana)])} />
        <p className="exp-nota">
          La variante de <strong>mejor</strong> desempeño bruto en validación, sin filtrar por soporte en discovery, es{" "}
          <code>{sens.mejor_variante}</code> ({pct(sens.mejor_media, 1)}) — distinta de la ganadora oficial. No calificó porque nunca pasó
          el filtro de robustez previa (≥30 señales/≤20% concentración en discovery): el proceso de selección pre-registrado prioriza
          sobrevivir un filtro de soporte histórico sobre maximizar el retorno bruto en validación, precisamente para evitar escoger una
          variante que solo "funcionó" por tener pocas señales concentradas. La peor variante con señal, <code>{sens.peor_variante}</code>,
          rinde {pct(sens.peor_media, 1)}.
        </p>
      </Sec>

      <Sec id="inferencia" n="8" titulo="Inferencia estadística: DSR paso a paso">
        <p><Etiqueta tipo="exp" /> Derivación completa del Deflated Sharpe Ratio (Bailey &amp; López de Prado) sobre el retorno de <strong>validación</strong> del ganador, antes de locked test, corrigiendo por los {ds.n_trials} intentos de la grilla.</p>
        <h4>Paso 1 — Sharpe de la serie de validación (n = {ds.n} observaciones)</h4>
        <Eq>{`media = ${ds.mean.toFixed(8)}     desv.est.(ddof=1) = ${ds.std.toFixed(8)}
SR = media / desv.est. = ${ds.sr.toFixed(6)}`}</Eq>
        <h4>Paso 2 — Momentos (los retornos no son normales)</h4>
        <Eq>{`asimetría γ3 = ${ds.skew.toFixed(5)}        curtosis γ4 = ${ds.kurtosis.toFixed(4)}      (normal: γ3=0, γ4=3)`}</Eq>
        <h4>Paso 3 — Varianza del estimador del Sharpe (Mertens, 2002)</h4>
        <Eq>{`Var(SR̂) = (1 − γ3·SR + (γ4−1)/4·SR²) / (n−1)
         = (${ds.term_one.toFixed(6)} + ${ds.term_skew.toFixed(6)} + ${ds.term_kurt.toFixed(6)}) / ${ds.denominator}
         = ${ds.numerator.toFixed(6)} / ${ds.denominator} = ${ds.variance_sr.toExponential(5)}
σ_SR = ${ds.sr_std.toFixed(6)}`}</Eq>
        <h4>Paso 4 — Sharpe máximo esperable por azar entre N = {ds.n_trials} intentos</h4>
        <Eq>{`z1 = Φ⁻¹(1 − 1/N) = ${ds.z1.toFixed(5)}      z2 = Φ⁻¹(1 − 1/(N·e)) = ${ds.z2.toFixed(5)}
máximo esperado = (1−γ)·z1 + γ·z2 = ${ds.part1.toFixed(5)} + ${ds.part2.toFixed(5)} = ${(ds.part1 + ds.part2).toFixed(5)}
SR0 = σ_SR × ${(ds.part1 + ds.part2).toFixed(5)} = ${ds.sr0.toFixed(6)}`}</Eq>
        <h4>Paso 5 — Estadístico y probabilidad</h4>
        <Eq>{`z = (SR − SR0) / σ_SR = (${ds.sr.toFixed(6)} − ${ds.sr0.toFixed(6)}) / ${ds.sr_std.toFixed(6)} = ${ds.z_stat.toFixed(4)}
DSR = Φ(z) = ${ds.dsr.toFixed(6)}`}</Eq>
        <p><strong>Resultado: DSR = {num(r.dsr)}.</strong> No hay evidencia de que el Sharpe verdadero supere al mejor esperable por puro azar entre {ds.n_trials} intentos.</p>
        <Tabla densa cab={["N (intentos)", "DSR"]} filas={ap.sensitivity_n_trials.map((x) => [
          x.n_trials + (x.n_trials === ds.n_trials ? " (pre-registrado)" : ""), num(x.dsr, 4),
        ])} />
        <p className="exp-nota">
          Incluso sin corregir por selección (N=1), el DSR es {num(ap.sensitivity_n_trials[0].dsr)} — no cerca de 1, pese a que la serie
          de validación tiene solo {ds.n} observaciones con asimetría ({ds.skew.toFixed(2)}) y curtosis ({ds.kurtosis.toFixed(2)}) muy
          lejos de lo normal. Con una muestra tan pequeña, la fórmula de Mertens (que asume una aproximación asintótica) es menos
          confiable de por sí — otra razón, además de la corrección por {ds.n_trials} intentos, para no tomar este DSR como una medida
          precisa y sí como una señal clara de que no hay ventaja distinguible.
        </p>

        <h4>8.1 Probability of Backtest Overfitting (CSCV)</h4>
        <p>
          Sobre {r.n_variantes_pbo} variantes con señal en todos los bloques (10 particiones, discovery+validation): en el{" "}
          {pct(r.pbo, 1)} de las combinaciones de partición, la variante ganadora en la mitad "in-sample" queda en la mitad inferior del
          ranking en la mitad "out-of-sample" — más de 1 de cada 4, un riesgo de sobreajuste moderado, consistente con (no contradice) el
          DSR bajo.
        </p>

        <h4>8.2 Placebo: ¿el resultado se distingue de construir la misma cantidad de señales al azar?</h4>
        <p>
          {r.placebo.n_senales_locked} señales reales en locked, retorno medio {pct(r.placebo.media_real)}. Contra {r.placebo.n_placebos}{" "}
          carteras de ese mismo tamaño muestreadas al azar del pool de retornos elegibles del locked test: percentil{" "}
          {pct(r.placebo.percentil_real_vs_placebo, 1)}. El criterio pre-registrado exige percentil ≥95% o ≤5% para considerar que
          distingue — {pct(r.placebo.percentil_real_vs_placebo, 1)} queda dentro de la zona donde el azar también explica resultados así,
          la mayoría de las veces mejores que el real, casi tan buenos.
        </p>
      </Sec>

      <Sec id="lectura" n="9" titulo="Lectura crítica">
        <ol className="exp-lista">
          <li><strong>No es un empate ni un resultado ambiguo en el DSR:</strong> {num(r.dsr)} no solo no alcanza el 0.95 de validación, cae por debajo del propio umbral de rechazo (0.5) — la señal de validación, antes de cualquier corrección, ya era débil (DSR sin corregir ≈ {num(ap.sensitivity_n_trials[0].dsr)}).</li>
          <li><strong>El problema no es solo la cantidad de variantes probadas:</strong> aun con N=10 en vez de 140, el DSR sería {num(ap.sensitivity_n_trials[1].dsr)} — todavía lejos de 0.95.</li>
          <li><strong>La muestra de validación es muy chica (n={ds.n}):</strong> el proceso de selección (discovery→validation) deja pocas fechas de corte para elegir entre variantes, lo que infla la varianza de cualquier estimador — el DSR ya corrige por esto en parte, vía la varianza del Sharpe estimado, pero vale la pena no sobre-interpretar la cifra exacta.</li>
          <li><strong>El filtro de soporte en discovery hizo su trabajo:</strong> la variante de mejor desempeño bruto en validación (sección 7.1) nunca habría sido elegible porque no pasó ese filtro — exactamente el tipo de variante frágil/concentrada que el filtro existe para excluir.</li>
          <li><strong>El resultado no depende de un solo nombre:</strong> leave-one-ticker-out no revierte el signo con ningún ticker, y la concentración máxima (9.5%) está lejos del límite (20%) — la fragilidad detectada está en la grilla (vecinos de parámetros), no en la composición de señales.</li>
        </ol>
      </Sec>

      <Sec id="validez" n="10" titulo="Amenazas a la validez">
        <Tabla cab={["Amenaza", "Estado / mitigación"]} filas={[
          ["Look-ahead en short interest (FINRA)", "Mitigado: se usa el último valor PUBLICADO a cada fecha de corte, respetando el lag real de 7 días hábiles tras el settlement — nunca el settlement date directo."],
          ["Universo sin sesgo de selección manual, pero con sesgo de supervivencia parcial", "Constituyentes ACTUALES del S&P 1500, no point-in-time históricos — declarado en el pre-registro, no oculto. Una empresa que quebró o salió del índice en 2019–2026 no aparece en ningún lado."],
          [`Múltiples comparaciones (${r.n_variantes_grid_total} variantes)`, `Corregido vía Deflated Sharpe Ratio y PBO (sección 8) — ambos, no solo uno, apuntan en la misma dirección (sin ventaja distinguible).`],
          ["Placebo sin poder suficiente para distinguir", `Documentado explícitamente: percentil ${pct(r.placebo.percentil_real_vs_placebo, 1)} no alcanza el umbral pre-registrado (≥95%/≤5%) — no es evidencia a favor ni en contra más allá de lo ya dicho por el DSR.`],
          ["Muestra pequeña en validación (n=8)", "Infla la incertidumbre de cualquier estimador de Sharpe — ver nota en sección 8."],
          ["Sin float real (sustituido por sub-features FINRA)", "Declarado en el pre-registro: no hay fuente gratuita de float histórico point-in-time; se usan days_to_cover, short_interest_change_pct y short_volume_ratio en su lugar."],
          ["revisionFlag de FINRA no versionado", "Si una fecha histórica de short interest fue revisada, la descarga de hoy da el valor revisado, no el originalmente publicado — limitación heredada del proveedor (no hay historial de versiones), declarada, no oculta."],
          ["Sin análisis por sector ni por régimen de mercado", "Fuera de alcance v1 (ver notes en results.json) — candidato natural para una extensión futura (Market Regimes ya está en la agenda de investigación del laboratorio)."],
          ["Datos de terceros (yfinance)", "Una sola descarga congelada por corrida, verificada contra el manifiesto de datos antes de cada cómputo."],
        ]} />
      </Sec>

      <Sec id="siguiente" n="11" titulo="Qué haría falta para validar (o explorar distinto)">
        <ul className="exp-lista">
          <li><strong>Universo point-in-time histórico:</strong> reconstruir qué símbolos pertenecían al S&P 1500 en cada fecha pasada, no los constituyentes de hoy — requiere su propio pre-registro y fuente de datos, no se puede aplicar post-hoc sobre esta misma corrida sin invalidar la inferencia.</li>
          <li><strong>Filtro de régimen de mercado:</strong> condicionar la señal a si el mercado general está en tendencia alcista/bajista o alta/baja volatilidad — tema ya guardado en la agenda de investigación del laboratorio (Market Regimes), y la variante perdedora de este experimento podría comportarse distinto en un subconjunto de regímenes.</li>
          <li><strong>Más historia o más fechas de corte en validación:</strong> la selección se hizo sobre solo {ds.n} observaciones efectivas con señal — una grilla con un paso de corte más fino, o un periodo de validación más largo, reduciría la varianza del estimador usado para elegir al ganador.</li>
          <li><strong>Grilla que garantice variación real por eje:</strong> antes de contar 140 como "intentos independientes" en una futura corrida, verificar (como se hizo aquí en la sección 7.1) que cada dimensión de la grilla realmente cambia el resultado — varias combinaciones de umbral/confirmación nunca dispararon ninguna señal en validación.</li>
        </ul>
      </Sec>

      <Sec id="repro" n="12" titulo="Reproducibilidad">
        <Eq>{`git clone ${REPO}
pip install -e ".[dev]"
python -m prl.data.build --verify
python -c "from prl.short_pressure import exp004; exp004.run('data/raw', ...)"   # corrida real (sin LLM)
python experiments/EXP-004-short-pressure-reversal/appendix.py <inputs> <results.json> <salida>`}</Eq>
        <ul className="exp-lista">
          <li><a href={`${EXP_DIR}/PREREGISTRATION.md`}>Pre-registro</a> · <a href={`${EXP_DIR}/IMPLEMENTATION_SPEC.md`}>contrato de implementación</a> · <a href={`${EXP_DIR}/LOG.md`}>bitácora</a> · <a href={`${REPO}/blob/main/METHODOLOGY.md`}>metodología</a></li>
          <li><a href={`${EXP_DIR}/RESULTADOS.md`}>RESULTADOS.md</a> · <a href={`${EXP_DIR}/run_real/results.json`}>results.json</a> · <a href={`${EXP_DIR}/appendix.json`}>appendix.json</a> · <a href={`${EXP_DIR}/appendix.py`}>appendix.py</a> · <a href={`${REPO}/blob/main/src/prl/short_pressure`}>código del modelo</a></li>
        </ul>
        <p>
          <strong>Uso de modelos de lenguaje.</strong> Los 5 módulos (<code>prl.short_pressure.features/grid/baselines/evaluation/exp004</code>)
          los escribió DeepSeek dentro de un ciclo de pruebas (contrato y tests de Claude, revisión humana antes de integrar). La revisión
          encontró y corrigió desviaciones reales del contrato en <code>features</code> y <code>grid</code> — en ambos casos el origen fue
          un bug en los tests escritos por Claude, no en el código generado. Los módulos <code>evaluation</code> y <code>exp004</code>{" "}
          (el orquestador) llegaron a <code>main</code> vía un PR mergeado automáticamente, sin pasar primero por la misma revisión manual
          completa — se revisaron después, con foco en los puntos de mayor riesgo estadístico, sin encontrar desviaciones, pero sin una
          auditoría línea por línea completa de las ~1,000 líneas del orquestador (detalle en{" "}
          <a href={`${EXP_DIR}/LOG.md`}>LOG.md</a>). La corrida real (<code>exp004.run</code>) es código determinístico: ningún LLM
          interviene al ejecutarse. El apéndice exploratorio (<code>appendix.py</code>) lo escribió Claude directamente, verificando
          primero que reproduce exactamente el DSR ya publicado antes de calcular nada nuevo. El texto de este reporte lo redactó Claude;
          cada cifra proviene de <code>results.json</code> o <code>appendix.json</code>. La etiqueta (<strong>{r.label}</strong>) la
          calcula código con criterios fijados antes de ver resultados.
        </p>
        <p className="exp-nota">Material de investigación y educativo. No es asesoría de inversión.</p>
      </Sec>
    </article>
  );
}
