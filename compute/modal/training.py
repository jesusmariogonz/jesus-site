"""
Entrenamiento de modelos (stub real) — compute/modal/training.py
===================================================================
Punto de entrada que llamará `run_training` en app.py una vez que
lib/aqr/engine/learning.js decida que hay evidencia real suficiente
(MINIMO_EXPERIMENTOS_REALES). Hoy ese mínimo nunca se alcanza sin
Modal desplegado, así que esta función es, a propósito, la mitad que
falta de un pipeline que ya existe del lado de Next.js
(construirDatasetEntrenamiento) — no hay nada que fingir entrenando
sobre cero datos reales.

Cuando sí haya datos: recibe `payload.nFilas` (y, en una iteración
siguiente, las filas mismas o una referencia a su ubicación en blob
storage), entrena un LightGBM/XGBoost sobre features derivadas de
`experiments.config` + `backtest_results.metricas`, valida out-of-
-sample, y solo si mejora a la versión activa devuelve un candidato —
la promoción a ACTIVO sigue necesitando aprobación humana (ver
blueprint, plan de seguridad: ningún modelo se promueve solo).
"""


def ejecutar(payload: dict) -> dict:
    n_filas = payload.get("nFilas", 0)
    return {
        "metricas": None,
        "nota": (
            f"Entrenamiento no ejecutado: recibido nFilas={n_filas}, pero este stub todavía no implementa "
            "el entrenamiento real (requiere las filas del dataset, no solo el conteo, y un esquema de "
            "features congelado). Implementar antes de usar en producción."
        ),
        "costoUsd": 0,
    }
