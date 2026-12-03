# EVOLVE — Neural Evolution Lab · instrucciones del proyecto (guardadas, aún sin ejecutar)

> **Estado:** pendiente (en cola). Instrucciones originales del autor, guardadas tal cual el 2026-12-03. **Todavía no se ha construido nada.** En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Para arrancar** (en la sesión creada para este proyecto): *"Lee `docs/proyectos/evolve-neuroevolution-lab-instrucciones.md` completo, inspecciona el repo y presenta la arquitectura propuesta antes de implementar."*

---

## Contexto del sitio: cómo se desarrollan los proyectos en jgonzalez.app

Esta sección NO viene de las instrucciones originales: resume las convenciones que ya siguen los proyectos independientes publicados (Pricing científico, Analizador de Pareto, Tesis RAG y RoadSense AI). **Verifícalas inspeccionando el repo antes de asumirlas.**

- **Sitio:** Next.js 15 (App Router) + React 19, JavaScript, deploy automático en Vercel al hacer push a `main`. No hay librería de gráficas instalada (`package.json` trae `framer-motion`, pero no Chart.js ni Recharts); si EVOLVE agrega una dependencia, justifícalo, y considera Canvas/SVG propio para las gráficas.
- **Catálogo:** `lib/proyectos.js`. Los proyectos anunciados pero no construidos viven en `PROYECTOS_PROXIMOS` (tipo `"proximamente"`) y no entran al mapa, al contador ni al home. Al terminar EVOLVE, mover su entrada a `PROYECTOS` con `tipo: "independiente"`, `detalleUrl: "/proyectos/evolve"`, `num`, `corto`, `nombre`, `descripcion`, `chips`, `problema`, `contexto`, `solucion`, `arquitectura`, `rol`, `impacto`, y quitarla de `PROYECTOS_PROXIMOS`. Revisa cómo cambian el contador y el mapa (`ProjectsMap`, `FeaturedProjects`) antes de mover la entrada.
- **Imagen de tarjeta:** `public/images/proyectos/<id>.jpg` (1200×675, generada con IA, sin texto). Ya existe `evolve-neuroevolution-lab.jpg`.
- **Código y datos del proyecto:** `proyectos-propios/<slug>/` (scripts, JSON/CSV reales). Los resultados que muestra la página se leen de archivos generados por el propio código ("nada se inventa a mano"; ver `lib/analizadorPareto.js`). Los archivos descargables o servidos al navegador van en `public/proyectos/<slug>/`.
- **Página de expediente:** `app/proyectos/<slug>/page.js` con `metadata` (title, description, canonical, openGraph vía `absUrl` de `@/lib/site`), enlace "← Proyectos", etiqueta "Proyecto independiente · reproducible", bloque **"En una mirada"** (clases `article-highlights article-highlights--top`, `highlights-grid`, `highlight-item`) y secciones con clase `pc-page`. Toma como modelo `app/proyectos/analizador-pareto/page.js` y `app/proyectos/driver-monitoring/page.js`.
- **Componentes cliente** en `components/` (por ejemplo `components/evolve/…`) con `"use client"`; la lógica de simulación/evolución en módulos JS puros, sin React, para poder probarlos con Node.
- **Honestidad de resultados (regla del sitio):** distinguir siempre resultados reales de valores ilustrativos; nunca cifras inventadas; declarar limitaciones; no afirmar más de lo que el experimento sostiene.
- **Nota anclada en el blog:** los proyectos publicados suelen tener una nota del blog que los ancla (por ejemplo, RoadSense AI con su nota sobre somnolencia). Si se publica una, sigue las reglas de `CLAUDE.md` (campos `postura`, `tesis` de 40–80 palabras, `datosClave` de hasta 4, portada generada con `scripts/portada_ia.py`, tarjeta social con `scripts/social_card.py`) y avisa al usuario antes de publicarla.
- **Git:** trabaja en una rama propia (`evolve-neuroevolution-lab`), commits con `git add` de archivos específicos (nunca `git add -A`), verifica `git config user.email` (debe ser `noreply@anthropic.com`) y no cambies la identidad de git. No empujes a `main` ni abras PR sin que el usuario lo pida. Antes de modificar cualquier archivo existente, revisa que no sea de otro proyecto.
- **Verificación:** `npx next build` debe compilar; hay un aviso previo e inocuo de `buscarProducto` que no es de este proyecto. Para ver la página en local: `next start` y capturas con Playwright (ya instalado en el entorno).

---

PROMPT — BUILD EVOLVE: NEUROEVOLUTION LAB

Actúa como un equipo senior compuesto por:

* AI Research Engineer especializado en Neuroevolution.
* Game Developer especializado en simulaciones 2D.
* Frontend Engineer especializado en experiencias visuales interactivas.
* UX/UI Designer especializado en productos tecnológicos de alto nivel.

Quiero desarrollar un proyecto llamado EVOLVE — Neural Evolution Lab, una simulación visual e interactiva de inteligencia artificial que demuestre cómo agentes autónomos pueden aprender a conducir mediante neuroevolución, sin recibir instrucciones explícitas de cómo recorrer una pista.

El proyecto será publicado en mi sitio personal jgonzalez.app, dentro de la sección de proyectos.

## 1. CONCEPTO PRINCIPAL

Construir una simulación 2D en tiempo real donde entre 50 y 100 vehículos autónomos intentan recorrer una pista de carreras.

Cada vehículo tiene una pequeña red neuronal que recibe información de sensores virtuales y decide cómo conducir.

Inicialmente, los vehículos no saben conducir:

* Chocan contra las paredes.
* Se salen de la pista.
* Giran incorrectamente.
* No completan las curvas.

Mediante un algoritmo de neuroevolución, las siguientes generaciones deben mejorar progresivamente su desempeño.

El objetivo es observar cómo emerge un comportamiento inteligente a partir de selección, reproducción y mutación.

IMPORTANTE: La evolución debe ser real. No simular artificialmente mejoras ni utilizar animaciones predefinidas para aparentar aprendizaje.

## 2. SIMULACIÓN VISUAL

La simulación debe ser el elemento principal de la experiencia.

Diseñar una pista de carreras vista desde arriba (top-down), con:

* Circuito cerrado.
* Curvas y rectas.
* Límites claramente definidos.
* Zona de salida.
* Checkpoints.
* Indicadores de progreso.

Vehículos:

* Entre 50 y 100 agentes simultáneos.
* Diferentes colores.
* Movimiento independiente.
* Dirección, aceleración y velocidad.
* Colisiones reales contra los límites.
* Eliminación de vehículos cuando colisionan o agotan su tiempo.
* Indicador visual del mejor agente.

Sensores:
Cada automóvil tendrá cinco o más sensores de distancia tipo ray casting.
Los sensores deben visualizarse mediante líneas que salen del vehículo y detectan las paredes de la pista.

Permitir activar y desactivar la visualización de sensores.

La simulación debe ejecutarse en tiempo real y tener animaciones fluidas.

## 3. MOTOR DE INTELIGENCIA ARTIFICIAL

Implementar una red neuronal pequeña para cada vehículo.

Entradas:

* Distancias detectadas por sensores.
* Velocidad actual.
* Dirección relativa de la pista.
* Información de progreso.

Capas:

* Capa de entrada.
* Una o dos capas ocultas.
* Capa de salida.

Salidas:

* Steering: dirección.
* Throttle: aceleración.
* Brake: frenado.

Implementar un algoritmo genético que incluya:

1. Inicialización aleatoria de redes neuronales.
2. Evaluación del desempeño de cada vehículo.
3. Cálculo de fitness.
4. Selección de los mejores individuos.
5. Reproducción mediante crossover.
6. Mutación de pesos neuronales.
7. Creación de una nueva generación.
8. Repetición del proceso.

Investigar e implementar una arquitectura inspirada en NEAT (NeuroEvolution of Augmenting Topologies), o una variante simplificada si resulta más apropiada para el alcance del prototipo.

Documentar claramente qué algoritmo se implementó y qué elementos de NEAT se incorporaron. No afirmar que es NEAT completo si no lo es.

## 4. SISTEMA DE FITNESS

Diseñar una función de evaluación que considere:

* Distancia recorrida.
* Checkpoints alcanzados.
* Tiempo de supervivencia.
* Velocidad promedio.
* Penalización por colisiones.
* Penalización por quedarse detenido.
* Penalización por abandonar la pista.

Evitar que el modelo aprenda comportamientos triviales, como quedarse quieto o dar vueltas sin avanzar.

El fitness debe permitir comparar objetivamente generaciones.

## 5. INTERFAZ Y EXPERIENCIA VISUAL

Quiero una interfaz de calidad premium, inspirada en laboratorios de investigación de inteligencia artificial, simuladores autónomos y videojuegos de carreras.

Estética:

* Dark mode.
* Fondo negro o gris grafito.
* Acentos verdes, azules y naranjas.
* Tipografía moderna.
* Paneles minimalistas.
* Gráficos en tiempo real.
* Animaciones fluidas.
* Diseño responsive.

La pantalla principal debe tener:

**A. SIMULATION VIEW** — El circuito debe ocupar aproximadamente el 70% de la pantalla.

**B. EVOLUTION CONTROL** — Panel lateral con:

* Current Generation.
* Population Size.
* Best Fitness.
* Average Fitness.
* Survival Rate.
* Completed Laps.
* Best Distance.

**C. EVOLUTION CHART** — Gráfico de evolución que muestre:

* Mejor fitness por generación.
* Fitness promedio.
* Evolución histórica.

**D. NEURAL NETWORK VISUALIZATION** — Representar gráficamente la red neuronal del mejor vehículo. Mostrar:

* Neuronas.
* Conexiones.
* Pesos positivos y negativos.
* Activación de neuronas en tiempo real.

**E. GENERATION HISTORY** — Mostrar una línea de tiempo con el desempeño de generaciones anteriores.

## 6. CONTROLES INTERACTIVOS

Implementar:

* START SIMULATION.
* PAUSE.
* RESET.
* NEXT GENERATION.
* SPEED CONTROL (1x, 2x, 5x, 10x).
* POPULATION SIZE.
* TOGGLE SENSORS.
* SHOW BEST AGENT.
* SHOW ALL AGENTS.

Agregar un modo DEMO que ejecute automáticamente generaciones consecutivas.

Permitir modificar algunos parámetros del algoritmo:

* Mutation Rate.
* Mutation Strength.
* Population Size.
* Elitism.
* Selection Pressure.

Los cambios deben tener efecto real en la evolución.

## 7. MOMENTO WOW: EVOLUTION COMPARISON

Esta funcionalidad es prioritaria.

Permitir comparar visualmente:

* Generación 1.
* Generación 10.
* Generación 25.
* Generación 50.

Mostrar cómo cambia el comportamiento de los agentes.

Si es técnicamente viable, almacenar los mejores individuos de cada generación y permitir reproducir sus recorridos.

La comparación debe demostrar visualmente el aprendizaje y no depender de videos pregrabados.

## 8. ARQUITECTURA TÉCNICA

Construir una aplicación completamente local en el navegador.

Preferencias:

* JavaScript o TypeScript.
* Canvas 2D para simulación.
* React si encaja con la arquitectura existente.
* Motor neuronal implementado en JavaScript/TypeScript.
* Algoritmo genético implementado localmente.
* Chart.js o Recharts para métricas.

No utilizar:

* APIs de pago.
* Servicios externos de IA.
* Backend obligatorio.
* Bases de datos.
* Dependencias de GPU.
* Modelos preentrenados.

La simulación debe funcionar sin conexión después de cargar la aplicación.

Separar claramente:

* Physics Engine.
* Neural Network Engine.
* Evolution Engine.
* Fitness Evaluation.
* Rendering Engine.
* UI Components.

Evitar bloquear el hilo principal. Evaluar Web Workers para ejecutar la evolución y mantener la interfaz fluida.

## 9. REPRODUCIBILIDAD CIENTÍFICA

El proyecto no debe quedarse en una demostración visual.

Agregar un apartado EXPERIMENT CONFIGURATION:

* Número de individuos.
* Número de generaciones.
* Mutation Rate.
* Mutation Strength.
* Método de selección.
* Fitness Function.
* Random Seed.

Permitir repetir un experimento con la misma semilla y configuración.

Agregar exportación de resultados en JSON y CSV.

Documentar:

* Metodología.
* Hipótesis.
* Algoritmo.
* Variables.
* Métricas.
* Limitaciones.
* Resultados observados.

Distinguir entre resultados reales del experimento y valores ilustrativos.

## 10. EXPERIENCIA DE USUARIO

La experiencia debe comenzar inmediatamente con una simulación visual atractiva.

No quiero que el visitante tenga que leer documentación para entender el proyecto.

Al ingresar debe ver:

1. Una pista.
2. Los vehículos intentando conducir.
3. Las colisiones.
4. Las métricas.
5. La generación actual.

Agregar un pequeño texto explicativo:

"These agents were not taught how to drive. They learned through evolution."

La documentación técnica debe estar disponible en una sección secundaria.

## 11. RENDIMIENTO

Objetivos:

* 60 FPS como objetivo de renderizado.
* 100 vehículos simultáneos.
* Simulación fluida en laptops convencionales.
* Controles responsivos.
* Sin bloqueos de interfaz.
* Adaptación a pantallas móviles, aunque la experiencia principal esté optimizada para escritorio.

Si el rendimiento disminuye, implementar reducción adaptativa de calidad gráfica sin comprometer la lógica de aprendizaje.

## 12. CRITERIOS DE ACEPTACIÓN

El proyecto solamente estará terminado cuando:

1. Se puedan ejecutar al menos 50 vehículos simultáneos.
2. Cada vehículo tenga su propia red neuronal.
3. Los sensores detecten correctamente los límites.
4. Las colisiones sean funcionales.
5. El fitness se calcule realmente.
6. Los mejores individuos sean seleccionados.
7. Las mutaciones modifiquen efectivamente las redes neuronales.
8. Las generaciones siguientes se construyan a partir de las anteriores.
9. Se observe una mejora de desempeño en experimentos reproducibles, cuando la configuración y el problema lo permitan.
10. Se puedan comparar generaciones.
11. Los gráficos reflejen resultados reales.
12. La aplicación funcione sin backend ni APIs externas.

## 13. FORMA DE TRABAJO

Antes de desarrollar:

1. Inspecciona el repositorio y la arquitectura actual de jgonzalez.app.
2. Identifica las tecnologías y convenciones existentes.
3. Revisa cómo están construidos los demás proyectos.
4. Propón una arquitectura compatible con el sitio.
5. No modifiques otras secciones ni proyectos existentes.

Después desarrolla el proyecto completo.

No entregues solamente un mockup, una imagen, un prototipo visual estático o una simulación con resultados inventados.

Quiero una aplicación funcional, interactiva y técnicamente reproducible.

Al finalizar:

* Ejecuta pruebas.
* Corrige errores.
* Verifica rendimiento.
* Comprueba que las métricas correspondan a datos reales.
* Documenta cómo ejecutar el proyecto.
* Entrega un resumen de arquitectura y decisiones técnicas.

## OBJETIVO FINAL

Construir una experiencia visual impresionante que permita a cualquier persona observar cómo una población de agentes autónomos desarrolla habilidades de conducción mediante neuroevolución.

El visitante debe poder entrar, presionar START y observar cómo una inteligencia artificial aprende a conducir sin que nadie le haya enseñado explícitamente cómo hacerlo.
