import Link from "next/link";

/* Reporte semanal completo de trading (una página por viernes). Las cifras
   las genera `src/reports/resumen_semanal.py` (repo del motor); la narrativa
   y las notas por activo las agrega la rutina del viernes con fuentes. Aquí
   solo se presenta lo que trae el JSON — nada se inventa. Excepción declarada: los dos
   bloques de abajo (posiciones de EXP-005 y cortos exploratorios) leen directamente
   lib/exp005-snapshot.json y lib/research/exp-cortos-seguimiento.json, con el estado
   que tengan al desplegar; en EXP-005 el P&L en dólares de cada posición se calcula como
   dólares invertidos × (último precio / precio de entrada − 1). */

const color = (n) => (n > 0 ? "#16a34a" : n < 0 ? "#dc2626" : undefined);
const signo = (n) => (n > 0 ? "+" : "");
const usd = (n) => (n === null || n === undefined ? "—" : `${n < 0 ? "-" : signo(n)}$${Math.abs(n).toFixed(2)}`);
const pct = (n) => (n === null || n === undefined ? "—" : `${signo(n)}${n.toFixed(2)}%`);

function fechaCorta(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d)
    .toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" })
    .replace(" de ", " ");
}

function fechaDiaMes(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "numeric", month: "short" }).replace(" de ", "-");
}

function Celda({ n, formato }) {
  return <td style={{ color: color(n), whiteSpace: "nowrap" }}>{formato(n)}</td>;
}

function Tabla({ children }) {
  return (
    <div className="prose" style={{ overflowX: "auto" }}>
      <table>{children}</table>
    </div>
  );
}

function TablaDias({ dias }) {
  return (
    <Tabla>
      <thead>
        <tr><th>Día</th><th>Equity</th><th>P&amp;L día</th><th>%</th></tr>
      </thead>
      <tbody>
        {dias.map((d) => (
          <tr key={d.fecha}>
            <td>{fechaCorta(d.fecha)}</td>
            <td>${d.equity.toFixed(2)}</td>
            <Celda n={d.pnl_dia_usd} formato={usd} />
            <Celda n={d.pnl_dia_pct} formato={pct} />
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

function TablaActivos({ activos }) {
  const ordenados = [...activos].sort((a, b) => b.pnl_total_usd - a.pnl_total_usd);
  return (
    <Tabla>
      <thead>
        <tr>
          <th>Activo</th><th>P&amp;L desde la compra</th><th>Desde entrada</th><th>Semana</th><th>Último día</th>
          <th>Compra</th><th>Precio compra</th><th>Hoy / venta</th><th>Bucket</th>
        </tr>
      </thead>
      <tbody>
        {ordenados.map((a) => (
          <tr key={`${a.bucket}-${a.symbol}`}>
            <td>
              <Link href={`/pulso-mercado/trading/simbolo/${a.symbol}`} className="trading-symbol-link">{a.symbol}</Link>
              {a.estado === "cerrada" ? " (cerrada)" : ""}
            </td>
            <Celda n={a.pnl_total_usd} formato={usd} />
            <Celda n={a.pnl_total_pct} formato={pct} />
            <Celda n={a.cambio_semana_pct} formato={pct} />
            <Celda n={a.cambio_ultimo_dia_pct} formato={pct} />
            <td>{fechaDiaMes(a.fecha_entrada)}</td>
            <td>${a.precio_entrada.toFixed(2)}</td>
            <td>${a.precio_actual_o_salida.toFixed(2)}</td>
            <td>{a.bucket}</td>
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

function Cerradas({ activos }) {
  const cerradas = activos.filter((a) => a.estado === "cerrada");
  if (!cerradas.length) return null;
  return (
    <ul style={{ marginTop: 8 }}>
      {cerradas.map((a) => (
        <li key={`${a.bucket}-${a.symbol}`}>
          <strong>{a.symbol}</strong> ({a.bucket}): comprada a ${a.precio_entrada.toFixed(2)} el {fechaDiaMes(a.fecha_entrada)},
          vendida a ${a.precio_actual_o_salida.toFixed(2)} el {fechaDiaMes(a.fecha_salida)}:{" "}
          <span style={{ color: color(a.pnl_total_usd) }}>
            {usd(a.pnl_total_usd)} ({pct(a.pnl_total_pct)})
          </span>
          .
        </li>
      ))}
    </ul>
  );
}

function LineaBuckets({ motor }) {
  if (!motor.buckets?.length) return null;
  return (
    <p>
      <strong>Equity:</strong>{" "}
      {motor.buckets.map((b, i) => (
        <span key={b.bucket}>
          {i > 0 ? ", " : ""}
          {b.bucket} ${b.equity.toFixed(2)} ({pct(b.retorno_acumulado_pct)}){b.suspendido ? " — suspendido" : ""}
        </span>
      ))}
      {motor.benchmark && (
        <span>
          ; benchmark diversificado ${motor.benchmark.equity.toFixed(2)} ({pct(motor.benchmark.retorno_acumulado_pct)})
        </span>
      )}
      .{" "}
      Semana:{" "}
      <span style={{ color: color(motor.pnl_semana_usd) }}>
        {usd(motor.pnl_semana_usd)} ({pct(motor.pnl_semana_pct)})
      </span>
      .
    </p>
  );
}

function DetalleDiario({ dias }) {
  const conActivos = dias.filter((d) => d.activos?.length);
  if (!conActivos.length) return null;
  return (
    <details style={{ marginTop: 8 }}>
      <summary>Ver activo por activo, día por día</summary>
      {conActivos.map((d) => (
        <div key={d.fecha} style={{ marginTop: 10 }}>
          <strong>{fechaCorta(d.fecha)}</strong>
          <Tabla>
            <thead><tr><th>Activo</th><th>Acción</th><th>Cambio</th><th>P&amp;L</th></tr></thead>
            <tbody>
              {[...d.activos].sort((a, b) => b.pnl_usd - a.pnl_usd).map((a) => (
                <tr key={`${a.bucket}-${a.symbol}`}>
                  <td>{a.symbol}</td>
                  <td>{a.accion}</td>
                  <Celda n={a.cambio_pct} formato={pct} />
                  <Celda n={a.pnl_usd} formato={usd} />
                </tr>
              ))}
            </tbody>
          </Tabla>
        </div>
      ))}
    </details>
  );
}

function enSemana(fecha, semana) {
  return fecha >= semana.inicio && fecha <= semana.fin;
}

function MotorSemanal({ motor, snap, semana }) {
  const esRW = motor.id === "reverse_winners";
  const alCierre = snap?.ejecucion_salidas === "cierre_mismo_dia";
  const todas = snap ? [...(snap.posiciones_abiertas || []), ...(snap.posiciones_cerradas || [])] : [];
  const vendidasSemana = (snap?.posiciones_cerradas || []).filter((p) => enSemana(p.exit_fecha, semana));
  const costoCompraSemana = todas
    .filter((p) => enSemana(p.entry_fecha, semana))
    .reduce((t, p) => t + (p.costo_compra_usd || 0), 0);
  const costoVentaSemana = vendidasSemana.reduce((t, p) => t + (p.costo_venta_usd || 0), 0);
  const costosSemana = costoCompraSemana + costoVentaSemana;
  return (
    <div className="activo-bloque">
      <h2>{motor.nombre}</h2>
      {esRW ? (
        <>
          <p>
            <strong>Semana:</strong>{" "}
            <span style={{ color: color(motor.pnl_semana_usd) }}>{usd(motor.pnl_semana_usd)}</span>.{" "}
            {motor.n_posiciones_abiertas} posiciones abiertas, efectivo ${motor.efectivo.toFixed(2)}.{" "}
            {motor.primeras_ventas_estimadas ? (
              <>Se compró al cierre del día de la señal y no hay ventas hasta {motor.primeras_ventas_estimadas}.</>
            ) : alCierre ? (
              <>
                Sin stop y sin venta por antigüedad: solo se vende lo que ya no califica en el recálculo del viernes, ese
                mismo viernes al precio de cierre.
                {motor.ultimo_rebalanceo ? ` Último recálculo: ${motor.ultimo_rebalanceo}.` : ""}
                {vendidasSemana.length > 0
                  ? ` Se vendieron ${vendidasSemana.length} posiciones esta semana (${vendidasSemana.map((p) => p.ticker).join(", ")}).`
                  : " No se vendió ninguna posición esta semana."}
                {motor.proximo_rebalanceo ? ` Próximo recálculo: ${motor.proximo_rebalanceo}.` : ""}
              </>
            ) : (
              <>
                Sin stop y sin venta por antigüedad: solo se vende lo que ya no califica en el recálculo del viernes, a la
                apertura de la siguiente sesión.
                {motor.ultimo_rebalanceo ? ` Último recálculo: ${motor.ultimo_rebalanceo}.` : ""}
                {motor.salidas_programadas?.length > 0
                  ? ` Quedaron ${motor.salidas_programadas.length} posiciones programadas para vender (${motor.salidas_programadas.join(", ")}).`
                  : ""}
                {motor.salidas_ejecutadas_semana?.length > 0
                  ? ` Se vendieron esta semana: ${motor.salidas_ejecutadas_semana.join(", ")}.`
                  : ""}
                {motor.proximo_rebalanceo ? ` Próximo recálculo: ${motor.proximo_rebalanceo}.` : ""}
              </>
            )}
          </p>
          {snap?.costos && (
            <p>
              <strong>Costos de la semana:</strong> ${costosSemana.toFixed(2)} (compras{" "}
              ${costoCompraSemana.toFixed(2)} + ventas ${costoVentaSemana.toFixed(2)}, a {snap.costos.total_pct_por_lado}% por
              lado). <strong>Resultado de la semana, neto de costos:</strong>{" "}
              <span style={{ color: color(motor.pnl_semana_usd - costosSemana) }}>
                {usd(motor.pnl_semana_usd - costosSemana)}
              </span>{" "}
              (bruto {usd(motor.pnl_semana_usd)}). Acumulado desde el inicio: costos ${snap.costos.realizados_usd.toFixed(2)},
              equity neto ${snap.costos.equity_neto_actual.toFixed(2)} ({pct(snap.costos.retorno_neto_pct)}).
            </p>
          )}
          <TablaDias dias={motor.dias} />
          {motor.dias.some((d) => d.compradas > 0) && (
            <details style={{ marginTop: 8 }}>
              <summary>Ver las compras de la semana</summary>
              {motor.dias.filter((d) => d.compradas > 0).map((d) => (
                <p key={d.fecha}><strong>{fechaCorta(d.fecha)} ({d.compradas}):</strong> {d.tickers_comprados.join(", ")}</p>
              ))}
            </details>
          )}
        </>
      ) : (
        <>
          <LineaBuckets motor={motor} />
          <TablaDias dias={motor.dias} />
          <h3 style={{ margin: "16px 0 4px" }}>Activos comprados: ganancias y pérdidas</h3>
          <TablaActivos activos={motor.activos_semana} />
          <Cerradas activos={motor.activos_semana} />
          <DetalleDiario dias={motor.dias} />
        </>
      )}
    </div>
  );
}

function Candidatos({ candidatos }) {
  const { compra, vigilar_venta: vigilar } = candidatos;
  return (
    <div className="activo-bloque">
      <h2>Candidatos para la próxima semana</h2>
      <p className="pulsodash-vacio">
        Para echarles un ojo; no son órdenes ni recomendaciones. Nada se ejecuta solo por estar aquí.
      </p>
      <h3 style={{ margin: "10px 0 4px" }}>Posibles compras (señal de entrada activa y sin posición)</h3>
      {compra.length === 0 ? (
        <p className="pulsodash-vacio">Ninguna señal de entrada activa.</p>
      ) : (
        <Tabla>
          <thead><tr><th>Activo</th><th>Bucket</th><th>Precio</th><th>Stop</th><th>Por qué no entró</th></tr></thead>
          <tbody>
            {compra.map((c) => (
              <tr key={`${c.bucket}-${c.symbol}`}>
                <td>{c.symbol}</td>
                <td>{c.bucket}</td>
                <td>${c.precio_entrada}</td>
                <td>${c.stop}</td>
                <td>{c.motivo_no_entro ? c.motivo_no_entro.replaceAll("_", " ") : "Entraría el lunes si hay efectivo"}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
      <h3 style={{ margin: "14px 0 4px" }}>Posibles ventas (señal de salida o a 3% o menos de su stop)</h3>
      {vigilar.length === 0 ? (
        <p className="pulsodash-vacio">Ninguna posición cerca de su stop.</p>
      ) : (
        <Tabla>
          <thead>
            <tr><th>Activo</th><th>Motor</th><th>Bucket</th><th>Cierre</th><th>Stop</th><th>Distancia al stop</th><th>Señal de salida</th></tr>
          </thead>
          <tbody>
            {vigilar.map((v) => (
              <tr key={`${v.motor}-${v.bucket}-${v.symbol}`}>
                <td>{v.symbol}</td>
                <td>{v.motor === "vivo" ? "IBKR" : "Paper"}</td>
                <td>{v.bucket}</td>
                <td>${v.cierre}</td>
                <td>${v.stop}</td>
                <td>{v.distancia_al_stop_pct}%</td>
                <td>{v.senal_de_salida ? "Sí" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  );
}


function fechaHoraUtc(iso) {
  return iso ? iso.replace("T", " ").slice(0, 16) + " UTC" : "—";
}

/* Ventas del recálculo del viernes (EXP-005): posiciones vendidas en la semana, con su
   resultado bruto y neto de costos (0.05% comisión + 0.05% slippage por lado). */
function VentasDelRecalculo({ snap, semana }) {
  if (snap?.ejecucion_salidas !== "cierre_mismo_dia") return null;
  const filas = (snap.posiciones_cerradas || [])
    .filter((p) => enSemana(p.exit_fecha, semana))
    .sort((a, b) => b.pnl - a.pnl);
  if (!filas.length) return null;
  const bruto = filas.reduce((t, p) => t + p.pnl, 0);
  const costos = filas.reduce((t, p) => t + p.costo_compra_usd + p.costo_venta_usd, 0);
  const migradas = filas.some((p) => p.migrada_de_apertura_siguiente);
  return (
    <div className="activo-bloque">
      <h2>EXP-005: ventas del recálculo del viernes</h2>
      <p>
        Posiciones que ya no calificaban en el recálculo y se vendieron al cierre del viernes: {filas.length}. Resultado
        realizado: <span style={{ color: color(bruto) }}>{usd(bruto)}</span> bruto, costos de ${costos.toFixed(2)}{" "}
        (compra y venta), <span style={{ color: color(bruto - costos) }}>{usd(bruto - costos)}</span> neto.
      </p>
      <Tabla>
        <thead>
          <tr><th>Símbolo</th><th>Entrada</th><th>Precio entrada</th><th>Precio venta</th><th>P&amp;L bruto</th><th>Costos</th><th>P&amp;L neto</th><th>%</th></tr>
        </thead>
        <tbody>
          {filas.map((p) => (
            <tr key={`${p.ticker}-${p.entry_fecha}`}>
              <td><strong>{p.ticker}</strong></td>
              <td>{fechaDiaMes(p.entry_fecha)}</td>
              <td>${p.entry_price.toFixed(2)}</td>
              <td>${p.exit_price.toFixed(2)}</td>
              <Celda n={p.pnl} formato={usd} />
              <td>${(p.costo_compra_usd + p.costo_venta_usd).toFixed(2)}</td>
              <Celda n={p.pnl_neto} formato={usd} />
              <Celda n={p.pnl_pct} formato={pct} />
            </tr>
          ))}
        </tbody>
      </Tabla>
      <p className="pulsodash-vacio">
        Supuesto de ejecución: la venta se simula al precio de cierre del viernes, el mismo con el que se calcula la
        señal. En la práctica ese precio no sería alcanzable exactamente (habría que decidir un poco antes del cierre y
        mandar una orden al cierre), así que el resultado es, en el margen, optimista frente a vender a la apertura del
        lunes.{migradas ? " Las ventas del 4 de diciembre se convirtieron del modelo anterior (venta programada a la apertura del lunes) al precio de cierre de ese viernes." : ""}{" "}
        Costos: 0.05% de comisión + 0.05% de slippage por lado, el modelo del motor de paper trading del sitio; las
        comisiones reales de un bróker tienen mínimos por orden que pesarían mucho más en posiciones de unos $17.
      </p>
    </div>
  );
}

/* EXP-005: ganancia o pérdida por posición desde su entrada, a partir del snapshot
   del paper portfolio (lib/exp005-snapshot.json). */
function PosicionesExp005({ snap }) {
  if (!snap?.posiciones_abiertas?.length) return null;
  const filas = snap.posiciones_abiertas
    .map((p) => {
      const valor = (p.dolares_invertidos * p.ultimo_precio_conocido) / p.entry_price;
      return { ...p, valor, pnl: valor - p.dolares_invertidos };
    })
    .sort((a, b) => b.pnl - a.pnl);
  const mejores = filas.slice(0, 5);
  const peores = filas.slice(-5).reverse();
  const sumaFilas = filas.reduce((t, f) => t + f.pnl, 0);
  const ultimo = snap.historial_diario?.at(-1)?.fecha;
  const linea = (f) => (
    <>
      <strong>{f.ticker}</strong>{" "}
      <span style={{ color: color(f.pnl) }}>({usd(f.pnl)}, {pct(f.retorno_no_realizado_pct)})</span>
    </>
  );
  return (
    <div className="activo-bloque">
      <h2>EXP-005: ganancias y pérdidas por posición</h2>
      <p>
        Cartera virtual de {filas.length} posiciones abiertas, sin ventas todavía. Resultado de cada una desde su
        entrada, con el último precio conocido{ultimo ? ` (${fechaDiaMes(ultimo)})` : ""}. El total de la cartera es{" "}
        <span style={{ color: color(snap.pnl_no_realizado_total) }}>{usd(snap.pnl_no_realizado_total)}</span>
        {" "}({pct(snap.retorno_acumulado_pct)} desde el inicio).
      </p>
      <p>
        <strong>Mejores:</strong>{" "}
        {mejores.map((f, i) => <span key={f.ticker}>{i > 0 ? "; " : ""}{linea(f)}</span>)}.
      </p>
      <p>
        <strong>Peores:</strong>{" "}
        {peores.map((f, i) => <span key={f.ticker}>{i > 0 ? "; " : ""}{linea(f)}</span>)}.
      </p>
      <details style={{ marginTop: 8 }}>
        <summary>Ver las {filas.length} posiciones</summary>
        <Tabla>
          <thead>
            <tr><th>Símbolo</th><th>Entrada</th><th>Precio entrada</th><th>Último</th><th>Invertido</th><th>Valor</th><th>P&amp;L bruto</th><th>%</th><th>Costos</th><th>P&amp;L neto si se vendiera hoy</th></tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.ticker}>
                <td><strong>{f.ticker}</strong></td>
                <td>{fechaDiaMes(f.entry_fecha)}</td>
                <td>${f.entry_price.toFixed(2)}</td>
                <td>${f.ultimo_precio_conocido.toFixed(2)}</td>
                <td>${f.dolares_invertidos.toFixed(2)}</td>
                <td>${f.valor.toFixed(2)}</td>
                <Celda n={f.pnl} formato={usd} />
                <Celda n={f.retorno_no_realizado_pct} formato={pct} />
                <td>${((f.costo_compra_usd || 0) + (f.costo_venta_estimado_usd || 0)).toFixed(2)}</td>
                <Celda n={f.pnl_neto_si_vendiera_hoy_usd} formato={usd} />
              </tr>
            ))}
          </tbody>
        </Tabla>
      </details>
      <p className="pulsodash-vacio">
        El P&amp;L bruto en dólares de cada fila se calcula como lo invertido × (último precio / precio de entrada − 1); la
        suma de las filas ({usd(sumaFilas)}) puede diferir un centavo del total por el redondeo de los precios. El neto
        descuenta la compra ya pagada y una venta hipotética hoy (0.05% de comisión + 0.05% de slippage por lado). Es una
        cartera virtual: no hay broker.
      </p>
    </div>
  );
}

/* Cortos: seguimiento exploratorio en papel (lib/research/exp-cortos-seguimiento.json,
   que actualiza el repo pulso-research-lab). No es un motor de trading. */
function CortosExploratorios({ c }) {
  const pos = c?.cartera?.posiciones;
  if (!pos?.length) return null;
  const cartera = c.cartera;
  return (
    <div className="activo-bloque">
      <h2>Cortos exploratorios (simulación en papel)</h2>
      <div className="trading-disclaimer">{c.etiqueta}</div>
      <p>
        Un corto gana cuando el precio baja. {pos.length} posiciones simuladas de {usd(cartera.nominal_por_posicion_usd).replace("+", "")} cada una
        ({usd(cartera.nominal_total_usd).replace("+", "")} en total): {pos.filter((p) => p.tipo !== "bitcoin").length} acciones con entrada el{" "}
        {c.acciones?.entrada_fecha ? fechaDiaMes(c.acciones.entrada_fecha) : "—"} y salida prevista el{" "}
        {c.acciones?.salida_fecha ? fechaDiaMes(c.acciones.salida_fecha) : "—"}
        {pos.some((p) => p.tipo === "bitcoin") ? ", y Bitcoin" : ""}. Resultado hasta ahora:{" "}
        <span style={{ color: color(cartera.pnl_con_stop_usd) }}>{usd(cartera.pnl_con_stop_usd)}</span>
        {" "}({pct(cartera.pnl_con_stop_pct)}) con stop; {cartera.stops_activados} stops activados.
      </p>
      <Tabla>
        <thead>
          <tr><th>Símbolo</th><th>Tipo</th><th>Entrada</th><th>Último</th><th>Neto sin stop</th><th>P&amp;L con stop</th><th>Stop (distancia)</th></tr>
        </thead>
        <tbody>
          {pos.map((p) => (
            <tr key={p.simbolo}>
              <td><strong>{p.simbolo}</strong></td>
              <td>{p.tipo === "bitcoin" ? "Bitcoin" : "Acción"}</td>
              <td>${p.entrada.toLocaleString("en-US")}</td>
              <td>${p.ultimo.toLocaleString("en-US")}</td>
              <Celda n={p.sin_stop_neto_pct} formato={pct} />
              <Celda n={p.pnl_con_stop_usd} formato={usd} />
              <td>
                {p.stop?.estado === "abierta"
                  ? `Abierta (${p.stop.distancia_al_stop_pct}%)`
                  : p.stop?.estado || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <p className="pulsodash-vacio">
        Costo simulado de {c.costo_por_lado_pct}% por lado. {cartera.nota_stop}{" "}
        Estado al {fechaHoraUtc(c.generado)}; se actualiza a diario mientras dura la ventana.{" "}
        <Link href="/pulso-mercado/research/exploratorio-cortos-5-dias">Ver el experimento completo →</Link>
      </p>
    </div>
  );
}

export default function ResumenSemanalCompleto({ resumen, exp005, cortos }) {
  const { mercado, motores, candidatos, notas_activos: notas } = resumen;
  const simbolos = [...new Set(motores.flatMap((m) => (m.activos_semana || []).map((a) => a.symbol)))].filter(
    (s) => notas[s]
  );
  return (
    <>
      <div className="activo-bloque">
        <h2>Qué pasó en el mercado</h2>
        <ul>
          {mercado.narrativa.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
        <Tabla>
          <thead>
            <tr><th>Día</th><th>S&amp;P 500</th><th>Nasdaq</th><th>Small caps</th><th>Oro</th><th>Qué pasó</th></tr>
          </thead>
          <tbody>
            {mercado.dias.map((d) => (
              <tr key={d.fecha}>
                <td>{fechaCorta(d.fecha)}</td>
                <Celda n={d.spy_pct} formato={pct} />
                <Celda n={d.qqq_pct} formato={pct} />
                <Celda n={d.ijr_pct} formato={pct} />
                <Celda n={d.gld_pct} formato={pct} />
                <td>{d.texto}</td>
              </tr>
            ))}
          </tbody>
        </Tabla>
        <p className="pulsodash-vacio">
          Referencias: SPY, QQQ, IJR y GLD. Cada día se compara con el cierre anterior.
        </p>
      </div>

      {motores.map((m) => <MotorSemanal key={m.id} motor={m} snap={exp005} semana={resumen.semana} />)}

      <VentasDelRecalculo snap={exp005} semana={resumen.semana} />
      <PosicionesExp005 snap={exp005} />
      <CortosExploratorios c={cortos} />

      <div className="activo-bloque">
        <h2>Qué explica cada activo, y qué no pude confirmar</h2>
        {simbolos.length ? (
          <ul>
            {simbolos.map((s) => <li key={s}><strong>{s}:</strong> {notas[s]}</li>)}
          </ul>
        ) : (
          <p className="pulsodash-vacio">Todavía no hay notas por activo para esta semana.</p>
        )}
      </div>

      <Candidatos candidatos={candidatos} />

      <div className="activo-bloque">
        <h2>Fuentes</h2>
        {mercado.fuentes.length ? (
          <ul>
            {mercado.fuentes.map((f) => (
              <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a></li>
            ))}
          </ul>
        ) : (
          <p className="pulsodash-vacio">Sin fuentes registradas.</p>
        )}
        <p className="pulsodash-vacio" style={{ marginTop: 12 }}>
          Generado el{" "}
          {new Date(resumen.generado).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" })}.
          Varias fuentes de noticias son agregadores con cifras que difieren entre sí; para precios exactos conviene
          confirmarlos en Yahoo Finance o un cierre oficial. Información, no recomendación de inversión; donde no hay
          causa confirmada, se dice.
        </p>
      </div>
    </>
  );
}
