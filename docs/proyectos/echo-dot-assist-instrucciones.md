# Echo Dot Assist · notas del proyecto (retirado de la página)

> **Estado:** retirado de la página el 2026-12-22 a petición del autor (se quitó la tarjeta de `PROYECTOS_PROXIMOS`; la portada `public/images/proyectos/echo-dot-assist.jpg` se conserva por si se retoma). Antes: pendiente (en cola). Registrado el 2026-12-14 sin publicar; el 2026-12-18 el autor pidió registrarlo en la página y quedó como tarjeta "Próximamente" (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`). **No se ha construido nada.** **El alcance NO está definido por el autor**: solo se conserva la referencia.
>
> **Para arrancar:** pedir al autor que defina qué quiere hacer (¿replicar la idea?, ¿probarlo en un Echo propio?, ¿un proyecto derivado?). No asumir.

---

## Referencia

- Enlace que dio el autor (traducción de Google al español): https://translate.google.com/translate?u=https://github.com/Gamer92000/echo-dot-assist&hl=es&sl=en&tl=es&client=srp
- Repositorio original: https://github.com/Gamer92000/echo-dot-assist (de un tercero; **no clonado ni revisado a fondo**, solo se leyó su README traducido el 2026-12-14).

## Qué es (según su README)

`echo-dot-assist` (demonio `hassmic`, escrito en C) convierte Amazon Echo antiguos en **satélites de voz locales para Home Assistant** que no contactan a Amazon. El Echo conserva el procesamiento de micrófono y la palabra de activación de Amazon; solo se reemplaza el software de Alexa ("Only Alexa goes").

- Home Assistant lo descubre como dispositivo ESPHome (sin YAML ni complemento); hay un modo Wyoming con menos funciones.
- Bloquea la nube de Amazon con firewall; varios Echos se ponen de acuerdo localmente para que responda solo uno.
- Funciones (modo ESPHome): Assist con palabras de activación personalizadas, temporizadores, anuncios, llamadas por Bluetooth, música multiroom con Music Assistant, entidades de Home Assistant, detección de sonidos (algunas experimentales).
- Modelos probados (uno de cada): Echo Dot 2.ª y 3.ª gen, Echo 2.ª gen, Echo Show 5 y 8, Echo Input. Algunos requieren soldar; cada modelo exige su versión exacta de firmware.
- Requiere un PC con Linux (no macOS, VM ni WSL para el desbloqueo), `adb`, `fastboot`, `python3`, etc., y Home Assistant 2026.8 o posterior. **El desbloqueo se hace a mano** con exploits y guías de terceros (R0rt1z2, hilos de XDA); el script no lo hace.
- Licencia: **MIT** para su código; componentes de terceros con sus propias licencias (incluido LGPL-2.1 y un EULA propietario de Qorvo para el Echo 4). No incluye firmware de Amazon y no está afiliado a Amazon, Home Assistant ni Music Assistant.

## Advertencias del propio autor del repo (relevantes para decidir el alcance)

- Lo califica como **"Vibecoded, unaudited, your risk"**: escrito con asistente de IA, probado en un dispositivo por modelo, sin garantía ni soporte.
- **Puede dejar el Echo inservible** (desbloquea el bootloader y reescribe la partición del sistema) y un error de firewall puede dejarlo expuesto en la red.
- No actualizar el Echo ni configurarlo con la app de Alexa antes: las actualizaciones de Amazon cierran los exploits.
- Revertir a stock puede requerir reflashear desde TWRP.

## Notas para decidir el proyecto (mías, no del repo)

- Esto es hardware y firmware de un tercero: cualquier proyecto propio debería distinguir con claridad qué se construye de cero y qué se reutiliza, respetar licencias y no prometer resultados que no se hayan probado en un dispositivo real.
- Una pieza publicable sin riesgo para el lector podría ser la parte de software/documentación (por ejemplo, una guía de evaluación de riesgos o el lado de Home Assistant), no instrucciones de desbloqueo de hardware. Es solo una idea, por definir con el autor.

## Reglas

Verificar hechos antes de afirmarlos, no inventar cifras, no guardar secretos.
