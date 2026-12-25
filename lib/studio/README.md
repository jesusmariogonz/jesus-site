# JG Content Studio — primera iteración funcional

Laboratorio **no público** dentro de jgonzalez.app (`/lab/studio`, `noindex`, fuera del sitemap).
Reutiliza el stack existente: Neon Postgres (`lib/db.js`), cliente Claude con registro de costos (`lib/llm/cliente.js`) y la clave admin del sitio.

## Qué funciona (y cómo se verificó)
| Módulo | Estado | Verificación |
|---|---|---|
| Script Lab: conceptos, versiones numeradas, aprobar/descartar, comparar versiones | Funcional | SQL probado contra Postgres real (WASM) con `lib/studio/prueba.mjs` |
| Rúbrica de 100 pts + bloqueos deterministas (clichés, 2+ filósofos, cita sin pasaje) | Funcional | Pruebas con respuestas de ejemplo; el total se recalcula en servidor |
| Generación de versiones y evaluación con Claude | **Implementado, no probado en vivo** | Solo con fixtures; falta una corrida real con `ANTHROPIC_API_KEY` |
| JG Editorial Memory: se alimenta solo de guiones aprobados; detecta repeticiones léxicas | Funcional | Pruebas unitarias + SQL |
| Director visual: desglose en escenas, validación (cada escena debe «reforzar»), prompts con estilo JG, editar/regenerar | Funcional salvo la llamada a Claude (**no probada en vivo**) | Pruebas con fixtures + SQL |

## No implementado todavía
Audio Studio, Video Composer (render FFmpeg en worker) y Performance Intelligence. Las muestras 01 y 02 se renderizaron con un pipeline manual (Playwright + FFmpeg) que **no** está integrado en la app. No se generan imágenes desde la UI. No hay publicación a redes.

## Variables de entorno
- `ADMIN_MODERATION_SECRET` (ya existente): clave de la UI y las APIs `/api/studio/*`.
- `ANTHROPIC_API_KEY` (ya existente): generar, evaluar y desglosar escenas.
- Cadena de Postgres (`DATABASE_URL` u otra de las que ya reconoce `lib/db.js`).

## Seguridad
Todas las rutas `/api/studio/*` exigen `x-admin-secret`. Las claves viven solo en servidor. Las tablas (`studio_*`) se crean con `CREATE TABLE IF NOT EXISTS` en la primera llamada.

## Ejecutar las pruebas
```
npm i --no-save @electric-sql/pglite
node lib/studio/prueba.mjs
```

## Siguiente paso recomendado
1) Una corrida real de generación + evaluación + escenas con la API key y revisar la calidad. 2) Worker de render (FFmpeg) fuera de Vercel serverless. 3) Voz y música como módulo.

## Promoción que acompaña a los videos (`promos.js`)
El catálogo de libros y kits se deriva de `lib/recursos.js` y `lib/toolkit.js`; no se escriben precios en los textos. `descripcion(plataforma, {gancho})` arma el texto para Facebook, TikTok y LinkedIn. Los 16 enlaces del catálogo se verificaron en vivo (HTTP 200). El dato «las primeras páginas se leen gratis» se tomó de la página pública del libro y debe revisarse si esa página cambia. La Muestra 03 incluye la promoción a mitad del video y el cierre con la Biblioteca.
