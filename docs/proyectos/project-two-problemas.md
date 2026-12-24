# PROJECT TWO · conjunto de problemas (propuesta, sin congelar)

> **Estado:** propuesta del 2026-12-24, en discusión con el autor. Aún no se han escrito los enunciados concretos ni la rúbrica. **Antes de correr cualquier experimento** deben congelarse problemas, rúbrica y criterios, y separarse un conjunto de práctica (para calibrar presupuestos) de uno de prueba que no se toque.

## Criterios de diseño

- Cada problema se califica sin depender de la opinión de los agentes (script, aritmética, defectos sembrados conocidos o solución correcta conocida).
- Dificultad calibrada con una prueba piloto: si un agente solo siempre lo resuelve, o nunca, no se ve ninguna diferencia.
- Cada condición (Explorer solo; Explorer + Challenger, con el mismo presupuesto total de tokens) se corre varias veces por problema, porque el modelo varía de corrida a corrida. Orientativo: 10 problemas por 2 condiciones por 5 a 10 repeticiones = 100 a 200 ejecuciones. El tiempo real depende del equipo.
- Se reportan intervalos de confianza por bootstrap y también los resultados nulos.

## Problemas

| ID | Tipo | Idea | Calificación | Nivel mínimo |
|---|---|---|---|---|
| P1 | Verificable | Turnos de 6 personas con reglas de descanso, vacaciones y cobertura | Script que revisa las reglas | 0 |
| P2 | Verificable | Elegir componentes de infraestructura con costo y capacidad dados al menor costo | Aritmética | 0 |
| P3 | Verificable | Encontrar y corregir 2 fallos sembrados en un programa corto | Ejecutar el código corregido | 0 (razonando) |
| P4 | Propuesta con fallos | Diseño con 4 defectos plantados | Defectos detectados y falsos positivos | 0 |
| P5 | Propuesta con fallos | Plan de migración con 3 contradicciones internas | Igual que P4 | 0 |
| P6 | Información asimétrica | Cada agente recibe la mitad de los datos de un acertijo | Solución correcta o no | 0 |
| P7 | Información asimétrica | Dos listas parciales de requisitos; el diseño debe cumplir ambas | Contra la lista completa | 0 |
| P8 | Abierto (TWO-001) | Arquitectura para procesar grandes volúmenes, con cifras concretas (presupuesto, volumen, latencia) | Rúbrica prefijada + revisión de costos | 0 |
| P9a | Estrategia de trading, datos sintéticos con patrón plantado | Los agentes deben decidir la mejor estrategia sobre una serie con un patrón conocido (por ejemplo, reversión a la media con parámetros fijos) | Si recuperan el patrón y su rendimiento fuera de muestra supera a las referencias | 2 |
| P9b | Estrategia de trading, paseo aleatorio (hipótesis nula) | Serie sin ninguna ventaja explotable | Se mide si **falsamente** declaran una estrategia ganadora; la respuesta correcta es "ninguna supera los costos" | 2 |
| P9c | Estrategia de trading, datos históricos reales | Serie histórica con licencia verificada y tramo final oculto | Rendimiento neto fuera de muestra contra referencias, más si reportan el riesgo de sobreajuste | 2 |

## P9 · "decidir la mejor estrategia de trading algorítmico"

Reglas propias de este problema:

1. **Solo simulación.** El laboratorio no tiene Internet ni acceso a ningún bróker. No se conecta nunca a cuentas reales. Es investigación, no asesoría financiera.
2. **"Mejor" se define antes:** retorno neto de costos y comisiones, caída máxima, y razón de Sharpe o equivalente, siempre **fuera de muestra**.
3. **El orquestador, no los agentes,** corre el backtest sobre un tramo de datos que ningún agente ve (validación hacia adelante). Con costos de transacción fijos y declarados.
4. **Referencias:** comprar y mantener, una regla simple (cruce de medias móviles) y estrategias aleatorias. Una estrategia solo "gana" si supera a las referencias con intervalo de confianza.
5. **Corrección por pruebas múltiples:** si los agentes prueban muchas variantes, probar muchas hace que alguna parezca buena por azar. Hay que descontarlo (por ejemplo, con el "deflated Sharpe ratio"; **referencia por verificar antes de citarla**).
6. **Datos reales (P9c):** solo con licencia verificada; se empieza con P9a y P9b, que no dependen de datos externos.
7. **Expectativa honesta:** un modelo local pequeño probablemente no encuentre una ventaja real. P9b existe para eso: un resultado correcto es concluir que no hay ventaja.

## Notas

- P9 requiere el **nivel 2** (ejecutar operaciones Python predefinidas sobre datasets locales). El primer experimento (TWO-001, nivel 0) usa solo problemas que no necesitan herramientas.
- Para P6 y P7, en el nivel 0 la información asimétrica solo puede pasar por los mensajes entre agentes.
