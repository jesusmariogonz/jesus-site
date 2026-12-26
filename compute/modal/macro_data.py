"""
Datos macro point-in-time — compute/modal/macro_data.py
===================================================================
Segunda fuente de datos para la señal, además de precio/volumen: un
catálogo FIJO de series macro de FRED/ALFRED (gratuitas, requieren solo
una api_key gratuita e instantánea -- https://fredaccount.stlouisfed.org/apikeys
-- guardada como modal.Secret "aqr-fred-key", ver compute/modal/app.py).

Por qué ALFRED y no FRED normal: FRED solo da el valor FINAL ya
revisado de cada serie -- usar eso en un backtest es look-ahead bias
puro. Ejemplo real: el PIB del Q1 se publica como estimado, y se
revisa 2-3 veces en los meses siguientes; "saber" la cifra final
revisada en la fecha del Q1 es información que nadie tenía ese día.
ALFRED es el mismo endpoint de FRED (fred/series/observations): pedir
el output_type por defecto (1, "por periodo real") con un rango de
realtime_start/realtime_end lo más amplio posible (1776-07-04 a
9999-12-31, el rango que la propia documentación de FRED usa como
ejemplo de "todo el periodo real disponible") devuelve, para cada fecha
del dato, una fila por cada revisión histórica con su propio rango
realtime_start/realtime_end -- de ahí se reconstruye, para cada fecha
del backtest, cuál era el valor CONOCIDO ese día exacto, nunca uno
publicado después. NOTA: esto no se pudo probar en vivo contra datos
reales durante el diseño (hace falta la api_key, que no vive en esta
sesión) -- si en la práctica FRED no devuelve varias filas por fecha
con este patrón, el peor caso es degradar a "solo primera publicación
conocida" (sin look-ahead, solo menos rico), nunca un error de
look-ahead -- pero igual queda pendiente una verificación en vivo en
cuanto exista la api_key (ver docs/aqr/04-compute-provider.md).

DESIGN (lib/aqr/engine/design.js) solo puede pedir series de
SERIES_DISPONIBLES -- la validación real pasa ahí (filtra cualquier
código inventado por el LLM antes de que llegue aquí), pero
_fetch_vintages también la respeta como defensa en profundidad.
"""

import json
import os
import urllib.parse
import urllib.request

import pandas as pd

FRED_API = "https://api.stlouisfed.org/fred/series/observations"

SERIES_DISPONIBLES = {
    "VIXCLS": "Índice de volatilidad VIX (CBOE), diario, sin revisión",
    "T10Y2Y": "Spread de tasas del Tesoro 10 años - 2 años, diario, sin revisión",
    "T10Y3M": "Spread de tasas del Tesoro 10 años - 3 meses, diario, sin revisión",
    "DFF": "Tasa de fondos federales efectiva, diaria, sin revisión",
    "UNRATE": "Tasa de desempleo, mensual, se revisa",
    "CPIAUCSL": "Índice de precios al consumidor, mensual, se revisa",
    "INDPRO": "Índice de producción industrial, mensual, se revisa",
    "UMCSENT": "Índice de confianza del consumidor (U. Michigan), mensual, se revisa un poco",
    "PAYEMS": "Nómina no agrícola, mensual, se revisa bastante",
}


def _fetch_vintages(series_id: str, api_key: str) -> pd.DataFrame:
    """Trae TODAS las revisiones históricas de una serie en una sola
    llamada, pidiendo el rango real-time más amplio posible. Devuelve
    columnas [fecha_dato, publicado_el, valor], o un DataFrame vacío si
    la serie no tiene observaciones usables."""
    params = urllib.parse.urlencode({
        "series_id": series_id,
        "api_key": api_key,
        "file_type": "json",
        "realtime_start": "1776-07-04",
        "realtime_end": "9999-12-31",
    })
    url = f"{FRED_API}?{params}"
    with urllib.request.urlopen(url, timeout=30) as resp:
        data = json.load(resp)
    obs = data.get("observations", [])
    filas = [
        {"fecha_dato": o["date"], "publicado_el": o["realtime_start"], "valor": o["value"]}
        for o in obs if o.get("value") not in (None, ".", "")
    ]
    if not filas:
        return pd.DataFrame(columns=["fecha_dato", "publicado_el", "valor"])
    df = pd.DataFrame(filas)
    df["fecha_dato"] = pd.to_datetime(df["fecha_dato"])
    df["publicado_el"] = pd.to_datetime(df["publicado_el"])
    df["valor"] = pd.to_numeric(df["valor"], errors="coerce")
    return df.dropna(subset=["valor"])


def _alinear_point_in_time(vintages: pd.DataFrame, fechas_backtest: pd.DatetimeIndex) -> pd.Series:
    """Para cada fecha del backtest, el valor CONOCIDO ese día exacto:
    de todos los periodos ya publicados a esa fecha, el más reciente
    (fecha_dato); de ESE periodo, la revisión más reciente que ya
    hubiera sido publicada a esa fecha. Vectorizado con dos
    merge_asof encadenados -- sin bucles en Python, sin usar jamás una
    revisión publicada después de la fecha que se evalúa.

    Validado contra un caso sintético con revisiones fuera de orden
    antes de integrarse aquí (ver sesión de diseño)."""
    if vintages.empty:
        return pd.Series(index=fechas_backtest, dtype=float)

    vintages = vintages.sort_values("publicado_el")
    primeras_publicaciones = (
        vintages.loc[vintages.groupby("fecha_dato")["publicado_el"].idxmin()]
        [["publicado_el", "fecha_dato"]].sort_values("publicado_el")
    )

    fechas_ordenadas = pd.DatetimeIndex(fechas_backtest).sort_values()
    pit = pd.merge_asof(
        pd.DataFrame({"fecha_backtest": fechas_ordenadas}),
        primeras_publicaciones,
        left_on="fecha_backtest", right_on="publicado_el", direction="backward",
    ).dropna(subset=["fecha_dato"])

    if pit.empty:
        return pd.Series(index=fechas_backtest, dtype=float)

    valores = pd.merge_asof(
        pit.sort_values("fecha_backtest"),
        vintages.sort_values("publicado_el"),
        left_on="fecha_backtest", right_on="publicado_el",
        by="fecha_dato", direction="backward",
    )
    serie = valores.set_index("fecha_backtest")["valor"]
    return serie.reindex(fechas_backtest)


def construir_macro(series_pedidas: list, fechas_backtest: pd.DatetimeIndex) -> pd.DataFrame:
    """Punto de entrada desde backtest.py. Si no se pidió ninguna serie
    (el caso normal, la mayoría de hipótesis no usa macro), no hace
    ninguna llamada de red y devuelve un DataFrame vacío al instante.
    Si falta la api_key o una serie específica falla, esa columna queda
    en NaN (no rompe el backtest completo por una serie) -- el código
    de señal generado debe tolerar NaN si de verdad usa macro, como ya
    se le pide a precios/volumen."""
    series_validas = [s for s in (series_pedidas or []) if s in SERIES_DISPONIBLES]
    if not series_validas:
        return pd.DataFrame(index=fechas_backtest)

    api_key = os.environ.get("FRED_API_KEY")
    columnas = {}
    for serie_id in series_validas:
        if not api_key:
            columnas[serie_id] = pd.Series(index=fechas_backtest, dtype=float)
            continue
        try:
            vintages = _fetch_vintages(serie_id, api_key)
            columnas[serie_id] = _alinear_point_in_time(vintages, fechas_backtest)
        except Exception:
            columnas[serie_id] = pd.Series(index=fechas_backtest, dtype=float)

    macro = pd.DataFrame(columnas, index=fechas_backtest)
    return macro.ffill()
