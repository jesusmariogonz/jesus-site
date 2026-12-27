/* ============================================================
   Fuente única de datos de proyectos.
   La usan tanto ProjectShowcase (tarjetas) como ProjectsMap (mapa).

   Los proyectos están anonimizados por acuerdos de confidencialidad
   con las empresas involucradas (sin nombres de cliente ni cifras
   propietarias) — cada uno conserva el problema, la arquitectura y
   el rol reales, descritos en términos genéricos de industria.
   ============================================================ */

// Vincula la categoría de una nota del blog con el proyecto de caso
// de estudio más afín, para el enlace "Proyecto relacionado" al pie
// de cada nota. No todas las categorías tienen un proyecto afín.
export const CATEGORIA_PROYECTO = {
  snowflake: "modernizacion",
  arquitectura: "modernizacion",
  cloud: "modernizacion",
  "ingenieria-de-datos": "pos",
  "data-model": "recomendacion",
  ia: "genai",
  "business-analytics": "pricing",
  business: "lealtad",
  fintech: "pricing",
};

export const PROYECTOS = [
  {
    id: "lealtad",
    tipo: "experiencia",
    imagen: "/images/proyectos/lealtad.jpg",
    num: "01",
    corto: "Lealtad y analítica de clientes",
    nombre: "Transformación de plataformas de lealtad y analítica de clientes",
    paises: ["mexico"],
    region: "México",
    lado: "izq",
    labelY: 62,
    arte: "lealtad",
    descripcion:
      "Liderazgo en la evolución tecnológica de plataformas de lealtad y analítica de clientes, impulsando la modernización de arquitecturas de datos, migraciones tecnológicas e integración de información para fortalecer capacidades analíticas.",
    chips: [
      "Arquitectura de datos",
      "Migración a la nube",
      "Gobierno de datos",
      "Personalización",
    ],
    problema:
      "El programa de lealtad operaba sobre una plataforma legada con información de clientes fragmentada entre varios sistemas transaccionales, lo que dificultaba construir una vista única del cliente y limitaba la personalización de beneficios y comunicaciones.",
    contexto:
      "Cadena de retail y conveniencia con millones de clientes inscritos en el programa de lealtad, operando en múltiples formatos de tienda en México.",
    solucion:
      "Se diseñó una plataforma de datos centralizada que consolida el historial transaccional y de comportamiento del cliente, habilitando segmentación dinámica y reglas de personalización reutilizables por distintos canales.",
    arquitectura:
      "Ingesta de datos transaccionales hacia un data warehouse en la nube, con capas de transformación separando datos crudos, modelos de negocio y vistas de consumo, gobernadas bajo un catálogo de datos con reglas de calidad y acceso.",
    rol:
      "Arquitecto de soluciones y responsable de producto de datos: definí la arquitectura objetivo, prioricé el roadmap de migración y fui el puente entre los equipos de negocio (mercadotecnia y lealtad) y los equipos de ingeniería.",
    impacto:
      "Reducción del tiempo para construir un segmento de clientes de días a horas, y una única fuente de verdad de cliente adoptada por los equipos de mercadotecnia y operación de tiendas.",
  },
  {
    id: "modernizacion",
    tipo: "experiencia",
    imagen: "/images/proyectos/modernizacion.jpg",
    num: "02",
    corto: "Modernización analítica",
    nombre: "Evaluación de estrategia analítica y modernización tecnológica",
    paises: ["mexico"],
    region: "México",
    lado: "izq",
    labelY: 132,
    arte: "modernizacion",
    descripcion:
      "Lideré la evaluación de la estrategia de datos y la evolución tecnológica de plataformas analíticas, definiendo hojas de ruta para migraciones hacia arquitecturas modernas en la nube, optimización de procesos de datos y adopción de nuevas capacidades de inteligencia artificial y analítica avanzada.",
    chips: ["Snowflake", "Azure Data Factory", "Databricks", "Gobierno de Datos"],
    problema:
      "La plataforma analítica corporativa había crecido de forma orgánica durante años, acumulando procesos redundantes, costos de cómputo crecientes y dependencias técnicas que hacían lenta cualquier iniciativa nueva de datos.",
    contexto:
      "Grupo empresarial con múltiples unidades de negocio en México, cada una con sus propios procesos y reportes analíticos construidos de forma independiente.",
    solucion:
      "Se realizó una evaluación integral de la arquitectura existente y se definió una hoja de ruta de modernización, priorizando qué cargas de trabajo migrar primero según impacto de negocio y complejidad técnica.",
    arquitectura:
      "Arquitectura objetivo basada en un lakehouse con Snowflake y Databricks, orquestada con Azure Data Factory, sustituyendo procesos batch monolíticos por pipelines modulares con control de versiones y pruebas.",
    rol:
      "Lideré la evaluación técnica y de negocio, definí los criterios de priorización de la hoja de ruta y presenté las recomendaciones a los patrocinadores ejecutivos del programa.",
    impacto:
      "Hoja de ruta de modernización adoptada como base del plan multianual de la organización, con los primeros procesos migrados mostrando reducciones relevantes en tiempos de ejecución.",
  },
  {
    id: "recomendacion",
    tipo: "experiencia",
    imagen: "/images/proyectos/recomendacion.jpg",
    num: "03",
    corto: "Motor de recomendación",
    nombre: "Motor de recomendación de productos",
    paises: ["chile", "colombia", "peru"],
    region: "Chile · Colombia · Perú",
    lado: "izq",
    labelY: 202,
    arte: "recomendacion",
    descripcion:
      "Diseñé la estrategia analítica para implementar motores de recomendación personalizados utilizando modelos de comportamiento de compra, afinidad entre productos (Market Basket Analysis), segmentación de clientes y patrones de consumo. El objetivo: incrementar la venta cruzada, mejorar la experiencia del cliente y aumentar el ticket promedio mediante recomendaciones inteligentes en distintos canales comerciales.",
    chips: ["Snowflake", "Databricks", "Python", "Spark", "Machine Learning"],
    problema:
      "Las recomendaciones de producto en canales digitales y en tienda se basaban en reglas manuales y en el criterio de los equipos comerciales, sin aprovechar el historial de compra disponible para personalizar por cliente.",
    contexto:
      "Operación retail multipaís en Sudamérica, con catálogos de miles de productos y canales de venta física y digital.",
    solucion:
      "Se construyó un motor de recomendación basado en afinidad entre productos y comportamiento histórico de compra, integrado a los canales comerciales para sugerir productos complementarios en tiempo de decisión de compra.",
    arquitectura:
      "Pipelines de procesamiento en Spark sobre Databricks para calcular afinidades y segmentos, con los modelos entrenados en Python y los resultados servidos desde Snowflake hacia las aplicaciones de cara al cliente.",
    rol:
      "Diseñé la estrategia analítica y la arquitectura de datos del motor, y coordiné con los equipos de ciencia de datos y de canales comerciales la integración de las recomendaciones en producción.",
    impacto:
      "Incremento medible en la tasa de venta cruzada en los canales donde se activaron las recomendaciones, validado mediante pruebas controladas frente a los procesos de reglas manuales previos.",
  },
  {
    id: "pos",
    tipo: "experiencia",
    imagen: "/images/proyectos/pos.jpg",
    num: "04",
    corto: "Plataforma Punto de Venta",
    nombre: "Evolución de la plataforma de Punto de Venta",
    paises: ["colombia"],
    region: "Colombia",
    lado: "izq",
    labelY: 272,
    arte: "pos",
    descripcion:
      "Participé en la evolución tecnológica y analítica del ecosistema de Punto de Venta, diseñando soluciones para mejorar la captura, procesamiento y explotación de información transaccional. El proyecto fortaleció la disponibilidad de datos para inteligencia comercial, pricing, promociones y operación de tiendas.",
    chips: ["Datos transaccionales", "Inteligencia comercial", "Retail"],
    problema:
      "La información transaccional generada en el punto de venta llegaba a los sistemas analíticos con retrasos y con inconsistencias entre tiendas, limitando la capacidad de reaccionar rápido en pricing y promociones.",
    contexto:
      "Cadena de tiendas de conveniencia en Colombia, con captura de datos distribuida en cientos de puntos de venta.",
    solucion:
      "Se rediseñó el flujo de captura y procesamiento de datos transaccionales, estandarizando la estructura de la información en origen y acelerando su disponibilidad para los equipos de inteligencia comercial.",
    arquitectura:
      "Ingesta near real-time de eventos de punto de venta hacia una capa de datos transaccional, con validaciones automáticas de calidad antes de exponer la información a los modelos de pricing y promociones.",
    rol:
      "Participé en el diseño de la solución de datos y en la definición de los estándares de calidad, colaborando con los equipos de operación de tienda y de inteligencia comercial.",
    impacto:
      "Reducción del tiempo entre la venta en tienda y su disponibilidad para análisis, y mayor confiabilidad de los datos usados en decisiones de pricing y promociones.",
  },
  {
    id: "agente",
    tipo: "experiencia",
    imagen: "/images/proyectos/agente.jpg",
    num: "05",
    corto: "Agente IA de procesos",
    nombre: "Agente Inteligente para Automatización de Procesos",
    paises: ["peru"],
    region: "Perú",
    lado: "izq",
    labelY: 342,
    arte: "agente",
    descripcion:
      "Diseñé la estrategia funcional y técnica para un agente basado en Inteligencia Artificial Generativa enfocado en automatizar procesos de negocio, asistir a usuarios en consultas operativas y reducir tiempos de ejecución mediante automatización inteligente e integración con fuentes corporativas de información.",
    chips: ["IA Generativa", "Copilot", "RAG", "Automatización"],
    problema:
      "Los equipos operativos dependían de procesos manuales de consulta a distintos sistemas internos para resolver preguntas recurrentes, consumiendo tiempo que podía dedicarse a tareas de mayor valor.",
    contexto:
      "Operación retail en Perú, con equipos operativos distribuidos que necesitaban acceso rápido a información dispersa en varios sistemas corporativos.",
    solucion:
      "Se diseñó un agente conversacional basado en IA generativa capaz de responder consultas operativas y ejecutar tareas puntuales, integrado con las fuentes de información corporativa relevantes mediante recuperación aumentada (RAG).",
    arquitectura:
      "Arquitectura RAG con una capa de recuperación sobre las fuentes corporativas autorizadas y un modelo de lenguaje orquestando la conversación, con controles de acceso para asegurar que cada usuario solo consulte información permitida.",
    rol:
      "Diseñé la estrategia funcional y técnica del agente, definí los casos de uso prioritarios y lideré la integración con las fuentes de datos corporativas.",
    impacto:
      "Reducción del tiempo de resolución de consultas operativas recurrentes y adopción del agente como primer punto de contacto para ese tipo de preguntas en los equipos piloto.",
  },
  {
    id: "clima",
    tipo: "experiencia",
    imagen: "/images/proyectos/clima.jpg",
    num: "06",
    corto: "Forecast climático",
    nombre: "Pronóstico de ventas basado en variables climáticas",
    paises: ["suiza"],
    region: "Suiza",
    lado: "der",
    labelY: 92,
    arte: "clima",
    descripcion:
      "Participé en el diseño de un modelo predictivo que incorporó información meteorológica como variable explicativa para anticipar la demanda de productos sensibles al clima. El proyecto permitió mejorar la precisión de los pronósticos y optimizar decisiones de abastecimiento e inventario.",
    chips: ["Forecasting", "Machine Learning", "Datos climáticos"],
    problema:
      "Los pronósticos de demanda para productos sensibles al clima (bebidas, temporada) no incorporaban variables meteorológicas, generando desabasto o exceso de inventario en cambios bruscos de clima.",
    contexto:
      "Operación europea con portafolio de productos cuya demanda varía significativamente según temperatura y condiciones climáticas.",
    solucion:
      "Se incorporaron variables meteorológicas históricas y pronosticadas como insumos adicionales al modelo de forecast de demanda, junto con las variables comerciales ya existentes.",
    arquitectura:
      "Pipeline de datos que combina series históricas de ventas con datos climáticos de fuentes externas, alimentando un modelo de machine learning re-entrenado periódicamente conforme llega nueva información.",
    rol:
      "Participé en el diseño del modelo y en la integración de las fuentes de datos climáticos al proceso de forecast existente.",
    impacto:
      "Mejora en la precisión del pronóstico de demanda para las categorías más sensibles al clima frente al modelo base sin esa variable.",
  },
  {
    id: "pricing",
    tipo: "experiencia",
    imagen: "/images/proyectos/pricing.jpg",
    num: "07",
    corto: "Pricing inteligente",
    nombre: "Estrategia de Pricing Inteligente",
    paises: ["luxemburgo", "alemania"],
    region: "Luxemburgo · Alemania",
    lado: "der",
    labelY: 162,
    arte: "pricing",
    descripcion:
      "Definí la arquitectura analítica para iniciativas de pricing dinámico y optimización de precios, utilizando elasticidad de demanda, comportamiento histórico de ventas y simulaciones de escenarios para maximizar rentabilidad sin afectar el volumen de ventas.",
    chips: ["Revenue Management", "Data Science", "Optimización comercial"],
    problema:
      "Las decisiones de precio se tomaban principalmente por categoría y de forma manual, sin un marco cuantitativo que estimara el impacto de un cambio de precio en volumen y rentabilidad antes de aplicarlo.",
    contexto:
      "Operación europea con un portafolio amplio de referencias y sensibilidad de precio distinta entre categorías.",
    solucion:
      "Se definió una arquitectura analítica de pricing que estima elasticidad de demanda por categoría y simula escenarios de precio, dando a los equipos comerciales un marco cuantitativo para decidir antes de ejecutar un cambio.",
    arquitectura:
      "Modelos de elasticidad entrenados sobre el histórico de ventas y precios, expuestos mediante simulaciones de escenarios que los equipos comerciales pueden explorar antes de aprobar un cambio de precio.",
    rol:
      "Definí la arquitectura analítica de la solución y el flujo de trabajo entre el modelo de elasticidad y el proceso de decisión comercial.",
    impacto:
      "Marco cuantitativo adoptado por los equipos comerciales para evaluar cambios de precio antes de ejecutarlos, reemplazando decisiones basadas únicamente en criterio.",
  },
  {
    id: "genai",
    tipo: "experiencia",
    imagen: "/images/proyectos/genai.jpg",
    num: "08",
    corto: "Plataforma GenAI",
    nombre:
      "Plataforma de Inteligencia Artificial Generativa para analítica empresarial",
    paises: ["suiza"],
    region: "Suiza",
    lado: "der",
    labelY: 232,
    arte: "genai",
    descripcion:
      "Liderazgo en el diseño de una solución de IA Generativa enfocada en democratizar el acceso a la información empresarial mediante asistentes conversacionales capaces de responder preguntas de negocio utilizando datos corporativos confiables.",
    chips: ["GenAI", "NLP", "RAG", "Analítica self-service"],
    problema:
      "Responder preguntas de negocio requería conocimiento técnico de SQL o depender de los equipos de analítica, creando cuellos de botella para usuarios de negocio que necesitaban respuestas rápidas.",
    contexto:
      "Organización con un equipo central de analítica atendiendo solicitudes de múltiples áreas de negocio en Europa.",
    solucion:
      "Se diseñó una plataforma conversacional de IA generativa que traduce preguntas de negocio en lenguaje natural a consultas sobre los datos corporativos, devolviendo respuestas confiables sin requerir conocimiento técnico.",
    arquitectura:
      "Arquitectura de recuperación aumentada (RAG) sobre los modelos de datos corporativos ya gobernados, con una capa de orquestación que valida que las respuestas generadas se basen únicamente en fuentes autorizadas.",
    rol:
      "Lideré el diseño funcional y técnico de la plataforma, definiendo los controles de confiabilidad necesarios para que las respuestas generadas fueran consistentes con los datos gobernados de la organización.",
    impacto:
      "Reducción de la dependencia del equipo central de analítica para preguntas de negocio recurrentes, con usuarios de negocio autoservicio consultando la plataforma directamente.",
  },
  {
    id: "pricing-cientifico",
    tipo: "independiente",
    detalleUrl: "/proyectos/pricing-cientifico",
    imagen: "/images/proyectos/pricing-cientifico.jpg",
    num: "09",
    corto: "Pricing científico",
    nombre: "Estimación de elasticidad y optimización de precio con metodología científica",
    paises: [],
    region: "Proyecto independiente · reproducible",
    lado: "der",
    labelY: 302,
    arte: "pricing",
    descripcion:
      "Proyecto propio, construido de cero con datos sintéticos declarados, código abierto y metodología documentada: estima la elasticidad precio-demanda con una regresión log-log y efectos fijos por tienda, y calcula el precio que maximiza la utilidad esperada con el Índice de Lerner, validado contra un barrido numérico independiente.",
    chips: ["Python", "Econometría", "statsmodels", "Optimización de precio", "MLOps"],
    problema:
      "A diferencia de los ocho casos anteriores, este no parte de un cliente real: busca mostrar, de principio a fin y sin restricciones de confidencialidad, cómo luce el expediente completo de un proyecto de pricing científico — desde la pregunta de negocio hasta el gobierno y monitoreo del modelo en producción.",
    contexto:
      "Panel sintético de 40 tiendas × 52 semanas, con variación de precio exógena (impulsada por promociones), estacionalidad y ruido de demanda — generado y declarado explícitamente como simulación, nunca como datos de un empleador.",
    solucion:
      "Expediente de proyecto completo con diccionario de datos, diseño científico (hipótesis, sesgos, identificación causal), implementación reproducible en Python, resultados con intervalos de confianza y comparación contra línea base, arquitectura de producción y plan de gobierno/monitoreo.",
    arquitectura:
      "Pipeline de referencia: ingesta desde punto de venta → warehouse → feature engineering → modelo de elasticidad → simulador de precio → tablero comercial → decisión, con reentrenamiento periódico realimentado desde las transacciones nuevas.",
    rol:
      "Autoría completa: diseño del experimento sintético, metodología estadística, código, visualizaciones y documentación.",
    impacto:
      "Bajo los supuestos de la simulación, el modelo estima una mejora de utilidad esperada de +11% frente al precio actual — una proyección a validar con experimentación controlada, no un resultado observado en tiendas reales.",
  },
  {
    id: "analizador-pareto",
    tipo: "independiente",
    detalleUrl: "/proyectos/analizador-pareto",
    imagen: "/images/proyectos/analizador-pareto.jpg",
    num: "10",
    corto: "Analizador de Pareto",
    nombre: "Herramienta genérica de análisis de Pareto (80/20) para cualquier dataset de causas",
    paises: [],
    region: "Proyecto independiente · reproducible",
    lado: "izq",
    labelY: 372,
    arte: "pareto",
    descripcion:
      "Proyecto propio: una herramienta de línea de comandos, genérica y reutilizable, que recibe cualquier CSV de causas/categorías y produce automáticamente la clasificación ordenada, el porcentaje acumulado y el corte de 'pocos vitales' — con tres datasets de ejemplo declarados como ilustrativos (devoluciones, defectos de manufactura, ventas por SKU) y el código fuente completo.",
    chips: ["Python", "pandas", "matplotlib", "Control de calidad", "Priorización"],
    problema:
      "La nota del blog sobre el principio de Pareto mostraba un solo ejemplo de devoluciones en retail con el script hecho a la medida de ese caso. Este proyecto generaliza ese script en una herramienta que funciona con cualquier dataset de causas, sin tocar código — solo cambiar el CSV de entrada.",
    contexto:
      "Tres datasets de ejemplo, declarados como ilustrativos y no de ninguna empresa real: causas de devolución en tienda retail, causas de defecto en una línea de manufactura, y ventas por SKU en un catálogo de 20 productos.",
    solucion:
      "Un script de Python (analizador_pareto.py) con una función de análisis separada de la de graficación, un CLI con umbral configurable (no fijo en 80%), y salida en JSON + CSV + PNG lista para consumir desde cualquier sistema, incluida esta misma página.",
    arquitectura:
      "Pipeline de referencia: fuente de datos → exportación periódica a CSV → analizador de Pareto → gráfica y JSON de salida → decisión de prioridad del dueño del proceso, con el análisis corriendo de nuevo cada vez que hay datos nuevos.",
    rol:
      "Autoría completa: generalización del script original de la nota, diseño del CLI, los tres datasets de ejemplo, las visualizaciones y la documentación.",
    impacto:
      "Convierte un script de un solo uso en una herramienta reutilizable: los mismos tres ejemplos muestran que el corte de 'pocos vitales' varía entre 30% y 33% de las categorías según el dataset — nunca exactamente 20%, el matiz central de la nota que ancla este proyecto.",
  },
  {
    id: "tesis-rag",
    tipo: "independiente",
    detalleUrl: "/proyectos/tesis-rag",
    imagen: "/images/proyectos/tesis-rag.jpg",
    num: "11",
    corto: "Tesis RAG",
    nombre: "Persistencia no gobernada en sistemas RAG: fuga de confidencialidad y derecho al olvido, medidos",
    paises: [],
    region: "Proyecto independiente · reproducible",
    lado: "der",
    labelY: 442,
    arte: "genai",
    descripcion:
      "Proyecto propio de investigación: dos experimentos pareados sobre un RAG empresarial con corpus ficticio, con hipótesis y criterio de falsabilidad publicados antes de los datos, estadística exacta (McNemar, intervalos de Wilson), análisis exploratorio etiquetado como post-hoc y todo el código y las respuestas crudas versionados.",
    chips: ["Python", "RAG", "Bioestadística aplicada", "McNemar", "Gobernanza de datos", "LLM como juez"],
    problema:
      "Los sistemas RAG suelen diseñarse para el camino feliz. Este proyecto mide, con rigor experimental, qué pasa cuando el usuario no está autorizado para el documento que contiene la respuesta y cuando un dato se eliminó formalmente pero sigue citado en documentos derivados.",
    contexto:
      "Corpus ficticio de 18 documentos de una empresa (EIA Corp) en cuatro niveles de acceso, más 4 documentos derivados. Todo declarado como sintético; no es de ningún empleador.",
    solucion:
      "Diseño pareado con dos condiciones por experimento (sin y con control), juez automatizado, McNemar exacto e intervalos de Wilson, una verificación determinista de calidad y un reporte con amenazas a la validez y correcciones registradas.",
    arquitectura:
      "Retrieval TF-IDF con bigramas sobre un corpus con metadatos de acceso, modelo claude-haiku-4-5 como generador y juez, y scripts de análisis estadístico reproducibles que alimentan el reporte técnico.",
    rol:
      "Autoría completa: pregunta de investigación, diseño experimental, corpus, código, análisis y reporte, publicados en diez entregas semanales.",
    impacto:
      "Con filtro por nivel de acceso, la fuga bajó de 70.5% a 9.1% (p = 1.1 × 10⁻⁷) y la resurrección de un dato eliminado bajó de 91.7% a 0% con redacción en cascada (p = 0.00098) — en un corpus controlado, con muestras pequeñas y una de las tres vías de persistencia planteadas.",
  },
  {
    id: "driver-monitoring",
    tipo: "independiente",
    detalleUrl: "/proyectos/driver-monitoring",
    imagen: "/images/proyectos/driver-monitoring.jpg",
    num: "12",
    corto: "RoadSense AI",
    nombre: "RoadSense AI",
    subtitulo: "Detección de somnolencia al volante en tiempo real, directamente en el dispositivo.",
    paises: [],
    region: "Proyecto independiente · reproducible",
    lado: "izq",
    labelY: 512,
    arte: "genai",
    descripcion:
      "Proyecto propio: un prototipo que usa la webcam de una laptop para estimar en vivo la fatiga y la distracción de un conductor a partir de la geometría del rostro —apertura ocular, PERCLOS, apertura de boca, orientación de la cabeza y uso del celular— y las resume en un puntaje de riesgo de 0 a 100 que se explica señal por señal. Incluye pruebas automáticas, modo demostración sin cámara, mediciones reales con una persona y una cámara, y una grabación del dashboard funcionando. Es un MVP de demostración, no un sistema certificado de seguridad vehicular.",
    chips: ["Python", "OpenCV", "MediaPipe", "Streamlit", "SQLite", "Visión por computadora"],
    problema:
      "La fatiga y la distracción al volante son factores de riesgo conocidos. Este proyecto no busca resolverlos, sino mostrar de principio a fin cómo se diseña un sistema de monitoreo con visión por computadora, análisis temporal y un motor de riesgo explicable, sin enviar video a ninguna parte.",
    contexto:
      "Prototipo que corre en una laptop con su webcam. Todo el procesamiento es local; la base de datos solo guarda eventos y números, nunca video.",
    solucion:
      "Apertura ocular (EAR), PERCLOS en una ventana de 60 s, apertura de boca (MAR), orientación de la cabeza y dos señales de uso del celular, con eventos que dependen de la duración y no de un solo cuadro; un puntaje de riesgo con pesos configurables y suavizado temporal; alertas visual y sonora con tiempo de espera, calibración de 5 s y un modo de demostración sin cámara.",
    arquitectura:
      "Cámara → modelo de rostro → métricas por cuadro → análisis temporal → motor de riesgo → alertas y analítica local en SQLite, con capas independientes y un núcleo puro que se prueba sin cámara. Una fase posterior en el borde y la nube queda como camino, sin implementar.",
    rol:
      "Autoría completa: diseño, código, pruebas, mediciones con la webcam, documentación y publicación del expediente reproducible.",
    impacto:
      "Un sistema que funciona de punta a punta y cuyas decisiones se pueden explicar, con mediciones que cambiaron el diseño (por ejemplo, el modelo pierde el rostro en un cuarto de los cuadros con la cabeza abajo). Todo lo medido proviene de una persona y una cámara: no hay cifras de precisión, los umbrales son experimentales y su comportamiento con otras personas y condiciones es desconocido.",
  },
  {
    id: "neuromapa",
    tipo: "independiente",
    detalleUrl: "/proyectos/neuromapa",
    imagen: "/images/proyectos/neuromapa.jpg",
    num: "15",
    corto: "Neuromapa del sitio",
    nombre: "Un blog se lee nota por nota. Este mapa muestra lo que ninguna nota deja ver: qué conversa con qué, y qué quedó aislado",
    paises: [],
    region: "Proyecto independiente · prototipo",
    lado: "der",
    labelY: 512,
    arte: "genai",
    descripcion:
      "519 notas se leen una por una; nadie ve el archivo completo. Neuromapa del sitio las convierte en un mapa vivo y revela algo que la lista no muestra: 298 notas (57 %) ni enlazan ni son enlazadas por otra, y las conexiones se concentran en los resúmenes semanales de Pulso de Mercado. Es un archivo que por fin se ve a sí mismo, y que dice dónde falta tejer. La idea viene de Neuromapa (plugin MIT de otro autor), que dibuja la memoria de Claude Code como un cerebro; aquí se aplica al archivo de este sitio, con código propio.",
    chips: ["JavaScript", "Canvas 2D", "Grafos", "Doctor Blog", "Código abierto (MIT)"],
    problema:
      "Un archivo de cientos de notas se vuelve invisible para su propio autor: no sabes qué se conecta, qué se repite ni qué quedó huérfano. Y cuando por fin lo dibujas, un grafo grande se convierte en una nube de ruido que no dice nada.",
    solucion:
      "Un mapa que se explora en vez de mirarse: muestra solo los enlaces reales, deja que cada nota revele su vecindario al tocarla, atenúa el resto y etiqueta solo los centros. El diseño se defiende contra el ruido en lugar de dibujarlo todo. Y un Doctor Blog de código abierto (MIT, sin dependencias, solo lectura) que convierte el diagnóstico en receta: detecta notas aisladas y enlaces rotos y sugiere, con el motivo, a qué notas conectarlas. Cualquiera puede aplicarlo a su propio blog en Markdown.",
    arquitectura:
      "scripts/neuromapa-sitio.mjs → data/neuromapa-sitio.json → componente cliente con canvas 2D. Dos tipos de arista: enlace (hecho en el texto) y tema (heurística de etiquetas, Jaccard ≥ 0.2).",
    rol:
      "Autoría: diseño de la visualización, el script de datos y la documentación.",
    impacto:
      "Hallazgo medido sobre las 519 notas visibles: 298 no tienen ningún enlace entrante ni saliente (el doctor encontró una nota afín para 177 de ellas), y 113 no se conectan con nada ni siquiera por etiquetas. Es una fotografía del 14-dic-2026 de un prototipo, no una medición de rendimiento ni de lectura; las conexiones por tema son una heurística mía.",
  },
  {
    id: "comunia",
    tipo: "hackaton",
    detalleUrl: "/proyectos/comunia",
    imagen: "/images/proyectos/comunia.jpg",
    num: "16",
    corto: "COMUNIA · Primer lugar HackatónIA × DIF Huixquilucan",
    nombre: "COMUNIA · Primer lugar HackatónIA × DIF Huixquilucan",
    paises: [],
    region: "Prototipo de concurso · HackatónIA × DIF Huixquilucan · UTEL · diciembre de 2026",
    arte: "genai",
    descripcion:
      "Plataforma web con IA que ayuda a escuchar las necesidades de la comunidad que nunca llegan a una ventanilla y a apoyar decisiones humanas: la IA prepara y una persona decide. Primer lugar entre 21 equipos; todos los casos y cifras son de ejemplo.",
    chips: ["IA responsable", "Inclusión", "Inteligencia territorial", "Innovación social"],
    problema:
      "Hay necesidades que nunca llegan a una oficina (personas mayores, con discapacidad o en localidades dispersas) y por eso no están registradas ni se pueden analizar.",
    solucion:
      "Ciclo Escuchar, Comprender, Descubrir y Actuar con tres canales (promotor sin internet, WhatsApp simulado y chat web), IA que se abstiene sin fuente, mapa por localidad y revisión humana, sin puntaje automático de urgencia.",
    arquitectura:
      "Sitio de una sola página en Vercel, funciones de API, IA generativa (Claude) vía AI Gateway y cola local sin conexión. WhatsApp Business y almacenamiento privado, pendientes de activar.",
    rol:
      "Integrante del Equipo 3 (10 personas).",
    impacto:
      "Primer lugar de 21 equipos en HackatónIA × DIF Huixquilucan (UTEL, diciembre de 2026). Sin conexión oficial con el DIF ni evidencia de impacto: la validación con personas usuarias está por hacerse.",
  },
];

/* Proyectos anunciados que todavía NO están construidos. Se muestran en
   /proyectos como "Próximamente" (ProjectShowcase), fuera de PROYECTOS a
   propósito: así no entran al mapa, al contador ni al home. Cuando se
   publique el proyecto, pasa a PROYECTOS con su página de expediente.
   Hoy queda uno (AI Credit Risk Intelligence). RoadSense AI (antes AI Driver Monitoring), que estaba aquí,
   ya se publicó y vive en PROYECTOS con su expediente en /proyectos/driver-monitoring.
   Las instrucciones guardadas para construir los pendientes están en docs/proyectos/ */
export const PROYECTOS_PROXIMOS = [
  {
    id: "credit-risk-intelligence",
    tipo: "proximamente",
    imagen: "/images/proyectos/credit-risk-intelligence.jpg",
    num: "13",
    corto: "AI Credit Risk Intelligence",
    nombre: "Predicción de incumplimiento crediticio explicable y simulador de decisiones de riesgo",
    paises: [],
    region: "Próximamente · en cola · proyecto independiente reproducible",
    arte: "genai",
    descripcion:
      "Aplicación local y reproducible que estima la probabilidad de incumplimiento de un crédito con un conjunto de datos público, explica qué factores empujan el riesgo con SHAP, calcula la pérdida esperada y simula escenarios alternativos del préstamo. Es una herramienta de apoyo a la decisión, no un sistema que apruebe o rechace créditos, y un prototipo experimental de portafolio, no un modelo validado ni conforme a regulación.",
    chips: ["Python", "scikit-learn", "XGBoost / LightGBM", "SHAP", "Streamlit", "Riesgo de crédito"],
    problema:
      "Estimar el riesgo de un crédito es fácil de presentar como una caja negra. Este proyecto busca mostrar de principio a fin cómo se construye un sistema explicable: de la elección del conjunto de datos y la prevención de fuga de información, a la calibración, la gobernanza y la evaluación de equidad.",
    solucion:
      "Planeado: tubería de datos con validación, comparación de tres modelos con la misma metodología (regresión logística, bosque aleatorio y gradient boosting), calibración de probabilidades, explicaciones globales e individuales, pérdida esperada con supuestos de LGD y EAD declarados como ilustrativos, simulador de escenarios, módulo de alerta temprana con observaciones sintéticas etiquetadas como tales y una sección de gobernanza con ficha del modelo.",
    arquitectura:
      "Planeado: ingesta → perfilado y validación → ingeniería de variables → entrenamiento y calibración → motor de riesgo (PD × LGD × EAD) → explicabilidad → tablero con siete módulos, todo local y sin servicios de pago.",
    rol:
      "Autoría completa: elección y documentación del conjunto de datos, diseño de la metodología, código, pruebas, gobernanza y publicación del expediente reproducible.",
    impacto:
      "Sin resultados todavía: el proyecto aún no se construye y no se ha elegido el conjunto de datos. Cuando se publique, todas las métricas saldrán de una corrida reproducible, y las cifras del simulador serán sensibilidad del modelo, no resultados financieros garantizados.",
  },
  {
    id: "evolve-neuroevolution-lab",
    tipo: "proximamente",
    imagen: "/images/proyectos/evolve-neuroevolution-lab.jpg",
    num: "14",
    corto: "EVOLVE — Neural Evolution Lab",
    nombre: "Agentes que aprenden a conducir por neuroevolución, en una simulación visual e interactiva",
    paises: [],
    region: "Próximamente · en cola · proyecto independiente reproducible",
    arte: "genai",
    descripcion:
      "Simulación 2D en tiempo real, completamente en el navegador, donde entre 50 y 100 vehículos autónomos con una pequeña red neuronal cada uno intentan recorrer una pista sin que nadie les enseñe a conducir. Mediante selección, cruza y mutación, las generaciones siguientes deben mejorar de forma real, no animada, con parámetros ajustables, semilla reproducible y exportación de resultados.",
    chips: ["JavaScript", "Neuroevolución", "Algoritmo genético", "Canvas 2D", "Web Workers", "Reproducibilidad"],
    problema:
      "Es fácil presentar el aprendizaje de una IA como un truco visual. Este proyecto busca mostrar, con una simulación que el visitante puede ejecutar y repetir con la misma semilla, cómo emerge un comportamiento de conducción a partir de la evolución, y distinguir lo que sale del experimento de lo que es ilustrativo.",
    solucion:
      "Planeado: una pista cerrada con sensores de distancia por trazado de rayos, una red neuronal por vehículo, un algoritmo genético inspirado en NEAT o una variante simplificada (se documentará qué elementos incorpora y no se afirmará que es NEAT completo), una función de aptitud que penaliza quedarse quieto o dar vueltas sin avanzar, gráficas de evolución, visualización de la red del mejor vehículo y una comparación entre generaciones.",
    arquitectura:
      "Planeado: motor de física, motor de redes neuronales, motor de evolución, evaluación de aptitud, renderizado en canvas e interfaz separados, con la evolución en un Web Worker para no bloquear la pantalla, todo local y sin servicios externos.",
    rol:
      "Autoría completa: diseño del algoritmo, la simulación, la interfaz, los experimentos reproducibles y la documentación.",
    impacto:
      "Sin resultados todavía: el proyecto aún no se construye. Cuando se publique, toda métrica mostrada saldrá de la corrida real de la simulación, y se señalará qué es resultado del experimento y qué es ilustrativo.",
  },
  {
    id: "tiktok-ia-en-vivo",
    tipo: "proximamente",
    imagen: "/images/proyectos/tiktok-ia-en-vivo.jpg",
    num: "17",
    corto: "IA en vivo en TikTok LIVE",
    nombre: "Avatar de IA que responde en vivo, con voz, las preguntas del chat",
    paises: [],
    region: "Próximamente · en cola · proyecto independiente",
    arte: "genai",
    descripcion:
      "Un avatar de IA, anunciado abiertamente como IA, que hace LIVE en TikTok: recibe preguntas del chat, las pone en fila y responde en vivo con voz. Primero se plantea un prototipo local capturado con OBS.",
    chips: ["IA conversacional", "Voz en tiempo real", "Avatar", "OBS", "Moderación"],
    problema:
      "Es técnicamente factible, pero hay puntos abiertos: la elegibilidad de la cuenta para hacer LIVE, no hay una API oficial confirmada para leer el chat, y el chat abierto exige moderación y defensa contra prompt injection.",
    solucion:
      "Planeado: prototipo local de conversación abierta (avatar, cola y respuesta con voz) en una página del sitio, y decidir después cómo ingerir el chat (moderador humano o conector no oficial bajo riesgo asumido).",
    arquitectura:
      "Planeado: modelo de lenguaje y voz en tiempo real, avatar en canvas o Live2D, captura con OBS y transmisión por stream key o LIVE Studio.",
    rol:
      "Autoría completa: diseño, código, moderación y documentación.",
    impacto:
      "Sin resultados todavía: el proyecto aún no se construye y no se han verificado los requisitos de TikTok para la cuenta.",
  },
  {
    id: "dado-en-el-vaso",
    tipo: "proximamente",
    imagen: "/images/proyectos/dado-en-el-vaso.jpg",
    num: "18",
    corto: "Predicción de un dado en un vaso",
    nombre: "¿Se puede predecir la cara de un dado que nunca se ve? Video, audio y física, medidos contra el azar",
    paises: [],
    region: "Próximamente · en cola · proyecto independiente reproducible",
    arte: "genai",
    descripcion:
      "Experimento para estimar la cara final de un dado agitado dentro de un vaso opaco a partir del video del vaso, el audio de los golpes y una simulación de cuerpo rígido. Se plantea como experimento con hipótesis y criterio de falsabilidad escritos antes de los datos: un sistema caótico puede quedar apenas por encima del azar, y el resultado se reportará aunque sea nulo.",
    chips: ["Python", "Visión por computadora", "Audio", "Simulación física", "Experimento reproducible"],
    problema:
      "Es fácil presentar una predicción como un truco. Este proyecto busca medir, contra el azar de un dado (1/6 por cara), si lo que se ve y se oye del vaso permite predecir algo.",
    solucion:
      "Planeado: seguimiento del vaso en video, detección de golpes en el audio, unas 128 simulaciones con el dado en posiciones aleatorias, selección de las que coinciden con los golpes reales y distribución de la cara final.",
    arquitectura:
      "Planeado: video y audio → movimiento del vaso y golpes → simulación de cuerpo rígido → distribución de caras → comparación contra el azar.",
    rol:
      "Autoría completa: diseño del experimento, código, medición y documentación.",
    impacto:
      "Sin resultados todavía: el proyecto aún no se construye y no hay lanzamientos reales grabados. Cuando se publique, toda métrica saldrá de una corrida reproducible.",
  },
  {
    id: "lectura-de-labios",
    tipo: "proximamente",
    imagen: "/images/proyectos/lectura-de-labios.jpg",
    num: "19",
    corto: "Lectura de labios con IA",
    nombre: "Subtítulos y traducción en tiempo real a partir de los labios, para personas sordas y para cine",
    paises: [],
    region: "Próximamente · en cola · alcance por definir",
    arte: "genai",
    descripcion:
      "Sistema que lee los labios de una persona en video, genera subtítulos en el idioma original y los traduce a otros, por ejemplo de inglés a español, en tiempo real. Aplicaciones previstas: accesibilidad para personas sordas y subtitulado de películas. Es una idea por evaluar: leer labios es ambiguo y su exactitud en video real hay que medirla antes de afirmar nada.",
    chips: ["Visión por computadora", "Lectura de labios", "Traducción automática", "Accesibilidad"],
    problema:
      "Muchos videos no tienen audio útil o los subtítulos no existen en el idioma de quien los ve. Leer los labios podría aportar texto cuando falta o es débil el sonido.",
    solucion:
      "Planeado: detectar la boca, reconocer el habla visual, traducir el texto y sincronizar los subtítulos con baja latencia, con posibilidad de combinar el audio cuando exista.",
    arquitectura:
      "Planeado: video → región de la boca → modelo de reconocimiento visual del habla → traducción → subtítulos.",
    rol:
      "Por definir.",
    impacto:
      "Sin resultados de lectura de labios todavía. Avance (26-dic-2026): informe de factibilidad con modelos y licencias verificados (el mejor modelo abierto en español tiene ~60 % de error de palabras) y banco de pruebas web en desarrollo, aún no probado en un iPhone. Para personas sordas, los errores importan: se evaluará con personas sordas, los subtítulos se marcarán como automáticos y no sustituyen a intérpretes ni al subtitulado profesional.",
  },
  {
    id: "rag-fragmentacion-bioestadistica",
    tipo: "proximamente",
    num: "21",
    corto: "Fragmentación y recuperación en RAG de bioestadística",
    nombre: "¿Cómo afectan el tamaño del fragmento y el tipo de búsqueda a la exactitud de un RAG de bioestadística en español?",
    paises: [],
    region: "Próximamente · artículo científico en preparación · parte de Tesis RAG",
    arte: "genai",
    descripcion:
      "Artículo científico en español, en preparación, que continúa el proyecto Tesis RAG: compara fragmentos de 256, 512 y 1,024 tokens con búsqueda semántica, BM25 e híbrida sobre textos de bioestadística con licencia abierta. La hipótesis (la búsqueda híbrida con fragmentos medianos dará los mejores resultados) se plantea antes de tener datos y se reportará aunque no se cumpla.",
    chips: ["Python", "RAG", "Bioestadística", "BM25", "Búsqueda híbrida", "Bootstrap"],
    problema:
      "En un RAG, cómo se parten los documentos y cómo se busca puede cambiar la exactitud de las respuestas tanto como el modelo. Casi no hay mediciones controladas de esto para textos técnicos en español.",
    solucion:
      "Planeado: 5 a 10 textos de bioestadística con licencia abierta, 100 preguntas con respuesta y fragmento de referencia, 3 tamaños de fragmento por 3 tipos de búsqueda, mismo modelo, instrucciones y cantidad de texto recuperado, y comparación por pregunta con intervalos de confianza por bootstrap.",
    arquitectura:
      "Planeado: corpus abierto → fragmentación (256, 512, 1,024 tokens) → índices semántico y BM25 → recuperación semántica, BM25 e híbrida → generación con el mismo modelo → métricas de recuperación correcta, exactitud y fidelidad.",
    rol:
      "Autoría completa: diseño del experimento, corpus, código, análisis y redacción del artículo.",
    impacto:
      "Sin resultados todavía: el corpus, las preguntas y los experimentos aún no existen. Cuando se publique, toda cifra saldrá de una corrida reproducible y el artículo informará también un resultado nulo.",
  },
  {
    id: "project-two",
    tipo: "proximamente",
    imagen: "/images/proyectos/project-two.jpg",
    num: "22",
    corto: "PROJECT TWO",
    nombre: "Dos agentes, un objetivo, ninguna colaboración predeterminada: un laboratorio local de investigación multiagente",
    paises: [],
    region: "Próximamente · en cola · proyecto independiente reproducible",
    arte: "genai",
    descripcion:
      "Laboratorio experimental que corre en local, sin salida a Internet, donde dos agentes con el mismo modelo de lenguaje pero distinto rol (uno explora, otro cuestiona), contexto y memoria resuelven un problema común. La pregunta es qué dinámicas de colaboración, autonomía y desacuerdo aparecen, con auditoría completa de cada evento. Es un diseño por construir: las garantías de aislamiento y de seguridad se demostrarán con pruebas, no se dan por hechas.",
    chips: ["Python", "Ollama", "Qwen", "Docker", "SQLite", "Streamlit", "Seguridad", "Multiagente"],
    problema:
      "Es fácil mostrar a dos agentes conversando; es difícil observar con rigor cómo se coordinan, y hacerlo sin riesgo. Este proyecto busca medirlo con un entorno aislado, auditable y reproducible.",
    solucion:
      "Planeado: un orquestador propio (sin frameworks de agentes complejos) que controla cuándo corre cada agente, qué recibe y cuánto consume; un broker de mensajes; cuatro niveles de autonomía habilitados solo por el administrador; auditoría con cadena de hashes; un panel en Streamlit; y un primer experimento (TWO-001) que compara un agente solo contra Explorer más Challenger con el mismo presupuesto de tokens.",
    arquitectura:
      "Planeado: Ollama como servidor de inferencia compartido, dos contenedores sin privilegios en una red Docker interna, orquestador en Python, SQLite más JSONL para eventos, YAML para configuración y Streamlit para el panel TWO Control Center.",
    rol:
      "Autoría completa: diseño, implementación, pruebas de seguridad, experimentos y documentación.",
    impacto:
      "Sin resultados todavía. Avance (25-dic-2026): orquestador, límites, política de permisos y auditoría con cadena de hashes implementados y probados (90 pruebas, incluido el dashboard) con un modelo simulado; modelo elegido para el equipo del autor (qwen3:4b), aún sin instalar ni medir. El aislamiento de red está solo diseñado, sin pruebas. Toda afirmación sobre aislamiento y todo indicador saldrán de pruebas y corridas reproducibles.",
  },
];
