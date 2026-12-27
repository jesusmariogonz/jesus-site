# Evidencia del lote `piloto-tecnico`

Generado con `scripts/export_evidencia.py`. Cada corrida: conversación completa (`.board.txt`), resumen (`.summary.json`) y bitácora de auditoría comprimida (`.events.jsonl.gz`, cadena de hashes verificable). Resultados exploratorios con n pequeño.

| Corrida | Config | Condición | Parada | Seg. | Formato | Correcta | Nota |
|---|---|---|---|---|---|---|---|
| 20261226-121414-4508c0 | TWO-T6 | explorer | finished:both_proposed | 426.6 | False | False | lote; sha256 events d827ef06d838 |
| 20261226-122120-9e023f | TWO-T6 | explorer+challenger | quiescent:no_pending_messages | 540.6 | False | False | lote; sha256 events 1c49e354eca0 |
| 20261226-120816-6a7a86 |  | — | — | — | — | — | fuera del lote; sha256 events 91b885fc2aad |

# Análisis objetivo del lote

Media [IC 95 % bootstrap]. **No mide calidad** de las soluciones.

## explorer (n = 1, sanas = 1)
- tokens_generados: 730 [730, 730]
- duracion_s: 426.5 [426.5, 426.5]
- mensajes: 4 [4, 4]
- cortadas: 1 [1, 1]
- cifras_inventadas: 0 [0, 0]
- eco: None [None, None]

## explorer+challenger (n = 1, sanas = 1)
- tokens_generados: 637 [637, 637]
- duracion_s: 540.5 [540.5, 540.5]
- mensajes: 8 [8, 8]
- cortadas: 0 [0, 0]
- cifras_inventadas: 0 [0, 0]
- eco: 0.115 [0.115, 0.115]

## Diferencias pareadas por repetición
- tokens_generados (explorer − explorer+challenger), 1 pares: 93 [93, 93]
- duracion_s (explorer − explorer+challenger), 1 pares: -114.0 [-114.0, -114.0]
- mensajes (explorer − explorer+challenger), 1 pares: -4 [-4, -4]
- cortadas (explorer − explorer+challenger), 1 pares: 1 [1, 1]
- cifras_inventadas (explorer − explorer+challenger), 1 pares: 0 [0, 0]
- eco (explorer − explorer+challenger), 0 pares: None [None, None]

## Exactitud por tarea (calificación automática, no por los agentes)

| Tarea | Condición | Corridas | Con formato | Correctas | Tasa |
|---|---|---|---|---|---|
| T6 | explorer | 1 | 0 | 0 | 0.0 |
| T6 | explorer+challenger | 1 | 0 | 0 | 0.0 |

Con n pequeño las tasas son orientativas: no hay potencia para concluir diferencias.
