"""
Entrenamiento real del Learning Engine — compute/modal/training.py
===================================================================
Llamado por lib/aqr/engine/learning.js (solicitarEntrenamiento) una vez
que hay evidencia real, informativa y balanceada suficiente (ver los
mínimos documentados ahí). Recibe las filas YA featurizadas y
etiquetadas del lado de Node (config del experimento -> features,
umbral DISCOVERY del Policy Engine -> etiqueta 0/1) — este archivo solo
ajusta el modelo, nunca decide qué cuenta como éxito.

Con decenas de filas, no cientos, un modelo expresivo memoriza en vez
de generalizar. Por eso el LightGBM de aquí es deliberadamente poco
potente (pocos árboles, profundidad mínima, regularización fuerte) y
por eso la promoción a CANDIDATO exige superar, fuera de muestra
(split temporal, nunca aleatorio — las filas más nuevas son la
validación, igual que el resto de AQR nunca valida en el pasado), la
línea base trivial de predecir siempre la clase mayoritaria del
entrenamiento. Si no la supera, el resultado se reporta igual (para que
quede en aqr.training_runs) pero sin crear ningún model_version — "no
promueve" es un resultado válido, no un error.
"""

import re

import lightgbm as lgb
import numpy as np
import pandas as pd

FEATURES_NUMERICAS = [
    "n_universo",
    "tiene_macro",
    "n_series_macro",
    "comparacion_requerida",
    "n_parametros",
    "walkforward_bloques_n",
    "costo_transaccion_pct",
    "slippage_pct",
    "n_trades",
    "vol_anualizada",
    # Agregadas 2026-12-30: el análisis de research-notes/2026-12-29.md
    # encontró que la complejidad de modelo correlaciona con peores
    # resultados, y que las estrategias por-trade tienen su propio modo
    # de falla en DEVELOP -- pero el modelo no tenía cómo aprender
    # ninguno de los dos patrones sin estas dos columnas.
    "usa_ml_complejo",
    "es_trade_level",
]

MINIMO_FILAS = 15
MINIMO_POR_CLASE = 4


def _construir_matriz(filas: list[dict]) -> pd.DataFrame:
    df = pd.DataFrame([f["features"] for f in filas])
    for col in FEATURES_NUMERICAS:
        if col not in df.columns:
            df[col] = np.nan
        df[col] = pd.to_numeric(df[col], errors="coerce")
        df[col] = df[col].fillna(df[col].median() if df[col].notna().any() else 0.0)
    # 'frecuencia' y 'dominio_activo' son las features categóricas --
    # one-hot, nunca un ordinal arbitrario (no hay un orden natural entre
    # "diaria" y "mensual", ni entre "fx" y "cripto"). Ya llegan
    # normalizadas/derivadas desde learning.js (heuristicasFeatures.js),
    # así que no deberían traer texto libre -- pero igual se sanean los
    # nombres de columna resultantes, porque LightGBM rechaza caracteres
    # "especiales de JSON" (coma, corchetes, comillas...) en ellos.
    categoricas = []
    for columna, valor_default in (("frecuencia", "desconocida"), ("dominio_activo", "desconocido")):
        serie = df.get(columna, pd.Series([valor_default] * len(df)))
        dummies = pd.get_dummies(serie.fillna(valor_default), prefix=columna)
        dummies.columns = [re.sub(r"[^A-Za-z0-9_]", "_", str(c)) for c in dummies.columns]
        categoricas.append(dummies)
    matriz = pd.concat([df[FEATURES_NUMERICAS]] + categoricas, axis=1)
    matriz.columns = [re.sub(r"[^A-Za-z0-9_]", "_", str(c)) for c in matriz.columns]
    # Dos categorías crudas distintas pueden sanear al mismo nombre
    # (ej. "mensual" y "mensual!" ambas -> "mensual_") -- fusionarlas en
    # vez de dejar columnas duplicadas, que rompen a LightGBM distinto.
    if matriz.columns.duplicated().any():
        matriz = matriz.T.groupby(level=0).max().T
    return matriz


def ejecutar(payload: dict) -> dict:
    filas = payload.get("filas") or []
    n = len(filas)
    if n < MINIMO_FILAS:
        return {"error": f"training.py recibió {n} filas, menos del mínimo informativo ({MINIMO_FILAS}) -- no debería haber llegado aquí sin pasar el gate de learning.js."}

    etiquetas = pd.Series([int(f["label"]) for f in filas])
    if (etiquetas == 1).sum() < MINIMO_POR_CLASE or (etiquetas == 0).sum() < MINIMO_POR_CLASE:
        return {"error": f"Clases demasiado desbalanceadas para ajustar algo confiable: {int((etiquetas==1).sum())} positivas / {int((etiquetas==0).sum())} negativas (mínimo {MINIMO_POR_CLASE} de cada una)."}

    X = _construir_matriz(filas)

    # Split temporal, no aleatorio: las filas llegan ordenadas por
    # created_at ASC (ver learning.js) -- el 70% más viejo entrena, el
    # 30% más nuevo valida. Nunca al revés: eso sería validar en el
    # pasado con datos "del futuro".
    corte = max(MINIMO_POR_CLASE * 2, int(n * 0.7))
    corte = min(corte, n - max(2, MINIMO_POR_CLASE))  # deja algo real para validar
    X_train, X_val = X.iloc[:corte], X.iloc[corte:]
    y_train, y_val = etiquetas.iloc[:corte], etiquetas.iloc[corte:]

    if y_val.nunique() < 2 or y_train.nunique() < 2:
        return {"error": f"El split temporal (70% train / 30% val, {corte}/{n}) dejó una de las dos partes con una sola clase -- no hay forma honesta de medir generalización así. Hace falta más evidencia repartida en el tiempo, no solo más filas."}

    hiperparametros = {
        "n_estimators": 15,
        "max_depth": 2,
        "num_leaves": 4,
        "min_child_samples": max(2, MINIMO_POR_CLASE - 1),
        "learning_rate": 0.1,
        "reg_alpha": 1.0,
        "reg_lambda": 1.0,
        "verbosity": -1,
    }
    modelo = lgb.LGBMClassifier(**hiperparametros)
    modelo.fit(X_train, y_train)

    pred_val = modelo.predict(X_val)
    acc_val = float((pred_val == y_val.to_numpy()).mean())

    clase_mayoritaria_train = int(y_train.mode().iloc[0])
    baseline_pred = np.full(len(y_val), clase_mayoritaria_train)
    acc_baseline = float((baseline_pred == y_val.to_numpy()).mean())

    try:
        proba_val = modelo.predict_proba(X_val)[:, 1]
        # AUC manual (Mann-Whitney), para no depender de sklearn.metrics aquí.
        pos = proba_val[y_val.to_numpy() == 1]
        neg = proba_val[y_val.to_numpy() == 0]
        auc = float(np.mean([[1.0 if p > n_ else (0.5 if p == n_ else 0.0) for n_ in neg] for p in pos])) if len(pos) and len(neg) else None
    except Exception:
        auc = None

    importancias = dict(zip(X.columns.tolist(), [int(v) for v in modelo.feature_importances_]))

    supera_baseline = acc_val > acc_baseline

    # Guardado SOLO si supera baseline (nunca se persiste un modelo que no
    # llegó a CANDIDATO -- no hay nada que predecir con él). model_to_string()
    # es el dump nativo de texto de LightGBM (no pickle/joblib): portable,
    # legible, y lib/aqr/engine/predecirModelo.js lo reinterpreta en JS puro
    # para no depender de un runtime Python en el momento de predecir (ver
    # 2026-12-30, cierre del gap "se entrena un modelo real y nadie lo usa").
    modelo_texto = modelo.booster_.model_to_string() if supera_baseline else None
    columnas_modelo = X.columns.tolist() if supera_baseline else None

    return {
        "arquitectura": "lightgbm",
        "hiperparametros": hiperparametros,
        "supera_baseline": supera_baseline,
        "modelo_texto": modelo_texto,
        "columnas_modelo": columnas_modelo,
        "metricas_val": {
            "n_train": int(len(y_train)),
            "n_val": int(len(y_val)),
            "positivos_train": int(y_train.sum()),
            "positivos_val": int(y_val.sum()),
            "accuracy_val": round(acc_val, 4),
            "accuracy_baseline_val": round(acc_baseline, 4),
            "auc_val": round(auc, 4) if auc is not None else None,
            "feature_importances": importancias,
        },
        "nota": (
            f"Ajustado sobre {n} filas ({len(y_train)} train / {len(y_val)} val, split temporal). "
            "Con este tamaño de muestra, cualquier mejora sobre el baseline es evidencia débil, no una "
            "garantía de generalización -- se reporta tal cual, sin inflar la confianza." +
            (" El modelo SÍ superó al baseline trivial, así que se registra como CANDIDATO (nunca ACTIVO sin aprobación humana)."
             if supera_baseline else
             " El modelo NO superó al baseline trivial -- no se crea ningún model_version.")
        ),
        "costoUsd": 0,
    }
