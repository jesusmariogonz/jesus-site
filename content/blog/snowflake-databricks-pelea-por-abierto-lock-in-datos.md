---
titulo: 'Snowflake y Databricks se acusan mutuamente de fingir apertura: lo que un equipo de datos debería exigir antes de creerle a cualquiera de los dos'
fecha: 2026-12-07
categoria: business-analytics
mundo: datos-como-negocio
tags:
  - Snowflake
  - Databricks
  - Apache Iceberg
  - Data Lakehouse
  - Gobernanza de Datos
  - Arquitectura de Datos
  - Lock-in
  - Interoperabilidad
resumen: 'Snowflake publicó el 30 de noviembre un post acusando a Databricks de que su "OpenSharing" no es realmente abierto, mientras presenta su propio "Open Data Sharing" —basado en el estándar Apache Iceberg— como la alternativa genuina. Es el último capítulo de una disputa de años sobre quién controla el formato en el que viven los datos de una empresa, y la pregunta que un equipo de datos debería hacerse no es a quién creerle, sino qué puede verificar por sí mismo.'
tesis: 'Que Snowflake y Databricks compitan públicamente por reclamar la etiqueta de "apertura" en el intercambio de datos es un hecho documentado en sus propios comunicados; que ninguno de los dos esté ofreciendo apertura genuina sin intención de capturar al cliente es una interpretación razonable dado el patrón histórico de ambas compañías, no algo que sus comunicados, por definición de parte interesada, puedan confirmar por sí solos.'
datosClave:
  - valor: '30-nov-2026'
    etiqueta: 'Fecha del post de Snowflake acusando a Databricks de que OpenSharing no es realmente abierto'
    fuente: 'Snowflake Blog'
  - valor: '8 días'
    etiqueta: 'Diferencia entre el anuncio de Open Data Sharing de Snowflake (2-jun-2026) y OpenSharing de Databricks (10-jun-2026)'
    fuente: 'Comunicados de ambas empresas'
gancho: 'Dos empresas que venden "apertura" como característica del producto llevan meses acusándose mutuamente de no ser realmente abiertas. Las dos pueden tener razón al mismo tiempo — sobre la otra.'
imagen: /blog/portadas/snowflake-databricks-pelea-por-abierto-lock-in-datos.jpg
socialImagen: /blog/social/snowflake-databricks-pelea-por-abierto-lock-in-datos.jpg
postura:
  pregunta: '¿La competencia pública entre Snowflake y Databricks por reclamar el estándar de "apertura" en el intercambio de datos termina beneficiando genuinamente a los equipos de datos con más portabilidad real, o es, en el fondo, la misma estrategia de lock-in de siempre con un vocabulario distinto?'
  aFavor: 'Que ambas empresas compitan públicamente por parecer más abiertas que la otra, incluso si cada una lo hace por interés propio, genera una presión real hacia estándares verificables (Apache Iceberg, un catálogo REST) que antes no existía con la misma fuerza; un cliente informado hoy tiene más opciones concretas de portabilidad —y más literatura pública para exigirlas— que hace apenas dos años, cuando ninguna de las dos plataformas competía en este terreno.'
  enContra: 'Una característica de "apertura" diseñada y controlada por el mismo proveedor que se beneficia de que el cliente se quede dentro de su ecosistema no es apertura en el sentido que le importa a un equipo de datos —la capacidad real de migrar sin fricción—, es una capa de compatibilidad que ese proveedor puede modificar, restringir o descontinuar unilateralmente en cualquier momento; la historia de ambas compañías, ampliando funciones propietarias sobre estándares abiertos hasta que la migración se vuelve costosa, es un patrón demasiado consistente para tomar cualquiera de los dos anuncios al pie de la letra.'
---

El 30 de noviembre, Snowflake publicó en su blog corporativo un texto con un título que no deja mucho espacio para la sutileza diplomática: "El intercambio abierto de datos impulsado por Apache Polaris le pertenece a todos; el OpenSharing de Databricks le pertenece a Databricks". Es la última entrega de una disputa que lleva meses desarrollándose entre las dos plataformas de datos más influyentes del momento, y que se resume en una pregunta aparentemente simple que, en la práctica, es de las más difíciles de responder para cualquier equipo de datos: cuando un proveedor te dice que su plataforma es "abierta", ¿qué significa eso realmente, y quién se beneficia de que tú le creas?

## La secuencia que detonó la pelea

El episodio tiene una cronología precisa. El 2 de junio de 2026, Snowflake anunció "Open Data Sharing", construido sobre el estándar abierto de catálogo REST de Apache Iceberg —el formato de tabla de código abierto que se ha convertido, en los últimos años, en el candidato más fuerte para convertirse en el "formato universal" de los lagos de datos modernos—. Ocho días después, el 10 de junio, Databricks respondió con su propio anuncio: "OpenSharing", que la compañía describe como alojado bajo la Linux Foundation —una fundación sin fines de lucro que gestiona proyectos de código abierto como Linux mismo—. Snowflake alcanzó disponibilidad general de su producto el 2 de noviembre; el post del 30 de noviembre es, en esencia, Snowflake respondiendo a los meses de competencia directa con una acusación explícita: lo que Databricks llama "abierto" sigue estando, según Snowflake, bajo el control efectivo de Databricks.

Es importante decir, antes de ir más lejos, que ambos lados de esta disputa son comunicados corporativos de empresas con un interés comercial directo en el resultado, no periodismo independiente ni un arbitraje técnico neutral. Snowflake tiene todo el incentivo de pintar su propio enfoque como el genuinamente abierto y el de su competidor como una farsa; Databricks, si decidiera responder con el mismo tono, haría exactamente lo simétrico. Ninguna de las dos piezas de marketing competitivo debería tomarse al pie de la letra por sí sola.

## Por qué "abierto" dejó de significar una sola cosa

La palabra "abierto", aplicada a infraestructura de datos, se ha vuelto uno de esos términos que todos los proveedores quieren reclamar y que, precisamente por eso, se ha vuelto menos útil como garantía. Hay al menos tres niveles distintos de lo que podría significar "apertura" en este contexto, y la disputa entre Snowflake y Databricks se libra, en gran medida, saltando entre ellos según convenga a cada argumento.

El primer nivel es el formato de los datos mismos: si una tabla se guarda en un formato como Apache Iceberg o Delta Lake, cuya especificación es pública y cualquiera puede implementar, eso es apertura en el sentido más literal —cualquier motor de cómputo que entienda ese formato puede, en teoría, leer esos datos sin pedirle permiso al proveedor original—. El segundo nivel es el catálogo: el sistema que rastrea qué tablas existen, sus esquemas, sus permisos y su historial de versiones. Aquí es donde la disputa se pone interesante, porque tener el formato de datos abierto no sirve de mucho si el catálogo que organiza esos datos —la pieza que realmente determina qué tan fácil es moverse a otra plataforma— sigue siendo propietario y controlado por un solo proveedor. El tercer nivel, el más difícil de verificar desde afuera, es la gobernanza del estándar en sí: quién decide cómo evoluciona la especificación, quién tiene voto, y qué tan vulnerable es ese proceso a que el proveedor dominante la empuje en una dirección que, casualmente, favorece su propia implementación por encima de las demás.

El argumento central de Snowflake contra Databricks es, precisamente, sobre ese tercer nivel: que aunque OpenSharing use un lenguaje de apertura y cite a la Linux Foundation, el control operativo real sigue concentrado en Databricks de una forma que Apache Polaris —el proyecto que respalda la oferta de Snowflake, ya incubado formalmente dentro de la Apache Software Foundation, una organización con una gobernanza de código abierto mucho más antigua y probada— no replica de la misma manera, según Snowflake. Es un argumento que, si es cierto, importa genuinamente. El problema es que viene de la parte que se beneficia directamente de que el mercado le crea.

## Lo que un equipo de datos puede verificar por sí mismo, sin depender de ningún comunicado

La forma correcta de navegar esta disputa no es elegir un bando basado en qué comunicado suena más convincente, sino hacer las preguntas que ninguno de los dos documentos de marketing va a responder de forma voluntaria y completa. La primera: si mañana decidiera migrar el cien por ciento de mis datos fuera de esta plataforma, ¿qué parte de mi metadata —esquemas, permisos, versionado, linaje— se queda atrapada en un formato propietario que tendría que reconstruir desde cero? La segunda: ¿quién, específicamente, tiene la capacidad de cambiar unilateralmente las reglas de este estándar "abierto" —un comité con representación externa verificable, o un equipo de ingeniería que reporta a los intereses comerciales de un solo proveedor? La tercera, y quizás la más práctica: ¿existe ya, hoy, al menos una implementación independiente de un tercero —no de Snowflake ni de Databricks— que lea y escriba sobre este estándar con éxito, o la "apertura" sigue siendo, en la práctica, una promesa sin ningún caso de uso real que la confirme?

Ninguna de esas tres preguntas se responde leyendo el post de ninguna de las dos compañías. Se responden revisando la documentación técnica real de la especificación, buscando implementaciones de terceros genuinamente independientes —proyectos académicos, startups sin relación comercial con ninguno de los dos gigantes, otros motores de cómputo que hayan adoptado el estándar por su cuenta—, y, en última instancia, probando la migración en una porción pequeña y no crítica de los datos antes de comprometer la arquitectura completa de una organización a la promesa de apertura de cualquiera de los dos proveedores.

## Por qué esta disputa importa más ahora que hace dos años

El momento en que esta pelea se intensifica no es casual. La razón por la que la portabilidad del catálogo de datos dejó de ser una preocupación teórica de arquitectos de datos y se convirtió en una pregunta urgente para cualquier organización es la proliferación de agentes de IA que necesitan leer, razonar sobre y en ocasiones escribir directamente en los datos corporativos. Un agente que necesita consultar el catálogo de datos de una empresa para responder una pregunta de negocio, o para alimentar un proceso de decisión automatizado, depende de que ese catálogo sea legible y consistente sin importar en qué plataforma de cómputo se ejecute el agente en ese momento. Si el catálogo está atrapado en un formato propietario que solo un proveedor puede interpretar completamente, la organización termina, de facto, obligada a ejecutar toda su capa de agentes de IA dentro del ecosistema de ese mismo proveedor —una forma de lock-in mucho más profunda y más difícil de deshacer que la que existía cuando el problema se limitaba a consultas de BI tradicionales—. Esa es la apuesta de fondo detrás de la pelea entre Snowflake y Databricks: no es solo quién gana el mercado de almacenamiento y cómputo de datos hoy, es quién controla la capa de acceso que va a necesitar cada agente de IA que las empresas desplieguen en los próximos años.

## La paradoja de que la competencia, aunque interesada, sí produzca algo real

Hay algo genuinamente útil en esta pelea, incluso reconociendo que ninguna de las dos partes actúa por altruismo. Hace apenas tres o cuatro años, ni Snowflake ni Databricks competían públicamente por la etiqueta de "más abierto" —cada una construía, sin demasiado disimulo, un ecosistema diseñado para que migrar fuera costoso—. Que hoy ambas sientan la presión de reclamar esa etiqueta, y que esa reclamación tenga que sostenerse, al menos en parte, con estándares verificables externamente como Apache Iceberg, es una mejora real sobre el estado anterior del mercado, aunque esté motivada enteramente por competencia comercial y no por convicción. La paradoja es que el motivo por el que un equipo de datos hoy tiene más herramientas reales de portabilidad que antes no es que ninguna de las dos empresas haya decidido, de buena fe, regalar esa portabilidad: es que cada una decidió que acusar a la otra de no ofrecerla era, comercialmente, una apuesta que valía la pena hacer.

## Fuentes

- [Open Data Sharing Powered by Apache Polaris Belongs to Everyone; Databricks OpenSharing Belongs to Databricks](https://www.snowflake.com/en/blog/open-data-sharing-vs-databricks-opensharing/) — Snowflake Blog
