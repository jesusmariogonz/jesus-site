# AQR — Research Engine (FASE 3)

Qué corre de verdad hoy, qué corre simulado, y qué sigue pendiente de
infraestructura — para que nadie (ni una sesión futura de Claude) lea
esta interfaz y asuma más de lo que hay.

## El ciclo: DISCOVER → HYPOTHESIZE → DESIGN → EXPERIMENT → DECIDE

Orquestado por `lib/aqr/engine/ciclo.js`, disparado manualmente desde
el Control Center (`POST /api/aqr/ciclo`) o directamente a la API con
el mismo secreto. La activación programada/autónoma es **FASE 5** — no
existe todavía ningún cron ni disparo automático.

| Etapa | Archivo | Es real hoy | Depende de |
|---|---|---|---|
| DISCOVER | `lib/aqr/engine/discover.js` | **Sí** — consulta la API pública de arXiv en vivo | nada (confirmado alcanzable) |
| HYPOTHESIZE | `lib/aqr/engine/hypothesize.js` | **Sí** — llamada real a Claude vía `lib/llm/*` | `ANTHROPIC_API_KEY` |
| DESIGN | `lib/aqr/engine/design.js` | **Sí** — llamada real a Claude | `ANTHROPIC_API_KEY` |
| EXPERIMENT | `ciclo.js` vía `lib/aqr/compute` | **Simulado** por defecto | cuenta de Modal — ver `04-compute-provider.md` |
| DECIDE | `lib/aqr/engine/decide.js` | **Sí** — llamada real a Claude | `ANTHROPIC_API_KEY` |

Cada etapa queda escrita en `aqr.research_sources` / `aqr.hypotheses` /
`aqr.experiments` / `aqr.backtest_results` / `aqr.research_decisions`
(ver `lib/aqr/db.js`), visibles en Research Explorer, Hypothesis Lab,
Experiment Lab y Knowledge Base respectivamente, y todas juntas en
Research Log.

### DISCOVER

Consulta `https://export.arxiv.org/api/query` (API oficial, pública,
sin autenticación) rotando entre 8 dominios de finanzas cuantitativas
(volatilidad, momentum, mean reversion, regímenes de mercado,
anomalías, factores, ML financiero, construcción de portafolios —
mismo vocabulario que `lib/research/registro.js`). Solo indexa
metadata (título, resumen, link) — nunca reproduce el PDF completo, y
cada fuente se guarda con su licencia ("arXiv.org — metadata pública
vía API oficial").

**Respaldo si arXiv falla** (rate limit, caída): `descubrirFuentes()`
cae a la herramienta de búsqueda web de Claude (`lib/llm/cliente.js`,
parámetro `tools`), con un guardrail extra además del prompt — cada URL
que Claude reporta se valida contra las URLs que la búsqueda realmente
devolvió antes de guardarla, así que no puede colarse una fuente
inventada aunque el modelo alucine. Cada fuente guarda en `licencia` si
vino de arXiv o de este respaldo, y la UI del Control Center muestra
cuál se usó en cada ciclo.

### HYPOTHESIZE

Toma la primera fuente nueva del ciclo y le pide a Claude (tier según
`lib/llm/router.js`, perfil `revision_hipotesis`) que decida si de ahí
sale una hipótesis **cuantificable y testeable** con datos públicos de
mercado — y que diga honestamente que no, si no aplica. Una fuente que
no deriva en hipótesis queda registrada como aprendizaje
(`aqr.learning_records`), no se descarta en silencio.

### DESIGN

Con una hipótesis `PROPOSED`, le pide a Claude (perfil
`diseno_experimento`) el diseño congelado del experimento: universo,
periodo (histórico, nunca futuro), parámetros, costos de transacción,
metodología y el criterio estadístico exacto de validación (ej.
Deflated Sharpe Ratio con el umbral). Ese diseño es lo que, con Modal
activo, se le manda tal cual a EXPERIMENT — nada se ajusta después de
ver resultados.

### EXPERIMENT

Pasa por `lib/aqr/compute` (Compute Provider Interface — ver
`04-compute-provider.md`). Hoy siempre resuelve en el proveedor mock:
el resultado se guarda con `proveedor='mock'` y `metricas=null`, y toda
la interfaz lo marca como **SIMULADO**. En cuanto Modal esté
desplegado y `AQR_COMPUTE_PROVIDER=modal`, el mismo código empieza a
correr `compute/modal/backtest.py` de verdad contra datos de mercado
reales, sin tocar `ciclo.js`.

### DECIDE

Con los conteos reales de hipótesis por estado, el consumo del mes y
los aprendizajes recientes, le pide a Claude (perfil
`investigacion_multipaso`) la siguiente dirección de investigación,
considerando potencial estadístico, evidencia acumulada, costo
computacional, novedad y riesgo de sobreajuste — y lo registra en
`aqr.research_decisions`.

## Controles de presupuesto y pausa (siempre activos, cualquier proveedor)

Antes de arrancar, `correrCiclo()` revisa `aqr.control_settings`:

- Si `pausado=true`, el ciclo no corre nada — se reporta `saltado`.
- Si el consumo del mes (`getConsumoMes()`) ya alcanzó
  `presupuesto_mensual_usd`, tampoco corre nada.
- Si el mes ya alcanzó `limite_experimentos_mes`, DISCOVER/HYPOTHESIZE
  siguen corriendo (son baratos) pero DESIGN/EXPERIMENT se saltan ese
  ciclo.

Todo esto se ve y se edita en el Control Center
(`/pulso-mercado/aqr/control`).

## Knowledge Engine

`aqr.research_sources`, `aqr.hypotheses`, `aqr.research_decisions` y
`aqr.learning_records` juntas son la memoria persistente — visibles en
Knowledge Base. Pendiente (no parte de este incremento): búsqueda
semántica vía pgvector y el importador de solo lectura del historial de
`pulso-research-lab` (decisión ya tomada: AQR debe conocerlo para no
re-investigar lo mismo).
