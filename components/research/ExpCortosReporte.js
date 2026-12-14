import Link from "next/link";
import c from "@/lib/research/exp-cortos-seguimiento.json";
import cohortes from "@/lib/research/exp-cortos-cohortes.json";

/* Reporte del experimento EXPLORATORIO de cortos simulados (3 acciones).
   Toda cifra sale de exp-cortos-seguimiento.json, que genera
   pulso-research-lab/scripts/seguimiento_cortos.py (se actualiza a diario mientras dura la
   ventana). Es un seguimiento en papel, sin rigor científico: no hay dinero ni broker.
   La pata de Bitcoin se retiró el 2026-12-06 a pedido del usuario — ver sección 10 de
   experiments/EXPLORATORIO-cortos-5-dias/README.md en pulso-research-lab para su último
   estado registrado antes de quitarla. */

const REPO_PRL = "https://github.com/jesusmariogonz/pulso-research-lab";
const EXP_DIR = `${REPO_PRL}/tree/main/experiments/EXPLORATORIO-cortos-5-dias`;

const pct = (v, d = 2) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(d)}%`);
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

const EXP_DIR2 = `${REPO_PRL}/tree/main/experiments/EXPLORATORIO-cortos-cohorte-2`;
const mxn = (v) => (v == null ? "—" : `${Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 })} MXN`);

/* Serie semanal (desde 2026-12-14): datos de lib/research/exp-cortos-cohortes.json, generado a diario por
   pulso-research-lab/scripts/cortos_semanal.py. Una cohorte nueva cada lunes; la cohorte 1 (arriba/abajo) es el registro original. */
function Cohorte2() {
  const lista = cohortes.cohortes || [];
  const c2 = lista.at(-1);
  if (!c2) return null;
  const k = c2.cartera;
  const pendiente = c2.estado === "pendiente" || !k;
  const cerrada = c2.estado === "cerrada";
  const dirUrl = `${REPO_PRL}/tree/main/experiments/${c2.dir}`;
  const ac = cohortes.acumulado;
  return (
    <section id="cohorte2" className="exp-sec">
      <h2>Serie semanal · 5,000 MXN de papel por cohorte · cohorte actual {c2.entrada_fecha} → {c2.salida_fecha}</h2>
      <p className="activo-descripcion">
        Continuación del experimento a pedido del usuario. La primera cohorte (2026-12-14) arrancó con 3,401.40 MXN de papel (≈ US$170), el efectivo final de la cohorte 1 (+13.38%) re-expresado en pesos; <strong>cada lunes se fija una cohorte nueva que entra con todo el efectivo en que terminó la anterior</strong> (capital + P&amp;L neto, ya vendidas las posiciones). Esta cohorte: {usd(c2.capital_usd)} (≈ {mxn(c2.capital_mxn)} a {c2.fx_mxn_usd.toFixed(2)} MXN/USD, solo referencia: el peso no afecta el P&amp;L), repartidos en {c2.seleccion?.length || c2.plan?.length || 3} cortos de {usd(c2.nominal_por_posicion_usd)}.
        Entrada a la apertura del {c2.entrada_fecha}; salida al cierre del viernes {c2.salida_fecha} salvo que se active el trailing stop ({c2.k_atr}× ATR diario, solo baja).
        Selección y reglas fijadas antes de la apertura: <Link href={dirUrl}>pre-registro de esta cohorte</Link>. El filtro bajista es una <strong>reconstrucción</strong> del de la cohorte 1.
      </p>
      {pendiente ? (
        <>
          <Tabla cab={["Posición", "Cierre previo", "Nominal", "Estado"]}
            filas={(c2.plan || []).map((p) => [<strong key="s">{p.simbolo}</strong>, usd(p.cierre_previo), usd(c2.nominal_por_posicion_usd), `Entra a la apertura del ${c2.entrada_fecha}`])} />
          <p className="activo-descripcion" style={{ marginTop: 12 }}>Aún sin datos de la ventana: las cifras aparecen después del primer cierre.</p>
        </>
      ) : (
        <>
          <div className="highlights-grid">
            <Dato valor={`${k.pnl_con_stop_usd > 0 ? "+" : ""}${usd(k.pnl_con_stop_usd)}`} etiqueta={`P&L con stop y costos (${pct(k.pnl_con_stop_pct)} · ${k.pnl_con_stop_mxn > 0 ? "+" : ""}${mxn(k.pnl_con_stop_mxn)})${cerrada ? ", final" : ", no realizado"}`} tono={k.pnl_con_stop_usd} />
            <Dato valor={`${k.pnl_sin_stop_usd > 0 ? "+" : ""}${usd(k.pnl_sin_stop_usd)}`} etiqueta="mismo P&L sin stops" tono={k.pnl_sin_stop_usd} />
            <Dato valor={`${k.stops_activados} de ${c2.seleccion.length}`} etiqueta="stops activados" />
          </div>
          <Tabla densa cab={["Posición", "Entrada", "Último", "Stop (nivel)", "Estado", "P&L neto (USD)", "P&L neto (%)"]}
            filas={c2.seleccion.map((p) => [
              <strong key="s">{p.simbolo}</strong>, usd(p.entrada), usd(p.ultimo_precio), usd(p.stop.nivel_actual),
              p.stop.estado === "activado" ? `Stop activado (${p.stop.salida_en})` : cerrada ? "Cerrada al cierre de la ventana" : "Abierta",
              <span key="u" style={{ color: col(p.pnl_con_stop_usd) }}>{usd(p.pnl_con_stop_usd)}</span>,
              <span key="p" style={{ color: col(p.stop.retorno_neto_pct) }}>{pct(p.stop.retorno_neto_pct)}</span>,
            ])} />
          <p className="activo-descripcion" style={{ marginTop: 12 }}>
            Control (otras {c2.control?.n} acciones con 4 de 4, en corto): {pct(c2.control?.dias?.at(-1)?.retorno_corto_bruto_pct)} bruto · SPY comprado: {pct(c2.spy_largo?.dias?.at(-1)?.retorno_largo_pct)}.
            Datos generados el {ts(cohortes.generado)}. Con 3 acciones y 5 sesiones no se puede concluir nada estadístico.
          </p>
        </>
      )}
      {lista.length > 1 || ac ? (
        <>
          <h3 style={{ marginTop: 20 }}>Historial de cohortes semanales</h3>
          <Tabla densa cab={["Cohorte (entrada → salida)", "Acciones", "Estado", "P&L con stop (USD)", "P&L (%)", "SPY comprado"]}
            filas={lista.map((h) => [
              `${h.entrada_fecha} → ${h.salida_fecha}`,
              (h.seleccion || h.plan || []).map((p) => p.simbolo).join(", "),
              h.estado === "cerrada" ? "Cerrada" : h.estado === "en_curso" ? "En curso" : "Pendiente",
              h.cartera ? <span key="u" style={{ color: col(h.cartera.pnl_con_stop_usd) }}>{usd(h.cartera.pnl_con_stop_usd)}</span> : "—",
              h.cartera ? <span key="p" style={{ color: col(h.cartera.pnl_con_stop_pct) }}>{pct(h.cartera.pnl_con_stop_pct)}</span> : "—",
              pct(h.spy_largo?.dias?.at(-1)?.retorno_largo_pct),
            ])} />
          {ac && (
            <p className="activo-descripcion" style={{ marginTop: 12 }}>
              Acumulado de {ac.cohortes_cerradas} cohorte(s) cerrada(s): {ac.cohortes_ganadoras} ganadora(s); capital de {usd(ac.capital_inicial_usd)} a {usd(ac.capital_actual_usd)} ({pct(ac.retorno_compuesto_pct)} compuesto), promedio {pct(ac.promedio_pnl_con_stop_pct)} por semana; SPY comprado promedio {pct(ac.promedio_spy_largo_pct)}. {ac.nota}
            </p>
          )}
        </>
      ) : null}
    </section>
  );
}

export default function ExpCortosReporte() {
  const a = c.acciones;
  const fechas = [...new Set(a.seleccion.flatMap((s) => s.dias.map((d) => d.fecha)))].sort();
  const ctrl = new Map(a.control.dias.map((d) => [d.fecha, d.retorno_corto_bruto_pct]));
  const spy = new Map((a.spy_largo?.dias || []).map((d) => [d.fecha, d.retorno_largo_pct]));
  const prom = a.seleccion.length ? a.seleccion.reduce((t, s) => t + s.retorno_bruto_pct, 0) / a.seleccion.length : null;
  const promNeto = prom == null ? null : prom - 2 * c.costo_por_lado_pct;
  const ctrlUlt = a.control.dias.at(-1)?.retorno_corto_bruto_pct ?? null;
  const spyUlt = spy.get(fechas.at(-1)) ?? null;
  const accionesCerradas = a.ultima_fecha_con_datos >= a.salida_fecha && !a.ultima_barra_parcial;
  const k = c.cartera;

  return (
    <article className="exp-reporte">
      <nav className="exp-toc" aria-label="Contenido del reporte">
        <strong>Contenido</strong>
        {[
          ["ficha", "Ficha técnica"], ["cohorte2", "Serie semanal (cohorte actual e historial)"], ["cartera", "Cohorte 1 · Cartera combinada y trailing stop"], ["lectura", "1 · Cómo leer este reporte"], ["diseno", "2 · Diseño fijado de antemano"],
          ["acciones", "3 · Los cortos de 3 acciones"],
          ["conclusion", "4 · Qué se puede y qué no se puede concluir"], ["limitaciones", "5 · Limitaciones declaradas"], ["repro", "6 · Reproducibilidad"],
        ].map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
      </nav>

      <section id="ficha" className="exp-sec">
        <h2>Ficha técnica</h2>
        <Tabla cab={["Campo", "Valor"]} filas={[
          ["Identificador / estado", <><strong>Exploratorio</strong> · <span className="exp-badge">EXPERIMENTAL</span> · simulación en papel · cohorte 1 cerrada (12-10), cohorte 2 en curso</>],
          ["Pregunta", "¿Las acciones que cumplen señales técnicas bajistas y no están en EXP-005 caen en 5 sesiones? ¿Valdría la pena abrir cortos?"],
          ["Universo", "S&P 1500 con datos completos al cierre del 2026-12-03 (1,476 acciones)."],
          ["Acciones", <>Entrada: apertura del {a.entrada_fecha} · salida: cierre del {a.salida_fecha} (5 sesiones)</>],
          ["Pre-registro", <>fijado el 2026-12-04 antes de la apertura, commit <code>8b39430</code>, antes de conocer los precios evaluados</>],
          ["Datos", "Yahoo Finance (precios sin ajustar). El seguimiento se recalcula a diario mientras dura la ventana."],
          ["Código", "script sencillo (scripts/seguimiento_cortos.py) sin el ciclo de contratos y pruebas de los experimentos formales ni revisión independiente"],
        ]} />
        <p className="activo-descripcion" style={{ marginTop: 12 }}>
          {accionesCerradas
            ? "La ventana ya cerró: las cifras de abajo son finales."
            : "Resultado en curso: las cifras cambian cada día hasta que cierre la ventana."}{" "}
          Datos generados el {ts(c.generado)}. (Este exploratorio incluía una pata de Bitcoin,
          retirada el 2026-12-06 a pedido del usuario — ver el{" "}
          <Link href={`${EXP_DIR}/README.md`}>registro completo</Link>.)
        </p>
      </section>

      <Cohorte2 />

      {k && (
        <section id="cartera" className="exp-sec">
          <h2>Cohorte 1 (2026-12-04 → 2026-12-10, CERRADA) · cartera combinada y trailing stop</h2>
          <div className="highlights-grid">
            <Dato valor={`${k.pnl_con_stop_usd > 0 ? "+" : ""}${usd(k.pnl_con_stop_usd)}`} etiqueta={`P&L total ${accionesCerradas ? "al cierre de la ventana (final)" : "no realizado"}, con stop y costos (${pct(k.pnl_con_stop_pct)} sobre ${usd(k.nominal_total_usd, 0)})`} tono={k.pnl_con_stop_usd} />
            <Dato valor={`${k.pnl_sin_stop_usd > 0 ? "+" : ""}${usd(k.pnl_sin_stop_usd)}`} etiqueta="mismo P&L si no hubiera stops (regla original)" tono={k.pnl_sin_stop_usd} />
            <Dato valor={`${k.stops_activados} de ${k.posiciones.length}`} etiqueta="stops activados" />
          </div>
          <Tabla
            densa
            cab={["Posición", "Entrada", "Último", "Stop (nivel)", "Distancia al stop (hoy)", "Estado", "P&L neto (USD)", "P&L neto (%)"]}
            filas={[
              ...k.posiciones.map((p) => [
                <strong key="s">{p.simbolo}</strong>,
                usd(p.entrada),
                usd(p.ultimo),
                usd(p.stop.nivel_actual),
                p.stop.estado === "activado" ? "—" : pct(p.stop.distancia_al_stop_pct),
                p.stop.estado === "activado" ? `Stop activado (${p.stop.salida_en})` : accionesCerradas ? "Cerrada al cierre del 12-10" : "Abierta",
                <span key="u" style={{ color: col(p.pnl_con_stop_usd) }}>{usd(p.pnl_con_stop_usd)}</span>,
                <span key="p" style={{ color: col(p.stop.retorno_neto_pct) }}>{pct(p.stop.retorno_neto_pct)}</span>,
              ]),
              [<strong key="t">Total</strong>, "", "", "", "", "", <strong key="tu" style={{ color: col(k.pnl_con_stop_usd) }}>{usd(k.pnl_con_stop_usd)}</strong>, <strong key="tp" style={{ color: col(k.pnl_con_stop_pct) }}>{pct(k.pnl_con_stop_pct)}</strong>],
            ]}
          />
          <p className="activo-descripcion" style={{ marginTop: 12 }}>
            Cada posición es un corto de {usd(k.nominal_por_posicion_usd, 0)}. El % del total no es la suma de los % de cada fila: es el P&L en dólares dividido entre el capital total ({usd(k.nominal_total_usd, 0)}), o sea el promedio de las {k.posiciones.length} posiciones. <strong>Cómo funciona el trailing stop de cortos:</strong> la distancia se <strong>recalibra cada día</strong>: es {k.k_atr} veces
            la volatilidad típica reciente de la posición (ATR de {k.atr_n} días, en % del precio), recalculada con cada cierre diario. El stop queda esa
            distancia por encima del precio más bajo (cierre) alcanzado desde la entrada. Solo baja cuando el precio baja; nunca sube, aunque la volatilidad aumente.
            Si el precio sube hasta tocarlo, el corto se cierra ahí (o a la apertura, si abre con un gap por encima) y la ganancia o pérdida queda realizada.
            Un stop no garantiza el precio de salida: con gaps o saltos de precio la pérdida puede ser mayor.
          </p>
          <div className="motor-aviso" style={{ marginTop: 12 }}>
            <strong>Aclaración:</strong> el stop se agregó el 2026-12-04, después de la entrada y con Bitcoin ya a la baja; el pre-registro decía “sin stops”.
            El multiplicador ({k.k_atr}× ATR) es una elección mía, no optimizada, y se evalúa sobre barras posteriores a la entrada. Por eso se muestra
            también el resultado sin stops. Los P&amp;L de posiciones abiertas son no realizados.
          </div>
        </section>
      )}

      <Sec id="lectura" n="1" titulo="Cómo leer este reporte">
        <p>
          Es un seguimiento <strong>exploratorio, sin rigor científico</strong>: todo es simulación en papel, sin dinero real
          ni broker. Con 3 acciones y una sola ventana de 5 días <strong>no se puede concluir nada estadístico</strong>:
          que el resultado salga bien o mal no prueba que se pueda anticipar el mercado, y un corto real puede perder más
          de lo invertido. Sirve para ver la mecánica y el tamaño de los movimientos día con día. Un número positivo en un
          corto significa que el precio bajó.
        </p>
      </Sec>

      <Sec id="diseno" n="2" titulo="Diseño fijado de antemano">
        <ul>
          <li>
            <strong>Selección de acciones:</strong> las 3 con más criterios técnicos bajistas cumplidos (4 de 4) y que no están en EXP-005.
            Hubo un empate de cuatro; el desempate fijado fue la mayor debilidad contra el SPY a 6 meses: <strong>DAN, BHF y WAFD</strong>.
          </li>
          <li>
            <strong>Criterios:</strong> tendencia bajista (precio bajo sus medias de 50 y 200 días y máximos y mínimos cada vez más bajos),
            momentum negativo (pierde contra el SPY a 3 y 6 meses), ruptura a la baja con volumen en las últimas 5 sesiones, y caídas diarias
            más grandes y frecuentes. Las señales fundamentales y de comportamiento (utilidades, deuda, insiders, interés corto, noticias)
            no se evaluaron: no hay datos.
          </li>
          <li>
            <strong>Operación simulada:</strong> corto de {usd(c.nominal_usd, 0)} por posición, sin apalancamiento, sin stops en el diseño original (el trailing stop de la sección de cartera se agregó después), con {c.costo_por_lado_pct}% de costo por lado.
            Retorno de un corto = (precio de entrada − precio de salida) / precio de entrada.
          </li>
          <li>
            <strong>Comparaciones:</strong> grupo de control (las otras {a.control.n} acciones de la lista fija, en corto, igual ponderadas) y el SPY comprado.
          </li>
        </ul>
      </Sec>

      <Sec id="acciones" n="3" titulo="Los cortos de 3 acciones">
        {a.ultima_barra_parcial && (
          <p className="activo-descripcion">El último día ({a.ultima_fecha_con_datos}) usa precios de mitad de sesión (*); se actualiza al cierre.</p>
        )}
        <div className="highlights-grid">
          <Dato valor={pct(prom)} etiqueta="promedio de las 3, antes de costos" tono={prom} />
          <Dato valor={pct(promNeto)} etiqueta="promedio de las 3, con costos" tono={promNeto} />
          <Dato valor={pct(ctrlUlt)} etiqueta={`control (${a.control.n} acciones, en corto)`} tono={ctrlUlt} />
          <Dato valor={pct(spyUlt)} etiqueta="SPY comprado, misma ventana" tono={spyUlt} />
        </div>
        <Tabla
          densa
          cab={["Acción", "Entrada", ...fechas.map((f) => f.slice(5)), "Neto (con costos)", "Mayor alza en contra", "Mayor baja"]}
          filas={[
            ...a.seleccion.map((s) => {
              const por = new Map(s.dias.map((d) => [d.fecha, d]));
              return [
                <strong key="s">{s.simbolo}</strong>,
                usd(s.entrada),
                ...fechas.map((f) => {
                  const d = por.get(f);
                  return <span key={f} style={{ color: col(d?.retorno_corto_bruto_pct) }}>{d ? `${pct(d.retorno_corto_bruto_pct)}${d.parcial ? " *" : ""}` : "—"}</span>;
                }),
                <span key="n" style={{ color: col(s.retorno_neto_pct) }}>{pct(s.retorno_neto_pct)}</span>,
                pct(s.mayor_alza_contra_pct),
                pct(s.mayor_baja_pct),
              ];
            }),
            ["Control", "—", ...fechas.map((f) => <span key={f} style={{ color: col(ctrl.get(f)) }}>{pct(ctrl.get(f) ?? null)}</span>), "", "", ""],
            ["SPY (largo)", "—", ...fechas.map((f) => <span key={f} style={{ color: col(spy.get(f)) }}>{pct(spy.get(f) ?? null)}</span>), "", "", ""],
          ]}
        />
        <p className="activo-descripcion" style={{ marginTop: 12 }}>
          “Mayor alza en contra” es lo más que subió la acción contra el corto desde la entrada: lo que habría tocado un stop.
          No se modeló el costo de pedir prestadas las acciones, los dividendos que un corto debe pagar ni la disponibilidad real para el préstamo.
        </p>
      </Sec>

      <Sec id="conclusion" n="4" titulo="Qué se puede y qué no se puede concluir">
        <ul>
          <li>Con 3 acciones y una ventana de 5 sesiones no hay significancia estadística posible: ni un buen resultado justifica abrir cortos, ni uno malo los descarta.</li>
          <li>
            Contexto previo (simulaciones históricas del mismo filtro bajista sobre el S&amp;P 1500): las acciones que cumplían estos criterios no cayeron más que el
            resto del universo a 30 sesiones; esa prueba tiene sesgo de supervivencia, que favorece los rebotes.
          </li>
          <li>Un corto tiene pérdida potencial sin techo.</li>
        </ul>
      </Sec>

      <Sec id="limitaciones" n="5" titulo="Limitaciones declaradas">
        <ul>
          <li>Muestra mínima: 3 acciones, una sola ventana de 5 sesiones.</li>
          <li>Simulación en papel: sin costo de préstamo, dividendos ni disponibilidad real de acciones para prestar.</li>
          <li>Solo señales técnicas: las fundamentales y de comportamiento de mercado no se evaluaron por falta de datos.</li>
          <li>Precios de Yahoo Finance sin ajustar; las barras del día en curso son parciales hasta el cierre.</li>
          <li>La entrada es la apertura oficial del 2026-12-04.</li>
          <li>El experimento no tiene revisión independiente: es un seguimiento exploratorio hecho a petición, no un experimento pre-registrado con el estándar del Research Lab.</li>
        </ul>
      </Sec>

      <Sec id="repro" n="6" titulo="Reproducibilidad">
        <p>
          Reglas fijadas de antemano, lista fija de las 42 candidatas y el script de seguimiento en{" "}
          <Link href={EXP_DIR}>{EXP_DIR.replace("https://github.com/", "")}</Link> del repositorio{" "}
          <Link href={REPO_PRL}>pulso-research-lab</Link>. El resultado final de cada ventana se publica ahí cuando cierra.
        </p>
      </Sec>
    </article>
  );
}
