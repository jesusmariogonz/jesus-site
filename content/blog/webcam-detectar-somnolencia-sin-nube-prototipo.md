---
titulo: '¿Puede una webcam detectar la somnolencia sin mandar tu cara a la nube? Construí el prototipo para averiguarlo'
fecha: 2026-12-03
categoria: ia
mundo: ia-nueva-economia
tags:
  - Visión por computadora
  - MediaPipe
  - Detección de somnolencia
  - Privacidad por diseño
  - Procesamiento local
  - Streamlit
  - Python
  - Proyecto propio
resumen: 'Construí RoadSense AI, un prototipo que usa la webcam de una laptop para estimar fatiga y distracción de un conductor y las resume en un puntaje de riesgo de 0 a 100 que se explica señal por señal. Todo corre en local, no guarda video y no identifica a nadie. Medí con una persona y una cámara: cuento qué funcionó y qué no.'
tesis: 'Un monitor de somnolencia se puede construir para que corra en local, explique cada puntaje y decida por duración y no por cuadros sueltos; lo difícil no es detectar un ojo cerrado sino saber cuándo creerle a la señal. Con una persona y una cámara, las mediciones obligaron a corregir dos decisiones de diseño; sin más personas y condiciones no se puede afirmar que el sistema generalice.'
datosClave:
  - valor: '0,30 → 0,04'
    etiqueta: 'EAR (apertura del ojo) con los ojos abiertos frente a cerrados'
    periodo: '4 s por fase'
    fuente: 'Sonda propia, 1 persona y 1 cámara'
  - valor: '0,01 → 0,82'
    etiqueta: 'MAR (apertura de la boca) en reposo frente a un bostezo'
    periodo: '4 s por fase'
    fuente: 'Sonda propia, 1 persona y 1 cámara'
  - valor: '26%'
    etiqueta: 'De los cuadros sin rostro detectado con la cabeza hacia abajo (31 de 120)'
    periodo: '4 s'
    fuente: 'Sonda propia, 1 persona y 1 cámara'
gancho: 'El modelo perdió mi rostro en 26% de los cuadros justo cuando incliné la cabeza hacia abajo: la señal más importante de somnolencia. Así cambió el diseño de RoadSense AI, un monitor de conductor que corre 100% en una laptop.'
descripcionSocial: |
  Construí un prototipo de IA que estima fatiga y distracción al volante usando únicamente la webcam de una laptop. Todo corre 100% en local: sin nube y sin enviar video a servicios externos.

  Lo probé conmigo mismo y estos fueron algunos hallazgos:

  • Ojos abiertos vs. cerrados: 0,30 → 0,04
  • Con la cabeza hacia abajo, el detector perdió mi rostro en 26% de los cuadros
  • Un bostezo prolongado puede interpretarse también como un cierre de ojos

  Lo interesante no fue solamente hacerlo funcionar, sino medir dónde falla.

  Este es un prototipo, no un sistema certificado. Una persona y una cámara no son suficientes para hablar de precisión generalizable; justamente por eso documenté también sus limitaciones.

  Proyecto, código y metodología:
  jgonzalez.app/proyectos/driver-monitoring

  #InteligenciaArtificial #VisionPorComputadora #ComputerVision #MediaPipe #Python #EdgeAI #PrivacyByDesign
imagen: /blog/portadas/webcam-detectar-somnolencia-sin-nube-prototipo.jpg
postura:
  pregunta: '¿Tiene sentido aceptar una cámara que vigile tu rostro dentro del auto si el procesamiento es local y no se guarda video?'
  aFavor: 'Si el procesamiento es local, no identifica a la persona y no conserva imágenes, el riesgo de privacidad es mínimo frente al beneficio de un aviso a tiempo cuando alguien se está durmiendo al volante.'
  enContra: 'Una cámara apuntando al conductor normaliza la vigilancia: lo que hoy es local puede dejar de serlo con una actualización o una exigencia de un empleador o una aseguradora, y un sistema con falsos positivos enseña a ignorar las alertas.'
---

La pregunta es sencilla de formular y incómoda de responder: ¿puede una cámara común, en una laptop, estimar si alguien se está durmiendo o distrayendo, **sin enviar su rostro a ningún servidor**? Para averiguarlo construí un prototipo, RoadSense AI, y lo medí conmigo como único sujeto de prueba. Esta nota cuenta cómo funciona, qué midió y, sobre todo, dónde se equivocó.

Un aviso antes de seguir: es un **prototipo de demostración**, no un sistema certificado de seguridad automotriz, y no debe usarse como único mecanismo para prevenir accidentes.

![El dashboard del prototipo con el celular junto a la oreja detectado: riesgo 51 de 100 en WARNING y las métricas de esa ventana](/proyectos/driver-monitoring/dashboard-celular.jpg)

*La captura muestra PERCLOS en 48% con los ojos abiertos: es la lectura de una ventana de 60 s, no del instante.*

## Qué construí

El sistema toma el video de la webcam y, de cada cuadro, extrae solo números: qué tan abiertos están los ojos (EAR), qué tan abierta está la boca (MAR) y hacia dónde apunta la cabeza. Esos números pasan por un análisis temporal y un motor de riesgo que produce un puntaje de 0 a 100. Todo corre en la propia máquina: el video no sale de ella, no se guarda y no hay reconocimiento de identidad. Lo único que se almacena, en una base SQLite local, son eventos con sus métricas.

La decisión de diseño que más importa es esta: **nada se decide por un cuadro aislado**. Un parpadeo dura menos de medio segundo y no es una alarma; un cierre de ojos de entre 1 y 2 segundos ya es prolongado; desde los 2 segundos es crítico. Un bostezo exige una boca muy abierta durante al menos 1,5 segundos, y una distracción exige una cabeza girada más de 25° (o inclinada más de 20°) durante al menos 2 segundos. El puntaje suma puntos por cada señal activa, se suaviza en el tiempo para que un solo cuadro no lo mueva, y cada resultado trae el desglose de qué señal aportó cuántos puntos. No hay aprendizaje automático propio: los pesos son decisiones de diseño que se pueden leer y cambiar.

## Qué medí

Escribí una sonda de consola que me guía por fases (mirar al frente, cerrar los ojos, bostezar, girar la cabeza, inclinarla hacia arriba y hacia abajo) e imprime las métricas reales. **Una persona, una webcam de laptop, 4 segundos por fase.** Con los ojos abiertos, el EAR fue de 0,30; con los ojos cerrados, de 0,04. La boca en reposo dio 0,01 y en un bostezo 0,82. Un giro de cabeza a la derecha dio alrededor de +43° y a la izquierda alrededor de −36°. Esa separación es limpia en mi caso, pero es el caso de una cara y una cámara.

## Lo que las mediciones cambiaron

Dos hallazgos cambiaron el diseño:

- **Con la cabeza hacia abajo, el modelo perdió mi rostro en 26% de los cuadros** (31 de 120). Con la lógica inicial, un cabeceo profundo —justo la señal más importante de somnolencia— hacía que el sistema dejara de ver rostro y el riesgo bajara. Ahora, si el rostro se pierde cuando la cabeza ya estaba desviada, el sistema mantiene esa postura 2 segundos.
- **El signo del ángulo de inclinación estaba invertido** respecto de lo que esperaba. La detección usa valor absoluto, así que no cambiaba el resultado, pero sí lo que se ve en pantalla; lo corregí.

Hay además dos observaciones que **no resolví**: con la cabeza muy girada el EAR sube por perspectiva (0,41 a 0,52), así que detectar ojos cerrados es menos fiable en esa postura; y un bostezo entrecierra los ojos, por lo que un bostezo largo puede contar también como cierre ocular.

## El celular: una corrección en el camino

Agregué detección de uso del celular con dos señales: la postura (cabeza inclinada hacia abajo con los ojos abiertos, sostenida) y un detector de objetos local que busca un celular en cuadro. La primera sonda del detector dio "celular" en 94% de las corridas de una fase en la que pretendía no tener ninguno; no pude confirmar la causa (pudo haber un celular a la vista), así que lo dejé **desactivado por defecto**. Con la escena despejada, una segunda sonda dio 0% de detecciones en las dos fases en que no había celular a la vista y también 0% con el celular quieto sobre la mesa (no puedo asegurar que estuviera dentro de cuadro), 96% con el celular en la mano frente a la cámara y solo 11% con el celular junto a la cara, donde la mano y la cabeza lo tapan. Y la señal que mejor separó "leer el celular" de las demás fue la inclinación de la cabeza (−21° frente a −3°), no la mirada.

## Dónde termina el hecho y empieza la interpretación

Es un hecho que, en mis sondas, el EAR pasó de 0,30 a 0,04 al cerrar los ojos, que el MAR pasó de 0,01 a 0,82 al bostezar, que el modelo perdió el rostro en 26% de los cuadros con la cabeza hacia abajo y que el panel marcó 5 cuadros por segundo durante la grabación de la demostración (con el detector de celular activo y la grabación de pantalla a 1080p corriendo a la vez; no separé cuánto se debe a cada cosa). También es un hecho que las más de cien pruebas automáticas del proyecto usan datos sintéticos: prueban la lógica, no validan el sistema con personas.

Mi lectura es que lo difícil de este tipo de sistema no es detectar un ojo cerrado, sino decidir cuándo creerle a la señal: el tiempo, la postura y los huecos de detección importan más que el valor de un cuadro. Y creo que el diseño local y explicable es viable. Pero esa es una lectura con una persona y una cámara: no sé cómo se comporta con otros rostros, con lentes, con poca luz o con otros ángulos de cámara, y no hay una cifra de precisión que respalde nada más fuerte.

## Dónde verlo

El expediente completo, con el video de la demostración, el código, las pruebas y todas las mediciones, está en la [página de RoadSense AI](/proyectos/driver-monitoring). El código fuente está en el [repositorio del sitio](https://github.com/jesusmariogonz/jesus-site/tree/main/driver-monitor).

*Fuentes: mediciones propias con la sonda de consola del proyecto (una persona, una webcam de laptop, Fedora 39), documentadas en [las notas de MediaPipe del repositorio](https://github.com/jesusmariogonz/jesus-site/blob/main/driver-monitor/docs/mediapipe-notas.md).*
