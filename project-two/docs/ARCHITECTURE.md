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
- **Etiquetas autodeclaradas.** `[HIPOTESIS]`, `[DESACUERDO]`… las escribe el agente; se registran como `self_declared`. No son una medición independiente.
- **Auditoría:** cada evento tiene `id` único, `experiment_id`, `run_id`, `seq`, hash encadenado.
