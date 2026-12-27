# DEVELOP y VALIDATE — backtest específico por hipótesis

Antes de esto, `EXPERIMENT` corría siempre la misma plantilla (momentum simple)
sin importar de qué tratara la hipótesis, y nada clasificaba el resultado
(ninguna hipótesis pasaba de `DESIGNED`). Esto cierra ambos huecos.

## El flujo completo

```
HYPOTHESIZE → DESIGN → DEVELOP → EXPERIMENT → VALIDATE → DECIDE
```

- **DESIGN** (sin cambios de fondo, solo un campo más): además del texto
  libre `criterios_estadisticos`, ahora fija umbrales NUMÉRICOS exactos
  antes de ver ningún resultado: `dsr_umbral`, `placebo_p_valor_umbral`,
  `direccion_esperada`, `walkforward_bloques`. VALIDATE los usa tal cual —
  nadie los toca después de correr el backtest.

- **DEVELOP** (`lib/aqr/engine/develop.js`, nuevo): un LLM (vía la misma
  LLM Provider Interface — Claude o DeepSeek) escribe el CUERPO de una
  función Python pura, `senal(precios, volumen, parametros)`, que
  implementa la lógica exacta de la hipótesis. Nada más: sin imports, sin
  IO, sin red. Solo corre si el proveedor de cómputo es real (nunca gasta
  presupuesto de LLM generando código para un job que el mock no va a
  ejecutar).

- **EXPERIMENT** manda ese código, dentro del `config` ya congelado, al
  proveedor de cómputo (Modal). `compute/modal/backtest.py` valida el
  código con un AST de Python (rechaza cualquier import, cualquier
  identificador fuera de una lista blanca, cualquier atributo `__dunder__`)
  y lo `exec()`-uta en un namespace restringido (`__builtins__` reducido a
  un subconjunto seguro) — esa validación es la barrera real, porque corre
  en el mismo proceso que ejecutaría el código; el filtro de texto que ya
  hizo DEVELOP del lado de Node es solo defensa en profundidad.

  Con el código de señal ya corriendo sobre datos reales de Yahoo Finance,
  el mismo archivo calcula (determinista, nunca generado por el LLM):
  - **Walk-forward**: Sharpe por bloques contiguos — ¿el efecto es
    consistente o lo explica un solo sub-periodo?
  - **Placebo**: corrimiento circular en el tiempo de toda la matriz de
    pesos (preserva exactamente la misma cartera/turnover, solo cambia la
    fecha) — si el Sharpe real no supera a la mayoría de esos
    corrimientos, no se distingue de la misma estructura de costos
    aplicada al azar.
  - **Deflated Sharpe Ratio** (Bailey & López de Prado, 2014), corregido
    por `n_pruebas_dsr` = cuántas hipótesis ya llegaron a `EXPERIMENTAL`
    o más en todo el laboratorio (`contarPruebasParaDsr()`) — así la
    corrección por pruebas múltiples crece con el historial real del
    sistema, nunca se queda fija en 1.

- **VALIDATE** (`lib/aqr/engine/validate.js`, nuevo): a propósito **no
  usa un LLM**. Es una comparación aritmética de los números de arriba
  contra los umbrales que DESIGN fijó — mismo input, mismo veredicto,
  siempre. Clasifica la hipótesis en `VALIDATED`, `REJECTED`, `MIXED` o
  `INCONCLUSIVE` y llama a `actualizarEstadoHipotesis`. Nunca corre sobre
  resultados simulados (mock).

## Por qué el LLM solo escribe la señal, no el backtest completo

Ejecutar código que escribió un LLM es, por definición, un riesgo nuevo.
Se redujo a propósito a la superficie más chica posible:

- El LLM **nunca** ve ni toca: descarga de datos, walk-forward, placebo,
  DSR, ni el veredicto final — todo eso es código escrito a mano, el mismo
  para cualquier hipótesis.
- Lo único que el LLM controla es una función pura que recibe DataFrames
  y un dict, y debe devolver un DataFrame — no hay forma de que, dentro de
  ese contrato, haga una llamada de red, lea o escriba un archivo, o
  importe nada, porque el sandbox se lo impide a nivel de AST antes de
  siquiera compilarlo.
- El código generado se guarda completo en `aqr.experiments.codigo_senal`
  — queda visible en Experiment Lab (`/pulso-mercado/aqr/experimentos`)
  para auditoría, nunca se ejecuta "a ciegas".

**Riesgo residual aceptado, explícitamente:** el sandbox no restringe la
red a nivel de sistema operativo (eso requeriría controles de egress en el
contenedor de Modal, no solo en el intérprete de Python) — se decidió no
construir eso ahora porque (a) el AST ya bloquea cualquier forma de hacer
una petición de red desde el código generado (no hay manera de llamar a
`requests`, `urllib`, `socket` ni nada equivalente sin pasar por un
`import` o un identificador de la lista prohibida), y (b) este sistema
corre bajo un solo operador (el dueño del sitio, disparando ciclos
manualmente), no recibe código de terceros ni tráfico público. Si AQR
algún día acepta hipótesis o disparadores de alguien más, esto hay que
revisarlo.

## Qué pasa si DEVELOP falla

Si el LLM no produce código válido (JSON inválido, el sandbox lo rechaza,
etc.), EXPERIMENT no corre la plantilla vieja a escondidas ni manda nada a
Modal: se marca el experimento como `ERROR` y la hipótesis como
`INCONCLUSIVE`, con el error exacto guardado en
`aqr.experiments.desarrollo_error`. Nunca se sustituye un resultado real
por una aproximación.
