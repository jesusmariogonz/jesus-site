/* Snapshot del piloto de Mean Reversion RSI(2) (ADR 0044, algo_trading_platform),
   guardado DENTRO de este repo en lib/piloto-mean-reversion-snapshot.json — mismo
   esquema que los demás motores (lib/exp005-snapshot.json, lib/paper-trading-snapshot.json).

   Lo actualiza la tarea programada diaria (9:50am ET, días hábiles): corre
   `pilot_mean_reversion.py`, exporta el dashboard y, solo si todo está bien, copia el
   archivo aquí y hace commit (lo que provoca un despliegue).

   Es un piloto nuevo y aislado de los 3 buckets de producción (ADR 0044): capital
   propio de $1,000, nunca sacado de ellos, y motor que nunca toca IBKR. Ver
   /pulso-mercado/trading/bitacora para el contexto completo (ADR 0019, 0026, 0027, 0044). */

import snapshot from "@/lib/piloto-mean-reversion-snapshot.json";

export function getPilotoMeanReversion() {
  if (!snapshot?.fecha_inicio) return null;
  return snapshot;
}
