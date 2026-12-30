# AQR — Memoria estadística y entrenamiento en sombra

Nada de esto participa en VALIDATE, el Policy Engine ni DECIDE.

## Mediciones en paralelo (`compute/modal/extras.py`)
- `dsr_v2`: DSR con el Sharpe por periodo. `dsr` (el que usa VALIDATE) se le
  pasa anualizado mientras `n` cuenta días, por eso satura en 0 o 1. Las dos
  cifras se guardan; cambiar la que decide requiere una nueva POLICY_VERSION.
- `referencia` (comprar y mantener), `regimen`, huellas de datos y código.
- Series diarias en `aqr.backtest_series`. Las corridas anteriores no las tienen.

## Memoria (`lib/aqr/engine/memoria.js`)
Calculada al leer. `GET /api/aqr/control?memoriaEstadistica=1` y Model
Intelligence. En corridas viejas el DSR corregido es aproximado. La familia y
el tipo de falla son heurísticas de texto.

`aqr.intentos` guarda, por intento, lo conocido antes del backtest, las huellas
de la variante y el tipo de falla.

## Validación y promoción (`compute/modal/validacion.py`)
Una fila por hipótesis; walk-forward por fecha con purga y embargo; línea base
= tasa de éxito pasada; prueba de permutación; las hipótesis probadas desde
2027-01-01 quedan intocadas. Mínimos: 60 filas, 20 positivas y 20 negativas.
Con mejora ≥5% en Brier y p ≤0.05 el modelo se registra en SOMBRA, nunca ACTIVO.

## Límites
- La purga es por hipótesis y días de registro; no elimina que distintas
  hipótesis compartan años de mercado y activos.
- El periodo intocable solo sirve si nadie lo usa para ajustar nada. Cambiar la
  fecha de corte lo invalida.
- Las confirmaciones fuera de muestra (`aqr.oos_confirmations`) no entran aún.
