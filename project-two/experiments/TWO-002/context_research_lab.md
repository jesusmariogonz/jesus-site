CONTEXTO: RESEARCH LAB DE jgonzalez.app (experimentos publicados por el autor del sitio; fecha de corte 2026-12-24).
Son datos reales de ese laboratorio. No hay otras cifras disponibles: no inventes ninguna.

### EXP-001 · Modelo de emergencia multifactor · estado: inconcluso (2026-11-11)
Hallazgo: Cumple tres de los cuatro criterios pre-registrados; su ventaja sobre la regla simple SMA200 es demasiado pequeña, con solo tres episodios de crisis evaluables, para distinguirla de la casualidad.

### EXP-002 · Growth-Max Global · estado: rechazado (2026-11-13)
Hallazgo: La variante ganadora no superó al benchmark 60/40 en el periodo de prueba bloqueado (2020–2026): solo le ganó en el 8.4% de los escenarios simulados, muy por debajo del 80% exigido. A mayor apalancamiento, peor resultado.

### EXP-003 · Validación estadística del motor de trading · estado: mixto (2026-11-20)
Hallazgo: Las 2 pruebas diseñadas para distinguir habilidad real de azar (Deflated Sharpe sobre 47 configuraciones ya exploradas, y un placebo de bloques mensuales) rechazan a los 3 buckets. Ninguno es frágil a parámetros, sector o ejecución. riesgo_alto confirma además sesgo de supervivencia material (26.21% vs. 11.57% anual contra un universo neutral).

### EXP-004 · Short Pressure Reversal · estado: rechazado (2026-11-28)
Hallazgo: El bucket descubierto vence a su mejor baseline en 2 de 3 horizontes y en 64.6% del bootstrap de bloques, pero el Deflated Sharpe Ratio (0.27, corregido por las 140 variantes probadas) no supera ni el umbral de rechazo (0.5), y el placebo contra 1,000 carteras aleatorias no distingue el resultado del azar (percentil 85.7%). Fragilidad adicional: un vecino en la grilla destruye más de la mitad del retorno sin cambiar de signo.

### EXP-005 · Reverse Winners · estado: inconcluso (2026-11-23)
Hallazgo: El bucket descubierto (volatilidad realizada alta, poco drawdown, cerca de su máximo de 20d, beta alto) supera a los 4 baselines en el locked test 2022–2026, con 87.9% de réplicas de bootstrap a favor — pero el Deflated Sharpe Ratio (0.534, corregido por las 81 variantes probadas) no alcanza el umbral de 0.95 exigido para validar. Validación forward congelada en curso.

### EXPLORATORIO · Cortos simulados a 5 días · estado: en curso (2026-12-04)
Hallazgo: Sin resultado todavía: el seguimiento arrancó el 2026-12-04 y se actualiza a diario durante la ventana. Con 3 acciones y una sola ventana de 5 días no se puede concluir nada estadístico.
