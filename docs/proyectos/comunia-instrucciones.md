# COMUNIA · instrucciones del proyecto (publicado)

> **Estado:** publicado el 2026-12-15 en `/proyectos/comunia` (`app/proyectos/comunia/page.js`, entrada en `PROYECTOS` de `lib/proyectos.js`, tipo `hackaton`). Abajo, el prompt original del autor, guardado tal cual. Decisiones al publicar: no se usó la foto de la premiación ni la captura `12_demo_7` (muestran nombres y matrículas de terceros); el video se recortó a la pantalla del prototipo y a las respuestas del autor; las métricas de la evaluación y el resto del equipo quedaron «por confirmar».

---

# PROMPT 1 · Publicar COMUNIA en «Proyectos» de jgonzalez.app

> Pega todo este texto en la otra sesión y adjunta el paquete `COMUNIA_paquete_visual.zip` (imágenes y capturas).

---

## Tu tarea

Crea y publica una página de proyecto en la sección **Proyectos** de **jgonzalez.app** para **COMUNIA**, un prototipo de plataforma web con IA que ganó el **primer lugar de 21 equipos** en el hackatón **HackatónIA × DIF Huixquilucan** (UTEL, diciembre de 2026). Respeta el formato, la navegación y el estilo que ya usan los demás proyectos del sitio. Si el sitio no tiene un formato definido, propón uno limpio y sobrio.

El tono es **científico y divulgativo**: claro, riguroso, con método, límites y referencias; sin lenguaje de marketing. Escribe en español. Incluye un **resumen (abstract) de máximo 150 palabras** al inicio y un botón o enlace destacado al prototipo.

**Prototipo en línea:** https://enlace-claro.vercel.app (usa el QR de las imágenes `01_social_primer_lugar.png` y `C7_carrusel_cta.png`).

## Reglas que no puedes romper

1. **No inventes cifras, citas ni resultados.** Usa solo los datos de este documento. Si falta un dato, escribe «por medir» o «por confirmar».
2. Todos los casos, reportes (300), mensajes (120), localidades con reportes y la voz de Doña Rosa son **de ejemplo/sintéticos**. Doña Rosa es un **personaje ficticio**. Dilo con claridad en la página.
3. **No afirmes** conexión oficial con el DIF, que el DIF use COMUNIA, que haya promotoras del DIF ya capacitadas, ni promesas de traslados, citas, tiempos de atención o cobertura.
4. **Principio central:** la IA prepara y una persona decide. No hay puntaje automático de urgencia. La IA se abstiene cuando no tiene fuente.
5. El evento se nombra exactamente **«HackatónIA × DIF Huixquilucan»**. No menciones otras empresas patrocinadoras.
6. No publiques matrículas, CURP, teléfonos ni datos personales de nadie. Nombres solo si el usuario te los da y confirma que se publiquen.
7. Las imágenes de personas de las capturas del sitio son ilustraciones generadas con IA: si las usas, rotúlalas «imagen ilustrativa generada con IA».
8. **Video:** el usuario aporta un video suyo respondiendo preguntas sobre el prototipo. Revísalo antes de incrustarlo: debe mostrar COMUNIA y a quien habla en nombre del equipo. Si muestra otro proyecto, no lo publiques y avísale.

## Estructura sugerida de la página

1. **Resumen** (≤150 palabras) + enlace al prototipo + sello «Primer lugar · 1.° de 21 equipos».
2. **Planteamiento del problema** y contexto del territorio (datos INEGI, abajo).
3. **Objetivos** (general y específicos).
4. **Solución y propuesta de valor**: ciclo Escuchar → Comprender → Descubrir → Actuar (módulos Connect, Intelligence, Territory, Impact).
5. **Método y diseño del sistema** (arquitectura, canales, flujo de atención, IA responsable).
6. **Prototipo**: qué funciona hoy, qué es simulación y qué falta.
7. **Evaluación**: prueba con 120 mensajes sintéticos y qué se midió (precisión, recall y F1; **no inventes los valores**; di que son una medición inicial con etiquetas propias).
8. **Mejoras previas a la final** (modo voz, auxilio, lengua indígena, Mar IA, mapa); **no incluyas la evaluación ni la calificación del comité**.
9. **Costos de un piloto**.
10. **Ética, privacidad y marco legal**.
11. **Limitaciones y trabajo futuro** (ruta de validación).
12. **Resultado del concurso**.
13. **Equipo** (pide los nombres al usuario).
14. **Referencias**.
15. **Galería de figuras** con pies de figura numerados («Figura 1. …»).

## Hechos que puedes usar

**Qué es.** COMUNIA (Community Intelligence Platform) es una plataforma web con IA que ayuda a una institución a escuchar necesidades de la comunidad que hoy no llegan a una ventanilla, entenderlas, encontrar patrones en el territorio y apoyar decisiones **humanas**. Lema: «La inteligencia que conecta comunidades».

**Problema.** Hay necesidades que nunca llegan a una oficina: personas mayores, con discapacidad o en localidades dispersas que no saben a dónde acudir o no pueden trasladarse. Esas necesidades no están registradas ni estructuradas, así que la institución no puede analizarlas.

**Caso guía (ficticio).** Doña Rosa vive en San Cristóbal Texcalucan, tiene diabetes y llegar al centro de Huixquilucan es muy difícil para ella. Dice: «me he sentido muy mal, necesito que me vea un médico». Su necesidad no está en ningún registro.

**Contexto del territorio (INEGI, Censo de Población y Vivienda 2020; cifras de contexto, no resultados de COMUNIA).** Huixquilucan: 284,965 habitantes; 36.5 % vive en zona no urbana; 89,499 personas sin afiliación a servicios de salud; 9,515 con discapacidad (mucha dificultad) y 25,266 con alguna limitación. Limitación para realizar actividades por localidad: El Hielo 14.63 %, Santa Cruz Ayotuxco 13.51 %, San Francisco Dos Ríos 12.74 %. Grado de marginación (CONAPO): 24 localidades muy baja, 5 baja, 1 media y 2 alta. Marca estas cifras como pendientes de verificar contra la fuente original antes de publicarlas.

**Canales.** (1) Promotor comunitario con formato que **funciona sin internet**: guarda en el dispositivo, usa una cola local sin duplicados y envía al reconectar. (2) WhatsApp (hoy es una pantalla simulada; la API de WhatsApp Business de Meta tiene el webhook escrito, pendiente de activar). (3) Chat web con letra grande, voz y lectura en voz alta.

**Funciones añadidas antes de la final:** modo voz de ejemplo (requiere internet y no entiende lenguas indígenas); botón de auxilio que siempre ofrece llamar al **911**; botón «Hablo una lengua indígena» que no traduce, sino que marca la ficha como «requiere intérprete o promotora» para revisión humana; **Mar IA**, el robot del sitio que explica el prototipo y sus límites; mapa de Huixquilucan con círculos tipo semáforo (verde, amarillo, rojo según el número de reportes).

**IA.** Modelo de lenguaje Claude (Anthropic) vía AI Gateway de Vercel para estructurar el mensaje, pedir los datos que faltan y clasificar por significado. Hay reglas de respaldo si el modelo no responde. La IA **se abstiene** sin fuente, no asigna urgencia automática y no promete apoyos. Cada hallazgo muestra evidencia, evolución y qué no se sabe.

**Arquitectura (ver `04_arquitectura_tecnica.png`).** Sitio de una sola página desplegado en Vercel; funciones `/api/cases`, `/api/status`, `/api/whatsapp`, `/api/sample`; lógica en el navegador (reglas, 300 reportes de ejemplo, cola sin conexión); IA generativa vía AI Gateway; WhatsApp Business y Vercel Blob privado **pendientes de activar**.

**Datos y medición.** 300 reportes comunitarios sintéticos en 15 localidades para demostrar el método (no miden prevalencia real) y 120 mensajes sintéticos escritos con ortografía imperfecta y datos incompletos para evaluar la IA. Indicadores propuestos para un piloto: solicitudes completadas por canal, tiempo para estructurar una solicitud, solicitudes con aclaraciones adicionales, calidad de clasificación y agrupación, tiempo entre recepción y primera revisión humana, acciones con responsable y resultado documentado.

**Privacidad.** Se piden datos mínimos (nombre y un apellido); nunca CURP, tarjetas ni contraseñas. Marco aplicable: Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados (2017) y la ley estatal. Orientación general, no asesoría legal; el aviso y el consentimiento los define y valida el área jurídica del DIF.

**Costo de un piloto (≈, sin IVA, precios públicos de lista consultados el 9-dic-2026, sujetos a cambio).** Infraestructura base ≈ **US$100 al mes** (≈ US$1,200 al año): plataforma Vercel Pro US$20 al mes + WhatsApp ≈ US$80 al mes por unos 10,000 mensajes de pago (cálculo base redondeado). La IA se paga por uso y se medirá en el piloto; capacitación y revisión jurídica se definen con el DIF.

**No incluyas** la calificación ni la retroalimentación del comité de evaluación en la página, ni figuras o láminas sobre ella.

**Ruta de validación (trabajo futuro, no logrado aún).** Pruebas de usabilidad con 3 a 5 promotoras o personal; validar con intérpretes y hablantes el mensaje para lenguas indígenas; prueba del modo sin conexión en campo; piloto en una localidad con aviso de privacidad y consentimiento; datos reales anonimizados para calibrar y medir la IA.

**Línea de tiempo.** 5 dic: primer brief y plan · 10 dic: entrega de idea y primer entregable · 11 dic: evaluación previa a la final · 12 dic: semifinal y gran final con pitch de 5 minutos y demo en vivo · **Primer lugar de 21 equipos** (Equipo 3). El equipo fue de **10 personas**. Premio: **$50,000 MXN en efectivo** para el equipo, repartido de forma equitativa entre los participantes activos, y beca del 100 % para licenciatura o posgrado en UTEL. **Menciona el monto.**

**Referencias que sí puedes citar.**
1. INEGI (2020). Censo de Población y Vivienda 2020: Huixquilucan, Estado de México. inegi.org.mx
2. CONAPO. Índice de marginación por localidad.
3. Sistema Municipal DIF Huixquilucan. Portal de trámites y servicios (catálogo del prototipo).
4. ONU (2006). Convención sobre los Derechos de las Personas con Discapacidad, arts. 9 y 19.
5. Ley General para la Inclusión de las Personas con Discapacidad (2011) y Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados (2017).
6. W3C (2023). Web Content Accessibility Guidelines (WCAG) 2.2.
7. Meta, WhatsApp Business Platform: tarifas vigentes desde el 1-oct-2026. Vercel: planes y AI Gateway. Anthropic: Claude.

## Figuras (archivos del paquete)

Úsalas en este orden sugerido y escribe un pie de figura y un texto alternativo para cada una:

| Figura | Archivo | Sección |
|---|---|---|
| 1 | `02_problema_solucion.png` | Problema y solución |
| 2 | `12_contexto_inegi.png` | Contexto |
| 3 | `03_ciclo_cuatro_modulos.png` | Solución |
| 4 | `06_canales_accesibilidad.png` | Canales |
| 5 | `05_flujo_atencion.png` | Flujo de atención |
| 6 | `04_arquitectura_tecnica.png` | Arquitectura |
| 7 | `08_principios_ia_responsable.png` | IA responsable |
| 8 | `07_mapa_semaforo.png` | Territorio |
| 9 | `15_storyboard_demo.png` | Recorrido guiado |
| 10 | `14_funciona_hoy_vs_pendiente.png` | Estado del prototipo |
| 11 | `09_costo_piloto.png` | Costos |
| 12 | `16_siguientes_pasos.png` | Trabajo futuro |
| 13 | `10_linea_tiempo_hackatonia.png` | Resultado |
| 14 | `13_mar_ia_robot.png` | Mar IA |

Las capturas reales del prototipo están en la carpeta `capturas/` (inicio, canales, promotor, WhatsApp, chat web, mapa, recorrido guiado, lengua indígena, auxilio y versión móvil). Úsalas en una galería «Así se ve».

## Entrega

1. Publica la página y dame el enlace.
2. Añade una tarjeta del proyecto en el índice de Proyectos con título «COMUNIA · Primer lugar HackatónIA × DIF Huixquilucan», una línea descriptiva, la imagen `01_social_primer_lugar.png` como miniatura y etiquetas: IA responsable, inclusión, inteligencia territorial, innovación social.
3. Antes de publicar, revisa que no haya cifras ni afirmaciones que no estén en este documento y dime qué dejaste como «por confirmar».
