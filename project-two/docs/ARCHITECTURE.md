# Arquitectura

```
                 ┌───────────────────────────────┐
                 │  ORQUESTADOR (único con poder) │
 admin ──STOP──► │  engine · scheduler · broker   │──► auditoría (JSONL + SQLite, cadena de hashes)
 (config YAML)   │  policy_guard · resource_mgr   │
                 └──────┬─────────────────┬───────┘
          mensajes/turnos│                 │solicitudes al modelo
               ┌────────▼───┐        ┌────▼──────────┐
               │ Explorer   │        │ Challenger    │   (contexto, historial y
               │ (contexto  │        │ (contexto     │    memoria privada propios)
               │  propio)   │        │  propio)      │
               └────────────┘        └───────────────┘
                              │ chat (interfaz controlada)
                        ┌─────▼──────┐
                        │ Ollama     │  un solo modelo (qwen3:4b), servidor compartido
                        └────────────┘
```

## Decisiones
- **Sin frameworks de agentes.** El orquestador decide cuándo corre cada agente, qué recibe y cuánto consume.
- **Los agentes no se ven.** Solo intercambian mensajes por el broker; la memoria privada nunca se comparte; la memoria compartida existe pero requiere el nivel ≥ 1.
- **Planificación sin turnos rígidos.** Corre el agente con mensajes pendientes de mayor prioridad; con dos agentes, el patrón suele parecer alternado porque cada respuesta genera un mensaje para el otro. Un agente puede responder `[ESPERO]` para no enviar nada.
- **Terminar lo decide el orquestador.** Termina si ambos proponen terminar (con un mínimo de mensajes), si se alcanza un límite, si el administrador crea `storage/STOP`, o si no queda ningún mensaje pendiente.
- **Un agente solo.** En la condición de control, el orquestador devuelve al Explorer una instrucción neutra (`SELF_CONTINUE`) para que revise y mejore su propuesta con el mismo presupuesto. **Esta decisión afecta la comparación y debe confirmarla el autor.**
- **Memoria (nivel ≥ 1).** Cada agente tiene memoria privada; existe además una memoria compartida y documentos. Los agentes *solicitan* acciones con etiquetas (`[MEM_COMPARTIDA_ESCRIBIR clave] …`, `[MEM_PRIVADA_LEER clave]`, `[DOCUMENTO título] …`); la guardia decide, el orquestador ejecuta y **registra todo** (`action_authorized`/`action_rejected`, `memory_write`, `memory_read`, `document_created`) con el valor completo. La memoria compartida **no es visible hasta que se lee**, y el contenido de una escritura **no se reenvía** por el canal de mensajes. Al terminar, `memory_snapshot.json` y un evento con su hash. Cada uso gasta presupuesto de herramientas; los valores y el número de elementos tienen tope.
- **Etiquetas autodeclaradas.** `[HIPOTESIS]`, `[DESACUERDO]`… las escribe el agente; se registran como `self_declared`. No son una medición independiente.
- **Auditoría:** cada evento tiene `id` único, `experiment_id`, `run_id`, `seq`, hash encadenado.
