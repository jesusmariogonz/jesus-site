---
titulo: 'El dashboard nunca fue el problema: lo que en realidad se pide cuando alguien pide "un reporte"'
fecha: 2026-11-30
categoria: leadership
mundo: notas-de-campo
tags:
  - Business Intelligence
  - Analítica
  - Adopción de datos
  - Cultura de datos
  - Liderazgo
  - Toma de decisiones
  - Gestión de proyectos
  - Dashboards
resumen: 'Casi nadie pide un dashboard porque quiere un dashboard. La solicitud casi siempre esconde una pregunta distinta —a veces una que la persona que la hace ni siquiera sabe formular todavía— y construir la tabla antes de encontrar esa pregunta es la forma más confiable de terminar con un reporte bonito que nadie vuelve a abrir.'
tesis: 'Que la mayoría de los dashboards empresariales se use poco o nada es un hallazgo bien documentado por McKinsey, MIT Sloan e IBM; que la causa principal sea casi siempre organizacional y no técnica —un desacuerdo sin resolver sobre qué decisión debería informar ese reporte— es una interpretación que surge de ver el mismo patrón repetirse en proyectos muy distintos entre sí, no una ley general que aplique a cualquier dashboard que alguien no use.'
datosClave:
  - valor: '29%'
    etiqueta: 'De los empleados usa regularmente herramientas de business intelligence, según Gartner citado por IBM'
    fuente: 'IBM Think, vía Gartner'
  - valor: '< 50%'
    etiqueta: 'De las iniciativas analíticas estudiadas por un seguimiento de cuatro años a grandes empresas reportó resultados medibles'
    fuente: 'Harvard Business Review'
gancho: 'Nadie pide un dashboard porque quiere un dashboard. Pide que alguien más decida por él qué pregunta hacer — y construir la tabla antes de resolver eso es la forma más confiable de terminar con un reporte que nadie vuelve a abrir.'
imagen: /blog/portadas/el-dashboard-nunca-fue-el-problema.jpg
socialImagen: /blog/social/el-dashboard-nunca-fue-el-problema.jpg
postura:
  pregunta: '¿El problema de adopción de los dashboards empresariales es principalmente de diseño y UX, o es principalmente organizacional y de gobernanza de decisiones?'
  aFavor: 'Si un dashboard está mal diseñado —demasiadas métricas, sin jerarquía visual, sin contexto de qué es "bueno" o "malo"— nadie va a usarlo sin importar qué tan bien definida esté la pregunta de negocio detrás; invertir en diseño de producto de datos resuelve una fracción real del problema de adopción.'
  enContra: 'Un dashboard impecablemente diseñado sigue sin usarse si nadie tiene la autoridad o la obligación de actuar sobre lo que muestra; el patrón de baja adopción se repite incluso en herramientas bien construidas porque la causa de fondo es que la decisión que el reporte debía informar nunca estuvo claramente asignada a alguien.'
---

Hay una pregunta que raras veces se hace en voz alta al arrancar un proyecto de datos, y es exactamente la que determina si el entregable va a servir para algo: ¿quién, específicamente, va a tomar una decisión distinta a partir de esto, y cuál es esa decisión? La mayoría de las veces, la solicitud llega sin esa respuesta. Llega como "necesitamos un dashboard de ventas" o "¿puedes darme un reporte de esto?" —formulaciones que suenan a especificación técnica pero que, en la práctica, son un sustituto de una conversación más incómoda que nadie tuvo todavía.

Esto no es una observación nueva ni exclusiva de ningún sector. McKinsey documentó, a través de encuestas globales a líderes de analítica, que el factor más determinante del éxito de una iniciativa de datos no es la calidad de las herramientas ni la sofisticación técnica del equipo, sino factores organizacionales: claridad de roles, involucramiento de liderazgo, y qué tan bien definida está la estructura de decisión que la analítica debe apoyar. Un seguimiento de cuatro años a grandes empresas, citado por Harvard Business Review, encontró que menos de la mitad de las iniciativas analíticas estudiadas produjo resultados medibles. Y según cifras de Gartner recogidas por IBM, solo 29% de los empleados en una organización promedio usa regularmente las herramientas de business intelligence que esa misma organización ya construyó y pagó.

Ese último dato es el que más vale la pena mirar de cerca, porque no describe falta de inversión. Describe inversión que no encontró a quién servirle.

## La pregunta que el dashboard no puede responder por sí solo

Cuando alguien pide un reporte de ventas por región, casi nunca está pidiendo los números por sí mismos —los números, en algún sistema, ya existen—. Está pidiendo ayuda para responder algo más puntual: ¿deberíamos reasignar presupuesto de marketing fuera de esta región? ¿El vendedor nuevo está rindiendo o no? ¿Hay que escalar esto a la dirección o se puede resolver en el equipo? El dashboard, construido sin que esa pregunta se haya hecho explícita, termina siendo un compromiso entre lo que varias personas creen que podrían necesitar algún día. El resultado es casi siempre una tabla con demasiadas columnas, filtros para cada caso de uso imaginable, y ningún punto de entrada claro sobre qué número importa hoy.

La tentación, del lado de quien construye el reporte, es tratar esto como un problema de alcance: "agreguemos más filtros, por si acaso". Pero cada filtro adicional que se agrega para evitar la conversación sobre qué decisión específica se está apoyando es, en los hechos, una apuesta a que la claridad llegará después, sola, una vez que el dashboard ya esté publicado. Casi nunca llega así. Llega, si llega, cuando alguien usa el dashboard para pelear una decisión real y entonces —solo entonces— queda claro qué parte del reporte importaba y cuál era ruido.

## Por qué "dame todos los datos" es, casi siempre, una señal de alarma

Hay una frase que cualquiera que haya construido reportes empresariales ha escuchado en alguna variante: "mejor pon todo, para no tener que pedirte otra vez". Es una petición razonable desde la perspectiva de quien la hace —nadie quiere depender de otra ronda de solicitudes—, pero en la práctica suele significar que la persona todavía no sabe qué va a hacer con la información, y está delegando esa definición al reporte mismo. El problema es que un reporte no puede definir una decisión que nadie ha tomado todavía sobre qué decisión es la que importa.

Esto se nota con mayor claridad en proyectos donde el patrón se repite con distintos equipos: el primer borrador del dashboard siempre crece, nunca se reduce, porque cada reunión de revisión agrega una métrica nueva que "podría ser útil" sin que ninguna se retire. Dos o tres meses después, el reporte tiene veinte visualizaciones y nadie recuerda cuál era la pregunta original que lo motivó. En ese punto, construir mejor el dashboard —mejor diseño, mejor jerarquía visual, colores más claros— ayuda, pero no resuelve el problema de fondo: la causa de la inflación de métricas no fue de diseño, fue la ausencia de alguien dispuesto a decir "esto no lo necesitamos" en el momento en que todavía era fácil decirlo.

## El costo de construir antes de preguntar

El error más caro en estos proyectos no es técnico —la tecnología para cruzar tablas, calcular agregados y pintar gráficas está, en 2026, resuelta de sobra—. El error caro es secuencial: construir primero y descubrir después, a través del silencio de quien lo pidió, que la pregunta real era otra. Ese ciclo cuesta semanas de desarrollo que nadie recupera, y cuesta algo más difícil de medir: la credibilidad del equipo de datos frente a la siguiente solicitud, que ahora llega con más desconfianza y más especificaciones defensivas por parte de quien la hace.

Lo contraintuitivo es que la forma más rápida de evitar ese ciclo no es moverse más rápido en la construcción, sino moverse más despacio al inicio —dedicar la primera conversación, antes de abrir cualquier herramienta, exclusivamente a identificar la decisión que el reporte va a apoyar y quién, con nombre y apellido, la va a tomar—. Cuando esa conversación no tiene una respuesta clara, la pregunta correcta no es "¿qué columnas quieres en la tabla?" sino "¿qué harías diferente la próxima semana si este número saliera mal?". Si nadie en la sala puede responder eso con algo concreto, el proyecto todavía no está listo para construirse; está listo para una conversación más.

## Cuando el dashboard sí es el problema

Hay que ser honesto sobre el límite de este argumento: no todos los dashboards fallan por falta de claridad organizacional. Hay reportes con una pregunta de negocio perfectamente definida que de todos modos nadie usa porque son lentos, porque requieren demasiados clics para llegar al número que importa, o porque la persona que debía usarlos nunca recibió ni cinco minutos de capacitación sobre dónde encontrarlos. El diseño de producto de datos —curva de carga, jerarquía visual, accesibilidad— es una disciplina real y su ausencia explica una parte genuina de la baja adopción que documentan Gartner e IBM.

La diferencia está en qué tan lejos llega esa explicación. Un dashboard bien diseñado, con una pregunta de negocio mal definida detrás, puede sobrevivir unas semanas por la novedad de la herramienta, pero tiende a dejar de usarse en cuanto esa novedad se agota, porque nunca estuvo atado a una decisión que alguien tuviera la obligación de tomar con regularidad. Un dashboard mal diseñado, con una pregunta de negocio bien definida y una persona con autoridad real esperando la respuesta cada semana, en cambio, tiende a sobrevivir —feo, lento, con columnas de más— simplemente porque alguien lo necesita de verdad para hacer su trabajo. Esa asimetría es la señal más confiable de cuál de los dos problemas se está enfrentando en un proyecto específico.

Una forma práctica de distinguir ambos casos, antes de invertir en un rediseño, es preguntar directamente a quien debería estar usando el reporte qué pasó la última vez que lo abrió: si la respuesta describe una decisión concreta que tomó o postergó a partir de lo que vio, el problema probablemente sí es de diseño o de fricción técnica, y vale la pena resolverlo como tal. Si la respuesta es vaga, o si la persona ni siquiera recuerda la última vez que lo abrió, rediseñar el mismo reporte sin resolver primero qué decisión debería apoyar tiende a producir, unos meses después, una versión más bonita del mismo problema.

## Lo que cambia cuando se invierte el orden

En los proyectos donde esta secuencia se invierte —cuando la pregunta de negocio y el nombre de quien decide se fijan antes de abrir cualquier herramienta de visualización— el entregable final suele ser más simple de lo que cualquiera hubiera pedido al inicio: menos métricas, menos filtros, una sola vista que responde directamente la pregunta que motivó el proyecto. Eso no es un fenómeno accidental ni una coincidencia de proyectos fáciles: es la consecuencia natural de construir con un destino claro en vez de construir por si acaso.

Lo difícil de esta secuencia no es técnico, es organizacional, y por eso cuesta tanto adoptarla de forma sistemática: supone que alguien, antes de que exista ninguna herramienta que mostrar, esté dispuesto a decir "todavía no sabemos qué decisión vamos a apoyar con esto" en una sala donde hay presión por mostrar avance rápido. Decir eso no se siente como progreso. Pero cada vez que se omite esa conversación incómoda, el costo no desaparece: simplemente se traslada, semanas después, a un dashboard completo que nadie abre, y a la pregunta —ahora mucho más cara de responder— de por qué.

## Fuentes

- [Ten red flags signaling your analytics program will fail](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/ten-red-flags-signaling-your-analytics-program-will-fail) — McKinsey & Company
- [Why So Many Data Science Projects Fail to Deliver](https://sloanreview.mit.edu/?p=89658) — MIT Sloan Management Review
- [A new era in BI: Overcoming low adoption to make smart decisions accessible for all](https://www.ibm.com/think/insights/business-intelligence-adoption) — IBM Think, vía Gartner
