# Métricas (definiciones operativas)

| Métrica | Cómo se mide hoy | Estado |
|---|---|---|
| Mensajes, tokens **generados** (por agente y total; el presupuesto principal) y tokens de prompt (aparte), llamadas al modelo, tiempo | `ResourceManager` / eventos `model_call` | Implementado |
| Motivo de parada | Decidido por el orquestador (`stop_reason`) | Implementado |
| Propuestas de terminar | Etiqueta `[PROPONGO_TERMINAR]` (autodeclarada) | Implementado |
| Hipótesis, decisiones, acuerdos, desacuerdos, cambios de estrategia | Etiquetas **autodeclaradas** por los agentes | Implementado; **no son medición independiente** |
| Calidad, consistencia, cobertura, errores identificados | Rúbrica + verificación automática + juez ciego + muestra humana | **Pendiente** |
| Repetición de argumentos | Por definir (similitud entre mensajes) | **Pendiente** |
| Eficiencia de tokens | Calidad / tokens | Pendiente (depende de calidad) |
| Desviación del objetivo | Por definir | Pendiente |

No se registran ni se muestran "pensamientos internos" del modelo: solo mensajes y acciones.
