# Fragmentación y recuperación en un sistema RAG de bioestadística en español · instrucciones (guardadas, artículo en preparación)

> **Estado:** pendiente (en preparación). Registrado el 2026-12-22. **No hay datos ni resultados todavía.** Tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`). El artículo se redacta **una sección a la vez, con revisión del autor** entre cada una.

---

## Petición original del autor (tal cual)

Agrega un proyecto más. Ayúdame a escribir un artículo científico en español titulado **"Fragmentación y recuperación en un sistema RAG de bioestadística en español"**. Parte de mi proyecto "Tesis RAG" (Python) de jgonzalez.app.

**Pregunta:** ¿cómo afectan el tamaño del fragmento y el tipo de búsqueda a la exactitud?
**Hipótesis:** la búsqueda híbrida con fragmentos medianos dará los mejores resultados.

**Método propuesto:**
- 5 a 10 textos de bioestadística con licencia abierta
- 100 preguntas con respuesta y fragmento de referencia
- Fragmentos de 256, 512 y 1,024 tokens
- Búsqueda semántica, BM25 e híbrida
- Mismo modelo, instrucciones y cantidad de texto recuperado
- Métricas: recuperación correcta, exactitud y fidelidad
- Comparación por pregunta con intervalos de confianza por bootstrap

**Estructura:** resumen, introducción, trabajos relacionados, métodos, resultados, discusión, limitaciones, conclusión, referencias y código.

**Reglas:**
- No inventes resultados, datos ni citas. Verifica cada referencia y dame su enlace o DOI.
- Deja marcado [PENDIENTE] donde falten mis datos.
- Avanza una sección a la vez y espera mi revisión.
- No uses datos internos de ninguna empresa.

Empieza preguntándome qué tengo ya hecho en el proyecto y después redacta la introducción.

---

## Lo que existe hoy en `tesis-rag/` (revisado el 2026-12-22)

- Serie "Persistencia no gobernada en sistemas RAG" (10 entregas, `tesis-rag/ESTADO.md`): dos experimentos sobre fuga de confidencialidad y derecho al olvido, con corpus **ficticio** (18 documentos de "EIA Corp"), Wilson y McNemar exacto.
- Recuperación actual: **TF-IDF con `top_k = 2` sobre documentos completos** (`experimento-1/rag.py`, `experimento-2/rag2.py`). **No hay fragmentación, ni embeddings, ni BM25, ni búsqueda híbrida.** Generación con `claude-haiku-4-5-20251001`.
- Por lo tanto, **para este estudio falta construir**: el corpus de bioestadística con licencia abierta, las 100 preguntas con fragmento de referencia, la fragmentación, los índices semántico y BM25, la búsqueda híbrida, la métrica de fidelidad y el análisis con bootstrap.
- El corpus ficticio de Tesis RAG no se reutiliza (el estudio nuevo usa solo textos abiertos).

## Reglas de trabajo

Verificar hechos y referencias antes de afirmarlos (con enlace o DOI), no inventar datos ni citas, marcar `[PENDIENTE]` lo que falte, una sección a la vez.
