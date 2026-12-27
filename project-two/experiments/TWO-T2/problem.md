# T2 · Infraestructura de menor costo

Una aplicación tiene un pico de 1300 solicitudes por segundo. Pueden comprar servidores de tres tipos:
- Tipo S: atiende 100 solicitudes/s y cuesta 40 USD al mes.
- Tipo M: atiende 260 solicitudes/s y cuesta 90 USD al mes.
- Tipo L: atiende 640 solicitudes/s y cuesta 200 USD al mes.

Requisitos (todos deben cumplirse):
1. La capacidad total debe ser al menos el pico con un margen del 25 % (pico × 1.25).
2. Si falla el servidor más grande que hayan comprado, los demás deben seguir atendiendo el pico completo (1300).
3. Deben comprar al menos 3 servidores.
Objetivo: cumplir los requisitos con el menor costo mensual.

Formato de la respuesta final: «S=<n>, M=<n>, L=<n>; costo=<USD>».

Cuando lleguen a una solución, UNO de ustedes escribe una línea que empiece con «RESPUESTA FINAL:» seguida de la solución en el formato indicado. No inventen datos que no estén en el enunciado. Escriban esa línea AL FINAL de un mensaje corto (sin razonar antes en ese mensaje) para que no se corte.
