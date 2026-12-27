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
realtime_start/realtime_end amplio devuelve, para cada fecha del dato,
una fila por cada revisión histórica con su propio rango realtime_start/
realtime_end -- de ahí se reconstruye, para cada fecha del backtest,
cuál era el valor CONOCIDO ese día exacto, nunca uno publicado después.

VERIFICADO EN VIVO (26-dic-2026, con api_key real): para UNRATE, el
rango 1776-07-04..9999-12-31 sí devuelve múltiples filas por fecha —
ej. desempleo de nov-2025 publicado el 16-dic-2025 en 4.6, revisado el
9-ene-2026 a 4.5 — y _alinear_point_in_time() reconstruye correctamente
cuál de las dos estaba vigente en cada fecha del backtest, sin usar
jamás la revisión futura. Igual para CPIAUCSL, INDPRO, UMCSENT, PAYEMS.

PERO: para series DIARIAS sin revisión real (VIXCLS, T10Y2Y, T10Y3M,
DFF), el mismo rango amplio SÍ FALLA en vivo -- "Bad Request...  There
are 4001 vintage dates in the specified real-time period... exceeds the
maximum... (2000)": al no revisarse nunca, cada día cuenta como su
propia "vintage" distinta, así que décadas de historia diaria superan
el límite que FRED pone por request. Para esas series no hace falta de
todos modos el truco de vintages -- su valor en una fecha nunca cambia
después --, así que se traen con un fetch simple (sin realtime_start/
realtime_end), que no tiene ese límite.

DESIGN (lib/aqr/engine/design.js) solo puede pedir series de
SERIES_DISPONIBLES -- la validación real pasa ahí (filtra cualquier
código inventado por el LLM antes de que llegue aquí), pero las
funciones de abajo también la respetan como defensa en profundidad.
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
    "GDPC1": "PIB real (trimestral, dólares encadenados), se revisa varias veces por trimestre (estimado -> 2da -> 3ra)",
}

# Series diarias de mercado, nunca revisadas -- confirmado en vivo que
# pedirles el rango real-time completo excede el límite de FRED de 2000
# "vintage dates" por request. No necesitan el tratamiento de vintages de
# todos modos (su valor en una fecha es final desde el día que se publica).
SERIES_SIN_REVISION = {"VIXCLS", "T10Y2Y", "T10Y3M", "DFF"}


def _fetch_vintages(series_id: str, api_key: str) -> pd.DataFrame:
    """Para series que SÍ se revisan: trae todas las revisiones
    históricas en una sola llamada, pidiendo el rango real-time más
    amplio posible. Devuelve columnas [fecha_dato, publicado_el, valor],
    o un DataFrame vacío si la serie no tiene observaciones usables."""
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


def _fetch_serie_sin_revision(series_id: str, api_key: str) -> pd.DataFrame:
    """Para series diarias sin revisión real: fetch simple, sin pedir
    vintages (el request fallaría por el límite de FRED, y de todos
    modos no aporta nada -- el valor de una fecha nunca cambia). Se
    trata publicado_el = fecha_dato, igual convención que precios/
    volumen (DEVELOP ya tiene la regla de hacer .shift(1) para no usar
    el cierre del mismo día)."""
    params = urllib.parse.urlencode({
        "series_id": series_id,
        "api_key": api_key,
        "file_type": "json",
    })
    url = f"{FRED_API}?{params}"
    with urllib.request.urlopen(url, timeout=30) as resp:
        data = json.load(resp)
    obs = data.get("observations", [])
    filas = [
        {"fecha_dato": o["date"], "publicado_el": o["date"], "valor": o["value"]}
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

    # merge_asof exige que las columnas de fecha de ambos lados tengan
    # EXACTAMENTE la misma unidad de datetime64 (p.ej. [s] vs [us] ya
    # truena con MergeError) -- fechas_backtest llega con la unidad que
    # le haya dado yfinance/pandas en ese momento, que no siempre
    # coincide con la de pd.to_datetime() sobre el JSON de FRED. Se
    # normalizan ambos lados a [ns] para no depender de eso. Visto en
    # vivo: sin esto, el error queda atrapado por el try/except de
    # construir_macro() y la columna entera sale en NaN sin aviso.
    vintages = vintages.copy()
    vintages["fecha_dato"] = vintages["fecha_dato"].astype("datetime64[ns]")
    vintages["publicado_el"] = vintages["publicado_el"].astype("datetime64[ns]")
    vintages = vintages.sort_values("publicado_el")
    primeras_publicaciones = (
        vintages.loc[vintages.groupby("fecha_dato")["publicado_el"].idxmin()]
        [["publicado_el", "fecha_dato"]].sort_values("publicado_el")
    )

    fechas_ordenadas = pd.DatetimeIndex(fechas_backtest).astype("datetime64[ns]").sort_values()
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
            if serie_id in SERIES_SIN_REVISION:
                vintages = _fetch_serie_sin_revision(serie_id, api_key)
            else:
                vintages = _fetch_vintages(serie_id, api_key)
            columnas[serie_id] = _alinear_point_in_time(vintages, fechas_backtest)
        except Exception:
            columnas[serie_id] = pd.Series(index=fechas_backtest, dtype=float)

    macro = pd.DataFrame(columnas, index=fechas_backtest)
    return macro.ffill()
