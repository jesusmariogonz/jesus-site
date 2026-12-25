# Protocolo experimental (borrador, sin congelar)

**Pregunta central:** con el mismo problema, modelo, presupuesto total de tokens y criterios de evaluación, ¿resuelve mejor un problema Explorer solo o Explorer + Challenger?

**Hipótesis (a fijar antes de correr):** H1: Explorer + Challenger obtiene mayor calidad que Explorer solo. H0: no hay diferencia, o el agente solo es mejor porque no gasta tokens en el intercambio. Un resultado nulo se reporta.

**Pendiente de confirmar por el autor:** (1) la condición de un solo agente usa auto-revisión neutra (`SELF_CONTINUE`); (2) el presupuesto se mide en **tokens generados** (decisión provisional del asistente por la velocidad medida de 2.75 tok/s) y falta decidir si es total fijo para el par o la mitad por agente; (3) conjunto de problemas (`docs/proyectos/project-two-problemas.md` en el repo del sitio); (4) repeticiones por condición.

**Antes de correr:** congelar problemas, rúbrica y criterios; conjunto de práctica separado del de prueba; fijar semilla y versión exacta del modelo; registrar el hash de la configuración.

**Calificación:** no depende de los agentes. Capas: verificación automática cuando hay respuesta comprobable, juez de IA ciego a la condición, y revisión humana de una muestra. Intervalos de confianza por bootstrap.

**TWO-001** (nivel 0): el enunciado original no tiene cifras; concretarlo antes de congelarlo.
