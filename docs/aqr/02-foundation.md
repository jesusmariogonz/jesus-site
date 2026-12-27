# AQR — FASE 2: Foundation (estado)

Lo que esta fase entrega, según el blueprint (`01-architecture-blueprint.md`):
nueva ruta, interfaz inicial, base de datos y registros — **sin autonomía
real todavía**. Todo lo de abajo está vacío a propósito: nada se inventa
para que se vea "lleno".

## Qué se construyó

- **Esquema de datos** (`lib/aqr/db.js`): schema `aqr` dedicado en el mismo
  Neon Postgres ya conectado, separado de las tablas del sitio. Tablas:
  `research_sessions`, `research_sources`, `hypotheses`, `experiments`,
  `backtest_results`, `research_decisions`, `compute_jobs`,
  `control_settings`. Se crea solo (idempotente) la primera vez que
  cualquier página de AQR se visita — no requiere una migración manual.
- **8 módulos de interfaz** en `/pulso-mercado/aqr/*`: Dashboard,
  Research Explorer (`/explorador`), Hypothesis Lab (`/hipotesis`),
  Experiment Lab (`/experimentos`), Model Intelligence (`/modelos`),
  Knowledge Base (`/conocimiento`), Research Log (`/bitacora`) y Control
  Center (`/control`). Todos públicos excepto Control Center.
- **Control Center** (`app/api/aqr/control/route.js` + página cliente):
  pausar/activar investigación autónoma, fijar presupuesto mensual y
  límites, ver consumo real del mes y los últimos jobs de cómputo.
  Arranca **pausado por diseño** (`control_settings.pausado = true` por
  default) — nadie activa autonomía por accidente.
- **Banner en el hub** (`components/AqrBanner.js`), enlazado desde
  `/pulso-mercado` junto a Research Lab y Trading Algorítmico.

## Variable de entorno nueva

`AQR_CONTROL_SECRET` — clave del Control Center de AQR, **deliberadamente
distinta** de `ADMIN_MODERATION_SECRET` y `TRADING_DASHBOARD_SECRET` (cada
subsistema con su propio secreto, ver blueprint §8). Configúrala en
Vercel → Project Settings → Environment Variables antes de usar
`/pulso-mercado/aqr/control` (sin ella, el endpoint devuelve 401 siempre,
de forma segura).

## Qué NO existe todavía (y es correcto que así sea)

- Nada en Modal: ningún job de cómputo real corre todavía. `compute_jobs`
  está vacío.
- Ninguna hipótesis, experimento ni fuente real: eso es el Research Engine
  (FASE 3).
- Ningún modelo entrenado: eso es el Learning Engine (FASE 4).
- `pgvector` y la búsqueda semántica: se habilitan junto con el importador
  del historial de `pulso-research-lab` en FASE 3.
- `strategies` y `promotions` (la puerta RESEARCH→TRADING): se agregan
  cuando el Research Engine empiece a producir estrategias candidatas —
  no tiene sentido crear esas tablas antes de tener algo que pase por
  ellas.

## Verificación hecha

`npm run build` completo (795 páginas) sin errores nuevos — el único
warning del build (`buscarProducto` no exportado de `lib/toolkit`) es
preexistente, no relacionado con AQR.

## Actualización — FASE 3 ya corre

Lo de "Qué NO existe todavía" de arriba quedó desactualizado en varios
puntos: DISCOVER/HYPOTHESIZE/DESIGN/DECIDE y la Compute Provider
Interface (con Modal como proveedor real, código listo sin desplegar)
ya corren — ver `03-research-engine.md` y `04-compute-provider.md`. El
Learning Engine sigue sin datos (correcto: exige evidencia real, ver
`05-learning-engine.md`) y `pgvector`/el importador de
`pulso-research-lab` siguen pendientes.
