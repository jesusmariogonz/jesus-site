"""
Mediciones adicionales del backtest -- compute/modal/extras.py
===================================================================
Todo aquí es INFORMATIVO y en paralelo: nada de esto lo lee VALIDATE, el
Policy Engine ni DECIDE. Ninguna función modifica las métricas que ya
existían.

- Referencia "comprar y mantener" sobre el mismo universo y ventana.
- Descripción del régimen de mercado de la ventana evaluada.
- Huella de los datos y del código, para saber si dos corridas son
  comparables.
- Series diarias comprimidas (retornos y posiciones), que no se pueden
  reconstruir después: Yahoo ajusta su historia con el tiempo.
"""

import base64
import gzip
import hashlib
import json
import math

import numpy as np
import pandas as pd

VERSION_BACKTEST = "2.0"
# Tope por serie comprimida: una señal que cambia a diario sobre 100
# activos puede pesar varios MB; se omiten las posiciones antes que
# arriesgar la escritura del resultado completo.
MAX_BYTES_COMPRIMIDOS = 3_000_000


def _resumen(retornos: pd.Series, periodos_por_anio: float) -> dict:
    vol = retornos.std() * math.sqrt(periodos_por_anio)
    curva = (1 + retornos).cumprod()
    return {
        "sharpe": round(float(retornos.mean() * periodos_por_anio / vol), 4) if vol > 0 else 0.0,
        "cagr": round(float(curva.iloc[-1] ** (periodos_por_anio / len(retornos)) - 1), 4),
        "vol_anualizada": round(float(vol), 4),
        "max_drawdown": round(float((curva / curva.cummax() - 1).min()), 4),
    }


def retornos_comprar_y_mantener(precios: pd.DataFrame, costo: float) -> tuple[pd.Series, int]:
    """Mismo monto en cada activo el primer día y no se vuelve a tocar (los
    pesos derivan con el precio). Los activos que todavía no cotizaban al
    inicio de la ventana se excluyen -- incluirlos sería comprar algo que
    no existía. Devuelve (retornos diarios, número de activos usados)."""
    disponibles = precios.columns[precios.iloc[0].notna() & (precios.iloc[0] > 0)]
    if len(disponibles) == 0:
        return pd.Series(dtype=float), 0
    p = precios[disponibles].ffill()
    valor = (p / p.iloc[0]).mean(axis=1)
    retornos = valor.pct_change().fillna(0.0)
    retornos.iloc[0] = -costo
    return retornos, len(disponibles)


def comparar_con_referencia(estrategia: pd.Series, precios: pd.DataFrame, costo: float,
                            periodos_por_anio: float) -> dict | None:
    referencia, n = retornos_comprar_y_mantener(precios, costo)
    if n == 0:
        return None
    referencia = referencia.reindex(estrategia.index).fillna(0.0)
    diferencia = estrategia - referencia
    var_ref = float(referencia.var())
    beta = float(estrategia.cov(referencia) / var_ref) if var_ref > 0 else 0.0
    desv_dif = float(diferencia.std())
    mia = _resumen(estrategia, periodos_por_anio)
    ref = _resumen(referencia, periodos_por_anio)
    return {
        **ref,
        "n_activos": int(n),
        "beta": round(beta, 4),
        "alfa_anualizada": round(float((estrategia.mean() - beta * referencia.mean()) * periodos_por_anio), 4),
        "exceso_sharpe": round(mia["sharpe"] - ref["sharpe"], 4),
        "ratio_informacion": round(float(diferencia.mean() / desv_dif * math.sqrt(periodos_por_anio)), 4) if desv_dif > 0 else 0.0,
    }


def describir_regimen(precios: pd.DataFrame, periodos_por_anio: float) -> dict | None:
    """Cómo fue el mercado (el propio universo, equiponderado) durante la
    ventana evaluada. Describe el periodo; no es una señal."""
    referencia, n = retornos_comprar_y_mantener(precios, 0.0)
    if n == 0 or len(referencia) < 60:
        return None
    curva = (1 + referencia).cumprod()
    media = curva.rolling(200, min_periods=200).mean()
    validos = media.notna()
    return {
        "desde": str(referencia.index[0].date()),
        "hasta": str(referencia.index[-1].date()),
        **{f"mercado_{k}": v for k, v in _resumen(referencia, periodos_por_anio).items()},
        "fraccion_sobre_media_200": round(float((curva[validos] > media[validos]).mean()), 4) if validos.any() else None,
    }


def huella_datos(precios: pd.DataFrame) -> str:
    base = precios.sort_index(axis=1).round(6)
    h = hashlib.sha256()
    h.update(",".join(map(str, base.columns)).encode())
    h.update(",".join(map(str, base.index)).encode())
    h.update(np.ascontiguousarray(base.to_numpy(dtype="float64")).tobytes())
    return h.hexdigest()


def huella_codigo(*fuentes: str | None) -> str:
    return hashlib.sha256("\x00".join(f or "" for f in fuentes).encode()).hexdigest()


def _comprimir(obj) -> str:
    return base64.b64encode(gzip.compress(json.dumps(obj, separators=(",", ":")).encode(), 6)).decode()


def empaquetar_series(retorno_neto: pd.Series, precios: pd.DataFrame, pesos: pd.DataFrame,
                      costo: float) -> dict:
    """Retornos de la estrategia y de la referencia, y posiciones guardadas
    solo en las fechas donde cambian (la primera fila siempre)."""
    referencia, _ = retornos_comprar_y_mantener(precios, costo)
    referencia = referencia.reindex(retorno_neto.index).fillna(0.0)
    formato = "%Y-%m-%dT%H:%M" if retorno_neto.index.normalize().duplicated().any() else "%Y-%m-%d"
    retornos = _comprimir({
        "fechas": list(retorno_neto.index.strftime(formato)),
        "estrategia": [round(float(v), 8) for v in retorno_neto],
        "referencia": [round(float(v), 8) for v in referencia],
    })
    redondeados = pesos.round(4)
    cambia = redondeados.ne(redondeados.shift(1)).any(axis=1)
    filas = redondeados[cambia]
    posiciones = _comprimir({
        "activos": [str(c) for c in filas.columns],
        "fechas": list(filas.index.strftime(formato)),
        "pesos": filas.to_numpy().tolist(),
    })
    return {
        "formato": "gzip+base64+json",
        "retornos": retornos if len(retornos) <= MAX_BYTES_COMPRIMIDOS else None,
        "posiciones": posiciones if len(posiciones) <= MAX_BYTES_COMPRIMIDOS else None,
        "posiciones_omitidas_por_tamano": len(posiciones) > MAX_BYTES_COMPRIMIDOS,
    }
