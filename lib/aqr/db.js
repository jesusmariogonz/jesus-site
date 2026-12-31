/* ============================================================
   AQR (Autonomous Quant Researcher) — capa de datos.
   ------------------------------------------------------------
   Vive en su propio schema de Postgres (`aqr`), separado de las tablas
   del resto del sitio (`public.orders`, `public.postura_*`,
   `public.llm_llamadas`, etc.) para que el plano de cómputo de AQR nunca
   pueda tocar nada fuera de su propio espacio. Reusa la misma conexión
   Neon que ya usa `lib/db.js` (ver ese archivo para las variables de
   entorno de Postgres que prueba).

   FASE 2 (Foundation): esquema base + lectura/escritura básica.
   FASE 3 (Research Engine): DISCOVER/HYPOTHESIZE/DESIGN/DECIDE corren
   aquí mismo (Vercel, vía Claude y APIs públicas) porque son llamadas a
   APIs, no cómputo pesado — EXPERIMENT/VALIDATE y el entrenamiento de
   modelos van al plano de cómputo (ver lib/aqr/compute/*), hoy solo con
   un proveedor simulado (mock) mientras no haya cuenta de Modal.

   Toda fila que venga de un proveedor de cómputo guarda su `proveedor`
   ('mock' | 'modal'): 'mock' significa SIMULADO — una prueba de que la
   tubería funciona, nunca un resultado real — y así lo debe mostrar
   siempre la interfaz. Nunca se inventa un resultado exitoso.
   ============================================================ */

import { PUNTAJE_MINIMO } from "./engine/prefiltro";
import { neon } from "@neondatabase/serverless";

const NOMBRES_POSIBLES = [
  "DATABASE_URL",
  "STORAGE_URL",
  "STORAGE_DATABASE_URL",
  "STORAGE_POSTGRES_URL",
  "POSTGRES_URL",
];

function sql() {
  const url = NOMBRES_POSIBLES.map((n) => process.env[n]).find(Boolean);
  if (!url) {
    throw new Error(
      `Falta la variable de conexión a Postgres en Vercel (probé: ${NOMBRES_POSIBLES.join(", ")}).`
    );
  }
  return neon(url);
}

let _schemaListo = null;

/** Crea el schema `aqr` y todas sus tablas si no existen. Idempotente,
 *  se puede llamar en cada request (igual que `ensureSchema` en lib/db.js). */
export function ensureAqrSchema() {
  if (!_schemaListo) {
    _schemaListo = (async () => {
      const db = sql();
      await db`CREATE SCHEMA IF NOT EXISTS aqr`;

      // Un ciclo completo DISCOVER → DECIDE (ver blueprint, FASE 1 §3).
      await db`
        CREATE TABLE IF NOT EXISTS aqr.research_sessions (
          id SERIAL PRIMARY KEY,
          estado TEXT NOT NULL DEFAULT 'EN_CURSO'
            CHECK (estado IN ('EN_CURSO', 'COMPLETADO', 'SALTADO_PRESUPUESTO', 'ERROR')),
          etapa_actual TEXT,
          disparado_por TEXT NOT NULL DEFAULT 'manual' CHECK (disparado_por IN ('manual', 'programado')),
          costo_llm_usd NUMERIC(12, 6) NOT NULL DEFAULT 0,
          costo_compute_usd NUMERIC(12, 6) NOT NULL DEFAULT 0,
          notas TEXT,
          started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          finished_at TIMESTAMPTZ
        )
      `;

      // Fuentes consultadas en DISCOVER: papers, repos, anomalías documentadas.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.research_sources (
          id SERIAL PRIMARY KEY,
          session_id INTEGER REFERENCES aqr.research_sessions(id) ON DELETE SET NULL,
          titulo TEXT NOT NULL,
          url TEXT,
          tipo TEXT NOT NULL DEFAULT 'otro' CHECK (tipo IN ('paper', 'repo', 'dataset', 'otro')),
          licencia TEXT,
          resumen TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Hipótesis formuladas en HYPOTHESIZE.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.hypotheses (
          id SERIAL PRIMARY KEY,
          session_id INTEGER REFERENCES aqr.research_sessions(id) ON DELETE SET NULL,
          codigo TEXT UNIQUE NOT NULL,
          nombre TEXT NOT NULL,
          descripcion TEXT NOT NULL,
          fundamento TEXT,
          universo TEXT,
          horizonte TEXT,
          metrica_exito TEXT,
          riesgos TEXT,
          estado TEXT NOT NULL DEFAULT 'PROPOSED'
            CHECK (estado IN ('PROPOSED', 'DESIGNED', 'EXPERIMENTAL', 'VALIDATED', 'REJECTED', 'INCONCLUSIVE', 'MIXED')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Configuración congelada de cada experimento (DESIGN/EXPERIMENT).
      await db`
        CREATE TABLE IF NOT EXISTS aqr.experiments (
          id SERIAL PRIMARY KEY,
          hypothesis_id INTEGER NOT NULL REFERENCES aqr.hypotheses(id) ON DELETE CASCADE,
          config JSONB NOT NULL DEFAULT '{}'::jsonb,
          dataset_hash TEXT,
          estado TEXT NOT NULL DEFAULT 'PENDIENTE'
            CHECK (estado IN ('PENDIENTE', 'CORRIENDO', 'COMPLETADO', 'ERROR')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Resultados crudos de cada corrida (VALIDATE/CRITIQUE). Nunca se
      // sobreescriben ni se "mejoran" — una fila por corrida real.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.backtest_results (
          id SERIAL PRIMARY KEY,
          experiment_id INTEGER NOT NULL REFERENCES aqr.experiments(id) ON DELETE CASCADE,
          metricas JSONB NOT NULL DEFAULT '{}'::jsonb,
          veredicto TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      // 'mock' = SIMULADO (prueba de interfaz, nunca un resultado real);
      // 'modal' = corrida real. Columna añadida después del primer
      // deploy, de ahí el ALTER separado (CREATE TABLE IF NOT EXISTS no
      // agrega columnas a una tabla que ya existe).
      await db`ALTER TABLE aqr.backtest_results ADD COLUMN IF NOT EXISTS proveedor TEXT NOT NULL DEFAULT 'mock'`;
      await db`ALTER TABLE aqr.hypotheses ADD COLUMN IF NOT EXISTS source_id INTEGER REFERENCES aqr.research_sources(id) ON DELETE SET NULL`;

      // DEVELOP (FASE 4): código de señal específico por hipótesis,
      // generado por el LLM y validado en un sandbox antes de correr en
      // Modal -- ver lib/aqr/engine/develop.js y
      // compute/modal/backtest.py (_validar_codigo_senal).
      await db`ALTER TABLE aqr.experiments ADD COLUMN IF NOT EXISTS codigo_senal TEXT`;
      await db`ALTER TABLE aqr.experiments ADD COLUMN IF NOT EXISTS desarrollo_ok BOOLEAN`;
      await db`ALTER TABLE aqr.experiments ADD COLUMN IF NOT EXISTS desarrollo_error TEXT`;
      // Fase "comparación estadística" del Policy Engine (ver
      // lib/aqr/engine/design.js config.comparacion y
      // lib/aqr/engine/develop.js): código de la segunda función
      // (comparar_pronostico) que corre solo cuando DESIGN marcó
      // comparacion.requerida -- NULL para toda hipótesis sin esa
      // marca, no solo las corridas antes de que esto existiera.
      await db`ALTER TABLE aqr.experiments ADD COLUMN IF NOT EXISTS codigo_comparacion TEXT`;
      // Contador de intentos técnicos fallidos de DEVELOP/EXPERIMENT
      // (2026-12-28): el backlog de `obtenerHipotesisDesignedPendiente()`
      // siempre retomaba la hipótesis DESIGNED más vieja -- si esa
      // hipótesis en particular seguía fallando técnicamente (timeout,
      // código rechazado por el sandbox), cada ciclo nuevo volvía a
      // intentar la misma y nunca llegaba a las más nuevas (visto en vivo
      // con AQR-020 bloqueando AQR-021/AQR-022 ciclo tras ciclo). Este
      // contador deja que el backlog priorice la que menos se ha
      // intentado sin fallar, sin descartar nunca a la vieja.
      await db`ALTER TABLE aqr.experiments ADD COLUMN IF NOT EXISTS intentos_develop_fallidos INTEGER NOT NULL DEFAULT 0`;
      // VALIDATE (FASE 4): clasificación determinista contra los umbrales
      // que DESIGN pre-registró -- ver lib/aqr/engine/validate.js.
      await db`ALTER TABLE aqr.backtest_results ADD COLUMN IF NOT EXISTS clasificacion TEXT`;
      await db`ALTER TABLE aqr.backtest_results ADD COLUMN IF NOT EXISTS clasificacion_razon TEXT`;

      // Reconciliación de jobs huérfanos (2026-12-28): el jobId que el
      // proveedor (Modal) devuelve al enviar un backtest nunca se
      // persistía -- correrCiclo() sondea 90s y, si el job real sigue
      // corriendo más que eso, sigue de largo sin guardar ese jobId en
      // ningún lado. Si el job termina fallando DESPUÉS (visto en vivo con
      // AQR-024: un timeout de Modal a los 900s, muy por encima del
      // sondeo), la hipótesis queda para siempre en estado EXPERIMENTAL
      // -- ni DESIGNED ni PROPOSED, invisible para el backlog y para
      // cualquier reintento forzado -- porque no hay forma de volver a
      // consultar ese job sin el jobId. Estas dos columnas permiten que
      // reconciliarJobsHuerfanos() (ver ciclo.js) encuentre esos jobs al
      // empezar cada ciclo nuevo y los cierre solo, sin depender de que
      // alguien recuerde el jobId a mano.
      await db`ALTER TABLE aqr.compute_jobs ADD COLUMN IF NOT EXISTS experiment_id INTEGER REFERENCES aqr.experiments(id) ON DELETE SET NULL`;
      await db`ALTER TABLE aqr.compute_jobs ADD COLUMN IF NOT EXISTS job_id_proveedor TEXT`;

      // DECIDE: qué se investiga después y por qué.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.research_decisions (
          id SERIAL PRIMARY KEY,
          session_id INTEGER REFERENCES aqr.research_sessions(id) ON DELETE SET NULL,
          siguiente_paso TEXT NOT NULL,
          razon TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Dominio de DISCOVER que DECIDE pide para el siguiente ciclo.
      await db`ALTER TABLE aqr.research_decisions ADD COLUMN IF NOT EXISTS dominio TEXT`;

      // Cada job real de cómputo (Modal). Alimenta el presupuesto y el log.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.compute_jobs (
          id SERIAL PRIMARY KEY,
          session_id INTEGER REFERENCES aqr.research_sessions(id) ON DELETE SET NULL,
          tipo TEXT NOT NULL,
          proveedor TEXT NOT NULL DEFAULT 'modal',
          estado TEXT NOT NULL DEFAULT 'PENDIENTE'
            CHECK (estado IN ('PENDIENTE', 'CORRIENDO', 'COMPLETADO', 'ERROR')),
          duracion_ms INTEGER,
          costo_usd NUMERIC(12, 6) NOT NULL DEFAULT 0,
          error TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Knowledge Engine: qué aprendió AQR en cada paso (no solo el dato
      // crudo — la interpretación). Un rechazo documentado aquí es la
      // pieza que evita re-investigar la misma hipótesis sin saberlo.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.learning_records (
          id SERIAL PRIMARY KEY,
          session_id INTEGER REFERENCES aqr.research_sessions(id) ON DELETE SET NULL,
          hypothesis_id INTEGER REFERENCES aqr.hypotheses(id) ON DELETE SET NULL,
          tipo TEXT NOT NULL DEFAULT 'nota' CHECK (tipo IN ('nota', 'hallazgo_positivo', 'hallazgo_negativo', 'sesgo_detectado')),
          contenido TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      /* ---------- Learning Engine (FASE 4): esquema listo, sin datos
         todavía — necesita experimentos reales (proveedor='modal') para
         tener algo que entrenar. Ver lib/aqr/engine/learning.js. ---------- */

      // Apuntador a un dataset de entrenamiento construido (no los datos
      // en sí: hash + ruta, mismo patrón de reproducibilidad que
      // algo_trading_platform). Vacía hasta que haya experimentos reales.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.datasets (
          id SERIAL PRIMARY KEY,
          nombre TEXT NOT NULL,
          descripcion TEXT,
          hash TEXT,
          ruta_blob TEXT,
          n_filas INTEGER,
          ventana_inicio DATE,
          ventana_fin DATE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Catálogo de features disponibles para el Learning Engine.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.features (
          id SERIAL PRIMARY KEY,
          nombre TEXT UNIQUE NOT NULL,
          dominio TEXT,
          descripcion TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Una versión de un modelo entrenado. parent_version_id enlaza la
      // cadena de mejoras (Model Learning History).
      await db`
        CREATE TABLE IF NOT EXISTS aqr.model_versions (
          id SERIAL PRIMARY KEY,
          parent_version_id INTEGER REFERENCES aqr.model_versions(id) ON DELETE SET NULL,
          nombre TEXT NOT NULL,
          arquitectura TEXT NOT NULL,
          dataset_id INTEGER REFERENCES aqr.datasets(id) ON DELETE SET NULL,
          hiperparametros JSONB NOT NULL DEFAULT '{}'::jsonb,
          metricas_oos JSONB NOT NULL DEFAULT '{}'::jsonb,
          estado TEXT NOT NULL DEFAULT 'CANDIDATO'
            CHECK (estado IN ('CANDIDATO', 'ACTIVO', 'SOMBRA', 'RETIRADO')),
          proveedor TEXT NOT NULL DEFAULT 'mock',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Cada corrida de entrenamiento (puede producir 0 o 1 model_version
      // — una corrida fallida o descartada no promueve ninguna versión).
      await db`
        CREATE TABLE IF NOT EXISTS aqr.training_runs (
          id SERIAL PRIMARY KEY,
          model_version_id INTEGER REFERENCES aqr.model_versions(id) ON DELETE SET NULL,
          dataset_id INTEGER REFERENCES aqr.datasets(id) ON DELETE SET NULL,
          ventana_train_inicio DATE,
          ventana_train_fin DATE,
          ventana_val_inicio DATE,
          ventana_val_fin DATE,
          estado TEXT NOT NULL DEFAULT 'PENDIENTE'
            CHECK (estado IN ('PENDIENTE', 'CORRIENDO', 'COMPLETADO', 'ERROR')),
          proveedor TEXT NOT NULL DEFAULT 'mock',
          duracion_ms INTEGER,
          costo_usd NUMERIC(12, 6) NOT NULL DEFAULT 0,
          error TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Control Center: un solo renglón de ajustes (clave/valor), para no
      // migrar el esquema cada vez que se agregue un control nuevo.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.control_settings (
          clave TEXT PRIMARY KEY,
          valor JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      // Arranca PAUSADO por diseño: la autonomía real se enciende a
      // propósito desde el Control Center, nunca por defecto (ver
      // blueprint FASE 1 §9: "la autonomía real es lo último que se
      // enciende, no lo primero").
      await db`
        INSERT INTO aqr.control_settings (clave, valor)
        VALUES ('config', ${JSON.stringify({
          pausado: true,
          presupuesto_mensual_usd: 50,
          limite_experimentos_mes: 20,
          limite_ciclo_minutos: 30,
        })}::jsonb)
        ON CONFLICT (clave) DO NOTHING
      `;

      // POLICY ENGINE (ver lib/aqr/engine/policyEngine.js): cada evaluación
      // queda como una fila nueva, nunca una actualización -- el mismo
      // backtest_result puede tener varias evaluaciones (DISCOVERY,
      // VALIDATION, y en el futuro una versión de policy distinta) sin que
      // ninguna borre o reescriba a la anterior. `clasificacion`/
      // `clasificacion_razon` en aqr.backtest_results es y sigue siendo el
      // registro histórico original (VALIDATED/REJECTED/MIXED/INCONCLUSIVE);
      // esta tabla es la capa rica adicional, no un reemplazo.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.policy_evaluations (
          id SERIAL PRIMARY KEY,
          backtest_result_id INTEGER NOT NULL REFERENCES aqr.backtest_results(id) ON DELETE CASCADE,
          hypothesis_id INTEGER REFERENCES aqr.hypotheses(id) ON DELETE SET NULL,
          perfil TEXT NOT NULL,
          policy_version TEXT NOT NULL,
          estado TEXT NOT NULL CHECK (estado IN ('PASS', 'CONDITIONAL', 'FAIL', 'INSUFFICIENT_DATA')),
          parametros JSONB NOT NULL DEFAULT '{}'::jsonb,
          criterios_cumplidos JSONB NOT NULL DEFAULT '[]'::jsonb,
          criterios_incumplidos JSONB NOT NULL DEFAULT '[]'::jsonb,
          explicacion TEXT NOT NULL,
          recomendacion TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Fase 2 del roadmap de aplicación real: confirmación sobre la
      // ventana reservada que ningún DESIGN pudo ver (MESES_RESERVADOS_OOS
      // en lib/aqr/engine/design.js) -- una fila por corrida, nunca se
      // sobreescribe, mismo principio que backtest_results. Es una tabla
      // separada (no otra fila de backtest_results) porque mide algo
      // distinto: no un backtest completo con su propio walk-forward/DSR,
      // sino el desempeño del mismo código, ya congelado, sobre datos que
      // de verdad nunca existieron cuando se diseñó ni cuando se corrió el
      // backtest original.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.oos_confirmations (
          id SERIAL PRIMARY KEY,
          experiment_id INTEGER NOT NULL REFERENCES aqr.experiments(id) ON DELETE CASCADE,
          periodo_desde TEXT NOT NULL,
          periodo_hasta TEXT NOT NULL,
          metricas JSONB,
          veredicto TEXT NOT NULL,
          error TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Observación: hipótesis que DECIDE puso a seguir con precios nuevos,
      // sin órdenes. Solo se anotan sus pesos objetivo por fecha.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.observaciones (
          id SERIAL PRIMARY KEY,
          experiment_id INTEGER NOT NULL UNIQUE REFERENCES aqr.experiments(id) ON DELETE CASCADE,
          session_id INTEGER,
          motivo TEXT NOT NULL,
          inicio TEXT NOT NULL,
          estado TEXT NOT NULL DEFAULT 'ACTIVA',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await db`
        CREATE TABLE IF NOT EXISTS aqr.observacion_pesos (
          observacion_id INTEGER NOT NULL REFERENCES aqr.observaciones(id) ON DELETE CASCADE,
          fecha TEXT NOT NULL,
          pesos JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (observacion_id, fecha)
        )
      `;

      // Fase 4 del roadmap de aplicación real: paper trading contra la
      // cuenta DEMO de eToro -- nunca la cuenta real, por constancia
      // explícita del usuario. Modo semi-autónomo: AQR calcula la
      // posición objetivo y genera propuestas (todo código, determinista,
      // sin tocar ningún bróker); un humano (vía Claude en el chat, con
      // la herramienta prepare-trade/place-trade de eToro) aprueba y
      // ejecuta cada operación, y el resultado se registra aquí después
      // -- nunca al revés. AQR nunca interpreta el estado completo de la
      // cuenta demo como "suyo": solo lleva su propio libro de qué abrió
      // y cerró, para no tocar nunca una posición de otro piloto que
      // comparta la misma cuenta demo (ver paper_positions más abajo).
      await db`
        CREATE TABLE IF NOT EXISTS aqr.paper_deployments (
          id SERIAL PRIMARY KEY,
          experiment_id INTEGER NOT NULL REFERENCES aqr.experiments(id) ON DELETE CASCADE,
          hypothesis_id INTEGER REFERENCES aqr.hypotheses(id) ON DELETE SET NULL,
          capital_asignado_usd NUMERIC(14, 2) NOT NULL,
          estado TEXT NOT NULL DEFAULT 'ACTIVA' CHECK (estado IN ('ACTIVA', 'PAUSADA', 'DETENIDA')),
          activada_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          desactivada_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Una fila por cada vez que se le pidió a Modal "¿qué posición
      // tendría esta señal HOY?" (ver backtest.py, solo_pesos_actuales)
      // -- nunca se sobreescribe, mismo principio que backtest_results.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.paper_weight_snapshots (
          id SERIAL PRIMARY KEY,
          deployment_id INTEGER NOT NULL REFERENCES aqr.paper_deployments(id) ON DELETE CASCADE,
          fecha_pesos TEXT NOT NULL,
          pesos JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // El libro propio de AQR de qué posiciones abrió/propuso en la
      // cuenta demo -- PROPUESTA la genera el código solo (diff entre el
      // snapshot de pesos objetivo y lo que este mismo libro dice que ya
      // está abierto); EJECUTADA/RECHAZADA/EXPIRADA las registra un
      // humano después de de verdad intentar la operación en eToro (vía
      // prepare-trade/place-trade). AQR nunca cierra ni toca una
      // posición que no esté en este libro con estado EJECUTADA.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.paper_positions (
          id SERIAL PRIMARY KEY,
          deployment_id INTEGER NOT NULL REFERENCES aqr.paper_deployments(id) ON DELETE CASCADE,
          snapshot_id INTEGER REFERENCES aqr.paper_weight_snapshots(id) ON DELETE SET NULL,
          symbol TEXT NOT NULL,
          instrument_id INTEGER,
          direccion TEXT NOT NULL CHECK (direccion IN ('buy', 'sellShort', 'close')),
          monto_usd NUMERIC(14, 2),
          estado TEXT NOT NULL DEFAULT 'PROPUESTA' CHECK (estado IN ('PROPUESTA', 'EJECUTADA', 'CERRADA', 'RECHAZADA', 'EXPIRADA')),
          etoro_order_id TEXT,
          etoro_position_id TEXT,
          nota TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          resuelto_at TIMESTAMPTZ
        )
      `;

      // Capa de salvaguarda (stop-loss/circuit-breaker), agregada
      // 2026-12-28 a pedido del usuario -- sin precio de entrada no hay
      // forma honesta de medir cuánto se movió una posición en contra,
      // así que se captura al resolverla como EJECUTADA (nunca inventado
      // después). pico_valor_usd es el máximo histórico del valor del
      // libro propio de AQR para ese deployment -- el freno de
      // portafolio compara el valor actual contra este máximo, no contra
      // el capital inicial, porque un drawdown se mide desde el punto
      // más alto, no desde el arranque.
      await db`ALTER TABLE aqr.paper_positions ADD COLUMN IF NOT EXISTS precio_entrada NUMERIC`;
      await db`ALTER TABLE aqr.paper_deployments ADD COLUMN IF NOT EXISTS pico_valor_usd NUMERIC`;

      // FASE 5: repositorio público de código abierto (aqr-open-research)
      // -- cada hipótesis con veredicto real (REJECTED/MIXED/VALIDATED,
      // ganadoras y perdedoras por igual) se publica tal cual, con su
      // código fuente completo. Esta columna evita republicar de más;
      // NULL significa "nunca publicada", no "no publicable" -- eso lo
      // decide el filtro en el momento de publicar, no el esquema.
      await db`ALTER TABLE aqr.hypotheses ADD COLUMN IF NOT EXISTS publicada_repo_abierto_at TIMESTAMPTZ`;

      // 2026-12-29, a pedido del usuario: hasta ahora, cuando HYPOTHESIZE
      // decidía que una fuente descubierta NO era viable (ej. pedía datos
      // de opciones/fundamentales que AQR no tiene), ese veredicto solo
      // vivía en la respuesta JSON del ciclo -- nunca se guardaba. Un
      // paper que no sirve PARA AQR puede servirle a otra iniciativa con
      // acceso a otros datos, así que vale la pena conservar y publicar
      // cada fuente que se revisó, no solo las que llegaron a ser
      // hipótesis. `viable`/`viable_razon`/`revisada_en` documentan ese
      // veredicto (revisada_en NULL = DISCOVER la encontró pero
      // HYPOTHESIZE nunca llegó a evaluarla, por falta de tiempo en el
      // ciclo o presupuesto -- sigue disponible para un ciclo futuro).
      // publicada_repo_abierto_at sigue el mismo patrón que la columna
      // homónima de hypotheses: NULL = nunca publicada, no "no publicable".
      await db`ALTER TABLE aqr.research_sources ADD COLUMN IF NOT EXISTS viable BOOLEAN`;
      await db`ALTER TABLE aqr.research_sources ADD COLUMN IF NOT EXISTS viable_razon TEXT`;
      await db`ALTER TABLE aqr.research_sources ADD COLUMN IF NOT EXISTS revisada_en TIMESTAMPTZ`;
      await db`ALTER TABLE aqr.research_sources ADD COLUMN IF NOT EXISTS publicada_repo_abierto_at TIMESTAMPTZ`;
      // Cola de fuentes (lib/aqr/engine/cola.js): qué tan probable es sacar una
      // regla comprobable (0-10) y de qué tema es. NULL = sin puntuar.
      await db`ALTER TABLE aqr.research_sources ADD COLUMN IF NOT EXISTS puntaje INTEGER`;
      await db`ALTER TABLE aqr.research_sources ADD COLUMN IF NOT EXISTS familia TEXT`;
      // Líneas de versiones (lib/aqr/engine/versiones.js).
      await db`ALTER TABLE aqr.hypotheses ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES aqr.hypotheses(id) ON DELETE SET NULL`;
      await db`ALTER TABLE aqr.hypotheses ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1`;
      await db`ALTER TABLE aqr.hypotheses ADD COLUMN IF NOT EXISTS cambio TEXT`;

      // 2026-12-30, a pedido del usuario (cerrar el gap de "se entrena un
      // modelo real y nadie lo usa"): hasta ahora model_versions solo
      // guardaba METADATA (hiperparámetros, métricas OOS) -- nunca el
      // modelo entrenado en sí, así que no había forma de aplicarlo a una
      // hipótesis nueva sin reentrenar. modelo_texto es el dump nativo de
      // LightGBM (booster_.model_to_string(), texto plano, sin pickle/
      // joblib -- más portable y auditable) y columnas_modelo es el orden
      // EXACTO de columnas de la matriz de entrenamiento (incluidos los
      // one-hot de frecuencia/dominio_activo), indispensable para que una
      // predicción futura arme el mismo vector de features en el mismo
      // orden. Ambas nullable: un model_version viejo (de antes de este
      // cambio) simplemente no es usable para predecir, solo queda como
      // historial -- nunca se inventa un modelo donde no hay uno guardado.
      await db`ALTER TABLE aqr.model_versions ADD COLUMN IF NOT EXISTS modelo_texto TEXT`;
      await db`ALTER TABLE aqr.model_versions ADD COLUMN IF NOT EXISTS columnas_modelo JSONB`;

      // Un diagnóstico por experimento real resuelto (predicción del
      // CANDIDATO más reciente, nunca el veredicto -- ver
      // predecirModelo.js). Vive junto al experimento para poder
      // comparar, con el tiempo, probabilidad predicha vs. clasificación
      // real de VALIDATE (JOIN contra aqr.backtest_results.clasificacion
      // por experiment_id) y así medir si el modelo de verdad calibra,
      // sin que esa comparación le haya costado nada al pipeline real.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.model_predictions (
          id SERIAL PRIMARY KEY,
          experiment_id INTEGER NOT NULL REFERENCES aqr.experiments(id) ON DELETE CASCADE,
          model_version_id INTEGER REFERENCES aqr.model_versions(id) ON DELETE SET NULL,
          probabilidad NUMERIC(8, 6) NOT NULL,
          features JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      // Series diarias de cada corrida (retornos propios y de la
      // referencia, y posiciones), comprimidas. Aparte de
      // backtest_results para no engordar cada lectura de métricas.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.backtest_series (
          backtest_result_id INTEGER PRIMARY KEY REFERENCES aqr.backtest_results(id) ON DELETE CASCADE,
          series JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Un renglón por cada intento de probar una hipótesis, haya
      // producido métricas o no: qué se sabía ANTES del backtest, qué
      // variante era (huellas) y, si falló, de qué tipo fue la falla.
      await db`
        CREATE TABLE IF NOT EXISTS aqr.intentos (
          id SERIAL PRIMARY KEY,
          experiment_id INTEGER NOT NULL REFERENCES aqr.experiments(id) ON DELETE CASCADE,
          hypothesis_id INTEGER REFERENCES aqr.hypotheses(id) ON DELETE SET NULL,
          backtest_result_id INTEGER REFERENCES aqr.backtest_results(id) ON DELETE SET NULL,
          familia TEXT NOT NULL,
          variables_previas JSONB NOT NULL DEFAULT '{}'::jsonb,
          huella_config TEXT NOT NULL,
          huella_codigo TEXT,
          policy_version TEXT NOT NULL,
          tipo_falla TEXT,
          detalle TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          resuelto_at TIMESTAMPTZ
        )
      `;
    })().catch((err) => {
      _schemaListo = null;
      throw err;
    });
  }
  return _schemaListo;
}

/* ---------- Control Center ---------- */

export async function getControlSettings() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT valor FROM aqr.control_settings WHERE clave = 'config'`;
  return rows[0]?.valor || null;
}

export async function setControlSettings(parcial) {
  await ensureAqrSchema();
  const db = sql();
  const actual = (await getControlSettings()) || {};
  const nuevo = { ...actual, ...parcial };
  await db`
    UPDATE aqr.control_settings
    SET valor = ${JSON.stringify(nuevo)}::jsonb, updated_at = now()
    WHERE clave = 'config'
  `;
  return nuevo;
}

/** Consumo real del mes en curso (LLM + compute), para comparar contra
 *  `presupuesto_mensual_usd`. Nunca estima — suma lo registrado. */
export async function getConsumoMes() {
  await ensureAqrSchema();
  const db = sql();
  const [sesiones, jobs] = await Promise.all([
    db`
      SELECT COALESCE(SUM(costo_llm_usd + costo_compute_usd), 0)::float AS costo
      FROM aqr.research_sessions
      WHERE started_at > date_trunc('month', now())
    `,
    db`
      SELECT COALESCE(SUM(costo_usd), 0)::float AS costo
      FROM aqr.compute_jobs
      WHERE created_at > date_trunc('month', now()) AND session_id IS NULL
    `,
  ]);
  return (sesiones[0]?.costo || 0) + (jobs[0]?.costo || 0);
}

/* ---------- Lecturas para la interfaz (todas de solo lectura, públicas) ---------- */

export async function listResearchSessions(limite = 25) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, estado, etapa_actual, disparado_por, costo_llm_usd, costo_compute_usd,
           started_at, finished_at
    FROM aqr.research_sessions ORDER BY started_at DESC LIMIT ${limite}
  `;
}

export async function contarSesionesPorEstado() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT estado, COUNT(*)::int AS n FROM aqr.research_sessions GROUP BY estado`;
  const c = { EN_CURSO: 0, COMPLETADO: 0, SALTADO_PRESUPUESTO: 0, ERROR: 0 };
  for (const r of rows) c[r.estado] = r.n;
  return c;
}

export async function listHypotheses(limite = 100) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, codigo, nombre, descripcion, universo, horizonte, metrica_exito, estado, created_at
    FROM aqr.hypotheses ORDER BY created_at DESC LIMIT ${limite}
  `;
}

export async function contarHipotesisPorEstado() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT estado, COUNT(*)::int AS n FROM aqr.hypotheses GROUP BY estado`;
  const c = { PROPOSED: 0, DESIGNED: 0, EXPERIMENTAL: 0, VALIDATED: 0, REJECTED: 0, INCONCLUSIVE: 0, MIXED: 0 };
  for (const r of rows) c[r.estado] = r.n;
  return c;
}

export async function listExperimentsConResultados(limite = 50) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT e.id, e.hypothesis_id, h.codigo AS hipotesis_codigo, h.nombre AS hipotesis_nombre,
           e.config, e.estado, e.created_at,
           e.codigo_senal, e.codigo_comparacion, e.desarrollo_ok, e.desarrollo_error,
           COALESCE(
             (SELECT json_agg(b.* ORDER BY b.created_at DESC) FROM aqr.backtest_results b WHERE b.experiment_id = e.id),
             '[]'::json
           ) AS resultados
    FROM aqr.experiments e
    JOIN aqr.hypotheses h ON h.id = e.hypothesis_id
    ORDER BY e.created_at DESC LIMIT ${limite}
  `;
}

export async function listResearchSources(limite = 100) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, titulo, url, tipo, licencia, resumen, created_at
    FROM aqr.research_sources WHERE COALESCE(licencia, '') NOT LIKE 'Buzón%'
    ORDER BY created_at DESC LIMIT ${limite}
  `;
}

export async function listResearchDecisions(limite = 50) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, session_id, siguiente_paso, razon, dominio, created_at
    FROM aqr.research_decisions ORDER BY created_at DESC LIMIT ${limite}
  `;
}

export async function listComputeJobs(limite = 50) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, session_id, tipo, proveedor, estado, duracion_ms, costo_usd, error, created_at
    FROM aqr.compute_jobs ORDER BY created_at DESC LIMIT ${limite}
  `;
}

/** Bitácora combinada (sesiones + decisiones + jobs) para el Research Log,
 *  ordenada cronológicamente — una sola vista auditable de toda la actividad. */
export async function listBitacora(limite = 80) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT * FROM (
      SELECT 'sesion' AS tipo, id, started_at AS cuando,
             ('Sesión #' || id || ' — ' || estado) AS titulo, notas AS detalle
      FROM aqr.research_sessions
      UNION ALL
      SELECT 'decision' AS tipo, id, created_at AS cuando,
             siguiente_paso AS titulo, razon AS detalle
      FROM aqr.research_decisions
      UNION ALL
      SELECT 'job' AS tipo, id, created_at AS cuando,
             (tipo || ' — ' || estado) AS titulo, error AS detalle
      FROM aqr.compute_jobs
    ) t
    ORDER BY cuando DESC LIMIT ${limite}
  `;
}

/* ============================================================
   Escrituras del Research Engine (FASE 3) — cada etapa del ciclo
   DISCOVER→DECIDE llama a una de estas para dejar su registro real.
   ============================================================ */

export async function crearSesion(disparadoPor = "manual") {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.research_sessions (disparado_por, etapa_actual)
    VALUES (${disparadoPor}, 'DISCOVER')
    RETURNING id
  `;
  return rows[0].id;
}

/** Actualiza una sesión en curso. Todos los campos son opcionales — solo
 *  se tocan los que vienen en `campos`; los costos se incrementan
 *  (nunca se sobreescriben), el resto se reemplaza con COALESCE. */
export async function actualizarSesion(id, campos) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.research_sessions SET
      estado = COALESCE(${campos.estado ?? null}, estado),
      etapa_actual = COALESCE(${campos.etapa_actual ?? null}, etapa_actual),
      costo_llm_usd = costo_llm_usd + ${campos.incrementoCostoLlm ?? 0},
      costo_compute_usd = costo_compute_usd + ${campos.incrementoCostoCompute ?? 0},
      notas = COALESCE(${campos.notas ?? null}, notas),
      finished_at = COALESCE(${campos.finished_at ?? null}, finished_at)
    WHERE id = ${id}
  `;
}

export async function registrarFuente({ sessionId, titulo, url, tipo, licencia, resumen }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.research_sources (session_id, titulo, url, tipo, licencia, resumen)
    VALUES (${sessionId}, ${titulo}, ${url}, ${tipo}, ${licencia ?? null}, ${resumen ?? null})
    RETURNING *
  `;
  return rows[0];
}

/** Guarda el veredicto REAL de HYPOTHESIZE sobre una fuente (2026-12-29):
 *  viable=true si generó una hipótesis, false si la rechazó con una razón
 *  concreta (ej. "pide datos de opciones que AQR no tiene"). Llamar SOLO
 *  cuando HYPOTHESIZE de verdad respondió algo interpretable -- un error
 *  de API o de parseo no es un veredicto sobre la fuente, es un fallo
 *  técnico, y la fuente debe quedar disponible para reintentarse (nunca
 *  se llama esta función en ese caso, revisada_en se queda NULL). */
export async function registrarVeredictoFuente(fuenteId, { viable, razon }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.research_sources
    SET viable = ${viable}, viable_razon = ${razon ?? null}, revisada_en = now()
    WHERE id = ${fuenteId}
  `;
}

/** Fuentes que HYPOTHESIZE revisó y rechazó (viable=false) y que todavía
 *  no se publicaron en el repo abierto -- mismo criterio de "nunca
 *  republicar de más" que listHipotesisSinPublicar(). Una fuente viable
 *  no aparece aquí: ya queda documentada a través de la hipótesis que
 *  generó (ver el join por source_id en obtenerHipotesisParaPublicar). */
export async function listFuentesRechazadasSinPublicar(limite = 20) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, titulo
    FROM aqr.research_sources
    WHERE viable = false AND publicada_repo_abierto_at IS NULL
      AND COALESCE(licencia, '') NOT LIKE 'Buzón%'
    ORDER BY id ASC
    LIMIT ${limite}
  `;
}

export async function obtenerFuenteParaPublicar(fuenteId) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id, titulo, url, tipo, licencia, resumen, viable_razon, created_at
    FROM aqr.research_sources WHERE id = ${fuenteId} AND COALESCE(licencia, '') NOT LIKE 'Buzón%'
  `;
  return rows[0] || null;
}

export async function marcarFuentePublicada(fuenteId) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.research_sources SET publicada_repo_abierto_at = now() WHERE id = ${fuenteId}`;
}

/** Hipótesis ya resueltas (al menos un backtest_result con clasificación
 *  no nula -- un fallo técnico nunca llegó a ser evidencia) en forma
 *  compacta, para que HYPOTHESIZE y DESIGN eviten proponer o
 *  configurar algo que ya se probó. Un fallo técnico no cuenta: no
 *  dice nada sobre si la idea es buena, así que no tiene sentido
 *  usarlo para descartar una idea nueva. `limite` acota el tamaño del
 *  prompt según crece el laboratorio -- las más recientes primero,
 *  porque son las más probables de volver a aparecer en una fuente
 *  nueva de DISCOVER. */
export async function obtenerResumenHipotesisPasadas(limite = 1000) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT DISTINCT ON (h.id)
      h.codigo, h.nombre, h.descripcion, h.universo, h.horizonte,
      b.clasificacion, b.clasificacion_razon
    FROM aqr.hypotheses h
    JOIN aqr.experiments e ON e.hypothesis_id = h.id
    JOIN aqr.backtest_results b ON b.experiment_id = e.id
    WHERE b.clasificacion IS NOT NULL
    ORDER BY h.id, b.created_at DESC
  `.then((rows) => rows.sort((a, b) => b.codigo.localeCompare(a.codigo)).slice(0, limite));
}

export async function obtenerHipotesisPorId(id) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id, codigo, nombre, descripcion, fundamento, universo, horizonte,
           metrica_exito, riesgos, estado
    FROM aqr.hypotheses WHERE id = ${id}
  `;
  return rows[0] || null;
}

/** Config del experimento + su backtest_result más reciente -- lo que
 *  necesita reevaluarConPolicy() (lib/aqr/engine/validate.js) para
 *  re-evaluar un resultado ya corrido contra otro perfil, sin tocar su
 *  clasificación original. */
export async function obtenerExperimentoConUltimoResultado(experimentId) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT e.id, e.hypothesis_id, e.config,
           (SELECT row_to_json(b) FROM aqr.backtest_results b
            WHERE b.experiment_id = e.id ORDER BY b.created_at DESC LIMIT 1) AS resultado
    FROM aqr.experiments e WHERE e.id = ${experimentId}
  `;
  return rows[0] || null;
}

export async function obtenerExperimentoCompletoPorId(experimentId) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id, hypothesis_id, config, codigo_senal, codigo_comparacion, desarrollo_ok, estado
    FROM aqr.experiments WHERE id = ${experimentId}
  `;
  return rows[0] || null;
}

export async function obtenerFuentePorId(id) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT id, titulo, url, tipo, licencia, resumen FROM aqr.research_sources WHERE id = ${id}`;
  return rows[0] || null;
}

export async function crearHipotesis({ sessionId, sourceId, codigo, nombre, descripcion, fundamento, universo, horizonte, metricaExito, riesgos }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.hypotheses (session_id, source_id, codigo, nombre, descripcion, fundamento, universo, horizonte, metrica_exito, riesgos)
    VALUES (${sessionId}, ${sourceId ?? null}, ${codigo}, ${nombre}, ${descripcion}, ${fundamento ?? null}, ${universo ?? null}, ${horizonte ?? null}, ${metricaExito ?? null}, ${riesgos ?? null})
    RETURNING *
  `;
  return rows[0];
}

/** Todas las hipótesis con lo necesario para decidir si continuar su línea:
 *  su último resultado y si ya usó confirmación fuera de muestra. */
export async function listHipotesisParaVersiones() {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT h.id, h.codigo, h.nombre, h.estado, h.parent_id, h.cambio,
      (SELECT b.metricas FROM aqr.backtest_results b JOIN aqr.experiments e ON e.id = b.experiment_id
        WHERE e.hypothesis_id = h.id AND b.metricas IS NOT NULL ORDER BY b.created_at DESC LIMIT 1) AS metricas,
      EXISTS (SELECT 1 FROM aqr.oos_confirmations o JOIN aqr.experiments e ON e.id = o.experiment_id
        WHERE e.hypothesis_id = h.id AND o.error IS NULL) AS oos
    FROM aqr.hypotheses h
  `;
}

/** Crea la versión hija como una hipótesis PROPOSED más: el ciclo la toma
 *  del backlog. */
export async function crearVersionHipotesis({ sessionId, padreId, codigo, version, cambio, razon }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.hypotheses (session_id, source_id, codigo, nombre, descripcion, fundamento, universo, horizonte,
      metrica_exito, riesgos, parent_id, version, cambio)
    SELECT ${sessionId}::int, source_id, ${codigo}::text, regexp_replace(nombre, ' \\(versión [0-9]+\\)$', '') || ${` (versión ${version})`}::text,
      descripcion || ${`\n\nCambio de esta versión: ${cambio}`}::text, ${razon}::text, universo, horizonte,
      metrica_exito, riesgos, id, ${version}::int, ${cambio}::text
    FROM aqr.hypotheses WHERE id = ${padreId}
    RETURNING *
  `;
  return rows[0];
}

/** Para DESIGN: si la hipótesis es una versión, qué diseño y código continúa. */
export async function obtenerBaseDeVersion(hipotesisId) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT p.codigo, h.version, h.cambio, e.config, e.codigo_senal
    FROM aqr.hypotheses h
    JOIN aqr.hypotheses p ON p.id = h.parent_id
    JOIN aqr.experiments e ON e.hypothesis_id = p.id
    WHERE h.id = ${hipotesisId} AND e.codigo_senal IS NOT NULL
    ORDER BY e.created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}

export async function actualizarEstadoHipotesis(id, estado) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.hypotheses SET estado = ${estado}, updated_at = now() WHERE id = ${id}`;
}

/** Revierte una hipótesis a DESIGNED y su experimento más reciente a
 *  PENDIENTE, para que el backlog la retome -- uso administrativo
 *  puntual (Control Center) cuando algo la dejó mal clasificada por un
 *  fallo técnico de antes de que correrDevelopExperimentValidate
 *  distinguiera fallo técnico de resultado real. */
/** `regenerarCodigo`: por default (false) el código de señal ya aceptado
 *  se recicla en el próximo intento (correcto cuando el motivo del
 *  reintento es ajeno al código, p.ej. más precisión en el placebo).
 *  Pasar `true` cuando el código mismo tenía un bug real (p.ej. sin
 *  normalizar exposición entre activos) -- borra codigo_senal/
 *  desarrollo_ok para que DEVELOP lo regenere desde cero bajo las
 *  reglas corregidas, en vez de reciclar el código defectuoso. */
export async function reabrirHipotesisParaReintento(id, { regenerarCodigo = false } = {}) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.hypotheses SET estado = 'DESIGNED', updated_at = now() WHERE id = ${id}`;
  if (regenerarCodigo) {
    await db`
      UPDATE aqr.experiments SET estado = 'PENDIENTE', codigo_senal = NULL, codigo_comparacion = NULL, desarrollo_ok = NULL, desarrollo_error = NULL
      WHERE id = (SELECT id FROM aqr.experiments WHERE hypothesis_id = ${id} ORDER BY created_at DESC LIMIT 1)
    `;
  } else {
    await db`
      UPDATE aqr.experiments SET estado = 'PENDIENTE'
      WHERE id = (SELECT id FROM aqr.experiments WHERE hypothesis_id = ${id} ORDER BY created_at DESC LIMIT 1)
    `;
  }
}

/** FASE 5: hipótesis con veredicto real (REJECTED/MIXED/VALIDATED) que
 *  todavía no se publicaron en el repo abierto -- "veredicto real"
 *  significa que existe al menos un backtest_result con clasificación
 *  no nula para esa hipótesis; una hipótesis solo con fallos técnicos
 *  (nunca llegó a correr de verdad) no cuenta como evidencia, igual que
 *  en el resto de AQR. */
export async function listHipotesisSinPublicar(limite = 20) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT h.id, h.codigo, h.nombre
    FROM aqr.hypotheses h
    WHERE h.publicada_repo_abierto_at IS NULL
      AND EXISTS (
        SELECT 1 FROM aqr.experiments e
        JOIN aqr.backtest_results b ON b.experiment_id = e.id
        WHERE e.hypothesis_id = h.id AND b.clasificacion IS NOT NULL
      )
    ORDER BY h.id ASC
    LIMIT ${limite}
  `;
}

/** Todo lo que necesita el generador de Markdown del repo abierto: la
 *  hipótesis, su(s) experimento(s), config congelada, código fuente
 *  completo (codigo_senal/codigo_comparacion) y el/los backtest_results
 *  reales de cada uno, más las evaluaciones de Policy Engine y, agregado
 *  2026-12-29 a pedido del usuario, el paper/fuente que la originó (si
 *  vino de DISCOVER -- una hipótesis propuesta a mano, como AQR-026,
 *  nunca tiene source_id y `fuente` queda null, cosa que el generador de
 *  Markdown ya maneja omitiendo esa sección). */
export async function obtenerHipotesisParaPublicar(hypothesisId) {
  await ensureAqrSchema();
  const db = sql();
  const hipotesis = (await db`
    SELECT id, codigo, nombre, descripcion, fundamento, universo, horizonte, metrica_exito, riesgos, estado, created_at, source_id
    FROM aqr.hypotheses WHERE id = ${hypothesisId}
  `)[0];
  if (!hipotesis) return null;
  const fuente = hipotesis.source_id
    ? (await db`SELECT id, titulo, url, tipo, licencia, resumen FROM aqr.research_sources WHERE id = ${hipotesis.source_id} AND COALESCE(licencia, '') NOT LIKE 'Buzón%'`)[0] || null
    : null;
  const experimentos = await db`
    SELECT id, config, codigo_senal, codigo_comparacion, estado, created_at
    FROM aqr.experiments WHERE hypothesis_id = ${hypothesisId} ORDER BY created_at ASC
  `;
  const experimentIds = experimentos.map((e) => e.id);
  const resultados = experimentIds.length
    ? await db`
        SELECT experiment_id, metricas, veredicto, clasificacion, clasificacion_razon, proveedor, created_at
        FROM aqr.backtest_results WHERE experiment_id = ANY(${experimentIds}) ORDER BY created_at ASC
      `
    : [];
  const evaluacionesPolicy = experimentIds.length
    ? await db`
        SELECT b.experiment_id, pe.perfil, pe.estado AS clasificacion, pe.explicacion AS razon, pe.created_at
        FROM aqr.policy_evaluations pe
        JOIN aqr.backtest_results b ON b.id = pe.backtest_result_id
        WHERE b.experiment_id = ANY(${experimentIds}) ORDER BY pe.created_at ASC
      `
    : [];
  const confirmacionesOos = experimentIds.length
    ? await db`
        SELECT experiment_id, periodo_desde, periodo_hasta, metricas, veredicto, created_at
        FROM aqr.oos_confirmations WHERE experiment_id = ANY(${experimentIds}) ORDER BY created_at ASC
      `
    : [];
  return { hipotesis, fuente, experimentos, resultados, evaluacionesPolicy, confirmacionesOos };
}

export async function marcarHipotesisPublicada(hypothesisId) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.hypotheses SET publicada_repo_abierto_at = now() WHERE id = ${hypothesisId}`;
}

export async function crearExperimento({ hypothesisId, config, datasetHash }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.experiments (hypothesis_id, config, dataset_hash)
    VALUES (${hypothesisId}, ${JSON.stringify(config)}::jsonb, ${datasetHash ?? null})
    RETURNING *
  `;
  return rows[0];
}

export async function actualizarEstadoExperimento(id, estado) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.experiments SET estado = ${estado} WHERE id = ${id}`;
}

/** DEVELOP: guarda el código de señal generado para este experimento
 *  (o el error, si el sandbox lo rechazó) -- nunca se sobreescribe el
 *  código con uno "mejorado" después de ver resultados. */
export async function actualizarCodigoSenal(experimentId, { codigoSenal, codigoComparacion, desarrolloOk, desarrolloError }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.experiments
    SET codigo_senal = ${codigoSenal ?? null}, codigo_comparacion = ${codigoComparacion ?? null},
        desarrollo_ok = ${desarrolloOk}, desarrollo_error = ${desarrolloError ?? null}
    WHERE id = ${experimentId}
  `;
}

export async function registrarResultado({ experimentId, metricas, veredicto, proveedor, series = null }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.backtest_results (experiment_id, metricas, veredicto, proveedor)
    VALUES (${experimentId}, ${JSON.stringify(metricas)}::jsonb, ${veredicto ?? null}, ${proveedor})
    RETURNING *
  `;
  // Las series son un extra: si no se pueden guardar, el resultado real
  // ya quedó escrito y el ciclo sigue.
  if (series) {
    try {
      await db`
        INSERT INTO aqr.backtest_series (backtest_result_id, series)
        VALUES (${rows[0].id}, ${JSON.stringify(series)}::jsonb)
        ON CONFLICT (backtest_result_id) DO NOTHING
      `;
    } catch (err) {
      console.error("AQR: no se guardaron las series del backtest", rows[0].id, err.message || err);
    }
  }
  return rows[0];
}

/** VALIDATE: clasificación final (VALIDATED/REJECTED/INCONCLUSIVE/MIXED)
 *  y la razón, determinista contra los umbrales que DESIGN pre-registró. */
export async function actualizarClasificacionResultado(backtestResultId, { clasificacion, razon }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.backtest_results
    SET clasificacion = ${clasificacion}, clasificacion_razon = ${razon}
    WHERE id = ${backtestResultId}
  `;
}

/** POLICY ENGINE: guarda una evaluación como fila nueva -- nunca
 *  sobreescribe una evaluación anterior del mismo backtest_result, ni
 *  siquiera contra el mismo perfil (así una re-evaluación con una
 *  policy_version nueva deja ambas versiones auditables, lado a lado). */
export async function registrarEvaluacionPolicy({
  backtestResultId, hypothesisId, perfil, policyVersion, estado,
  parametros, criteriosCumplidos, criteriosIncumplidos, explicacion, recomendacion,
}) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.policy_evaluations (
      backtest_result_id, hypothesis_id, perfil, policy_version, estado,
      parametros, criterios_cumplidos, criterios_incumplidos, explicacion, recomendacion
    )
    VALUES (
      ${backtestResultId}, ${hypothesisId ?? null}, ${perfil}, ${policyVersion}, ${estado},
      ${JSON.stringify(parametros)}::jsonb, ${JSON.stringify(criteriosCumplidos)}::jsonb,
      ${JSON.stringify(criteriosIncumplidos)}::jsonb, ${explicacion}, ${recomendacion}
    )
    RETURNING *
  `;
  return rows[0];
}

/** Todas las evaluaciones de Policy Engine de un backtest_result, más
 *  recientes primero -- para re-evaluar un resultado histórico contra un
 *  perfil distinto sin perder las evaluaciones previas (ver blueprint
 *  Policy Engine, punto 5 y 7: nunca se recalcula silenciosamente). */
export async function listEvaluacionesPolicy(backtestResultId) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT * FROM aqr.policy_evaluations
    WHERE backtest_result_id = ${backtestResultId}
    ORDER BY created_at DESC
  `;
}

export async function registrarConfirmacionOos({ experimentId, periodoDesde, periodoHasta, metricas, veredicto, error }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.oos_confirmations (experiment_id, periodo_desde, periodo_hasta, metricas, veredicto, error)
    VALUES (${experimentId}, ${periodoDesde}, ${periodoHasta}, ${metricas ? JSON.stringify(metricas) : null}, ${veredicto}, ${error ?? null})
    RETURNING *
  `;
  return rows[0];
}

export async function listConfirmacionesOos(experimentId) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT * FROM aqr.oos_confirmations
    WHERE experiment_id = ${experimentId}
    ORDER BY created_at DESC
  `;
}

/* ---------- Fase 4: Paper trading (cuenta DEMO de eToro, nunca real) ---------- */

export async function obtenerUltimaEvaluacionPolicyDeExperimento(experimentId, perfil) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT pe.* FROM aqr.policy_evaluations pe
    JOIN aqr.backtest_results br ON br.id = pe.backtest_result_id
    WHERE br.experiment_id = ${experimentId} AND pe.perfil = ${perfil}
    ORDER BY pe.created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}

export async function crearPaperDeployment({ experimentId, hypothesisId, capitalAsignadoUsd }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.paper_deployments (experiment_id, hypothesis_id, capital_asignado_usd)
    VALUES (${experimentId}, ${hypothesisId ?? null}, ${capitalAsignadoUsd})
    RETURNING *
  `;
  return rows[0];
}

export async function obtenerPaperDeploymentPorId(id) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT * FROM aqr.paper_deployments WHERE id = ${id}`;
  return rows[0] || null;
}

export async function listPaperDeployments() {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT pd.*, e.config AS experiment_config, h.codigo AS hipotesis_codigo, h.nombre AS hipotesis_nombre
    FROM aqr.paper_deployments pd
    JOIN aqr.experiments e ON e.id = pd.experiment_id
    LEFT JOIN aqr.hypotheses h ON h.id = pd.hypothesis_id
    ORDER BY pd.created_at DESC
  `;
}

export async function actualizarEstadoPaperDeployment(id, estado) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.paper_deployments
    SET estado = ${estado}, desactivada_at = ${estado === "ACTIVA" ? null : new Date().toISOString()}
    WHERE id = ${id}
  `;
}

export async function registrarSnapshotPesos({ deploymentId, fechaPesos, pesos }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.paper_weight_snapshots (deployment_id, fecha_pesos, pesos)
    VALUES (${deploymentId}, ${fechaPesos}, ${JSON.stringify(pesos)})
    RETURNING *
  `;
  return rows[0];
}

export async function listSnapshotsPesos(deploymentId) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT * FROM aqr.paper_weight_snapshots
    WHERE deployment_id = ${deploymentId}
    ORDER BY created_at DESC
  `;
}

/** Las únicas posiciones que AQR considera "suyas" en la cuenta demo
 *  compartida -- EJECUTADA es el único estado que cuenta como posición
 *  real abierta al calcular el siguiente diff de pesos objetivo. */
export async function listPosicionesAbiertas(deploymentId) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT * FROM aqr.paper_positions
    WHERE deployment_id = ${deploymentId} AND estado = 'EJECUTADA'
    ORDER BY symbol
  `;
}

export async function listPaperPositions(deploymentId) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT * FROM aqr.paper_positions
    WHERE deployment_id = ${deploymentId}
    ORDER BY created_at DESC
  `;
}

export async function crearPropuestaPosicion({ deploymentId, snapshotId, symbol, instrumentId, direccion, montoUsd, nota }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.paper_positions (deployment_id, snapshot_id, symbol, instrument_id, direccion, monto_usd, nota)
    VALUES (${deploymentId}, ${snapshotId ?? null}, ${symbol}, ${instrumentId ?? null}, ${direccion}, ${montoUsd ?? null}, ${nota ?? null})
    RETURNING *
  `;
  return rows[0];
}

export async function obtenerPosicionPorId(id) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT * FROM aqr.paper_positions WHERE id = ${id}`;
  return rows[0] || null;
}

/** Registra lo que de verdad pasó al intentar una propuesta en eToro --
 *  siempre después del hecho, nunca antes. `estado` debe ser uno de
 *  EJECUTADA/RECHAZADA/EXPIRADA (o CERRADA, al cerrar una posición ya
 *  EJECUTADA). */
export async function resolverPosicion(id, { estado, etoroOrderId, etoroPositionId, nota, precioEntrada }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    UPDATE aqr.paper_positions
    SET estado = ${estado}, etoro_order_id = ${etoroOrderId ?? null}, etoro_position_id = ${etoroPositionId ?? null},
        nota = COALESCE(${nota ?? null}, nota), resuelto_at = now(),
        precio_entrada = COALESCE(${precioEntrada ?? null}, precio_entrada)
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] || null;
}

/** El freno de portafolio (Fase 4b) mide drawdown desde el máximo
 *  histórico del valor del libro, no desde el capital inicial -- esta es
 *  la única escritura a ese máximo, y solo avanza hacia arriba. */
export async function actualizarPicoDeployment(id, valorUsd) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    UPDATE aqr.paper_deployments
    SET pico_valor_usd = GREATEST(COALESCE(pico_valor_usd, 0), ${valorUsd})
    WHERE id = ${id}
    RETURNING pico_valor_usd
  `;
  return rows[0]?.pico_valor_usd ?? null;
}

export async function registrarDecision({ sessionId, siguientePaso, razon, dominio = null }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.research_decisions (session_id, siguiente_paso, razon, dominio)
    VALUES (${sessionId}, ${siguientePaso}, ${razon}, ${dominio})
    RETURNING *
  `;
  return rows[0];
}

export async function registrarAprendizaje({ sessionId, hypothesisId, tipo, contenido }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.learning_records (session_id, hypothesis_id, tipo, contenido)
    VALUES (${sessionId}, ${hypothesisId ?? null}, ${tipo}, ${contenido})
    RETURNING *
  `;
  return rows[0];
}

export async function crearJobComputo({ sessionId, tipo, proveedor }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.compute_jobs (session_id, tipo, proveedor, estado)
    VALUES (${sessionId}, ${tipo}, ${proveedor}, 'CORRIENDO')
    RETURNING *
  `;
  return rows[0];
}

export async function cerrarJobComputo(id, { estado, duracionMs, costoUsd, error }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.compute_jobs
    SET estado = ${estado}, duracion_ms = ${duracionMs ?? null}, costo_usd = ${costoUsd ?? 0}, error = ${error ?? null}
    WHERE id = ${id}
  `;
}

/** Guarda el jobId que el proveedor (Modal) devolvió al enviar el job,
 *  junto con el experimento al que pertenece -- se llama justo después de
 *  submitJob(), antes de sondear. Sin esto, un job que siga corriendo más
 *  allá de la ventana de sondeo de correrCiclo() (90s) queda sin forma de
 *  volver a consultarse si falla después (ver reconciliarJobsHuerfanos en
 *  ciclo.js). */
export async function registrarJobEnviado(id, { experimentId, jobIdProveedor }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.compute_jobs
    SET experiment_id = ${experimentId}, job_id_proveedor = ${jobIdProveedor}
    WHERE id = ${id}
  `;
}

/** Jobs reales (nunca 'mock') que quedaron marcados CORRIENDO con un
 *  jobId de proveedor conocido -- candidatos a estar huérfanos porque su
 *  hipótesis quedó en EXPERIMENTAL sin que ningún ciclo haya vuelto a
 *  consultar su estado real. reconciliarJobsHuerfanos() los resuelve al
 *  empezar cada ciclo nuevo. */
export async function obtenerJobsComputoHuerfanos() {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT cj.id AS job_interno_id, cj.job_id_proveedor, cj.experiment_id,
           e.hypothesis_id, h.codigo AS hipotesis_codigo, h.estado AS hipotesis_estado
    FROM aqr.compute_jobs cj
    JOIN aqr.experiments e ON e.id = cj.experiment_id
    JOIN aqr.hypotheses h ON h.id = e.hypothesis_id
    WHERE cj.estado = 'CORRIENDO' AND cj.proveedor != 'mock' AND cj.job_id_proveedor IS NOT NULL
    ORDER BY cj.created_at ASC
  `;
}

/* ---------- Lecturas adicionales: Knowledge Base y Learning Engine ---------- */

export async function listLearningRecords(limite = 50) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT l.id, l.tipo, l.contenido, l.created_at, h.codigo AS hipotesis_codigo
    FROM aqr.learning_records l
    LEFT JOIN aqr.hypotheses h ON h.id = l.hypothesis_id
    ORDER BY l.created_at DESC LIMIT ${limite}
  `;
}

export async function listModelVersions(limite = 50) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, parent_version_id, nombre, arquitectura, hiperparametros, metricas_oos, estado, proveedor, created_at
    FROM aqr.model_versions ORDER BY created_at DESC LIMIT ${limite}
  `;
}

export async function listTrainingRuns(limite = 50) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT id, model_version_id, estado, proveedor, duracion_ms, costo_usd, error, created_at
    FROM aqr.training_runs ORDER BY created_at DESC LIMIT ${limite}
  `;
}

/* ---------- Escritura: Learning Engine (ver lib/aqr/engine/learning.js) ---------- */

export async function crearDataset({ nombre, descripcion, hash, nFilas, ventanaInicio, ventanaFin }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.datasets (nombre, descripcion, hash, n_filas, ventana_inicio, ventana_fin)
    VALUES (${nombre}, ${descripcion ?? null}, ${hash ?? null}, ${nFilas ?? null}, ${ventanaInicio ?? null}, ${ventanaFin ?? null})
    RETURNING *
  `;
  return rows[0];
}

export async function obtenerUltimoDataset() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id, n_filas, created_at FROM aqr.datasets ORDER BY created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}

export async function crearTrainingRun({ datasetId, ventanaTrainInicio, ventanaTrainFin, ventanaValInicio, ventanaValFin, proveedor }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.training_runs
      (dataset_id, ventana_train_inicio, ventana_train_fin, ventana_val_inicio, ventana_val_fin, estado, proveedor)
    VALUES (${datasetId ?? null}, ${ventanaTrainInicio ?? null}, ${ventanaTrainFin ?? null}, ${ventanaValInicio ?? null}, ${ventanaValFin ?? null}, 'CORRIENDO', ${proveedor})
    RETURNING *
  `;
  return rows[0];
}

export async function cerrarTrainingRun(id, { estado, modelVersionId, duracionMs, costoUsd, error }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.training_runs SET
      estado = ${estado},
      model_version_id = COALESCE(${modelVersionId ?? null}, model_version_id),
      duracion_ms = COALESCE(${duracionMs ?? null}, duracion_ms),
      costo_usd = costo_usd + ${costoUsd ?? 0},
      error = ${error ?? null}
    WHERE id = ${id}
  `;
}

export async function crearModelVersion({ parentVersionId, nombre, arquitectura, datasetId, hiperparametros, metricasOos, estado, proveedor, modeloTexto, columnasModelo }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.model_versions
      (parent_version_id, nombre, arquitectura, dataset_id, hiperparametros, metricas_oos, estado, proveedor, modelo_texto, columnas_modelo)
    VALUES (${parentVersionId ?? null}, ${nombre}, ${arquitectura}, ${datasetId ?? null}, ${JSON.stringify(hiperparametros ?? {})}, ${JSON.stringify(metricasOos ?? {})}, ${estado ?? "CANDIDATO"}, ${proveedor}, ${modeloTexto ?? null}, ${columnasModelo ? JSON.stringify(columnasModelo) : null})
    RETURNING *
  `;
  return rows[0];
}

export async function obtenerModelVersionMasReciente() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id, nombre, estado FROM aqr.model_versions ORDER BY created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}

/** El CANDIDATO más reciente que de verdad tiene un modelo utilizable
 *  para predecir (modelo_texto no nulo) -- usado por el triage de DESIGN
 *  (ver lib/aqr/engine/predecirModelo.js). Puede devolver null si nunca
 *  hubo uno (todavía no hay CANDIDATO que supere baseline) o si el único
 *  CANDIDATO existente es de antes de que se empezara a guardar el
 *  modelo en sí (2026-12-30) -- en ningún caso se inventa un modelo. */
export async function obtenerModelVersionUsablePredecir() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id, nombre, estado, modelo_texto, columnas_modelo, metricas_oos, created_at
    FROM aqr.model_versions
    WHERE modelo_texto IS NOT NULL AND estado IN ('SOMBRA', 'ACTIVO') AND arquitectura = 'logistica-l2'
    ORDER BY created_at DESC LIMIT 1
  `;
  return rows[0] || null;
}

export async function registrarPrediccionModelo({ experimentId, modelVersionId, probabilidad, features }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.model_predictions (experiment_id, model_version_id, probabilidad, features)
    VALUES (${experimentId}, ${modelVersionId ?? null}, ${probabilidad}, ${JSON.stringify(features ?? {})})
    RETURNING *
  `;
  return rows[0];
}

/** Hipótesis con evidencia suficiente (al menos un resultado real, no
 *  simulado) para entrar al Learning Engine — ver lib/aqr/engine/learning.js.
 *  Vacía mientras no exista ningún resultado con proveedor != 'mock'. */
export async function contarExperimentosReales() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT COUNT(*)::int AS n FROM aqr.backtest_results WHERE proveedor != 'mock'`;
  return rows[0]?.n || 0;
}

export async function listResearchSourceUrls() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`SELECT url FROM aqr.research_sources WHERE url IS NOT NULL`;
  return new Set(rows.map((r) => r.url));
}

/** La hipótesis DESIGNED más antigua que todavía no corrió su backtest
 *  -- backlog real: antes de DEVELOP/VALIDATE, cada ciclo generaba una
 *  hipótesis NUEVA en vez de retomar una ya diseñada, así que se
 *  acumulaban sin nunca pasar por EXPERIMENT. El ciclo debe vaciar este
 *  backlog antes de generar una hipótesis más. */
export async function obtenerHipotesisDesignedPendiente() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT h.id AS h_id, h.codigo, h.nombre, h.descripcion, h.fundamento, h.universo, h.horizonte,
           h.metrica_exito, h.riesgos, h.estado AS h_estado,
           e.id AS e_id, e.config, e.estado AS e_estado, e.codigo_senal, e.desarrollo_ok
    FROM aqr.hypotheses h
    JOIN LATERAL (
      SELECT * FROM aqr.experiments e WHERE e.hypothesis_id = h.id ORDER BY e.created_at DESC LIMIT 1
    ) e ON true
    WHERE h.estado = 'DESIGNED'
    ORDER BY e.intentos_develop_fallidos ASC, h.created_at ASC
    LIMIT 1
  `;
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    hipotesis: {
      id: r.h_id, codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion,
      fundamento: r.fundamento, universo: r.universo, horizonte: r.horizonte,
      metrica_exito: r.metrica_exito, riesgos: r.riesgos, estado: r.h_estado,
    },
    experimento: {
      id: r.e_id, hypothesis_id: r.h_id, config: r.config, estado: r.e_estado,
      codigo_senal: r.codigo_senal, desarrollo_ok: r.desarrollo_ok,
    },
  };
}

/** Misma forma que `obtenerHipotesisDesignedPendiente()`, pero para una
 *  hipótesis DESIGNED específica por código (ej. "AQR-020") en vez de la
 *  que el backlog elegiría por su cuenta -- para cuando el usuario pide
 *  explícitamente forzar una hipótesis puntual, saltando el orden normal
 *  (ej. para reintentar una que el backlog acaba de deprorizar). */
export async function obtenerHipotesisDesignedPorCodigo(codigo) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT h.id AS h_id, h.codigo, h.nombre, h.descripcion, h.fundamento, h.universo, h.horizonte,
           h.metrica_exito, h.riesgos, h.estado AS h_estado,
           e.id AS e_id, e.config, e.estado AS e_estado, e.codigo_senal, e.desarrollo_ok
    FROM aqr.hypotheses h
    JOIN LATERAL (
      SELECT * FROM aqr.experiments e WHERE e.hypothesis_id = h.id ORDER BY e.created_at DESC LIMIT 1
    ) e ON true
    WHERE h.estado = 'DESIGNED' AND h.codigo = ${codigo}
    LIMIT 1
  `;
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    hipotesis: {
      id: r.h_id, codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion,
      fundamento: r.fundamento, universo: r.universo, horizonte: r.horizonte,
      metrica_exito: r.metrica_exito, riesgos: r.riesgos, estado: r.h_estado,
    },
    experimento: {
      id: r.e_id, hypothesis_id: r.h_id, config: r.config, estado: r.e_estado,
      codigo_senal: r.codigo_senal, desarrollo_ok: r.desarrollo_ok,
    },
  };
}

/** Suma un intento técnico fallido de DEVELOP/EXPERIMENT a este
 *  experimento -- ver el comentario de la columna en ensureAqrSchema.
 *  Solo se llama ante un fallo técnico real (timeout, sandbox que
 *  rechaza el código, job de cómputo en ERROR), nunca ante un corte
 *  limpio por falta de tiempo en el ciclo (eso no es evidencia de que
 *  la hipótesis sea difícil, solo de que no hubo chance de intentarla). */
export async function registrarIntentoFallidoDevelop(experimentId) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.experiments SET intentos_develop_fallidos = intentos_develop_fallidos + 1 WHERE id = ${experimentId}`;
}

/** Barre sesiones EN_CURSO abandonadas. Cuando el ciclo completo supera
 *  el maxDuration de la función de Vercel (ver LIMITE_TRABAJO_MS en
 *  ciclo.js), la plataforma mata el proceso en seco -- no corre ningún
 *  catch/finally de JS, así que la sesión se queda EN_CURSO para
 *  siempre y nada vuelve a tocarla (visto en vivo el 2026-12-28,
 *  sesiones #108 y #109). Cualquier EN_CURSO más vieja que el propio
 *  límite de la función, con margen, es sin excepción una de estas --
 *  no hay ciclo real que siga vivo tanto tiempo. Se corre al principio
 *  de cada ciclo nuevo, antes de crear su propia sesión. */
export async function limpiarSesionesAbandonadas() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    UPDATE aqr.research_sessions
    SET estado = 'ERROR',
        notas = 'Abandonada: la función de Vercel llegó a su límite de tiempo (maxDuration) antes de que el ciclo pudiera dejar un registro limpio de cómo terminó.',
        finished_at = now()
    WHERE estado = 'EN_CURSO' AND started_at < now() - interval '6 minutes'
    RETURNING id
  `;
  return rows.map((r) => r.id);
}

/** Misma lógica de backlog que `obtenerHipotesisDesignedPendiente()`,
 *  una etapa antes: una hipótesis que HYPOTHESIZE ya marcó PROPOSED
 *  (viable) pero que nunca llegó a DESIGN -- p.ej. porque el límite de
 *  experimentos/mes ya estaba agotado ese ciclo, o la llamada a DESIGN
 *  falló (error del LLM, JSON inválido). Sin esto, esas hipótesis se
 *  quedan en PROPOSED para siempre: nada más las vuelve a tocar. */
export async function obtenerHipotesisProposedPendiente() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id AS h_id, codigo, nombre, descripcion, fundamento, universo, horizonte,
           metrica_exito, riesgos, estado AS h_estado
    FROM aqr.hypotheses
    WHERE estado = 'PROPOSED'
    ORDER BY created_at ASC
    LIMIT 1
  `;
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    id: r.h_id, codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion,
    fundamento: r.fundamento, universo: r.universo, horizonte: r.horizonte,
    metrica_exito: r.metrica_exito, riesgos: r.riesgos, estado: r.h_estado,
  };
}

/** Mismo principio que obtenerHipotesisDesignedPorCodigo, pero para una
 *  hipótesis que todavía no llegó a DESIGN -- forzar por código una recién
 *  propuesta manualmente (ej. para probar un universo nuevo), en vez de
 *  esperar a que el backlog normal la alcance (que la pospone detrás de
 *  cualquier DESIGNED pendiente con menos intentos fallidos). */
export async function obtenerHipotesisProposedPorCodigo(codigo) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT id AS h_id, codigo, nombre, descripcion, fundamento, universo, horizonte,
           metrica_exito, riesgos, estado AS h_estado
    FROM aqr.hypotheses
    WHERE estado = 'PROPOSED' AND codigo = ${codigo}
    LIMIT 1
  `;
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    id: r.h_id, codigo: r.codigo, nombre: r.nombre, descripcion: r.descripcion,
    fundamento: r.fundamento, universo: r.universo, horizonte: r.horizonte,
    metrica_exito: r.metrica_exito, riesgos: r.riesgos, estado: r.h_estado,
  };
}

/** Cuántas hipótesis ya llegaron a correr un experimento real (en curso
 *  o resuelto) -- es el N de pruebas múltiples para el Deflated Sharpe
 *  Ratio de VALIDATE. Cuenta esta corrida también si se le pasa su id
 *  (para incluirla a ella misma, no solo a las anteriores). */
export async function contarPruebasParaDsr() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT COUNT(*)::int AS n FROM aqr.hypotheses
    WHERE estado IN ('EXPERIMENTAL', 'VALIDATED', 'REJECTED', 'INCONCLUSIVE', 'MIXED')
  `;
  return rows[0]?.n || 0;
}

/** Experimentos creados este mes (para `limite_experimentos_mes`). */
export async function contarExperimentosDelMes() {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT COUNT(*)::int AS n FROM aqr.experiments WHERE created_at > date_trunc('month', now())
  `;
  return rows[0]?.n || 0;
}

/* ---------- Memoria estadística (ver lib/aqr/engine/memoria.js) ---------- */

/** Todas las corridas reales con su hipótesis y configuración. Solo lectura. */
export async function listFilasMemoria() {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT h.id AS hipotesis_id, h.codigo, h.nombre, h.descripcion, h.fundamento, h.estado,
           e.id AS experiment_id, e.config,
           b.id AS resultado_id, b.metricas, b.veredicto, b.clasificacion, b.created_at
    FROM aqr.backtest_results b
    JOIN aqr.experiments e ON e.id = b.experiment_id
    JOIN aqr.hypotheses h ON h.id = e.hypothesis_id
    WHERE b.proveedor != 'mock'
    ORDER BY b.created_at ASC
  `;
}

export async function crearIntento({ experimentId, hypothesisId, familia, variablesPrevias, huellaConfig, huellaCodigo, policyVersion, tipoFalla = null, detalle = null }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.intentos
      (experiment_id, hypothesis_id, familia, variables_previas, huella_config, huella_codigo, policy_version, tipo_falla, detalle, resuelto_at)
    VALUES (${experimentId}, ${hypothesisId}, ${familia}, ${JSON.stringify(variablesPrevias)}::jsonb, ${huellaConfig},
            ${huellaCodigo}, ${policyVersion}, ${tipoFalla}, ${detalle}, ${tipoFalla ? new Date().toISOString() : null})
    RETURNING id
  `;
  return rows[0].id;
}

/** Cierra el intento abierto más reciente de un experimento. */
export async function cerrarIntentoAbierto({ experimentId, resultadoId = null, tipoFalla = null, detalle = null }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    UPDATE aqr.intentos
    SET backtest_result_id = ${resultadoId}, tipo_falla = ${tipoFalla}, detalle = ${detalle}, resuelto_at = now()
    WHERE id = (
      SELECT id FROM aqr.intentos
      WHERE experiment_id = ${experimentId} AND resuelto_at IS NULL
      ORDER BY created_at DESC LIMIT 1
    )
  `;
}

/** Fuentes que DISCOVER registró y HYPOTHESIZE nunca llegó a evaluar. Las
 *  anteriores a la columna `revisada_en` tienen NULL aunque sí se hayan
 *  revisado, así que además se excluyen las que ya generaron hipótesis o
 *  dejaron un descarte en la bitácora. */
export async function listFuentesPendientes(limite = 40) {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT s.id, s.titulo, s.url, s.tipo, s.licencia, s.resumen, s.puntaje, s.familia
    FROM aqr.research_sources s
    WHERE s.revisada_en IS NULL
      AND (s.puntaje IS NULL OR s.puntaje >= ${PUNTAJE_MINIMO})
      AND NOT EXISTS (SELECT 1 FROM aqr.hypotheses h WHERE h.source_id = s.id)
      AND NOT EXISTS (
        SELECT 1 FROM aqr.learning_records l
        WHERE starts_with(l.contenido, 'Fuente "' || s.titulo || '" no derivó')
      )
    ORDER BY s.puntaje DESC NULLS FIRST, s.created_at DESC
    LIMIT ${limite}
  `;
}

export async function guardarPuntajesFuentes(puntajes) {
  await ensureAqrSchema();
  const db = sql();
  for (const p of puntajes) {
    await db`UPDATE aqr.research_sources SET puntaje = ${p.puntaje}, familia = ${p.familia} WHERE id = ${p.id}`;
  }
}

/** Temas de las últimas hipótesis, para no seguir sacando del mismo. */
export async function listFamiliasRecientes(limite = 5) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    SELECT s.familia FROM aqr.hypotheses h LEFT JOIN aqr.research_sources s ON s.id = h.source_id
    ORDER BY h.id DESC LIMIT ${limite}
  `;
  return rows.map((r) => r.familia).filter(Boolean);
}

/* ---------- Observación (sin órdenes) ---------- */

/** Aprobaron con datos no vistos (ganar y placebo <= 0.10, más estricto que
 *  SE_SOSTIENE solo) y todavía no están en observación. */
export async function listCandidatasObservacion() {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT e.id AS experiment_id, h.id AS hypothesis_id, h.codigo, h.nombre, c.metricas
    FROM (
      -- Solo cuenta la confirmación más reciente: una anterior puede ser de un
      -- código que después se corrigió.
      SELECT DISTINCT ON (experiment_id) * FROM aqr.oos_confirmations ORDER BY experiment_id, created_at DESC, id DESC
    ) c
    JOIN aqr.experiments e ON e.id = c.experiment_id
    JOIN aqr.hypotheses h ON h.id = e.hypothesis_id
    WHERE c.veredicto = 'SE_SOSTIENE'
      AND (c.metricas->>'placebo_p_valor')::float <= 0.10
      AND (c.metricas->>'sharpe_sin_ajustar')::float > 0
      AND NOT EXISTS (SELECT 1 FROM aqr.observaciones o WHERE o.experiment_id = e.id)
    ORDER BY e.id
  `;
}

export async function crearObservacion({ experimentId, sessionId, motivo, inicio }) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    INSERT INTO aqr.observaciones (experiment_id, session_id, motivo, inicio)
    VALUES (${experimentId}, ${sessionId ?? null}, ${motivo}, ${inicio})
    ON CONFLICT (experiment_id) DO NOTHING
    RETURNING *
  `;
  return rows[0] || null;
}

export async function listObservaciones() {
  await ensureAqrSchema();
  const db = sql();
  return db`
    SELECT o.*, h.codigo, h.nombre, h.id AS hypothesis_id,
      (SELECT count(*)::int FROM aqr.observacion_pesos p WHERE p.observacion_id = o.id) AS dias_anotados,
      (SELECT max(fecha) FROM aqr.observacion_pesos p WHERE p.observacion_id = o.id) AS ultima_fecha,
      (SELECT pesos FROM aqr.observacion_pesos p WHERE p.observacion_id = o.id ORDER BY fecha DESC LIMIT 1) AS ultimos_pesos
    FROM aqr.observaciones o
    JOIN aqr.experiments e ON e.id = o.experiment_id
    JOIN aqr.hypotheses h ON h.id = e.hypothesis_id
    ORDER BY o.id
  `;
}

export async function registrarPesosObservacion({ observacionId, fecha, pesos }) {
  await ensureAqrSchema();
  const db = sql();
  await db`
    INSERT INTO aqr.observacion_pesos (observacion_id, fecha, pesos)
    VALUES (${observacionId}, ${fecha}, ${JSON.stringify(pesos)}::jsonb)
    ON CONFLICT (observacion_id, fecha) DO NOTHING
  `;
}

export async function cerrarObservacion(id) {
  await ensureAqrSchema();
  const db = sql();
  await db`UPDATE aqr.observaciones SET estado = 'CONFIRMADA' WHERE id = ${id}`;
}

export async function anularObservacion(id) {
  await ensureAqrSchema();
  const db = sql();
  const rows = await db`
    UPDATE aqr.observaciones o SET estado = 'ANULADA' FROM aqr.experiments e
    WHERE o.id = ${id} AND e.id = o.experiment_id AND o.estado = 'ACTIVA'
    RETURNING o.id, e.hypothesis_id
  `;
  return rows[0] || null;
}

/* ============================================================
   Export completo (solo lectura) para migrar el historial hacia Alfia
   -- vuelca las 22 tablas tal cual, en orden seguro para reinsertarlas
   preservando IDs y relaciones (padres antes que hijos). Usado una
   sola vez por la migración, no en producción normal.
   ============================================================ */
export async function exportarTodo() {
  await ensureAqrSchema();
  const db = sql();
  const [
    research_sessions, research_sources, hypotheses, experiments, backtest_results,
    research_decisions, compute_jobs, learning_records, datasets, features,
    model_versions, training_runs, control_settings, policy_evaluations,
    oos_confirmations, observaciones, observacion_pesos, paper_deployments,
    paper_weight_snapshots, paper_positions, model_predictions, backtest_series, intentos,
  ] = await Promise.all([
    db`SELECT * FROM aqr.research_sessions ORDER BY id`,
    db`SELECT * FROM aqr.research_sources ORDER BY id`,
    db`SELECT * FROM aqr.hypotheses ORDER BY id`,
    db`SELECT * FROM aqr.experiments ORDER BY id`,
    db`SELECT * FROM aqr.backtest_results ORDER BY id`,
    db`SELECT * FROM aqr.research_decisions ORDER BY id`,
    db`SELECT * FROM aqr.compute_jobs ORDER BY id`,
    db`SELECT * FROM aqr.learning_records ORDER BY id`,
    db`SELECT * FROM aqr.datasets ORDER BY id`,
    db`SELECT * FROM aqr.features ORDER BY id`,
    db`SELECT * FROM aqr.model_versions ORDER BY id`,
    db`SELECT * FROM aqr.training_runs ORDER BY id`,
    db`SELECT * FROM aqr.control_settings`,
    db`SELECT * FROM aqr.policy_evaluations ORDER BY id`,
    db`SELECT * FROM aqr.oos_confirmations ORDER BY id`,
    db`SELECT * FROM aqr.observaciones ORDER BY id`,
    db`SELECT * FROM aqr.observacion_pesos ORDER BY observacion_id, fecha`,
    db`SELECT * FROM aqr.paper_deployments ORDER BY id`,
    db`SELECT * FROM aqr.paper_weight_snapshots ORDER BY id`,
    db`SELECT * FROM aqr.paper_positions ORDER BY id`,
    db`SELECT * FROM aqr.model_predictions ORDER BY id`,
    db`SELECT * FROM aqr.backtest_series ORDER BY backtest_result_id`,
    db`SELECT * FROM aqr.intentos ORDER BY id`,
  ]);
  return {
    research_sessions, research_sources, hypotheses, experiments, backtest_results,
    research_decisions, compute_jobs, learning_records, datasets, features,
    model_versions, training_runs, control_settings, policy_evaluations,
    oos_confirmations, observaciones, observacion_pesos, paper_deployments,
    paper_weight_snapshots, paper_positions, model_predictions, backtest_series, intentos,
  };
}
