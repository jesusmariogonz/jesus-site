/* Detalle de las estrategias en producción de EXP-014 (cuenta demo de eToro).
   Fuente de las reglas: PREREGISTRATION.md de EXP-014 y los scripts
   scripts/exp014_*.py en pulso-research-lab; cualquier cambio de regla se
   documenta ahí (registro de cambios) y aquí. Las cifras en vivo vienen del
   snapshot (data.patas). */

const ESTRATEGIAS = [
  {
    id: "exp005",
    titulo: "EXP-005 · Reverse Winners",
    resumen:
      "Compra acciones castigadas y muy volátiles, con el perfil que tenían — el día antes de empezar a subir — las mayores ganadoras de los 30 días siguientes en datos 2010–2026 del S&P 1500. Apuesta a rebotes.",
    estado: "Operando desde el 18-dic-2026.",
    evidencia:
      "INCONCLUSIVE: supera a los 4 baselines en el test final, pero su Deflated Sharpe Ratio es 0.534 (umbral de validación: 0.95; se probaron 81 variantes). Es observación, no una estrategia validada.",
    reglas: [
      ["Universo", "S&P 1500 con historia mínima de 252 sesiones y datos completos del día (cobertura ≥95%)."],
      ["Filtros de entrada (los 4 a la vez)", "Volatilidad realizada a 20 días en el 10% más alto · drawdown a 60 días en el 10% más profundo · distancia al máximo de 20 días en el 10% más lejano · beta a 60 días en el 25% más alto."],
      ["Entradas", "Cada día, al cierre, con todo el efectivo disponible repartido en partes iguales entre las señales nuevas del día."],
      ["Salidas", "Solo los viernes (jueves si el viernes es feriado NYSE) se vende lo que ya no califica. Una posición que sigue calificando se mantiene sin importar su antigüedad. Con $1 de comisión por operación, vender a media semana no es viable."],
      ["Stop", "ATR(14)×2 desde el máximo alcanzado; trailing que solo sube, recalculado 3 veces al día y aplicado en eToro."],
      ["Por qué solo viernes", "Comparación histórica 2024–2026 (costos 0.1% por lado, sin la comisión fija real de $1): salida diaria +39.1% (Sharpe 0.47), solo viernes +58.4% (0.57), miércoles+viernes +71.0% (0.62). Una sola ventana y evidencia débil; con la comisión real, más salidas cuestan más, así que se eligió la regla de menor rotación."],
    ],
  },
  {
    id: "cortos",
    titulo: "Cortos · Tendencia bajista confirmada",
    resumen:
      "Vende en corto 3 acciones del S&P 1500 que están en caída sostenida y con presión vendedora creciente. Es lo contrario de Reverse Winners: apuesta a que lo que cae sigue cayendo.",
    estado: "Operando desde el 21-dic-2026: primera cohorte LZB, AAP y WAFD (cierra el jueves 24-dic). Stops iniciales de +5%.",
    evidencia:
      "Exploratoria: cohortes semanales en papel antes de EXP-014 (la primera cerró +13.4% sobre su capital nominal, sin stop en su diseño original). No hay validación estadística.",
    reglas: [
      ["Filtros (los 4 a la vez)", "Tendencia: cierre < SMA50 < SMA200 · momentum: rinde peor que el SPY a 63 y a 126 sesiones · ruptura: cierre bajo el mínimo de 20 sesiones en las últimas 5, con volumen > 1.5× su promedio de 20 · más días de −2% o peor en los últimos 20 que en los 20 anteriores (al menos 2)."],
      ["Selección", "De las que cumplen los 4, las 3 con peor rendimiento a 126 sesiones frente al SPY. Si ninguna cumple, esa semana no hay cohorte. Se excluyen las que ya tiene EXP-005 y las de la cohorte anterior."],
      ["Calendario", "La cohorte se fija el lunes antes de la apertura (queda registrada en el repositorio antes de operar), entra el lunes tras la apertura y sale el viernes al cierre (jueves si el viernes es feriado)."],
      ["Tamaño", "Todo el efectivo de la pata repartido en partes iguales entre las 3 posiciones; cada cohorte entra con el capital con que terminó la anterior."],
      ["Stop", "ATR(14)×2.5 sobre el cierre más bajo desde la entrada; en cortos el stop solo baja. Se recalcula cada cierre."],
      ["No modelado", "Costo y disponibilidad de préstamo de acciones, dividendos y liquidación forzada."],
    ],
  },
  {
    id: "exp008",
    titulo: "Mezcla EXP-008 · Tres estrategias en una",
    resumen:
      "Reparte el capital entre tres estrategias de tendencia y rebote, cada una con sus propias reglas de entrada, salida y tamaño por riesgo.",
    estado: "Operando desde el 21-dic-2026: AMZN, DIS y EMR (B) y PLTR y WOLF (C). D sin señales. Comisión real: $1 por compra de acciones largas.",
    evidencia:
      "La mezcla fue la configuración más cercana a validarse en el laboratorio, pero no la alcanzó: tras corregir por las 300 configuraciones probadas su mejor DSR es 0.822 (umbral 0.95) y EXP-008 quedó INCONCLUSIVE. Pero uno de sus componentes, Mean Reversion RSI(2), se había retirado de producción en otro sistema porque su resultado no se reprodujo con datos nuevos; aquí solo se usa dentro de la mezcla.",
    reglas: [
      ["B · Trend Following · 40%", "Compra acciones en tendencia alcista del universo de mediano plazo; riesgo 2% del capital de la sub-pata por operación; sale cuando el cierre cae bajo su stop."],
      ["C · Momentum Breakout · 20%", "Compra rupturas de máximos con impulso en el universo de riesgo alto; riesgo 5% por operación; mismo tipo de salida por stop."],
      ["D · Mean Reversion RSI(2) · 40%", "Compra caídas de muy corto plazo en acciones que siguen sobre su media de 200 días (RSI de 2 días < 10); sale cuando RSI(2) > 70 o el cierre cae bajo su media de 5 días. Riesgo 2%."],
      ["Tamaño", "Acciones fraccionales: unidades = riesgo / (precio de entrada − stop), limitado al efectivo de su sub-pata."],
      ["Stops", "Trailing de ATR que solo sube; se recalcula cada día después del cierre y se aplica en eToro."],
      ["Calendario", "Una corrida diaria tras el cierre: primero salidas, luego stops, luego entradas. No tiene día fijo de rebalanceo."],
      ["Exclusiones", "No compra símbolos que ya tenga EXP-005 o Cortos, para no mezclar la contabilidad de una misma acción."],
    ],
  },
];

export default function Exp014Estrategias({ patas = [] }) {
  const porId = Object.fromEntries(patas.map((p) => [p.id, p]));
  return (
    <div style={{ marginTop: 32 }}>
      <h2>Las estrategias en producción, con todo el detalle</h2>
      <p className="pulsodash-vacio">
        Cada pata tiene $498.25 de capital (cuenta demo, sin dinero real). Las reglas están
        pre-registradas; cualquier cambio queda con fecha en el registro de cambios del experimento.
        Costos: las compras de acciones largas pagan $1 de comisión por operación (verificado en fills reales), las ventas en corto ~0.15%, más el spread.
      </p>
      {ESTRATEGIAS.map((e) => {
        const p = porId[e.id];
        return (
          <section key={e.id} className="pulsodash-panel" style={{ marginBottom: 24 }}>
            <div className="pulsodash-panel-head">
              <span className="pulsodash-panel-title">{e.titulo}</span>
              {p && (
                <span className="pulsodash-panel-sub">
                  ${p.equityActualUSD} · {p.retornoPct > 0 ? "+" : ""}{p.retornoPct}% · {p.posicionesAbiertas} posiciones
                </span>
              )}
            </div>
            <p style={{ marginTop: 12 }}>{e.resumen}</p>
            <p><strong>Estado:</strong> {e.estado}</p>
            <p><strong>Qué dice la evidencia:</strong> {e.evidencia}</p>
            <div className="prose" style={{ overflowX: "auto" }}>
              <table>
                <tbody>
                  {e.reglas.map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ whiteSpace: "nowrap", verticalAlign: "top" }}><strong>{k}</strong></td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
