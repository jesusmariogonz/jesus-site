# AQR — Architecture Blueprint (FASE 1)

> Autonomous Quant Researcher. Vive en `/pulso-mercado/aqr`. Este documento
> es el blueprint arquitectónico pedido en la FASE 1 del encargo: arquitectura
> objetivo, diagrama de componentes, flujo de información, modelo de datos,
> infraestructura cloud, dependencias, estimación de costos, plan de
> seguridad y estrategia de despliegue — con alternativas comparadas y
> justificadas. No es código todavía; FASE 2 construye sobre esto.
>
> Decisión de alcance ya tomada (FASE 0): AQR se diseña para, con el tiempo,
> **reemplazar el flujo manual de investigación** que hoy vive en
> `pulso-research-lab` (repo hermano, fuera de alcance de esta tarea). Esto
> significa que el modelo de datos debe poder **importar su historial como
> conocimiento de arranque** (de solo lectura, vía sus documentos públicos en
> GitHub) para no re-investigar hipótesis ya descartadas ahí.

## 1. Principio rector de la arquitectura

`jesus-site` es y seguirá siendo **solo la capa de presentación** (Next.js/
Vercel). Igual que el motor de trading (ADR-0002 de `algo_trading_platform`),
**AQR vive en un sistema separado** que se comunica con el sitio por API +
base de datos compartida — nunca corre su investigación ni su entrenamiento
dentro de una función serverless de Vercel (límite duro de 300s, sin estado,
sin GPU/CPU sostenida). Esto no es una preferencia: es la misma restricción
que ya forzó esa decisión en el resto del sitio.

Tres planos, explícitamente separados:

1. **Plano de control (Vercel / Next.js, este repo):** UI de los 8 módulos,
   endpoints de solo lectura/escritura de control (pausar, presupuesto,
   aprobar promoción), autenticación admin. **No ejecuta Python, no entrena
   modelos, no corre backtests.**
2. **Plano de cómputo (Modal):** todo lo que es investigación real — scraping
   de fuentes, backtesting, validación estadística, feature engineering,
   entrenamiento de modelos. Aislado, con límites de tiempo/CPU/costo por job.
3. **Plano de persistencia (Neon Postgres + pgvector, Vercel Blob):** única
   fuente de verdad compartida por los otros dos planos. El plano de control
   lee de aquí; el plano de cómputo escribe aquí.

## 2. Diagrama de componentes

```mermaid
flowchart TB
    subgraph VERCEL["Plano de control — Vercel (jesus-site)"]
        UI["/pulso-mercado/aqr/*<br/>8 módulos (Next.js)"]
        API["API routes de control<br/>/api/aqr/*"]
        LLMROUTER["lib/llm/* (reusado)<br/>routing + costeo + registro"]
    end

    subgraph MODAL["Plano de cómputo — Modal"]
        ORCH["Orquestador de ciclos<br/>(Modal scheduled function)<br/>DISCOVER→...→DECIDE"]
        RESEARCH["Research jobs<br/>(discover, hypothesize, develop)"]
        BACKTEST["Experiment jobs<br/>(backtest, walk-forward, DSR/PBO)"]
        TRAIN["Training jobs<br/>(LightGBM/XGBoost/CatBoost CPU)"]
        GUARD["Policy guard<br/>(aislamiento, límites, timeouts)"]
    end

    subgraph DATA["Plano de persistencia"]
        PG[("Neon Postgres<br/>+ pgvector")]
        BLOB[("Vercel Blob<br/>datasets Parquet, modelos .joblib")]
    end

    subgraph EXT["Fuentes externas (solo lectura)"]
        ARXIV["arXiv / SSRN / GitHub"]
        MKT["Datos de mercado<br/>(Finnhub ya conectado, yfinance)"]
        RLAB["pulso-research-lab<br/>(solo lectura pública, import inicial)"]
    end

    CLAUDE["Claude API<br/>(Research Intelligence)"]

    UI <--> API
    API <--> PG
    API -- "comandos de control<br/>(pausar, presupuesto, aprobar)" --> PG
    ORCH -- lee estado/config --> PG
    ORCH --> RESEARCH --> CLAUDE
    ORCH --> BACKTEST
    ORCH --> TRAIN
    RESEARCH --> ARXIV
    BACKTEST --> MKT
    RESEARCH -. import único .-> RLAB
    GUARD -.límites/kill-switch.-> RESEARCH
    GUARD -.límites/kill-switch.-> BACKTEST
    GUARD -.límites/kill-switch.-> TRAIN
    RESEARCH --> PG
    BACKTEST --> PG
    TRAIN --> PG
    TRAIN --> BLOB
    LLMROUTER <--> CLAUDE
    RESEARCH -. usa mismo router/costeo .-> LLMROUTER
```

**Por qué esta forma y no otra:**

- **Modal como único plano de cómputo**, no Vercel Functions ni GitHub
  Actions: necesita CPU bajo demanda con límites de tiempo/recursos
  configurables job por job, ejecuciones programadas nativas
  (`@modal.schedule`), y aislamiento real (contenedores) — todo lo que el
  encargo exige para "Develop"/"Experiment". GitHub Actions se descartó por
  límites de minutos mensuales en el plan gratuito y por no estar pensado
  para cargas de cómputo variables con control de costo fino; Vercel
  Functions se descartó por el límite de 300s y por no soportar Docker.
- **Neon Postgres (no una base nueva):** ya está conectado, ya tiene
  `pgvector` disponible como extensión de Neon, y ya aloja el registro de
  llamadas LLM. Evita una segunda base de datos y las credenciales/costos
  que eso implicaría.
- **Vercel Blob (no Cloudflare R2) para el pilot:** el repo ya tiene
  `BLOB_READ_WRITE_TOKEN` configurado y en uso. R2 tiene egress más barato a
  volumen alto, pero añadir un proveedor nuevo (cuenta, credenciales, SDK)
  no se justifica para los volúmenes del piloto (datasets Parquet de
  research + modelos `.joblib` de unos pocos MB). **Revisar en FASE 5** si
  el volumen de datos de mercado crudos crece lo suficiente.
- **Sin MLflow como servicio separado:** MLflow necesitaría un servidor
  persistente (tracking server) corriendo en algún lado, con su propio
  costo y mantenimiento. Para el volumen del piloto (decenas/cientos de
  training runs, no miles), se reutiliza el mismo patrón que ya usa
  `lib/db.js` para `llm_llamadas`: tablas Postgres (`model_versions`,
  `training_runs`) + artefactos en Blob. Si el volumen de experimentos de
  ML crece mucho, migrar a MLflow (o a Neon + un dashboard propio) es un
  cambio aditivo, no una reescritura.

## 3. Flujo de información — el ciclo DISCOVER → DECIDE

```mermaid
sequenceDiagram
    participant Orq as Orquestador (Modal, programado)
    participant Claude as Claude API (Research Intelligence)
    participant PG as Postgres (Knowledge Engine)
    participant Modal as Jobs de cómputo (Modal)
    participant Blob as Vercel Blob

    Orq->>PG: lee presupuesto/límites restantes del período
    alt presupuesto agotado
        Orq->>PG: registra "ciclo saltado por presupuesto"
    else hay presupuesto
        Orq->>Claude: DISCOVER — resume fuentes nuevas (papers, repos)
        Claude->>PG: ¿hipótesis similar ya descartada? (búsqueda semántica pgvector)
        Orq->>Claude: HYPOTHESIZE — formula hipótesis cuantificable
        Claude->>PG: INSERT hypotheses (estado=PROPOSED)
        Orq->>Claude: DESIGN — diseña el experimento (universo, periodo, costos)
        Claude->>Modal: DEVELOP — genera código Python del experimento
        Modal->>Modal: EXPERIMENT — corre backtest en entorno aislado
        Modal->>PG: INSERT experiments, backtest_results, datasets, features
        Modal->>Blob: guarda datasets grandes (Parquet)
        Orq->>Claude: VALIDATE + CRITIQUE — walk-forward, DSR, PBO, revisión adversarial
        Claude->>PG: UPDATE hypotheses.estado (VALIDATED/REJECTED/INCONCLUSIVE/MIXED)
        Orq->>PG: LEARN — vuelca conocimiento a learning_records
        opt evidencia suficiente acumulada
            Orq->>Modal: dispara training job (Learning Engine, ver FASE 4)
            Modal->>PG: INSERT model_versions, training_runs
            Modal->>Blob: guarda modelo .joblib
        end
        Orq->>Claude: DECIDE — qué investigar después (potencial, novedad, costo)
        Claude->>PG: INSERT research_decisions
        Orq->>PG: registra consumo real del ciclo (compute_jobs + llm_llamadas)
    end
```

Cada flecha hacia Postgres es auditable: ningún paso del ciclo queda sin
registro, tal como exige el encargo ("cada ciclo debe generar un registro
completo y auditable").

## 4. Modelo de datos (esquema objetivo)

Todas las tablas viven en el mismo Neon Postgres ya conectado, en un
**schema propio `aqr`** (no `public`) para no mezclarse con las tablas
existentes (`orders`, `postura_*`, `llm_llamadas`, etc.) ni arriesgar
tocarlas. `pgvector` se habilita solo en este schema.

| Tabla | Propósito | Claves/relaciones | Notas de diseño |
|---|---|---|---|
| `research_sessions` | Un ciclo DISCOVER→DECIDE completo | — | Timestamps de cada etapa; estado del ciclo; costo total (LLM + compute) |
| `research_sources` | Papers, repos, fuentes consultadas | — | URL, licencia, fecha, resumen, embedding (pgvector) para búsqueda semántica |
| `hypotheses` | Hipótesis formuladas | `session_id → research_sessions` | id único, fundamento, variables, universo, horizonte, métrica de éxito, riesgos/sesgos declarados, estado |
| `strategies` | Estrategias derivadas de hipótesis validadas | `hypothesis_id → hypotheses` | Código versionado (hash + referencia a Blob), no el código inline |
| `experiments` | Configuración de cada experimento | `hypothesis_id`, `strategy_id` | activos, periodo, frecuencia, costos de transacción, slippage — snapshot completo para reproducir exacto |
| `backtest_results` | Resultados de cada corrida | `experiment_id` | métricas crudas (CAGR, Sharpe, drawdown, DSR, PBO, p-values) — nunca "mejoradas" a mano |
| `datasets` | Datasets usados (apuntadores, no los datos) | `experiment_id` | hash SHA-256 del dataset (mismo patrón que ya usa `algo_trading_platform`/EXPLORATORIO-mean-reversion), ruta en Blob, ventana temporal |
| `features` | Catálogo de features de mercado/estrategia | — | nombre, fórmula/descripción, dominio (técnico, macro, liquidez, régimen...) |
| `model_versions` | Versión de un modelo entrenado | `parent_version_id → model_versions` (self) | arquitectura, hiperparámetros, dataset de entrenamiento, métricas OOS, estado (ACTIVE/SHADOW/RETIRED) |
| `training_runs` | Cada corrida de entrenamiento | `model_version_id` | ventana temporal de train/val (purgada, sin fuga), semilla, duración, costo de compute |
| `predictions` | Predicciones hechas por un modelo vigente | `model_version_id` | con timestamp de predicción vs. timestamp de resultado observado — nunca se contamina con datos futuros |
| `learning_records` | Qué aprendió el sistema en cada ciclo | `session_id`, refs a `hypotheses`/`model_versions` | texto + features que más explicaron el resultado — alimenta "¿qué aprendió desde la versión anterior?" |
| `research_decisions` | Qué se decidió investigar después y por qué | `session_id` | potencial, evidencia, costo, novedad, diversificación — las mismas razones que pide el encargo en DECIDE |
| `compute_jobs` | Cada job de Modal ejecutado | referencia libre a `experiments`/`training_runs` | duración, CPU, costo real, estado, logs — alimenta el Control Center de presupuesto |
| `promotions` | Puerta de aprobación RESEARCH→STRATEGY→PAPER LAB→PROMOTION GATE→TRADING | `strategy_id` | **requiere aprobación humana explícita**; nunca se auto-aprueba |

Este esquema permite "reconstruir exactamente cualquier experimento" (requisito
explícito del encargo): cada fila apunta a un dataset con hash, un código con
hash, y parámetros congelados — igual filosofía que ya usa `algo_trading_platform`
(ADR-0012, ADR-0020: "una descarga única y congelada").

**Búsqueda semántica:** `pgvector` sobre `research_sources.embedding` y
`hypotheses.embedding` (dimensión según el modelo de embeddings elegido en
FASE 2 — candidato: Voyage AI, que Anthropic recomienda para uso con Claude).
Se compara una alternativa de vector store dedicado (Pinecone/Weaviate) vs.
`pgvector`: **se descarta** un vector store dedicado para el piloto —
`pgvector` en la misma base ya conectada evita una integración y un costo
nuevos, y el volumen de conocimiento (cientos/miles de filas, no millones) no
lo necesita.

## 5. Infraestructura cloud — resumen de decisiones

| Capa | Elección | Alternativas evaluadas | Por qué |
|---|---|---|---|
| Frontend/control | Next.js en Vercel (ya existente) | — | No se toca; se añade `/pulso-mercado/aqr` como módulo nuevo |
| Orquestación/cómputo | **Modal** | GitHub Actions, AWS Batch/Lambda, Railway | Modal: CPU bajo demanda con límites finos, cron nativo, Docker, sin infraestructura que mantener. AWS Batch/Lambda: más control pero más complejidad operativa (IAM, VPC) para un equipo de una persona. GitHub Actions: límite de minutos y no pensado para esta carga |
| Persistencia relacional + vectorial | **Neon Postgres + pgvector** (ya existente) | Supabase | Ya conectado; Supabase añadiría un segundo proveedor de Postgres sin necesidad — se usaría solo si se necesitara su Auth/Storage, que no es el caso |
| Objetos grandes | **Vercel Blob** (ya existente) | Cloudflare R2 | Ya conectado; revisar R2 si el volumen de datos de mercado crudos lo justifica (FASE 5) |
| Formato de datos tabulares | **Parquet** vía `pandas`/`pyarrow` en Modal | CSV, DuckDB como motor | Parquet por compresión/tipado; DuckDB se evalúa en FASE 3 como motor de consulta *sobre* esos Parquet si las consultas analíticas lo justifican — no reemplaza a Postgres como fuente de verdad |
| Tracking de modelos | **Tablas Postgres propias** (`model_versions`, `training_runs`) + Blob | MLflow | Ver §2 — MLflow es un servicio adicional que no se justifica en el piloto |
| Modelos de ML | **LightGBM / XGBoost / CatBoost sobre CPU** | GPU, deep learning | El encargo es explícito: priorizar CPU y ML tradicional; nunca GPU permanente ni LLM propio entrenado desde cero |
| Research Intelligence | **Claude API**, reusando `lib/llm/*` | Entrenar un modelo propio para esto | El encargo es explícito: Claude orquesta/investiga, no es "el modelo cuantitativo" — ese es el de la fila anterior |

## 6. Dependencias nuevas a introducir

- **Cuenta Modal** (nueva) — compute. Variable de entorno: `MODAL_TOKEN_ID`/`MODAL_TOKEN_SECRET`, solo accesibles desde el plano de cómputo (nunca expuestas al frontend).
- **Extensión `pgvector`** en el Neon ya existente (sin proveedor nuevo).
- **Modelo de embeddings** (Voyage AI o similar) — a decidir en FASE 2; si se usa Voyage, una API key nueva, mismo patrón de variable de entorno que `ANTHROPIC_API_KEY`.
- Librerías Python (viven en Modal, no en este repo Next.js): `lightgbm`, `xgboost`, `catboost`, `scikit-learn`, `pandas`, `pyarrow`, `yfinance`/proveedor de datos, `statsmodels` (para DSR/PBO/pruebas de robustez).
- **Cero dependencias nuevas en `package.json`** más allá de un cliente HTTP ligero para hablar con los endpoints de Modal (ya se puede hacer con `fetch` nativo, igual que `lib/llm/cliente.js`).

## 7. Estimación de costos (objetivo ≤ US$50/mes en el piloto)

Estimación de arranque, **a medir con datos reales desde el primer ciclo**
(el encargo prohíbe asumir presupuesto ilimitado):

| Partida | Estimado/mes | Supuesto |
|---|---|---|
| Claude API (Research Intelligence) | $15–25 | Reusa el router haiku/sonnet/opus ya existente; ciclos de investigación acotados (ver límites abajo), la mayoría de tareas de bajo costo en haiku/sonnet, opus solo para diseño de experimento/crítica |
| Modal (CPU) | $5–15 | Backtests de minutos, no horas; entrenamiento de LightGBM/XGBoost/CatBoost sobre datos tabulares es rápido en CPU; sin GPU |
| Neon Postgres | $0–10 | Depende del plan actual del proyecto (no tengo visibilidad de facturación); el volumen nuevo de filas es pequeño comparado con límites típicos de un plan gratuito/launch |
| Vercel Blob | $0–5 | Volumen bajo (datasets Parquet + modelos `.joblib` de pocos MB); dentro de free tier probable |
| Modelo de embeddings | $0–3 | Volumen bajo de hipótesis/fuentes por mes |
| **Total estimado** | **$20–58** | Con alertas automáticas antes de llegar al tope |

**Controles de presupuesto obligatorios (FASE 5, pero diseñados desde ahora):**
presupuesto máximo mensual configurable en el Control Center; límite de
tokens LLM y de jobs de Modal por ciclo; límite de duración por job (timeout
duro en Modal); alerta al 80% del presupuesto (mismo patrón que
`puedeAlertar()` en `lib/db.js`); apagado automático de jobs programados si
se agota el presupuesto del período (el ciclo se salta y se registra, no se
ejecuta "gratis" de todos modos).

## 8. Plan de seguridad

Guardrails no negociables, todos verificables en el modelo de datos de §4:

1. **Sin dinero real, sin brokers.** AQR no tiene credenciales de ningún
   broker. El único sistema con eso es `algo_trading_platform`/EXP-014, que
   AQR no toca. Cualquier "trading" de AQR es paper, dentro de su propio
   plano de cómputo.
2. **Código generado corre solo en Modal, aislado.** Nunca en la función
   serverless de Vercel, nunca con acceso a las credenciales de producción
   del sitio (Stripe, Resend, etc. — esas viven solo en el plano de
   control).
3. **Promoción con puerta humana.** La tabla `promotions` implementa
   RESEARCH → STRATEGY → PAPER LAB → PROMOTION GATE → TRADING; el paso por
   `PROMOTION GATE` requiere una acción explícita de aprobación en el
   Control Center, nunca automática.
4. **Secretos solo en variables de entorno del lado servidor**
   (`MODAL_TOKEN_*`, `ANTHROPIC_API_KEY` ya existente, clave de embeddings),
   nunca en el bundle de cliente — mismo patrón que ya sigue el resto del
   repo (`lib/llm/cliente.js` corre server-side).
5. **Kill switch real.** Un flag en Postgres que el orquestador de Modal
   revisa antes de cada ciclo; apagarlo desde el Control Center detiene
   ciclos nuevos de inmediato (los jobs en curso corren hasta su propio
   timeout, nunca se matan a medias de forma insegura).
6. **Sin escritura irrestricta a la base.** El plano de cómputo usa un rol
   de Postgres con permisos limitados al schema `aqr` — no puede tocar
   `orders`, `postura_*`, `llm_llamadas` ni ninguna tabla del sitio.
7. **Auditoría completa.** Todo ciclo, decisión y job queda registrado
   (§3/§4) con quién/qué lo disparó (ciclo autónomo vs. acción manual desde
   el Control Center).

## 9. Estrategia de despliegue

- **Ruta nueva, aislada:** `/pulso-mercado/aqr` como segmento nuevo de
  `app/`, sin tocar `app/pulso-mercado/{research,trading,screener,activos}`
  existentes. Se **enlaza** desde el hub de Pulso de Mercado, no los
  reemplaza.
- **Feature flag de visibilidad:** mientras AQR esté en construcción, su
  entrada en el hub puede ocultarse tras una variable de entorno (mismo
  patrón simple que ya usa el sitio, sin añadir un servicio de feature
  flags nuevo para esto).
- **Despliegue incremental por fase:** FASE 2 (Foundation) despliega UI +
  esquema de datos + endpoints de control, sin autonomía real todavía
  (todo disparado a mano). FASE 3 añade el Research Engine disparado
  manualmente desde el Control Center. FASE 4 añade el Learning Engine.
  FASE 5 activa los ciclos programados autónomos — **la autonomía real es
  lo último que se enciende**, no lo primero.
- **Reversible en cada paso:** cada fase es un deploy normal de Vercel
  (rollback estándar) + migraciones aditivas en el schema `aqr` (nunca se
  altera el schema `public` existente).

## 10. Qué queda pendiente de decidir en FASE 2

- Proveedor exacto de embeddings (Voyage AI vs. alternativa) y dimensión del
  vector.
- Formato exacto de importación del historial de `pulso-research-lab`
  (¿se parsean sus `.md` públicos vía GitHub API de solo lectura hacia
  `research_sources`/`hypotheses` con estado `IMPORTED`, o se empieza en
  blanco y se referencia por link? — ver §0, pendiente de tu confirmación
  puntual antes de escribir ese importador).
- Catálogo inicial de fuentes para DISCOVER (qué feeds de arXiv/SSRN/GitHub,
  con qué frecuencia, respetando límites de tasa y licencias).
- DDL exacto de las tablas de §4 (tipos, índices, constraints) — este
  documento fija la forma, FASE 2 la implementa.

---

*Documento vivo: se ajusta si FASE 2 encuentra que algo de esto no aplica en
la práctica. No reemplaza decisiones de producto — solo la forma técnica de
llevarlas a cabo.*

## Addendum (FASE 3) — Compute Provider Interface

El plano de cómputo descrito en §2-3 (Modal) se implementó detrás de una
interfaz explícita (`lib/aqr/compute/`), no como una dependencia directa:
EXPERIMENT y el entrenamiento del Learning Engine hablan con
`getComputeProvider()`, nunca con Modal directamente — así, correr sin
cuenta de Modal (proveedor `mock`, siempre marcado SIMULADO en la
interfaz) o migrar a otro proveedor más adelante no toca el Research
Engine ni el Learning Engine. Detalle completo, incluida la activación
real de Modal, en `04-compute-provider.md`.
