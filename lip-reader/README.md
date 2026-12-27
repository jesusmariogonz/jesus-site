# Lectura de labios · banco de pruebas (y semilla de la app para iPhone)

Proyecto 19 del sitio ("Lectura de labios con IA"). **Estado (2026-12-26): investigación hecha y banco de pruebas funcionando con una cámara simulada; todavía NO se ha probado en un iPhone, y ningún modelo ha leído labios reales.**
Informe de modelos y licencias: [docs/RESEARCH.md](docs/RESEARCH.md).

## Qué hay
- `web/` app web instalable (PWA) que graba con la cámara, pide decir una frase conocida y evalúa con los modelos elegidos.
- `server/bench_server.py` servidor (solo biblioteca estándar): recibe clips y llama a los adaptadores.
- `bench/` WER, adaptadores (`whisper_audio` voz local; `astra_visual` GPT-6.3 Astra solo con fotogramas) y `evaluate.py`.
- Modelos abiertos de lectura de labios: **sin adaptador todavía** (ver RESEARCH.md: licencia de pesos sin verificar, entorno antiguo).

## Dos formas de probar
1. **Sin HTTPS (la más sencilla):** graba tus frases con la app Cámara del iPhone, nómbralas `es01.mov`, `es02.mov`, `en03.mov`… (los ids están en `bench/sentences.json`), cópialas a una carpeta y corre `python3 bench/evaluate.py carpeta/ --adapters whisper_audio,astra_visual`.
2. **App web:** `python3 server/bench_server.py` y abre `http://localhost:8765` en el mismo equipo. **En el iPhone la cámara exige HTTPS**: hace falta un túnel o un servicio con HTTPS (decisión pendiente, no probado). Si expones el servidor fuera de localhost, `BENCH_TOKEN` es obligatorio (usa una API de pago y videos de personas).

## Privacidad
Filma solo a personas que lo aceptan. `astra_visual` **envía fotogramas de la cara a OpenAI**. La app pide el consentimiento antes de evaluar y el servidor lo exige (`consent=1`).

## Pruebas
`pip install -r requirements.txt && python3 -m pytest -q` (9 pruebas, sin red). `tests/e2e_navegador.js`: prueba con Chromium y cámara simulada.
