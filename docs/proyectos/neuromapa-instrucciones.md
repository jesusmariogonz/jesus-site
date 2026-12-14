# Neuromapa · notas del proyecto

> **Estado:** prototipo construido el 2026-12-14. El autor eligió la opción 2: una visualización propia de las notas de jgonzalez.app (no se usa el código del repo de referencia). Código: `scripts/neuromapa-sitio.mjs`, `components/NeuromapaGrafo.js`, `app/proyectos/neuromapa/page.js`; expediente en `/proyectos/neuromapa`, entrada en `PROYECTOS`.
>
> Las otras dos opciones planteadas (probar el plugin con su memoria de Claude Code, o proponer una mejora al repo original) siguen sin hacerse.

---

## Referencia

Publicación de Facebook compartida por el autor (el enlace requiere sesión; el texto se transcribe de lo que pegó):

- Enlace: https://www.facebook.com/share/p/1A2jyB1sSi/?mibextid=wwXIfr
- Repositorio mencionado: https://github.com/lumiel777/neuromapa.git (de un tercero, licencia MIT, © 2026 Cristofer Bonifacio; revisado el 2026-12-14, ver abajo).
- Texto del post (grupo "Claude Code en Español"):
  > acabo de fijarme en el diseño del cerebro de mi repro. Después de llegar a tantas conexiones y notas pierde como esa armonía en el diseño y se ve muy ruidoso, ¿alguna recomendación para la optimización sobre el diseño de tantas conexiones? … aquí el repo por si alguien no lo ha usado o probado.

Captura adjunta (descrita, no verificada contra el repo): "Neuromapa", un grafo con forma de cerebro con 2069 notas y 12762 conexiones, grupos por color y lóbulos (frontal, parietal, temporal, occipital, cerebelo, tronco), pestañas Grafo/Lista/Resumen y Grupos/Proyectos/Uso, modo anónimo, animaciones y un indicador de qué chat de Claude está trabajando. Con ese volumen el grafo se ve saturado.

## Qué es el repo (revisado el 2026-12-14, clon superficial, último commit 29-nov-2026)

Según su README: **un plugin de Claude Code** (se instala con `claude plugin marketplace add lumiel777/neuromapa`, requiere Python 3.10+ y git) que junta la memoria de Claude Code (`~/.claude/projects/*/memory/`), los `CLAUDE.md` y documentos elegidos, y los dibuja como un cerebro 3D en vivo. Incluye un "doctor" de salud de las notas, búsqueda, aprendizaje por uso y avisos automáticos. Es un servidor local en Python (`servidor.py`, solo 127.0.0.1) que sirve una página con WebGL y respaldo 2D, con d3 en `vendor/`. La interfaz está en español.
Es decir, **no es un grafo de las notas del sitio**: visualiza la memoria de Claude Code. Las cifras de medición que publica el README (p. ej. 14 a 18 % menos gasto por pregunta) son suyas y no las hemos reproducido. En la documentación que busqué no encontré una sección sobre cómo manejar el ruido visual a gran escala.

## Pregunta de diseño (la del post)

Cómo mantener legible un grafo con miles de notas y decenas de miles de conexiones. Ideas generales a evaluar cuando se construya (no son hallazgos del repo): mostrar las conexiones solo al pasar el cursor o seleccionar un nodo, agrupar nodos en supernodos con zoom semántico, podar o ponderar aristas por fuerza, agrupar aristas en haces (edge bundling), limitar la opacidad y el brillo por densidad, y dejar la vista de lista/resumen como alternativa.

## Reglas

Verificar hechos antes de afirmarlos, no inventar cifras, no guardar secretos.

## Doctor Blog (2026-12-14)

Por petición del autor se construyó `doctor-blog/`: CLI de Node sin dependencias, MIT, solo lectura, pensado para que cualquier blog en Markdown lo reutilice (README en español con resumen en inglés, pruebas con `node --test`). Revisa islas, enlaces rotos y sugerencias por etiquetas. Resumen para el sitio: `scripts/doctor-blog-sitio.mjs` → `data/doctor-blog-sitio.json`. Pendiente (no hecho): extraerlo a su propio repositorio, publicarlo como paquete npm, enlaces en HTML/MDX y sugerencias por similitud de texto.
