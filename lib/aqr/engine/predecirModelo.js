/* ============================================================
   predecirModelo.js — aplica el CANDIDATO más reciente del Learning
   Engine (aqr.model_versions) como DIAGNÓSTICO, nunca como gate: se
   calcula en paralelo al veredicto real de VALIDATE y se guarda junto
   a él para ver, con el tiempo, si el modelo acierta o no (ver
   aqr.model_predictions). El Policy Engine sigue siendo el único que
   decide VALIDATED/REJECTED/MIXED/INCONCLUSIVE -- esto nunca cambia
   ese veredicto ni bloquea nada.

   Reimplementa en JS puro, sin runtime de Python, el dump de texto
   nativo de LightGBM (Booster.model_to_string(), NO pickle/joblib):
   cada árbol es un binary split tree (split_feature/threshold/
   left_child/right_child/leaf_value) que se recorre sumando el valor
   de la hoja alcanzada en cada árbol, y la suma final pasa por sigmoid
   (objective=binary). Verificado numéricamente contra
   sklearn/lightgbm.predict_proba antes de integrarse (error de punto
   flotante, ~1e-16) -- ver nota en el commit que agrega este archivo.

   Limitación conocida y aceptada: el imputado de valores numéricos
   faltantes en training.py usa la MEDIANA del set de entrenamiento,
   dato que no se persiste. Aquí, un valor numérico ausente cae a 0 en
   vez de inventar una mediana -- en la práctica nunca falta ninguno
   porque esto se llama con el `config`/`metricas` real de un
   experimento ya corrido, no con datos a medio construir.
   ============================================================ */

import { construirFeatures } from "./learning";
import { obtenerModelVersionUsablePredecir, registrarPrediccionModelo } from "@/lib/aqr/db";

/** FEATURES_NUMERICAS debe reflejar EXACTAMENTE la misma lista en
 *  compute/modal/training.py -- cualquier columna que no esté aquí ni
 *  empiece con "frecuencia_"/"dominio_activo_" se trata como
 *  desconocida (valor 0), nunca se inventa una categoría nueva. */
const FEATURES_NUMERICAS = [
  "n_universo", "tiene_macro", "n_series_macro", "comparacion_requerida",
  "n_parametros", "walkforward_bloques_n", "costo_transaccion_pct",
  "slippage_pct", "n_trades", "vol_anualizada", "usa_ml_complejo", "es_trade_level",
];

function sanear(nombre) {
  return String(nombre).replace(/[^A-Za-z0-9_]/g, "_");
}

/** Parsea el dump de texto de model_to_string() en una lista de
 *  árboles {splitFeature, threshold, leftChild, rightChild, leafValue}
 *  -- un árbol con un solo nodo (sin splits) devuelve arrays vacíos y
 *  se trata como "siempre la misma hoja" en evaluarArbol(). */
function parsearArboles(modeloTexto) {
  const bloques = [...modeloTexto.matchAll(/Tree=\d+\n([\s\S]*?)\n\n/g)].map((m) => m[1]);
  return bloques.map((bloque) => {
    const campos = {};
    for (const linea of bloque.split("\n")) {
      const idx = linea.indexOf("=");
      if (idx === -1) continue;
      campos[linea.slice(0, idx).trim()] = linea.slice(idx + 1).trim();
    }
    const arr = (nombre, tipo) => {
      if (!(nombre in campos) || campos[nombre] === "") return [];
      return campos[nombre].split(" ").filter((x) => x !== "").map(tipo);
    };
    return {
      splitFeature: arr("split_feature", Number),
      threshold: arr("threshold", Number),
      leftChild: arr("left_child", Number),
      rightChild: arr("right_child", Number),
      leafValue: arr("leaf_value", Number),
    };
  });
}

function evaluarArbol(arbol, vector) {
  if (arbol.splitFeature.length === 0) return arbol.leafValue[0] || 0;
  let nodo = 0;
  // 10_000 es muchísimo más que cualquier árbol real de este modelo
  // (num_leaves=4) -- solo evita un loop infinito si el dump viniera
  // corrupto, nunca se alcanza en la práctica.
  for (let i = 0; i < 10_000; i++) {
    const featIdx = arbol.splitFeature[nodo];
    const umbral = arbol.threshold[nodo];
    const valor = vector[featIdx] ?? 0;
    const hijo = valor <= umbral ? arbol.leftChild[nodo] : arbol.rightChild[nodo];
    if (hijo < 0) return arbol.leafValue[-hijo - 1];
    nodo = hijo;
  }
  throw new Error("Árbol de LightGBM con recorrido que no termina (dump corrupto o circular).");
}

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

/** Arma el vector numérico, en el ORDEN EXACTO de `columnasModelo`, a
 *  partir del objeto de features de construirFeatures() -- mismo
 *  esquema de one-hot (prefijo_valor, saneado) que _construir_matriz()
 *  en training.py. */
function construirVector(features, columnasModelo) {
  const frecSaneada = sanear(`frecuencia_${features.frecuencia ?? "desconocida"}`);
  const domSaneado = sanear(`dominio_activo_${features.dominio_activo ?? "desconocido"}`);
  return columnasModelo.map((col) => {
    if (FEATURES_NUMERICAS.includes(col)) {
      const v = Number(features[col]);
      return Number.isFinite(v) ? v : 0;
    }
    if (col.startsWith("frecuencia_")) return col === frecSaneada ? 1 : 0;
    if (col.startsWith("dominio_activo_")) return col === domSaneado ? 1 : 0;
    // Columna que el modelo entrenado conoce pero que esta versión de
    // AQR ya no produce (ej. una categoría vieja) -- 0 es el valor
    // correcto, igual que pandas.get_dummies para una fila que no cae
    // en esa categoría.
    return 0;
  });
}

/** Corre el CANDIDATO (o ACTIVO) más reciente que SÍ tiene modelo
 *  guardado contra un experimento ya resuelto. Nunca lanza: si no hay
 *  modelo usable, o el dump no se puede interpretar, devuelve
 *  {ok:false, razon} -- un diagnóstico que falla no debe tumbar el
 *  ciclo real. */
export async function predecirProbabilidadExito({ config, metricas, textoHipotesis }) {
  const modelVersion = await obtenerModelVersionUsablePredecir();
  if (!modelVersion) {
    return { ok: false, razon: "Sin ningún model_version CANDIDATO/ACTIVO con modelo guardado todavía." };
  }
  if (!modelVersion.columnas_modelo || !Array.isArray(modelVersion.columnas_modelo)) {
    return { ok: false, razon: `model_version ${modelVersion.id} no tiene columnas_modelo (de antes de este cambio) -- no se puede predecir con él.` };
  }

  try {
    const features = construirFeatures({ config, metricas, textoHipotesis });
    const vector = construirVector(features, modelVersion.columnas_modelo);
    const arboles = parsearArboles(modelVersion.modelo_texto);
    const rawScore = arboles.reduce((acc, a) => acc + evaluarArbol(a, vector), 0);
    const probabilidad = sigmoid(rawScore);
    return { ok: true, probabilidad, modelVersionId: modelVersion.id, features };
  } catch (err) {
    return { ok: false, razon: `Error interpretando el modelo guardado: ${err.message || String(err)}` };
  }
}

/** Diagnóstico de un experimento ya resuelto: predice y registra el
 *  resultado en aqr.model_predictions, junto al experimento real --
 *  nunca cambia el veredicto de VALIDATE, solo deja un dato para medir
 *  calibración más adelante (¿el modelo tiende a acertar?). Se llama
 *  SIEMPRE que haya metricas reales, pase lo que pase con el modelo:
 *  un error aquí se reporta pero nunca interrumpe el ciclo. */
export async function registrarDiagnosticoModelo({ experimentId, config, metricas, textoHipotesis }) {
  const prediccion = await predecirProbabilidadExito({ config, metricas, textoHipotesis });
  if (!prediccion.ok) return prediccion;
  await registrarPrediccionModelo({
    experimentId,
    modelVersionId: prediccion.modelVersionId,
    probabilidad: prediccion.probabilidad,
    features: prediccion.features,
  });
  return prediccion;
}
