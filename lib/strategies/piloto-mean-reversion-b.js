/* Snapshot del piloto B de Mean Reversion RSI(2): VARIANTE EXPLORATORIA (entrada con
   prioridad sobre la salida; salida por RSI(2)>70, stop ATR o 15 sesiones). La genera
   `src/paper_trading/pilot_mean_reversion_b.py` (algo_trading_platform) en una tarea
   diaria después del cierre y se guarda aquí en lib/piloto-mean-reversion-b-snapshot.json.
   NO es la estrategia validada: ver el aviso en la página. Aislado del piloto A y de IBKR. */

import snapshot from "@/lib/piloto-mean-reversion-b-snapshot.json";

export function getPilotoMeanReversionB() {
  if (!snapshot?.fecha_inicio) return null;
  return snapshot;
}
