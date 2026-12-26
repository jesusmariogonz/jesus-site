# AQR — Learning Engine (scaffolding construido en FASE 3)

El módulo que entrena los modelos cuantitativos propios de AQR
(LightGBM/XGBoost/CatBoost sobre CPU — nunca un LLM, nunca GPU
permanente). Su arquitectura ya existe y corre hoy; lo único que falta
es evidencia real, porque se niega a entrenar con menos.

## Por qué está vacío (y por qué eso es correcto)

Entrenar un modelo requiere experimentos **reales** (`proveedor != 'mock'`
en `aqr.backtest_results`). Mientras EXPERIMENT corra en el proveedor
simulado (ver `03-research-engine.md` y `04-compute-provider.md`), ese
conteo es cero por diseño — y `lib/aqr/engine/learning.js` lo respeta:
`solicitarEntrenamiento()` exige al menos `MINIMO_EXPERIMENTOS_REALES`
(20, constante documentada en el propio archivo) antes de intentar
nada. Esto no es un placeholder que "ya se llenará": es la regla que
impide que AQR alguna vez entrene con ruido y lo llame "modelo".

## Esquema (ya migrado, `lib/aqr/db.js`)

- `aqr.datasets` — qué dataset de entrenamiento se construyó (hash +
  ruta, mismo patrón de reproducibilidad que `algo_trading_platform`).
- `aqr.features` — catálogo de features disponibles.
- `aqr.model_versions` — cada versión entrenada, con
  `parent_version_id` para encadenar la mejora (esto es el **Model
  Learning History** que pide Model Intelligence) y `metricas_oos`
  (nunca in-sample).
- `aqr.training_runs` — cada corrida, exitosa o no; una corrida fallida
  no promueve ninguna versión.

## Pipeline (`lib/aqr/engine/learning.js`)

1. `construirDatasetEntrenamiento()` — hace el JOIN real entre
   `experiments` y `backtest_results` filtrando `proveedor != 'mock'`.
   Hoy devuelve `n: 0` honestamente.
2. `progresoHaciaEntrenamiento()` — lo que muestra Model Intelligence:
   cuántos experimentos reales hay vs. el mínimo.
3. `solicitarEntrenamiento()` — si (y solo si) hay evidencia
   suficiente, manda un job `tipo: "training"` a la misma Compute
   Provider Interface que usa EXPERIMENT. El lado de Modal
   (`compute/modal/training.py`) es hoy un stub que reporta
   honestamente que el entrenamiento real todavía no está implementado
   — building eso (LightGBM real, validación walk-forward, comparación
   contra la versión activa) es el siguiente incremento, una vez que
   EXPERIMENT esté generando datos reales que valga la pena entrenar.

## Regla de promoción (no cambia, ya está en el blueprint)

Ningún `model_version` pasa de `CANDIDATO` a `ACTIVO` sin: (1) mejora
demostrada fuera de muestra contra la versión que reemplaza, (2) el
mismo flujo RESEARCH → STRATEGY → PAPER LAB → PROMOTION GATE →
TRADING, y (3) aprobación humana independiente en cada paso.
