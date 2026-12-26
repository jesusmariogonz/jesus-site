# DeepSeek como proveedor de razonamiento (LLM Provider Interface)

HYPOTHESIZE, DESIGN y DECIDE corren en el tier `opus` de Claude
($4/$20 por millón de tokens) — el más caro del catálogo, porque son
las tres etapas que requieren juicio de varios pasos. DeepSeek ofrece
calidad comparable a una fracción del costo: su modelo tope
(`deepseek-v4-pro`) cuesta $0.66/$1.98 por millón de tokens (fuera de
hora pico), ~6-10x más barato.

DISCOVER se queda siempre en Claude a propósito: su respaldo cuando
arXiv da 429 depende de la herramienta de búsqueda web nativa de
Anthropic (`web_search_20250305`), sin equivalente aquí.

## Arquitectura

Mismo patrón que la Compute Provider Interface (`lib/aqr/compute/`):

- `lib/aqr/llm/index.js` — selector (`getLlmProvider()`), lee
  `AQR_LLM_PROVIDER` (`anthropic` por defecto, `deepseek` para activar).
  Si se pide `deepseek` pero falta `DEEPSEEK_API_KEY`, cae a `anthropic`
  sin fallar — nunca se detiene un ciclo por falta de proveedor.
- `lib/aqr/llm/anthropic.js` / `lib/aqr/llm/deepseek.js` — envoltorios
  con el mismo contrato (`llamar({...}) → {ok, text, costoUsd, stopReason}`).
- `lib/llm/deepseek.js` — cliente real contra
  `https://api.deepseek.com/chat/completions`, con el mismo registro de
  llamadas (`llm_llamadas`) que ya usa Claude.
- `hypothesize.js`, `design.js` y `decide.js` llaman solo a
  `getLlmProvider().llamar(...)` — nunca importan un proveedor
  directamente.

## Por qué no se truncan las respuestas

DeepSeek tiene su propio modo de razonamiento extendido ("thinking"),
igual que Claude 5.x. Antes de integrarlo se probó en vivo contra los
prompts reales de producción (incluido el de DESIGN, el más largo) con
`reasoning_effort: "low"` y `response_format: {"type": "json_object"}`
— confirmado `finish_reason: "stop"` sin cortes, con JSON limpio y sin
necesidad de extraer `{...}` de texto libre (aunque el código de
extracción se dejó igual por compatibilidad con ambos proveedores).

## Activación

1. Crear una cuenta en [platform.deepseek.com](https://platform.deepseek.com)
   y generar una API key.
2. En Vercel: `DEEPSEEK_API_KEY` = esa key.
3. Para activar DeepSeek en vez de Claude: `AQR_LLM_PROVIDER` = `deepseek`.
   Sin este paso, el sistema sigue usando Claude aunque la key exista.
4. Verificar en `/pulso-mercado/aqr/control`, tabla "Proveedor de
   razonamiento" — debe mostrar `deepseek` como DISPONIBLE.

## Costo y seguimiento

El costo real de cada llamada se calcula con la tabla de precios de
DeepSeek (distingue hora pico/no pico, cache hit/miss) y se suma al
mismo contador de presupuesto mensual que ya usa Claude
(`consumo_mes_usd` en el Centro de Control) — no hay doble
contabilidad ni un presupuesto aparte por proveedor.
