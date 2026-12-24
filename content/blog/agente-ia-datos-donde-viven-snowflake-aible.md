---
titulo: 'Snowflake publicó un benchmark que dice que sacar los datos crudos de la plataforma para que un agente de IA razone sobre ellos cuesta 35 veces más. La cifra es real. La pregunta de quién la mide no lo es menos'
fecha: 2026-12-24
categoria: business-analytics
mundo: datos-como-negocio
tags:
  - Snowflake
  - Aible
  - arquitectura de datos
  - agentes de IA
  - gobernanza de datos
  - costo total de propiedad
  - stack de datos moderno
  - benchmarks de IA
resumen: 'Snowflake publicó el 11 de diciembre un benchmark, en conjunto con su socio Aible, que compara dos arquitecturas de agentes de IA para análisis de datos: una que mantiene los datos crudos dentro de la plataforma y otra que los exporta para que un modelo razone directamente sobre ellos. La segunda, según el reporte, termina costando 35 veces más en el cómputo total, pese a que su costo medido dentro de Snowflake es, paradójicamente, más bajo.'
tesis: 'Que mantener los datos dentro de la plataforma haya resultado más barato en este benchmark específico es un hecho documentado por la propia Snowflake; que esa arquitectura sea la opción correcta para cualquier caso de uso de analítica con agentes es una generalización que el propio benchmark, diseñado y publicado por quien vende esa plataforma, no está en posición de demostrar de forma neutral.'
datosClave:
  - valor: '2,728 veces'
    etiqueta: 'Menor costo de modelo de lenguaje del agente que mantiene los datos dentro de Snowflake, frente al agente que los exporta'
    fuente: 'Snowflake, 11 de diciembre de 2026'
  - valor: '35 veces'
    etiqueta: 'Mayor costo total (modelo + cómputo de Snowflake) del agente que exporta los datos, pese a que su costo medido dentro de la plataforma fue menor'
    fuente: 'Snowflake'
  - valor: '$1,064 vs. $30.38'
    etiqueta: 'Costo proyectado a 1,000 corridas: agente autónomo (exporta datos) vs. agente que los mantiene dentro de la plataforma'
    fuente: 'Snowflake'
imagen: /blog/portadas/agente-ia-datos-donde-viven-snowflake-aible.jpg
socialImagen: /blog/social/agente-ia-datos-donde-viven-snowflake-aible.jpg
gancho: 'El costo que el proveedor de la plataforma mide dentro de su propia plataforma bajó cuando los datos salieron de ella. El costo total subió 35 veces. ¿Cuál de las dos cifras crees que va a aparecer en el próximo comunicado de ventas?'
postura:
  pregunta: '¿El hallazgo de que mantener los datos dentro de la plataforma reduce drásticamente el costo total de un agente de analítica es una conclusión de arquitectura genuinamente útil que cualquier equipo de datos debería considerar, o es, sobre todo, una conclusión que convenientemente favorece el modelo de negocio de la empresa que diseñó, corrió y publicó el benchmark que la sustenta?'
  aFavor: 'El mecanismo que explica la diferencia de costo —enviar solo métricas precomputadas a un modelo de lenguaje en vez de exportar datos crudos completos para que el modelo los procese— es un principio de eficiencia de tokens verificable de forma independiente de quién lo publique, y cualquier equipo de datos puede reproducir una prueba similar con sus propios datos para confirmar si el patrón se sostiene en su caso específico.'
  enContra: 'Un proveedor de infraestructura de datos tiene un incentivo estructural evidente para publicar benchmarks que demuestren que mantener los datos dentro de su plataforma —en vez de exportarlos a cualquier otro entorno— es la opción más barata, y el hecho de que el propio costo medido "dentro de Snowflake" bajara cuando los datos salieron de la plataforma sugiere que la métrica de costo que el proveedor mide y controla no necesariamente captura el costo real completo de cada arquitectura, lo que exige un escepticismo mayor del habitual antes de adoptar la conclusión sin una validación propia.'
---

El 11 de diciembre, Snowflake publicó, junto con su socio Aible, un benchmark que compara dos formas distintas de construir un agente de inteligencia artificial para tareas de analítica de datos. La primera, que el reporte llama "Mínima Agencia Viable" (Minimum Viable Agency, o MVA), mantiene los datos crudos dentro de Snowflake en todo momento: al modelo de lenguaje solo se le envían métricas y metadatos ya calculados, nunca la tabla completa. La segunda, descrita como un "agente autónomo", exporta los datos crudos a un DataFrame local para que el modelo —en este caso, Nemotron 3 Super de NVIDIA, corriendo localmente— razone directamente sobre ellos, sin intermediación de cálculos previos. El resultado central del benchmark: el agente que mantuvo los datos dentro de la plataforma tuvo un costo de modelo de lenguaje 2,728 veces menor que el agente autónomo en la corrida de prueba, y aun sumando el costo adicional de cómputo que esa arquitectura requiere dentro de Snowflake, el costo total del agente autónomo terminó siendo 35 veces mayor.

## El mecanismo detrás de la cifra, antes de cualquier duda sobre quién la publicó

Antes de cuestionar el origen del benchmark, vale la pena entender por qué la diferencia de costo es, en principio, plausible y no simplemente una cifra inflada. La explicación que ofrece Snowflake es de eficiencia de tokens: cuando un agente exporta una tabla completa de datos crudos para que el modelo la procese directamente, cada fila, cada columna y cada valor se convierten en tokens que el modelo tiene que leer como parte de su contexto de entrada —y el costo de un modelo de lenguaje se cobra, en buena medida, por volumen de tokens procesados—. Cuando, en cambio, el trabajo de agregación y cálculo ocurre primero dentro del motor de base de datos, y solo el resultado final —un conjunto reducido de métricas, no la tabla entera— se envía al modelo, la cantidad de tokens que el modelo necesita leer se reduce de forma drástica. Es, en esencia, la misma lógica que explica por qué es más barato pedirle a alguien un resumen de una hoja de cálculo que entregarle la hoja de cálculo completa y pedirle que la lea entera antes de contestar.

## La cifra que no venía del mismo benchmark

Vale la pena una nota de precisión que el propio ecosistema de cobertura de esta historia no siempre mantuvo con claridad: circula también una cifra de "hasta 4,712 veces" de ahorro, atribuida al mismo tipo de arquitectura, pero esa cifra específica no proviene del benchmark de Snowflake del 11 de diciembre —proviene de un comunicado separado de Aible, también de diciembre, sobre un benchmark distinto, de una tarea de analítica de ventas empresariales, comparado contra un modelo diferente. Ambos números documentan el mismo principio arquitectónico —mantener los datos dentro de la plataforma reduce el consumo de tokens de forma muy marcada—, pero mezclarlos como si fueran la misma medición sería atribuir a un solo experimento una cifra que en realidad proviene de dos pruebas distintas, con tareas y modelos distintos, de la misma empresa.

## La paradoja que el propio Snowflake documentó, sin necesariamente subrayarla

El detalle más interesante de este benchmark, y el que menos protagonismo tiene en cómo normalmente se resume esta clase de hallazgos, es una paradoja que el propio reporte reconoce: el costo de cómputo medido específicamente dentro de Snowflake fue, en esta prueba, ligeramente más bajo para el agente autónomo que para el agente MVA —precisamente porque el agente autónomo sacó los datos de la plataforma, reduciendo el trabajo que Snowflake tuvo que hacer internamente—. Es decir, si alguien midiera el costo de estas dos arquitecturas usando únicamente la factura de Snowflake como referencia, llegaría a la conclusión contraria: que exportar los datos es la opción más barata. Lo que revierte esa conclusión es el costo del modelo de lenguaje, que no aparece en la factura de Snowflake —aparece en la factura del proveedor del modelo—, y que resulta ser, en este caso, la variable dominante del costo total.

## Un problema que no es nuevo, solo tiene un nombre nuevo

La tensión que este benchmark ilustra —si conviene mover los datos hacia donde está el modelo, o mover el procesamiento hacia donde están los datos— no es una pregunta inventada para la era de los agentes de IA; es, en esencia, la misma discusión de "gravedad de los datos" que el stack moderno de datos lleva más de una década teniendo, solo que ahora el actor que decide moverse o quedarse quieto es un modelo de lenguaje en vez de un proceso tradicional de extracción, transformación y carga. La conclusión que la industria había ido consolidando antes de que llegaran los agentes —que mover grandes volúmenes de datos fuera de un almacén optimizado para consultarlos suele ser más costoso e ineficiente que llevar el cómputo hacia donde ya viven los datos— resulta, según este benchmark, seguir siendo válida incluso cuando el "cómputo" que se mueve o se queda es, ahora, una llamada a un modelo de lenguaje en vez de una consulta SQL tradicional. Es un recordatorio de que buena parte de los principios de arquitectura de datos que ya existían antes del auge de la IA generativa no dejaron de aplicar solo porque cambió de forma el actor que consume los datos.

## Por qué esto no invalida el hallazgo, pero sí exige leerlo con cuidado

Esta paradoja no significa que la conclusión central del benchmark —mantener los datos dentro de la plataforma resulta más barato en total— sea falsa; de hecho, es exactamente el tipo de hallazgo que cualquier benchmark honesto debería poder sostener, incluso cuando contradice la métrica más fácil de medir desde dentro de la propia plataforma del proveedor. Pero sí es una señal clara de un riesgo metodológico más general que cualquier comprador de infraestructura de datos debería internalizar: la métrica de costo que un proveedor mide y controla directamente —en este caso, el cómputo de Snowflake— no necesariamente captura el costo real y completo de una arquitectura, y cualquier benchmark que solo reporte esa métrica parcial puede llegar, de forma genuina y sin mala fe, a la conclusión equivocada. Que Snowflake haya incluido la cifra completa —modelo más cómputo propio— en este caso específico es, en los hechos, un ejercicio de transparencia superior al que la métrica parcial habría ofrecido, y merece reconocerse como tal, incluso viniendo de la parte con el incentivo evidente de que la conclusión final le resultara favorable.

## La salvedad que cualquier equipo de datos debería aplicar antes de repetir la cifra

Hay, además, una salvedad metodológica que conviene tener presente antes de citar estas cifras como una medición directa y comparable entre sí: el agente MVA corrió de forma local, sin un costo de inferencia realmente medido en producción; Snowflake usó precios de referencia de OpenRouter —un intermediario que revende acceso a distintos modelos— como proxy para estimar ese costo, no una factura real de un servicio de inferencia. Es una práctica razonable para un benchmark de laboratorio, pero significa que la cifra final no es, estrictamente, "lo que costaría operar este agente en producción", sino una estimación construida sobre un supuesto de precio que puede o no coincidir con lo que cualquier empresa específica terminaría pagando, dependiendo de qué proveedor de inferencia use realmente y a qué escala.

## La pregunta que cualquier equipo de datos debería hacerse antes de generalizar esta conclusión

Lo que este benchmark deja, más allá de la cifra específica que probablemente se repita en presentaciones de ventas durante los próximos meses, es una pregunta de arquitectura genuinamente útil para cualquier equipo que esté diseñando agentes de analítica: ¿el caso de uso específico que se está construyendo requiere que el modelo de lenguaje vea datos crudos para razonar sobre ellos de forma flexible, o puede resolverse con métricas precomputadas que reducen drásticamente el volumen de tokens? La respuesta correcta no es la misma para todos los casos de uso, y ningún benchmark de un solo proveedor, por bien construido que esté, puede responderla de forma general para cualquier arquitectura de datos distinta a la suya propia.

## Fuentes

- [Lower Language Model Cost and Lower TCO for Agentic Analytics Without Moving Raw Data](https://www.snowflake.com/en/blog/lower-ai-agent-costs-snowflake-aible/) — Snowflake, 11 de diciembre de 2026
- [Snowflake and Aible: lower AI agent costs](https://dataphoenix.info/news/snowflake-aible-cost-integration) — Data Phoenix
- [Aible's "Minimum Viable Agency"](https://finance.yahoo.com/technology/ai/articles/aible-minimum-viable-agency-tm-130000578.html) — Aible, vía Yahoo Finance
