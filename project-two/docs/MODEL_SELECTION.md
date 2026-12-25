# Selección de modelo

## Equipo del autor (datos del 2026-12-25)
Fedora 39, Intel Core i5-8365U (4 núcleos, 8 hilos, VT-x), **7.6 GiB de RAM** (4.5 GiB disponibles con el escritorio abierto), Intel UHD 620 (sin GPU dedicada), 200 GB de disco. Inferencia solo en CPU.

## Candidatos (tamaños leídos de las páginas de ollama.com/library el 2026-12-25; todos Apache 2.0 según su página)
| Modelo | Parámetros | Cuantización | Tamaño | Cabe en ~4.5 GiB libres |
|---|---|---|---|---|
| qwen3:1.7b | 2.03B | Q4_K_M | 1.4 GB | Sí |
| qwen3.5:2b | 1.88B | Q8_0 | 2.7 GB | Sí |
| **qwen3:4b** | 4.02B | Q4_K_M | **2.5 GB** | **Sí (elegido)** |
| qwen3.5:4b | 4.21B | Q4_K_M | 3.3 GB (incluye módulo de visión de 676 MB) | Justo |
| qwen3:8b | 8.19B | Q4_K_M | 5.2 GB | No cómodamente |
| qwen3.5:9b | 8.95B | Q4_K_M | 6.6 GB | No |

También existen qwen3.6, qwen3.8 y qwen4 en la biblioteca, pero solo con tamaños de 27B o más (≥ 18 GB), inviables en este equipo.

## Decisión
**`qwen3:4b`** (configuración recomendada): el mayor modelo que deja margen de RAM para el sistema, los contenedores y el contexto. Ambos agentes usan **los mismos pesos y la misma versión**: un solo servidor de Ollama con un modelo cargado; los agentes se distinguen por prompt, contexto y memoria, no por copias del modelo.

## Pendiente (no afirmado)
- Velocidad real (tokens/s) y RAM real: se miden con `scripts/bench_ollama.py` en el equipo.
- La calidad de razonamiento de un modelo de 4B en estos problemas es **desconocida**; puede haber efecto suelo (todo sale mal en ambas condiciones).
- Modo de razonamiento ("thinking"): consume tokens extra. El parámetro `think` del cliente se deja en `false`; verificar que la versión de Ollama instalada lo respeta.
- Licencia: la página de cada modelo muestra Apache 2.0; confirmar el texto exacto del archivo de licencia al descargar.
