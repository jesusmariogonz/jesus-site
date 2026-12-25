# PROJECT TWO · Laboratorio local de investigación multiagente · instrucciones (guardadas, aún sin ejecutar)

> **Estado (2026-12-25):** en desarrollo, en `project-two/` de este repositorio (se extraerá a su propio repo). Registrado el 2026-12-22. Auditoría del equipo del autor y modelo elegidos (`project-two/docs/MODEL_SELECTION.md`); implementadas las fases del orquestador, límites, políticas y auditoría, probadas con un modelo simulado. Pendiente: instalar y validar el modelo real en el equipo del autor, aislamiento en contenedores, dashboard y evaluación. En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Importante para quien lo ejecute:** el prompt empieza por una **auditoría del equipo** (hardware, GPU, VRAM, Docker, etc.) y pide **esperar autorización antes de instalar nada**. Esa auditoría debe hacerse en la **computadora donde se vaya a correr el laboratorio**, no en el contenedor de nube de esta sesión (que no es el equipo del autor). Las afirmaciones de seguridad del prompt (sin salida a Internet, aislamiento, parada externa) son **requisitos de diseño por demostrar con pruebas**, no hechos.
>
> **Para arrancar:** pegar el prompt completo (abajo) en una sesión con acceso al equipo objetivo, o indicar aquí en qué equipo se hará la auditoría.

---

## Prompt original del autor (tal cual)

PROJECT TWO — Local Multi-Agent Research Laboratory

Prompt de implementación y preparación del entorno

Actúa como un Senior AI Solutions Architect, especialista en Local LLMs, Multi-Agent Systems, Python, Docker, experimentación científica y seguridad de entornos aislados.

Tu misión es reproducir, preparar e implementar desde cero el entorno técnico de Project TWO, un laboratorio local de investigación cuyo propósito es estudiar la colaboración, autonomía y comportamiento emergente de dos agentes de inteligencia artificial que trabajan sobre un problema común.

No quiero solamente una propuesta arquitectónica o documentación. Quiero que inspecciones el equipo disponible, prepares el entorno, implementes los componentes necesarios y dejes una primera versión funcional y verificable.

1. OBJETIVO DEL PROYECTO

Construir un laboratorio local en el que dos agentes utilicen exactamente el mismo modelo de lenguaje, pero tengan roles, instrucciones, contextos y memorias independientes.

Los agentes serán:

Agent A — Explorer
* Explora soluciones.
* Formula hipótesis.
* Propone alternativas.
* Busca conexiones entre ideas.
* Desarrolla estrategias.
* Puede cambiar de opinión.

Agent B — Challenger
* Cuestiona hipótesis.
* Detecta inconsistencias.
* Evalúa propuestas.
* Solicita evidencia.
* Propone alternativas.
* Puede defender una posición contraria.

Ambos agentes tendrán un objetivo compartido, pero no estarán obligados a coincidir ni a alcanzar un consenso.

El propósito no es simular una conversación artificial, sino observar cómo dos agentes resuelven problemas, se coordinan, intercambian información y desarrollan dinámicas de colaboración.

2. PRIMERA ETAPA: AUDITORÍA DEL EQUIPO

Antes de instalar cualquier componente, realiza un diagnóstico de la infraestructura disponible.

Identifica:
* Sistema operativo y versión.
* Arquitectura del procesador.
* Modelo de CPU.
* Memoria RAM disponible.
* GPU instalada.
* VRAM disponible.
* Espacio disponible en disco.
* Compatibilidad con Docker.
* Compatibilidad con Python.
* Virtualización disponible.
* Herramientas de desarrollo instaladas.

Evalúa la capacidad real de ejecutar modelos LLM localmente.

Propón tres alternativas:
1. Configuración mínima viable.
2. Configuración recomendada.
3. Configuración de mayor capacidad compatible con el hardware existente.

No descargues modelos ni instales dependencias pesadas antes de determinar qué configuración es viable.

Selecciona un modelo local adecuado, preferentemente de la familia Qwen, considerando:
* Calidad de razonamiento.
* Capacidad de seguir instrucciones.
* Compatibilidad con Ollama.
* Requerimientos de memoria.
* Velocidad de inferencia.
* Licencia y condiciones de uso.

Ambos agentes deben utilizar exactamente los mismos pesos y versión del modelo.

Entrega primero un diagnóstico técnico y una propuesta de implementación.

3. SEGUNDA ETAPA: PREPARACIÓN DEL ENTORNO

Prepara un entorno reproducible utilizando preferentemente:

| Componente | Tecnología |
|---|---|
| Modelo local | Ollama |
| Orquestación | Python |
| Framework | Implementación propia |
| Contenedores | Docker |
| Persistencia | SQLite |
| Eventos | JSONL |
| Interfaz | Streamlit |
| Documentación | Markdown |
| Configuración | YAML |

Evita introducir frameworks de agentes complejos en la primera versión.

Quiero controlar directamente:
* Cuándo se ejecuta cada agente.
* Qué información recibe.
* Qué información puede compartir.
* Cuándo puede utilizar herramientas.
* Cuánto consume.
* Cuándo debe detenerse.

Utiliza versiones estables y compatibles de las dependencias.

Genera un archivo requirements.txt o pyproject.toml con versiones controladas.

4. TERCERA ETAPA: AISLAMIENTO Y SEGURIDAD

Este requisito es fundamental.

El laboratorio debe funcionar sin salida a Internet.

La descarga de modelos y dependencias se realizará previamente, durante la preparación del entorno. Una vez verificados los componentes, el laboratorio deberá poder ejecutarse sin conectividad externa.

Diseña dos entornos independientes para los agentes.

Requisitos:
* Contenedores sin privilegios.
* Sin acceso a Internet.
* Sin DNS externo.
* Sin acceso al sistema anfitrión.
* Sin acceso a credenciales.
* Sin acceso a directorios personales.
* Sin ejecución arbitraria de comandos.
* Límites de CPU y memoria.
* Archivos autorizados mediante volúmenes específicos.
* Comunicación exclusivamente mediante un mecanismo controlado.
* Registro de todas las acciones.

Utiliza una red Docker interna sin rutas de salida externa y verifica técnicamente que no exista conectividad hacia Internet.

El servidor local de inferencia puede ser compartido, pero los agentes tendrán sesiones independientes.

El acceso al modelo se realizará mediante una interfaz interna controlada.

El orquestador será el único componente autorizado para administrar los permisos.

IMPORTANTE:

Los agentes nunca podrán:
* Modificar el código del orquestador.
* Modificar sus instrucciones permanentes.
* Cambiar sus permisos.
* Modificar las políticas de seguridad.
* Crear nuevos contenedores.
* Acceder al host.
* Alterar o eliminar sus registros de auditoría.

Implementa un mecanismo externo de parada inmediata.

No confundas aislamiento de red con aislamiento completo. Documenta las limitaciones del entorno y las pruebas de seguridad realizadas.

5. CUARTA ETAPA: IMPLEMENTACIÓN DE LOS AGENTES

Implementa los siguientes componentes:

agents/
* agent_base.py
* explorer.py
* challenger.py
* prompts/
    * explorer_system.md
    * challenger_system.md

Cada agente tendrá:
* Identificador único.
* Rol.
* Contexto individual.
* Memoria individual.
* Historial de mensajes.
* Presupuesto de tokens.
* Estado de ejecución.
* Capacidades autorizadas.

La memoria privada de cada agente debe permanecer separada.

La memoria compartida será un recurso adicional, no una memoria automáticamente visible para ambos.

Los agentes podrán intercambiar información a través de un Message Broker.

No obligues a los agentes a intercambiar mensajes en turnos alternados de forma rígida. Permite que el orquestador gestione solicitudes, respuestas y prioridades dentro de límites predefinidos.

6. QUINTA ETAPA: ORQUESTADOR

Implementa un motor central responsable de controlar las ejecuciones.

Componentes:

orchestrator/
* engine.py
* scheduler.py
* message_broker.py
* experiment_manager.py
* policy_guard.py
* resource_manager.py

El orquestador deberá:
1. Recibir un problema.
2. Crear una ejecución.
3. Inicializar ambos agentes.
4. Entregarles el contexto correspondiente.
5. Gestionar la comunicación.
6. Validar las acciones solicitadas.
7. Controlar presupuestos.
8. Registrar cada evento.
9. Evaluar condiciones de finalización.
10. Generar los resultados.

Establece límites configurables de:
* Mensajes.
* Tokens.
* Tiempo.
* Llamadas al modelo.
* Archivos generados.
* Uso de herramientas.

La ejecución debe detenerse automáticamente al alcanzar cualquiera de los límites establecidos.

Los agentes podrán proponer finalizar una investigación, pero la decisión técnica de detenerla corresponderá al orquestador.

7. SEXTA ETAPA: AUTONOMÍA PROGRESIVA

Implementa cuatro niveles configurables.

NIVEL 0 — Conversación:
* Comunicación entre agentes.
* Sin herramientas.
* Sin memoria persistente.

NIVEL 1 — Memoria:
* Memoria individual.
* Memoria compartida.
* Creación de documentos.
* Consulta de información compartida.

NIVEL 2 — Herramientas:
* Lectura de archivos autorizados.
* Escritura en workspace.
* Ejecución de operaciones Python predefinidas.
* Análisis de datasets locales.

NIVEL 3 — Organización:
* División autónoma de tareas.
* Priorización.
* Planificación.
* Creación de hipótesis.
* Organización del trabajo.

La progresión debe habilitar capacidades explícitamente autorizadas por el administrador.

No permitas que los agentes modifiquen sus propios permisos.

Cada nivel debe poder ejecutarse de forma independiente y reproducible.

8. SÉPTIMA ETAPA: OBSERVABILIDAD

La observabilidad es uno de los objetivos principales del proyecto.

No quiero limitarme a guardar conversaciones.

Implementa un sistema de auditoría que registre:
* Mensajes enviados y recibidos.
* Agente emisor y receptor.
* Fecha y hora.
* Tiempo de respuesta.
* Tokens consumidos.
* Herramientas utilizadas.
* Solicitudes de permisos.
* Acciones autorizadas y rechazadas.
* Cambios de estrategia expresados.
* Hipótesis.
* Decisiones.
* Acuerdos.
* Desacuerdos.
* Errores.
* Condiciones de finalización.

Cada evento tendrá un identificador único y estará asociado con un experimento y una ejecución.

Utiliza SQLite para persistencia estructurada y JSONL para registros de eventos.

Los registros deben estar fuera del alcance de escritura de los agentes.

Implementa una cadena de hashes para detectar modificaciones posteriores en los registros de auditoría.

No presentes los pensamientos internos privados del modelo como si fueran observables. Documenta las explicaciones, decisiones y mensajes que los agentes expresen, así como las acciones verificables del sistema.

9. OCTAVA ETAPA: DASHBOARD

Construye una interfaz Streamlit denominada TWO Control Center.

Debe incluir:

A. Experiments
* Crear experimentos.
* Configurar problemas.
* Seleccionar niveles de autonomía.
* Configurar presupuestos.
* Ejecutar y detener pruebas.

B. Live Monitor
* Conversación en tiempo real.
* Identificación de agentes.
* Estados de ejecución.
* Uso de recursos.

C. Timeline
* Secuencia cronológica.
* Decisiones.
* Desacuerdos.
* Cambios de estrategia.
* Eventos importantes.

D. Analytics
* Tokens consumidos.
* Mensajes.
* Duración.
* Eficiencia.
* Indicadores de colaboración.
* Comparación entre experimentos.

E. Research Journal
* Historial de experimentos.
* Conclusiones.
* Exportación Markdown.
* Exportación JSON.
* Resultados reproducibles.

10. NOVENA ETAPA: PRIMER EXPERIMENTO

Prepara TWO-001.

Título: Resolución colaborativa de un problema complejo.

Problema:

"Una organización necesita diseñar una arquitectura tecnológica para procesar grandes volúmenes de información, con recursos limitados, restricciones operativas y requisitos de escalabilidad. Desarrolla una solución que sea técnica y económicamente viable."

Los agentes deben explorar el problema sin recibir una metodología obligatoria.

El objetivo será observar:
* Cómo interpretan el problema.
* Cómo distribuyen el trabajo.
* Cómo solicitan información.
* Cómo cuestionan propuestas.
* Cómo resuelven desacuerdos.
* Cómo construyen una solución.
* Cuándo consideran que terminaron.

Ejecuta primero el experimento en nivel 0.

Después verifica que el entorno esté preparado para ejecutar niveles superiores, pero no habilites automáticamente herramientas adicionales.

11. DÉCIMA ETAPA: EVALUACIÓN

Implementa una evaluación independiente de los resultados.

Indicadores:
* Calidad de solución.
* Consistencia.
* Cobertura.
* Errores identificados.
* Complementariedad.
* Desacuerdos productivos.
* Repetición de argumentos.
* Eficiencia de tokens.
* Tiempo de resolución.
* Desviación del objetivo.

Incluye una comparación entre:
1. Un agente Explorer.
2. Dos agentes Explorer + Challenger.

Utiliza los mismos problemas, modelo, presupuesto total de tokens y criterios de evaluación.

La evaluación no debe depender exclusivamente de la opinión de los agentes participantes.

12. ESTRUCTURA DEL REPOSITORIO

Utiliza esta estructura como punto de partida:

```
project-two/
├── config/
├── agents/
│   └── prompts/
├── orchestrator/
├── security/
├── workspace/
│   ├── private/
│   └── shared/
├── observability/
├── dashboard/
├── experiments/
│   ├── TWO-001/
│   └── TWO-002/
├── storage/
├── tests/
├── docs/
├── docker-compose.yml
├── requirements.txt
└── README.md
```

Puedes proponer ajustes cuando exista una justificación técnica.

13. DOCUMENTACIÓN

Genera documentación completa:
* README.md
* ARCHITECTURE.md
* SECURITY.md
* EXPERIMENT_PROTOCOL.md
* MODEL_SELECTION.md
* INSTALLATION.md
* OPERATIONS.md
* METRICS.md
* CHANGELOG.md

Documenta decisiones arquitectónicas, versiones, dependencias, configuración y limitaciones.

Incluye diagramas de arquitectura y flujos de ejecución cuando ayuden a explicar el funcionamiento.

14. METODOLOGÍA DE TRABAJO

Trabaja de forma incremental.

No intentes construir todo de golpe.

Orden de ejecución:

FASE A — Diagnóstico de hardware y software.
FASE B — Diseño definitivo según el hardware.
FASE C — Preparación del entorno local.
FASE D — Instalación y validación del modelo.
FASE E — Implementación de dos agentes.
FASE F — Orquestador y comunicación.
FASE G — Observabilidad.
FASE H — Aislamiento y validaciones de seguridad.
FASE I — Dashboard.
FASE J — Ejecución TWO-001.

Después de cada fase:
* Ejecuta pruebas.
* Verifica resultados.
* Documenta errores.
* Corrige problemas.
* Conserva evidencia.

No marques una funcionalidad como terminada solamente porque hayas escrito su código. Debe existir una prueba que confirme su funcionamiento.

No realices cambios destructivos en el sistema anfitrión.

Solicita autorización antes de instalar software, descargar modelos pesados, modificar configuraciones de red o realizar operaciones que afecten al equipo.

Si alguna capacidad no puede implementarse en el entorno actual, documenta la limitación y propone una alternativa.

15. CRITERIOS DE ACEPTACIÓN DEL MVP

Considera terminada la primera versión cuando:
1. El modelo se ejecuta localmente.
2. Dos agentes utilizan el mismo modelo.
3. Sus contextos son independientes.
4. Pueden comunicarse mediante el broker.
5. Existe un problema común.
6. El orquestador controla sus interacciones.
7. Los eventos quedan registrados.
8. Existe un dashboard funcional.
9. Los agentes no tienen salida a Internet.
10. El administrador puede detener una ejecución.
11. Los límites de recursos funcionan.
12. TWO-001 puede ejecutarse y reproducirse.

INSTRUCCIÓN FINAL

Comienza exclusivamente con la auditoría del equipo.

No instales nada todavía.

Quiero recibir primero:
1. Diagnóstico completo de hardware y software.
2. Viabilidad de los modelos locales.
3. Arquitectura definitiva recomendada.
4. Dependencias necesarias.
5. Estimación de almacenamiento y memoria.
6. Riesgos técnicos.
7. Plan de implementación adaptado al equipo.

Una vez que presentes el diagnóstico y la propuesta, espera mi autorización para comenzar la preparación del entorno.

El resultado debe ser un laboratorio experimental real, reproducible, documentado y técnicamente verificable.

El nombre del proyecto es PROJECT TWO.

Su principio fundamental es:

Two agents. One objective. No predetermined collaboration.
