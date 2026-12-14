# IA en vivo en TikTok LIVE · instrucciones del proyecto (guardadas, aún sin ejecutar)

> **Estado:** pendiente (en cola). Guardado el 2026-12-14 tal cual lo dictó el autor en la sesión general de proyectos. **Todavía no se ha construido nada.** En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Para arrancar:** *"Lee este documento completo, inspecciona el repo y presenta la arquitectura propuesta antes de implementar."* Sigue el flujo habitual de proyectos (ver CLAUDE.md y `docs/proyectos/*-instrucciones.md`).

---

## Idea

Un avatar de IA que hace LIVE en TikTok, **anunciado abiertamente como IA**, que recibe preguntas del chat, las pone en fila y responde en vivo con voz.

Referencia visual: la cuenta "Vestigia Tech" (avatar estilizado en blanco y negro sobre un fondo de estrellas, banner "SOY UNA IA · EN VIVO", cola de espectadores "EN FILA", turno con pregunta, regalos animados como un astronauta).

## Análisis de factibilidad (sesión principal)

1. **Técnicamente factible:** LLM + voz en tiempo real (OpenAI Realtime/TTS vía el proxy del entorno) + avatar renderizado (Live2D/VTuber o canvas web) mostrado en OBS y transmitido como LIVE desde PC (stream key) o con LIVE Studio.
2. **Lo difícil:**
   - (a) Elegibilidad de TikTok para hacer LIVE: los requisitos varían según la fuente (seguidores mínimos, 18+); hay que verificarlo en la cuenta del autor.
   - (b) Leer el chat: no hay una API oficial pública de chat de LIVE confirmada; las librerías de la comunidad son no oficiales y pueden violar términos o romperse.
   - (c) Etiquetar el contenido generado con IA y no usar el rostro de personas reales sin permiso.
   - (d) Costo de voz en tiempo real por minuto y moderación (el chat es abierto: filtrar abuso y prompt injection).
3. **Camino sugerido:** MVP local de "Conversación abierta" en una página del sitio (avatar + cola + respuesta con voz) que se captura con OBS; después decidir cómo ingerir el chat de TikTok (moderador humano que copia preguntas, o conector no oficial bajo riesgo asumido).

## Reglas

Verificar hechos antes de afirmarlos, no inventar cifras, no imprimir ni guardar secretos (las llaves de OpenAI las inyecta el proxy del entorno).
