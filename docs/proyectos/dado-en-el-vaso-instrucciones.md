# Predicción de un dado dentro de un vaso · notas del proyecto (guardadas, aún sin ejecutar)

> **Estado:** pendiente (en cola). Registrado el 2026-12-18 a petición del autor. **Todavía no se ha construido nada.** En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Para arrancar:** *"Lee este documento completo, inspecciona el repo y presenta la arquitectura propuesta antes de implementar."* Seguir el flujo habitual (ver CLAUDE.md y `docs/proyectos/*-instrucciones.md`).

---

## Origen

Pregunta del autor tras ver una publicación de LinkedIn (captura enviada el 2026-12-18; el texto de la publicación está cortado en "…más"): *"¿Crees que puedas construir un prototipo de esto?"*

Lo que muestra la captura: un "Dice Shake Test" con video real de un vaso agitado (30 fps), una simulación 3D de cuerpo rígido (240 Hz), audio con golpes detectados (87) y un histograma de la cara final de 128 simulaciones. La publicación afirma que un modelo llamado "GPT-6.3 Astra" intenta predecir el resultado de un lanzamiento; **eso no se pudo verificar**, ni que el método funcione.

## Idea y pipeline propuesto

1. **Movimiento del vaso:** seguir el borde del vaso en el video (OpenCV u otro).
2. **Audio:** detectar los golpes del dado contra el vaso (detección de ataques de sonido).
3. **Simulación:** unas 128 simulaciones de cuerpo rígido con el vaso en movimiento y el dado con posición y orientación iniciales aleatorias; conservar o ponderar las que tengan contactos en los mismos instantes que los golpes reales.
4. **Resultado:** distribución de la cara final entre las simulaciones compatibles.

## Honestidad científica (lo central del proyecto)

- Un dado agitado en un vaso opaco es un sistema caótico: la predicción podría quedar apenas por encima del azar (1/6 por cara). El histograma de la captura se ve casi uniforme (lectura aproximada; la imagen es de baja resolución).
- Plantear como experimento, igual que Tesis RAG: hipótesis y criterio de falsabilidad escritos **antes** de los datos, comparación contra el azar, análisis exploratorio etiquetado como post-hoc.
- **Datos:** se necesitan lanzamientos reales con video y audio y el resultado revelado cada vez. Cálculo aproximado (del asistente, no verificado): detectar 30 % de acierto contra 16.7 % del azar pide unos 56 lanzamientos. Con datos sintéticos solo se valida que el pipeline funciona, no que prediga dados reales.
- Medir con métricas honestas (exactitud contra azar y log-loss) y reportar el resultado aunque sea nulo.

## Alcance

Sin definir por el autor más allá de "construir un prototipo de esto". Por decidir: construir ya con datos sintéticos o esperar a tener lanzamientos reales grabados.

## Reglas

Verificar hechos antes de afirmarlos, no inventar cifras, no guardar secretos.
