# Seguridad y aislamiento

**Principio:** aislamiento de red no es aislamiento completo. Este documento distingue lo diseñado, lo probado y lo pendiente.

## Qué hace hoy el código (probado con pruebas automáticas)
| Control | Cómo | Prueba |
|---|---|---|
| Permisos fijados por el administrador, no por los agentes | `PolicyGuard` por nivel (0–3); los agentes solo *solicitan* | `tests/test_policy.py` |
| Acciones prohibidas siempre (modificar orquestador, prompts o permisos, crear contenedores, acceder al host, borrar o alterar auditoría, red, shell) | `ALWAYS_DENIED`, ni el administrador puede habilitarlas por la lista extra | `test_forbidden_actions_never_allowed` |
| Rutas confinadas a un directorio (sin `..`, sin rutas absolutas, sin enlaces simbólicos que escapen) | `safe_path` | `test_safe_path` |
| Límites (mensajes, tokens totales y por agente, tiempo, llamadas al modelo, archivos, herramientas) detienen la ejecución | `ResourceManager` + `Engine` | `test_resources_broker.py`, `test_engine.py` |
| Los agentes no deciden terminar | El orquestador decide | `test_agents_cannot_end_the_run_alone` |
| Parada externa del administrador | Archivo `storage/STOP`, revisado antes de cada llamada al modelo | `test_admin_stop_file` |
| Alteración de registros detectable | Cadena de hashes SHA-256 | `test_audit.py` (edición, borrado, reordenamiento) |
| Memorias privadas separadas; memoria compartida no visible hasta leerla; su contenido no viaja por el canal de mensajes | Estado por agente; `strip_actions` | `tests/test_memory.py` |
| Toda acción de memoria/documento pasa por la guardia y queda registrada (autorizada o rechazada), con tope de herramientas, de archivos y de tamaño | `Engine.request_action` | `tests/test_memory.py` |

## Limitaciones conocidas del código actual
- La cadena de hashes **detecta**, no impide, la alteración; reescribir toda la cadena no se detecta sin un ancla externa (guardar el último hash fuera del equipo).
- La parada externa **no interrumpe una llamada al modelo en curso**; se aplica cuando esa llamada regresa. En un modelo de 4B en CPU una llamada puede tardar decenas de segundos.
- Con nivel 0 no hay herramientas; los niveles 1–3 solo tienen la política, **aún no hay ejecutores de herramientas**.

## Diseñado, SIN implementar ni probar (requiere el equipo del autor)
- Dos contenedores sin privilegios (Podman sin root), sin Internet ni DNS externo, en una red interna sin rutas de salida.
- Límites de CPU y memoria por contenedor, volúmenes específicos y de solo lectura donde aplique, registros fuera del alcance de escritura de los agentes.
- **Prueba obligatoria antes de afirmar "sin Internet":** desde dentro de cada contenedor, intentar conexiones por IP y por DNS y comprobar que fallan; guardar la evidencia.
- Fedora 39 **dejó de recibir soporte el 2024-11-26** (endoflife.date): actualizar a una versión vigente antes de basar el aislamiento en ese sistema.

## Fuera de alcance
No protege contra un atacante con acceso al anfitrión, ni contra fallos del kernel o del motor de contenedores, ni contra salidas dañinas del modelo más allá de las políticas descritas.
