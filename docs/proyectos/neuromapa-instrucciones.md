# Neuromapa · notas del proyecto (guardadas, aún sin ejecutar)

> **Estado:** pendiente (en cola). Registrado el 2026-12-14. **Todavía no se ha construido nada, y el alcance NO está definido por el autor**: este documento solo conserva la referencia y la pregunta de diseño. En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Para arrancar:** pedir al autor que defina el alcance (¿visualizar las notas/conexiones de jgonzalez.app?, ¿probar el repo tal cual?, ¿otra cosa?). No asumir.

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
