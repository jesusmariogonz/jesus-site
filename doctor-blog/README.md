# Doctor Blog

**Un chequeo de salud para los enlaces internos de tu blog.** Lee tus notas en Markdown y te dice cuáles quedaron
aisladas (no enlazan a ninguna otra ni reciben enlaces), qué enlaces internos están rotos y a qué notas tendría sentido
conectarlas. *English summary below.*

- **Sin dependencias**: solo Node.js 18 o más nuevo. Un archivo de frontmatter YAML simple es suficiente.
- **Local**: no manda nada a ningún servicio y **no modifica tus notas**; solo produce un informe.
- Funciona con cualquier carpeta de `.md`/`.mdx` con frontmatter (Next.js, Astro, Hugo, Jekyll, Eleventy, Obsidian…).
  Los nombres de los campos y el prefijo de las URL son configurables.

Nació de [Neuromapa del sitio](https://jgonzalez.app/proyectos/neuromapa), un mapa de las notas de jgonzalez.app que
mostró que 298 de 519 notas (57 %) eran islas. La idea del "doctor" está inspirada en el de
[Neuromapa](https://github.com/lumiel777/neuromapa) (MIT, de Cristofer Bonifacio), que revisa la memoria de Claude Code;
este es un proyecto aparte, con código propio, para blogs.

## Uso

```bash
git clone <este repositorio>
cd doctor-blog
node src/cli.mjs --dir ../mi-blog/content/posts --base /blog/ --site-url https://midominio.com
```

Opciones principales (`node src/cli.mjs --help` las lista todas):

| Opción | Qué hace | Por defecto |
|---|---|---|
| `--dir` | Carpeta con tus notas | `content/blog` |
| `--base` | Prefijo de la URL de una nota (el slug es el nombre del archivo) | `/blog/` |
| `--site-url` | Tu dominio: los enlaces absolutos solo cuentan si empiezan así | vacío (solo enlaces relativos) |
| `--tags`, `--categoria`, `--titulo`, `--oculta` | Nombres de los campos del frontmatter | `tags`, `categoria`, `titulo`, `oculta` |
| `--min-tags` | Etiquetas en común para sugerir un enlace | `2` |
| `--serie-palabras` | No sugerir entre slugs que empiezan igual (series recurrentes) | `3` (0 = no filtrar) |
| `--formato` | `texto`, `json` o `md` | `texto` |
| `--salida` | Escribe el informe en un archivo | pantalla |
| `--falla-si-roto` | Sale con código 1 si hay enlaces rotos (para CI) | — |

Como biblioteca: `import { analizar } from "./src/doctor.mjs"` devuelve un objeto con `resumen`, `islas`, `rotos` e
`incompletas`.

## Qué revisa

1. **Islas**: notas sin enlaces entrantes ni salientes hacia otra nota de tu blog.
2. **Sugerencias**: para cada isla, hasta 3 notas afines, por etiquetas compartidas (índice de Jaccard ≥ 0.2 y al menos
   `--min-tags` en común; +0.05 si comparten categoría). Siempre dicen por qué las sugieren.
3. **Enlaces rotos**: `](/blog/slug)` o `[[slug]]` que apuntan a una nota que no existe. Las notas marcadas como ocultas
   cuentan como existentes.
4. **Incompletas**: notas sin título o sin etiquetas.

## Qué no es

- Las sugerencias son una **heurística por etiquetas**, no una relación editorial: dos notas con etiquetas parecidas no
  necesariamente dialogan. Cada par necesita tu criterio. Si tus notas no tienen etiquetas, no habrá sugerencias.
- Solo cuenta enlaces Markdown `](/ruta)` y wikilinks `[[slug]]`; no lee enlaces escritos en HTML ni en componentes MDX.
- Asume que el slug es el nombre del archivo. Si tu sitio usa otro esquema de URLs, el análisis no será exacto.
- No mide si enlazar más mejora lecturas o posicionamiento: eso no está probado aquí.
- El lector de frontmatter es mínimo (escalares, listas, comillas); no entiende YAML anidado.

## En CI (GitHub Actions)

```yaml
- uses: actions/setup-node@v4
  with: { node-version: 22 }
- run: node doctor-blog/src/cli.mjs --dir content/blog --site-url https://midominio.com --falla-si-roto
```

## Pruebas

```bash
npm test      # node --test, sin dependencias
```

## Contribuir

Issues y pull requests son bienvenidos. Ideas pendientes: enlaces en HTML/MDX, sugerencias por similitud de texto
(no solo por etiquetas), esquemas de slug configurables y un modo que escriba un bloque "Relacionadas".

## English summary

Doctor Blog reads a folder of Markdown posts and reports **orphan posts** (no links in or out), **broken internal
links**, and **suggested links** based on shared tags. Zero dependencies (Node ≥ 18), read-only, MIT licensed. Run
`node src/cli.mjs --dir content/posts --base /blog/ --site-url https://example.com`. Suggestions are a tag-based
heuristic; review each one.

## Licencia

MIT © 2026 Jesús Mario González Siller.
