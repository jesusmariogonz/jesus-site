"""
Backtest de referencia (template v1) — compute/modal/backtest.py
===================================================================
EXPERIMENT corre esto dentro del contenedor de Modal, nunca en Vercel.
Implementa UNA sola familia de estrategia (momentum temporal simple,
equal-weight, rebalanceo periódico) sobre el universo/periodo que fijó
DESIGN — suficiente para demostrar que la tubería completa (config real
-> datos reales -> métricas reales) funciona de punta a punta, no para
cubrir cualquier hipótesis. Ampliar el repertorio de estrategias (o
generar código por hipótesis, "DEVELOP" real) es un incremento futuro,
no parte de este scaffold.

No declara ninguna hipótesis "validada": eso requiere aplicar los
`criterios_estadisticos` que fijó DESIGN (walk-forward, Deflated Sharpe
Ratio, placebo) — aquí solo se corre UNA pasada y se marca el veredicto
como EXPERIMENTAL a propósito.
"""

import numpy as np
import pandas as pd
import yfinance as yf


def ejecutar(payload: dict) -> dict:
    universo = payload.get("universo") or []
    inicio = payload.get("periodo_inicio")
    fin = payload.get("periodo_fin")
    parametros = payload.get("parametros") or {}
    ventana = int(parametros.get("ventana_momentum", 20))
    costo_pct = float(payload.get("costo_transaccion_pct", 0.1)) / 100
    slippage_pct = float(payload.get("slippage_pct", 0.05)) / 100

    if not universo or not inicio or not fin:
        return {
            "metricas": None,
            "nota": "Config incompleta (falta universo/periodo) — no se corrió ningún backtest.",
            "costoUsd": 0,
        }

    precios = yf.download(universo, start=inicio, end=fin, progress=False)["Close"]
    if isinstance(precios, pd.Series):
        precios = precios.to_frame()
    precios = precios.dropna(how="all")
    if precios.empty or len(precios) < ventana + 2:
        return {
            "metricas": None,
            "nota": f"No hay suficientes datos reales de mercado para {universo} en [{inicio}, {fin}].",
            "costoUsd": 0,
        }

    retornos_diarios = precios.pct_change()
    momentum = precios.pct_change(ventana).shift(1)  # señal conocida al cierre del día anterior
    señal = (momentum > 0).astype(float)
    n_activos_dia = señal.sum(axis=1).replace(0, np.nan)
    pesos = señal.div(n_activos_dia, axis=0).fillna(0)

    retorno_bruto = (pesos.shift(1).fillna(0) * retornos_diarios).sum(axis=1)
    cambio_posicion = pesos.diff().abs().sum(axis=1).fillna(0)
    costo_total = cambio_posicion * (costo_pct + slippage_pct)
    retorno_neto = (retorno_bruto - costo_total).dropna()

    if retorno_neto.empty or retorno_neto.std() == 0:
        return {"metricas": None, "nota": "La serie de retornos resultó vacía o sin varianza.", "costoUsd": 0}

    dias_por_anio = 252
    cagr = (1 + retorno_neto).prod() ** (dias_por_anio / len(retorno_neto)) - 1
    vol_anualizada = retorno_neto.std() * np.sqrt(dias_por_anio)
    sharpe = (retorno_neto.mean() * dias_por_anio) / vol_anualizada if vol_anualizada > 0 else 0
    curva = (1 + retorno_neto).cumprod()
    max_drawdown = ((curva / curva.cummax()) - 1).min()

    return {
        "metricas": {
            "cagr": round(float(cagr), 4),
            "vol_anualizada": round(float(vol_anualizada), 4),
            "sharpe_sin_ajustar": round(float(sharpe), 4),
            "max_drawdown": round(float(max_drawdown), 4),
            "n_dias": int(len(retorno_neto)),
        },
        "nota": (
            "EXPERIMENTAL — una sola pasada (momentum temporal simple, equal-weight), datos reales de "
            "Yahoo Finance. El Sharpe NO está corregido por múltiples pruebas (Deflated Sharpe Ratio) ni "
            "pasó walk-forward/placebo: no es una validación, es el insumo crudo que VALIDATE debe procesar "
            "con los criterios_estadisticos que fijó DESIGN antes de declarar nada."
        ),
        "costoUsd": 0,  # Modal cobra por tiempo de CPU/memoria; se calcula en la capa de facturación de Modal, no aquí.
    }
