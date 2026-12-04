/* Snapshot del Paper Portfolio de EXP-005, guardado DENTRO de este repo en
   lib/exp005-snapshot.json — el mismo esquema que los motores Paper e IBKR
   (lib/paper-trading-snapshot.json, lib/trading-snapshot-vivo.json).

   Lo actualiza la tarea programada de las 17:15 ET (sesión persistente): construye
   la base de datos, corre el paper portfolio de EXP-005 en pulso-research-lab,
   verifica fecha y cobertura de precios y, solo si todo está bien, copia el archivo
   aquí y hace commit (lo que provoca un despliegue). Hasta el 2026-12-04 este módulo
   lo traía en tiempo de ejecución desde raw.githubusercontent.com (revalidación de
   5 min); se cambió a este esquema para que los tres motores funcionen igual.

   Si el archivo no tiene historial se devuelve null — la página decide cómo mostrar
   esa ausencia; nunca se inventa un dato. Mantiene la firma async para no tocar a
   quienes lo llaman. */

import snapshot from "@/lib/exp005-snapshot.json";

export async function getExp005PaperPortfolio() {
  if (!snapshot?.historial_diario?.length) return null;
  return snapshot;
}
