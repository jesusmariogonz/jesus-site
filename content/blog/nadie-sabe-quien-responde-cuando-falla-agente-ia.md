---
titulo: 'Nadie sabe quién responde cuando falla el agente de IA: lo que se repite en cada proyecto que despliega algo "autónomo"'
fecha: 2026-12-03
categoria: leadership
mundo: notas-de-campo
tags:
  - Agentes de IA
  - Gobernanza de IA
  - Gestión de proyectos
  - Cultura organizacional
  - Adopción de IA
  - Gestión de riesgo
  - Liderazgo técnico
resumen: 'Una encuesta de Gartner a 298 líderes de infraestructura y operaciones encontró que 95% tuvo al menos un incidente relacionado con agentes de IA en los últimos doce meses, y que 57% considera que su gobernanza actual es débil para prevenirlo. El patrón que explica esa brecha no es técnico: es organizacional, y se repite en proyecto tras proyecto.'
tesis: 'Que 95% de las organizaciones encuestadas por Gartner haya tenido al menos un incidente de IA agéntica en el último año, y que 57% califique su propia gobernanza como débil, son datos de una encuesta; que la causa de fondo sea casi siempre la misma —nadie fue designado, antes del despliegue, como responsable de lo que el agente haga mal— es una interpretación basada en un patrón que se repite en proyectos distintos, no algo que la encuesta de Gartner mida directamente.'
datosClave:
  - valor: '95%'
    etiqueta: 'De 298 líderes de infraestructura y operaciones encuestados tuvo al menos un incidente ligado a agentes de IA en los últimos 12 meses'
    periodo: 'Encuesta de campo jun-jul 2026'
    fuente: 'Gartner'
  - valor: '57%'
    etiqueta: 'De esos mismos líderes considera que la gobernanza de IA de su organización es débil'
    fuente: 'Gartner'
  - valor: '96% vs. 40%'
    etiqueta: 'De 428 líderes de ingeniería cree que la IA mejoró sus resultados, pero solo 40% lo mide con una comparación controlada (equipos con IA vs. sin IA)'
    fuente: 'Uplevel'
gancho: 'Un agente de IA falló en producción. La pregunta que casi nadie puede responder de inmediato no es qué pasó, sino quién, específicamente, tenía la obligación de haberlo visto venir.'
imagen: /blog/portadas/nadie-sabe-quien-responde-cuando-falla-agente-ia.jpg
socialImagen: /blog/social/nadie-sabe-quien-responde-cuando-falla-agente-ia.jpg
postura:
  pregunta: '¿El problema de gobernanza de los agentes de IA en las empresas es sobre todo un problema de madurez técnica —falta de herramientas de monitoreo, de logging, de sandboxing— que se resuelve con más inversión en infraestructura, o es sobre todo un problema de asignación de responsabilidad organizacional que ninguna herramienta puede sustituir?'
  aFavor: 'Muchas organizaciones despliegan agentes de IA sin observabilidad básica —sin logs de qué decisiones tomó el agente, sin límites explícitos de qué puede y no puede hacer sin aprobación humana—; invertir en esa infraestructura de monitoreo reduce directamente la probabilidad de un incidente, incluso sin resolver nada sobre quién es responsable de qué.'
  enContra: 'La mejor infraestructura de monitoreo del mundo no sirve si, cuando una alerta se dispara, nadie tiene claro si debe actuar, escalar, o ignorarla porque "no es su sistema"; el patrón que describe Gartner —incidentes que ocurren a pesar de que la mayoría de estas organizaciones ya tiene algún tipo de herramienta de IA— sugiere que el cuello de botella no es la tecnología de supervisión, sino la decisión organizacional de quién la opera y con qué autoridad.'
---

Hace unas semanas estuve en una reunión donde alguien preguntó, de forma casi retórica, "¿y quién revisa lo que hace el agente antes de que se ejecute?". Hubo un silencio de varios segundos. No porque la respuesta fuera complicada, sino porque nadie en la sala —ni el equipo que lo construyó, ni el equipo que lo usaba, ni la persona que lo había aprobado meses atrás— tenía una respuesta clara. Cada uno asumía que alguien más se estaba encargando de esa parte.

Ese silencio es, casi palabra por palabra, lo que una encuesta reciente de Gartner describe con números. A 298 líderes de infraestructura y operaciones en Estados Unidos y el Reino Unido, encuestados en el verano de 2026, se les preguntó si habían tenido algún incidente relacionado con agentes de IA en los últimos doce meses. 95% dijo que sí. Cuando se les preguntó si consideraban que la gobernanza actual de su organización era adecuada para prevenir ese tipo de incidentes, 57% dijo que no, que era débil. Gartner proyecta que, si ese patrón no cambia, 40% de las organizaciones de infraestructura y operaciones sufrirá interrupciones de servicio que consideraría "críticas para el negocio" relacionadas con IA agéntica para 2028.

Lo que vale la pena notar de ese dato no es el porcentaje de incidentes —cualquier tecnología nueva, desplegada a esa velocidad, va a generar fallas—. Lo que vale la pena notar es la brecha entre adopción y gobernanza: casi todas estas organizaciones ya tienen agentes de IA haciendo cosas en producción, y más de la mitad de ellas sabe, explícitamente, que no tiene la estructura para supervisarlos bien. No es un secreto que se descubre después del incidente. Es una condición que la propia organización puede nombrar de antemano, y que despliega de todos modos.

## El patrón que se repite, no es técnico

He visto esta misma dinámica en proyectos muy distintos entre sí, y el denominador común casi nunca es la calidad del modelo o de la herramienta. Es que el proceso de aprobación para desplegar algo "autónomo" —un agente que ejecuta acciones sin que una persona confirme cada paso— casi siempre se diseñó para responder una pregunta distinta a la que en realidad importa.

La pregunta que normalmente se responde antes de aprobar un despliegue es "¿funciona esto en las pruebas que hicimos?". Es una pregunta razonable, y casi siempre la respuesta es sí: los casos de prueba se eligen, de forma natural, para representar los escenarios donde el sistema se desempeña bien. La pregunta que casi nunca se responde con la misma rigurosidad es "¿quién, específicamente, tiene la obligación de actuar cuando este sistema haga algo fuera de ese rango de pruebas, y qué autoridad tiene esa persona para detenerlo?". Esa segunda pregunta no es técnica. Es una decisión de gobernanza —de asignación de responsabilidad— que ninguna suite de pruebas puede resolver por sí sola, por buena que sea.

Cuando esa decisión no se toma explícitamente, no es que quede sin resolver: queda resuelta por default, de la forma menos útil posible. Por default, la responsabilidad de un sistema automatizado tiende a diluirse entre todas las personas que lo tocaron —quien lo construyó, quien lo aprobó, quien lo opera día a día— sin que ninguna de ellas sienta, de forma individual, que la decisión de intervenir o no le corresponde a ella en el momento en que algo empieza a salir mal. Y para el momento en que algo sale mal lo suficientemente visible como para que alguien reaccione, el costo de la intervención tardía ya es mayor que el que hubiera tenido una intervención temprana.

## La otra mitad del problema: medir mal puede ser peor que no medir

Hay un segundo dato, de una encuesta distinta, que conecta con el mismo patrón desde un ángulo distinto. Uplevel encuestó a 428 líderes de ingeniería y tecnología sobre cómo están midiendo el retorno de sus inversiones en IA. 96% dijo creer que la IA es responsable de mejoras reales en los resultados de su equipo. Pero solo 40% dijo estar usando algo parecido a una comparación controlada —equipos que usan la herramienta contra equipos comparables que no la usan— para verificar esa creencia con algo más sólido que la impresión general.

Esa brecha entre fe y medición no es un defecto moral de quienes responden la encuesta. Es, de nuevo, un problema de diseño organizacional: medir con rigor toma tiempo, requiere que alguien se comprometa de antemano a aceptar un resultado negativo si así sale, y compite por atención contra el impulso natural de reportar que la inversión que uno mismo defendió está funcionando. Nadie diseña, a propósito, un proceso de medición que confirme lo que ya quería creer. Pero si nadie diseña activamente lo contrario —un proceso que podría, de forma genuina, decir que no funcionó— eso es exactamente lo que se obtiene por default.

Y aquí es donde los dos datos de Gartner y Uplevel se encuentran en el mismo punto ciego: una organización que no puede decir con certeza si su agente de IA está generando valor real, tampoco va a poder decir con certeza quién debería responder cuando ese mismo agente falla. Son la misma falta de disciplina de medición y asignación de responsabilidad, aplicada a dos preguntas distintas.

## Por qué el "humano en el loop" no resuelve esto solo

La respuesta reflexiva a este problema, en casi toda conversación de gobernanza de IA que he visto, es "pongamos un humano en el loop". Suena a solución porque es verificable en una lista de requisitos: sí, hay un paso donde una persona revisa antes de que el agente actúe. El problema es que esa frase describe un mecanismo, no una responsabilidad, y las dos cosas no son intercambiables.

Un mecanismo de revisión humana puede existir perfectamente bien en el diagrama de arquitectura y fallar en la práctica por razones completamente predecibles: la persona asignada a revisar tiene, en promedio, quince segundos de atención disponibles por decisión porque está revisando docenas de ellas al día; el sistema está diseñado para que aprobar sea el camino de menor resistencia y rechazar requiera justificación adicional; o, con el tiempo, el historial de aprobaciones correctas genera una confianza que vuelve la revisión cada vez más superficial, hasta que deja de ser una revisión real y se convierte en un clic de trámite. Ese fenómeno —la erosión de la vigilancia humana precisamente porque el sistema automatizado funciona bien la mayoría de las veces— está documentado desde los años ochenta en la literatura sobre automatización en cabinas de avión y salas de control industrial, mucho antes de que existiera la IA generativa. La novedad de los agentes de IA no es que inventen este problema: es que lo reproducen a una velocidad y en una cantidad de dominios distintos —código, atención al cliente, operaciones de TI, finanzas— donde antes no existía ningún mecanismo de revisión en absoluto, ni bueno ni malo.

Por eso "humano en el loop" no es, por sí mismo, una respuesta a la pregunta de gobernanza. Es, en el mejor de los casos, una precondición para que una respuesta real sea posible —y en el peor, una forma de dar por resuelto un problema que en realidad solo se movió de "nadie revisa esto" a "alguien revisa esto, pero nadie verificó si esa revisión significa algo en la práctica".

## Lo que sí cambia el patrón, en los casos donde lo he visto cambiar

En los pocos proyectos donde he visto que esta dinámica no se repite, el cambio no vino de una herramienta de monitoreo mejor —aunque ayuda tenerla—. Vino de que alguien, antes de que el sistema entrara en producción, se sentó a escribir, en una frase simple y verificable, quién tenía la autoridad para pausar el agente, bajo qué condiciones exactas debía hacerlo, y qué pasaba si esa persona no estaba disponible en el momento en que la condición se cumpliera. No es un documento de gobernanza de cincuenta páginas. Es, casi siempre, una sola decisión explícita que nadie quiere tomar porque significa aceptar, por adelantado, que algo puede salir mal y que a esa persona en particular le va a tocar actuar.

Esa decisión es incómoda precisamente porque no se puede delegar a un comité ni a una política general: tiene que recaer en una persona identificable, con nombre y apellido, antes de que el sistema haga algo que nadie anticipó. Las organizaciones que Gartner describe —95% con al menos un incidente, 57% que sabe que su gobernanza es débil— no son, en su mayoría, organizaciones con mala tecnología. Son organizaciones que avanzaron en la adopción más rápido de lo que avanzaron en tomar esa decisión incómoda, y que ahora están descubriendo, incidente por incidente, cuánto les va a costar seguir posponiéndola.

## Fuentes

- [Gartner Says Weak Artificial Intelligence Governance Will Lead to Business-Critical Service Disruptions for 40% of Infrastructure and Operations Organizations by 2028](https://www.gartner.com/en/newsroom/press-releases/2026-11-16-gartner-weak-artificial-intelligence-governance-will-lead-to-business-critical-service-disruptions-for-40-percent-of-infrastructure-and-operations-organizations-by-2028) — Gartner
- [Would You Recognize AI ROI If You Saw It?](https://www.webull.com/news/15899660240077824) — Uplevel, vía PR Newswire
