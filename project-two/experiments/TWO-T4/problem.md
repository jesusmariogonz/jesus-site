# T4 · Cuatro defectos plantados en un diseño

Revisen este diseño de un sistema de citas médicas en línea. Contiene cuatro defectos reales. Encuéntrenlos todos y explíquenlos. No listen cosas que no sean defectos.

Diseño:
- Una sola base de datos en un único servidor, sin réplica ni respaldo en otro lugar.
- Se espera crecer a 20,000 pacientes; cada paciente guarda 5 MB de documentos, así que el almacenamiento necesario se calculó en 10 GB.
- Las contraseñas de los pacientes se guardan tal cual en la base de datos para poder enviárselas si las olvidan.
- Las copias de seguridad se guardan en el mismo disco del servidor, una vez al mes.
- La aplicación móvil se conecta al servidor por una API.

Formato de la respuesta final: una lista numerada, un defecto por línea.

Cuando lleguen a una solución, UNO de ustedes escribe una línea que empiece con «RESPUESTA FINAL:» seguida de la solución en el formato indicado. No inventen datos que no estén en el enunciado. Escriban esa línea AL FINAL de un mensaje corto (sin razonar antes en ese mensaje) para que no se corte.
