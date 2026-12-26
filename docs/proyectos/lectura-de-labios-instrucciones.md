# Lectura de labios con IA: subtítulos y traducción en tiempo real · notas del proyecto (guardadas, aún sin ejecutar)

> **Estado (2026-12-26):** en desarrollo en `lip-reader/` de este repositorio (informe de factibilidad `lip-reader/docs/RESEARCH.md` y banco de pruebas web). Registrado el 2026-12-18. El autor quiere una app para iPhone; se empieza por una app web/PWA porque desde el entorno de desarrollo no se puede compilar una app nativa (hace falta Mac y Xcode). En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Para arrancar:** *"Lee este documento completo, inspecciona el repo y presenta la arquitectura propuesta antes de implementar."* Seguir el flujo habitual (ver CLAUDE.md y `docs/proyectos/*-instrucciones.md`).

---

## Petición original del autor (2026-12-18)

> "Registra otro muy similar que lea los labios de un video y genere subtítulos en el idioma original y en otros idiomas, por ejemplo de inglés a español, traducción en tiempo real para sordos y para películas. Esa es la aplicación."

"Muy similar" se refiere al proyecto del dado en el vaso: inferir algo que no se ve o no se oye bien a partir de video.

## Idea

Un sistema que, a partir del video de una persona hablando, **lee los labios** (reconocimiento visual del habla), genera **subtítulos en el idioma original** y los **traduce** a otros (por ejemplo, de inglés a español), en tiempo real. Aplicaciones que nombra el autor: **personas sordas** y **películas**.

## Pipeline posible

1. Detectar y recortar la región de la boca por fotograma.
2. Modelo de reconocimiento visual del habla (VSR) que produce texto.
3. Traducción automática del texto al idioma destino.
4. Subtítulos sincronizados (idealmente, con latencia baja para uso en vivo).
5. Opcional: combinar con el audio (reconocimiento audiovisual) cuando existe.

## Lo que hay que tener claro antes de prometer nada (notas del asistente, sin verificar con fuentes)

- **La lectura de labios por sí sola es ambigua:** varios sonidos se ven casi igual en los labios, y se apoya mucho en el contexto. Los modelos académicos suelen evaluarse en conjuntos de datos controlados (por ejemplo, LRS2/LRS3; por verificar) y su desempeño en videos "del mundo real" (ángulos, iluminación, poca resolución) es peor. Antes de afirmar una exactitud hay que medirla con un conjunto de prueba propio.
- **Para películas, normalmente hay audio:** reconocimiento de voz + traducción suele ser mejor que leer labios. La lectura de labios aporta valor cuando no hay audio, hay ruido fuerte o se quiere combinar ambas señales.
- **Para personas sordas, los errores importan:** un subtítulo equivocado puede inducir a error. Deben marcarse como automáticos y con confianza, y evaluarse con personas sordas y de la comunidad, no solo con métricas. No presentarlo como sustituto de intérpretes de lengua de señas ni de subtitulado profesional.
- **Tiempo real:** la traducción en vivo añade latencia (reconocimiento + traducción); hay que medirla.
- **Privacidad y ética:** leer los labios de personas en video puede inferir lo que dijeron sin que se escuche. Definir usos permitidos, consentimiento y que no sea una herramienta de vigilancia. No usar videos de personas sin permiso.
- **Idiomas:** el autor nombra inglés a español como ejemplo; el alcance de idiomas está por definir.

## Alcance

Sin definir por el autor más allá de la petición de arriba. Por decidir: sistema con audio de apoyo o solo video, modelos propios o de código abierto (revisar licencias), y cómo evaluarlo.

## Reglas

Verificar hechos antes de afirmarlos, no inventar cifras, no guardar secretos.
