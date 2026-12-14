# Year Ahead 2027 (fuente del PDF)

Genera los PDF bilingües (Letter, 32 pp.) con HTML → Chromium (Playwright).

```bash
npm i @fontsource/playfair-display @fontsource/inter   # fuentes embebidas
SITE=$(pwd)/../.. python3 src/build.py es              # → year-ahead-2027-es.html
python3 src/translate.py                               # ES → EN (requiere OpenAI), genera src/en_map.json
python3 src/build.py en
node render.js year-ahead-2027-es.html year-ahead-2027-es.pdf -
```

Los datos de experimentos se leen de `lib/*.json` en el build (ver `src/data.py`).
Las predicciones son estimaciones del autor; se revisan el 31-dic-2027.
