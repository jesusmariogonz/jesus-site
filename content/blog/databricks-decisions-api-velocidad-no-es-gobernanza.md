---
titulo: 'Databricks dice que su nueva API de decisiones es 28 veces más rápida que los modelos de frontera. La pregunta que esa cifra no responde es si las decisiones que toma son correctas'
fecha: 2026-12-21
categoria: business-analytics
mundo: datos-como-negocio
tags:
  - Databricks
  - Decisions API
  - gobernanza de datos
  - decision intelligence
  - benchmarks de IA
  - inteligencia artificial empresarial
  - modelo de datos
  - OpenAI
resumen: 'Databricks anunció el 17 de diciembre la disponibilidad general de su "Decisions API", con una cifra llamativa: 28 veces más rápida y 10 veces más barata que modelos de frontera como Gemini 3.8 Flash, GPT-6 Luna y Claude Haiku 5.5. La cifra viene de un benchmark que la propia Databricks diseñó y corrió, sin validación independiente, y no dice nada sobre si las decisiones que automatiza son correctas, auditables o explicables.'
tesis: 'Que el Decisions API de Databricks sea más rápido y más barato que llamar a un modelo de frontera para la misma tarea es un hecho verificable, documentado en el propio comunicado de la empresa; que esa velocidad y ese costo equivalgan a una mejor decisión de negocio es una inferencia que el benchmark presentado no sostiene, porque mide latencia y costo contra modelos de uso general, no calidad de decisión contra un estándar de referencia independiente —la confusión entre ambas cosas es, en sí misma, el riesgo central de la categoría de "decision intelligence" en su forma actual.'
datosClave:
  - valor: '28x / 10x'
    etiqueta: 'Velocidad y ahorro de costo que Databricks afirma frente a Gemini 3.8 Flash, GPT-6 Luna y Claude Haiku 5.5'
    fuente: 'Databricks, comunicado del 17 de diciembre de 2026'
  - valor: '70 ms'
    etiqueta: 'Latencia mediana reportada por Databricks para su Decisions API'
    fuente: 'Databricks'
  - valor: '1,200 preguntas'
    etiqueta: 'Tamaño del benchmark con el que Databricks midió su propio producto, diseñado y ejecutado internamente'
    fuente: 'Databricks'
imagen: /blog/portadas/databricks-decisions-api-velocidad-no-es-gobernanza.jpg
socialImagen: /blog/social/databricks-decisions-api-velocidad-no-es-gobernanza.jpg
gancho: '28 veces más rápido. 10 veces más barato. ¿Y qué tan seguido se equivoca? Esa pregunta no está en el comunicado de Databricks —y es, probablemente, la única que de verdad importa.'
postura:
  pregunta: '¿Un benchmark de velocidad y costo diseñado y ejecutado por el propio vendedor del producto es información suficiente para que una empresa confíe decisiones de negocio reales —aprobar un crédito, enrutar un ticket, clasificar un riesgo— a ese sistema, o la ausencia de una medida independiente de calidad de decisión hace que esa cifra, por impresionante que sea, no diga nada sobre si conviene adoptarlo?'
  aFavor: 'Toda empresa de software publica benchmarks propios como punto de partida razonable para que un cliente potencial evalúe si vale la pena probar el producto con su propio caso de uso —exigir validación independiente antes de cualquier anuncio comercial paralizaría la forma estándar en que la industria de software presenta avances de rendimiento, y el propio comunicado es transparente sobre qué modelos comparó y qué tamaño tuvo el benchmark.'
  enContra: 'Un benchmark que la propia empresa diseña, ejecuta y reporta, sin que ningún tercero audite la metodología ni reproduzca el resultado, no es evidencia de calidad de decisión —es, en el mejor de los casos, una demostración controlada de velocidad y costo en condiciones que la propia empresa eligió—, y presentar esa cifra bajo el lenguaje de "mayor precisión" sin acompañarla de una tasa de error verificable por un tercero traslada el riesgo de validación al cliente que decide confiar su proceso de negocio al sistema.'
---

¿Qué tan seguido se equivoca un sistema que toma 70 milisegundos para decidir si un cliente es de alto riesgo, si un documento debe enrutarse a revisión legal, o si una transacción amerita bloqueo? Esa pregunta no aparece en el comunicado que Databricks publicó el 17 de diciembre para anunciar la disponibilidad general de su "Decisions API" —el sucesor comercial de la función `ai_decide`, que hasta ahora vivía en beta—. Lo que sí aparece, de forma prominente, es una comparación de velocidad y costo: 28 veces más rápida y 10 veces más barata que tres modelos de frontera —Gemini 3.8 Flash, GPT-6 Luna y Claude Haiku 5.5—, con una latencia mediana de 70 milisegundos. Es una cifra diseñada para generar un titular, y lo consiguió. Lo que no consigue, examinada con cuidado, es responder la pregunta que de verdad importa para cualquier empresa que esté considerando usar este producto para automatizar decisiones reales.

## Qué hace, exactamente, el Decisions API

Antes de evaluar la cifra, vale la pena ser precisos sobre qué hace el producto. El Decisions API —accesible vía la función `ai_decide` en Databricks SQL o mediante la API REST de AI Functions— no genera texto: está diseñado explícitamente para responder una o más preguntas sobre texto, datos estructurados o imágenes, con tres tipos de salida posibles —sí/no, una opción entre hasta 255 etiquetas, o un puntaje de 2 a 10 criterios—. Para generación de texto, el propio comunicado redirige a otra función, `ai_query`. Es, en otras palabras, un motor de clasificación, puntuación y enrutamiento, no un asistente conversacional, y la disponibilidad general que se anuncia esta semana añade soporte multimodal —la capacidad de procesar imágenes además de texto y datos estructurados— como novedad principal frente a la versión beta. Es una categoría de tarea que las empresas llevan años resolviendo con modelos de machine learning más tradicionales o con motores de reglas; lo nuevo aquí es empaquetarla como una API de un solo llamado, apoyada en la infraestructura de gobernanza de datos que ya existe dentro de Databricks.

## La cifra que vende, leída con cuidado

El benchmark detrás del 28x y el 10x consistió, según el propio comunicado, en 1,200 preguntas "derivadas de conjuntos de datos públicos y escenarios sintéticos", cubriendo detección de riesgo, enrutamiento y clasificación, y verificación de relevancia y precisión. Es un diseño razonable para medir velocidad y costo de forma controlada. Lo que el comunicado no dice en ningún momento es que se trata de un benchmark que la propia Databricks diseñó, ejecutó y reportó: no hay mención de un tercero que haya validado la metodología, reproducido el resultado, o verificado de forma independiente la tasa de aciertos frente a una referencia externa. La palabra "precisión" aparece en el comunicado como parte de la comparación —se afirma haber logrado "la mayor precisión" junto con la mayor velocidad—, pero no se publica ninguna cifra absoluta de esa precisión, solo la comparación relativa contra los otros tres modelos. Es, en el mejor de los casos, una empresa de software calificando su propio examen y compartiendo únicamente la calificación final, sin mostrar las respuestas.

## Por qué esto no es, en el fondo, una novedad tecnológica

Vale la pena situar este anuncio en un contexto más amplio que el propio comunicado no menciona: clasificar, puntuar y enrutar con modelos estadísticos es una de las tareas más antiguas de la ciencia de datos aplicada a negocios, resuelta durante años con árboles de decisión, regresiones logísticas, y más recientemente con modelos de aprendizaje automático supervisado entrenados sobre datos propios de cada empresa. Lo que cambia con el Decisions API no es la tarea, sino el empaque: en vez de que un equipo de ciencia de datos entrene, valide y mantenga un modelo específico para su caso de uso —con un proceso de validación que, idealmente, incluye pruebas contra datos históricos reales de esa misma empresa—, el Decisions API ofrece un modelo de propósito general, preentrenado por Databricks, al que se le hace una pregunta puntual sobre datos ya gobernados en su plataforma. Eso tiene ventajas reales de velocidad de implementación —no hay que entrenar nada, el modelo ya existe—, pero también elimina, por default, el paso de validación específica para el caso de uso de cada cliente, a menos que ese cliente lo añada por su cuenta.

## Lo que un benchmark de velocidad no puede demostrar

La confusión que vale la pena nombrar explícitamente es la siguiente: rapidez y costo bajo son atributos operativos, medibles de forma objetiva y sin ambigüedad —70 milisegundos son 70 milisegundos, sin importar quién los mida—. La calidad de una decisión de negocio, en cambio, depende enteramente del contexto específico en el que se aplica: un sistema que clasifica correctamente 95% de las transacciones en el benchmark sintético de Databricks puede comportarse de forma muy distinta frente a los patrones de fraude específicos de un banco mexicano, los patrones de riesgo crediticio de una fintech de nueva creación, o la taxonomía de enrutamiento interno de una aseguradora con procesos particulares. Ningún benchmark genérico, por bien diseñado que esté, puede sustituir la validación contra los datos históricos reales de la empresa que va a usar el sistema para tomar decisiones que afectan a sus clientes. El comunicado de Databricks sí menciona gobernanza —los datos se procesan "dentro del perímetro de seguridad de Databricks" y la empresa afirma no almacenar los datos que se le pasan a la función—, pero gobernanza de datos y validación de calidad de decisión son dos cosas distintas: la primera protege la privacidad y el control de acceso; la segunda determina si el sistema se equivoca con una frecuencia aceptable para el riesgo específico que está mitigando.

## La competencia simultánea, como señal de categoría

Un dato de contexto que el propio comunicado de Databricks no necesita mencionar, pero que vale la pena añadir: OpenAI lanzó su propia "Decisions API" —con el mismo nombre comercial— en disponibilidad general apenas dos meses antes, el 22 de octubre de 2026. Que dos de los proveedores más grandes de infraestructura de IA empresarial converjan, casi al mismo tiempo, en el mismo nombre para un producto con la misma función —decisiones estructuradas de clasificación y enrutamiento, no generación de texto— sugiere que esto ya dejó de ser un experimento de un solo proveedor y se está consolidando como una categoría de producto reconocida dentro de la industria. Eso no valida, por sí solo, ninguno de los dos productos específicos, pero sí es una señal de que la demanda empresarial por "decisiones automatizadas, rápidas y baratas" es real y está creciendo lo suficiente como para que dos competidores directos inviertan en la misma propuesta de valor casi al mismo tiempo.

## Lo que valdría la pena preguntar antes de adoptarlo

Para cualquier empresa evaluando este tipo de producto, la pregunta que el marketing no va a hacer por cuenta propia es: ¿qué tasa de error es aceptable para esta decisión específica, y cómo se va a medir esa tasa contra los datos reales de mi negocio, no contra un benchmark sintético genérico? Un sistema de 70 milisegundos que automatiza mal una decisión de riesgo crediticio no es una mejora operativa —es un problema de negocio que simplemente ocurre más rápido y más barato que antes. La velocidad y el costo son, en el mejor de los casos, la razón para empezar a evaluar un producto como este; nunca deberían ser, por sí solos, la razón para confiarle una decisión que antes pasaba por un proceso de validación más lento pero más verificable.

Lo que queda por ver, en los próximos meses, es si alguna empresa que adopte el Decisions API —de Databricks o de OpenAI— publica, de forma independiente, cómo le fue frente a sus propios datos y su propio estándar de error aceptable. Esa cifra, y no el benchmark sintético de 1,200 preguntas, es la que de verdad respondería la pregunta que este anuncio dejó abierta.

Hay, además, un riesgo de incentivos que conviene nombrar: una vez que una empresa adopta un producto de este tipo porque resolvió, de forma barata y veloz, un cuello de botella operativo real, el costo de someterlo después a una validación rigurosa —con el riesgo de descubrir que su tasa de error es más alta de lo tolerable— compite directamente contra el ahorro ya materializado y visible en la factura mensual. Ese es, precisamente, el tipo de presión organizacional que hace que una validación pendiente se posponga indefinidamente, no porque nadie la considere necesaria, sino porque siempre hay una razón para hacerla "después" mientras el sistema, mientras tanto, sigue tomando decisiones.

## Fuentes

- [The Databricks Decisions API is now generally available: 28x faster and 10x cheaper than frontier LLMs](https://www.databricks.com/blog/databricks-decisions-api-now-generally-available-28x-faster-and-10x-cheaper-frontier-llms) — Databricks
- [Databricks Decisions API Reaches General Availability With Multimodal Support](https://letsdatascience.com/) — Let's Data Science
