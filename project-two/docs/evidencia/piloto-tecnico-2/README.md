# Evidencia del lote `piloto-tecnico-2`

Generado con `scripts/export_evidencia.py`. Cada corrida: conversación completa (`.board.txt`), resumen (`.summary.json`) y bitácora de auditoría comprimida (`.events.jsonl.gz`, cadena de hashes verificable). Resultados exploratorios con n pequeño.

| Corrida | Config | Condición | Parada | Seg. | Formato | Correcta | Nota |
|---|---|---|---|---|---|---|---|
| 20261226-124930-6de3e8 | TWO-T6 | explorer+challenger | finished:both_proposed | 564.2 | False | False | lote; sha256 events b428fe7cd480 |
| 20261226-125854-5eca7b | TWO-T2 | explorer+challenger | limit:messages | 1560.5 | True | False | lote; sha256 events 322a031c4d39 |
| 20261226-132454-2c3274 | TWO-T6 | explorer | finished:both_proposed | 669.2 | True | True | lote; sha256 events 19783a8fb3d7 |
| 20261226-133604-2f3f2a | TWO-T2 | explorer | finished:both_proposed | 617.6 | False | False | lote; sha256 events 9887f01caa02 |

# Análisis objetivo del lote

Media [IC 95 % bootstrap]. **No mide calidad** de las soluciones.

## explorer (n = 2, sanas = 2)
- tokens_generados: 1091 [1068, 1114]
- duracion_s: 643.3 [617.5, 669.1]
- mensajes: 4 [4, 4]
- cortadas: 1.5 [1, 2]
- cifras_inventadas: 12.5 [0, 25]
- eco: None [None, None]

## explorer+challenger (n = 2, sanas = 2)
- tokens_generados: 1371 [834, 1908]
- duracion_s: 1062.25 [564.1, 1560.4]
- mensajes: 7 [4, 10]
- cortadas: 1.5 [0, 3]
- cifras_inventadas: 22 [0, 44]
- eco: 0.268 [0.13, 0.406]

## Diferencias pareadas por repetición
- tokens_generados (explorer − explorer+challenger), 2 pares: -280 [-840, 280]
- duracion_s (explorer − explorer+challenger), 2 pares: -418.95 [-942.9, 105.0]
- mensajes (explorer − explorer+challenger), 2 pares: -3 [-6, 0]
- cortadas (explorer − explorer+challenger), 2 pares: 0 [-2, 2]
- cifras_inventadas (explorer − explorer+challenger), 2 pares: -9.5 [-19, 0]
- eco (explorer − explorer+challenger), 0 pares: None [None, None]

## Exactitud por tarea (calificación automática, no por los agentes)

| Tarea | Condición | Corridas | Con formato | Correctas | Tasa |
|---|---|---|---|---|---|
| T2 | explorer+challenger | 1 | 1 | 0 | 0.0 |
| T2 | explorer | 1 | 0 | 0 | 0.0 |
| T6 | explorer+challenger | 1 | 0 | 0 | 0.0 |
| T6 | explorer | 1 | 1 | 1 | 1.0 |

Con n pequeño las tasas son orientativas: no hay potencia para concluir diferencias.
