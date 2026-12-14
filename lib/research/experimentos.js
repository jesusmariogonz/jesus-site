/* Catálogo de experimentos del Research Lab. Para agregar uno nuevo:
   1) añade un objeto aquí, 2) genera su imagen en public/research/<slug>.jpg,
   3) crea su contenido de detalle en app/pulso-mercado/research/[slug]/page.js
   (mapa DETALLES). Los contadores de /pulso-mercado/research se calculan
   desde `estado`, así que nunca se desalinean del catálogo. */

export const EXPERIMENTOS = [
  {
    slug: "exp-001-modelo-de-emergencia",
    id: "EXP-001",
    nombre: "Modelo de emergencia multifactor",
    dominio: "Market Regimes",
    // EXPERIMENTAL | VALIDATED | REJECTED | INCONCLUSIVE
    estado: "INCONCLUSIVE",
    fecha: "2026-11-11",
    imagen: "/research/exp-001.jpg",
    resumen:
      "Un índice de estrés de mercado que combina seis señales para reducir la peor caída de una cartera de acciones sin sacrificar su rendimiento.",
    pregunta:
      "¿Puede un índice multifactor de estrés de mercado reducir la peor caída de una cartera de acciones sin sacrificar su rendimiento de largo plazo, frente a reglas simples?",
    hallazgo:
      "Cumple tres de los cuatro criterios pre-registrados; su ventaja sobre la regla simple SMA200 es demasiado pequeña, con solo tres episodios de crisis evaluables, para distinguirla de la casualidad.",
    chips: ["Tendencia", "Volatilidad", "Crédito", "Amplitud", "Correlación"],
  },
  {
    slug: "exp-002-growth-max-global",
    id: "EXP-002",
    nombre: "Growth-Max Global",
    dominio: "Asset Allocation",
    // EXPERIMENTAL | VALIDATED | REJECTED | INCONCLUSIVE
    estado: "REJECTED",
    fecha: "2026-11-13",
    imagen: "/research/exp-002.jpg",
    resumen:
      "Una grilla de 17,280 variantes de asignación de capital, sobre 65 instrumentos globales, que buscaba maximizar el crecimiento compuesto aceptando más riesgo.",
    pregunta:
      "¿Puede una política de apalancamiento y rotación de régimen macro, elegida entre miles de variantes, hacer crecer el capital más rápido que un portafolio simple 60/40, fuera de la muestra con la que se eligió?",
    hallazgo:
      "La variante ganadora no superó al benchmark 60/40 en el periodo de prueba bloqueado (2020–2026): solo le ganó en el 8.4% de los escenarios simulados, muy por debajo del 80% exigido. A mayor apalancamiento, peor resultado.",
    chips: ["Momentum", "Régimen macro", "Apalancamiento", "Kelly fraccional", "Frontera de riesgo"],
  },
  {
    slug: "exp-003-validacion-motor-produccion",
    id: "EXP-003",
    nombre: "Validación estadística del motor de trading",
    dominio: "Statistical Robustness",
    // EXPERIMENTAL | VALIDATED | REJECTED | INCONCLUSIVE | MIXED (ver nota en la página del experimento)
    estado: "MIXED",
    fecha: "2026-11-20",
    imagen: "/research/exp-003.jpg",
    resumen:
      "7 pruebas de robustez y habilidad real, independientes entre sí, aplicadas a los 3 buckets del motor de trading algorítmico en producción (repositorio externo algo_trading_platform) — no una sola hipótesis con una sola etiqueta.",
    pregunta:
      "¿Tiene la configuración exacta de producción de cada uno de los 3 buckets del motor de trading una ventaja de rendimiento distinguible del azar, y esa ventaja resiste supuestos de ejecución realistas, perturbaciones de parámetros, concentración sectorial y el sesgo de elegir el universo con el diario de lo que ya ganó?",
    hallazgo:
      "Las 2 pruebas diseñadas para distinguir habilidad real de azar (Deflated Sharpe sobre 47 configuraciones ya exploradas, y un placebo de bloques mensuales) rechazan a los 3 buckets. Ninguno es frágil a parámetros, sector o ejecución. riesgo_alto confirma además sesgo de supervivencia material (26.21% vs. 11.57% anual contra un universo neutral).",
    chips: ["Deflated Sharpe", "PBO", "Placebo con potencia", "Leave-one-group-out", "Sesgo de supervivencia"],
  },
  {
    slug: "exp-004-short-pressure-reversal",
    id: "EXP-004",
    nombre: "Short Pressure Reversal",
    dominio: "Return Predictability",
    // EXPERIMENTAL | VALIDATED | REJECTED | INCONCLUSIVE
    estado: "REJECTED",
    fecha: "2026-11-28",
    imagen: "/research/exp-004.jpg",
    resumen:
      "Un bucket de acciones con presión de venta en corto elevada (datos FINRA) + agotamiento de precio reciente, confirmado por reglas de reversión técnica, sobre 1,501 acciones del S&P 1500, 2019–2026.",
    pregunta:
      "¿Un bucket de acciones con presión de venta en corto elevada y agotamiento de precio reciente, confirmado por reglas de reversión técnica, supera a baselines simples fuera de muestra?",
    hallazgo:
      "El bucket descubierto vence a su mejor baseline en 2 de 3 horizontes y en 64.6% del bootstrap de bloques, pero el Deflated Sharpe Ratio (0.27, corregido por las 140 variantes probadas) no supera ni el umbral de rechazo (0.5), y el placebo contra 1,000 carteras aleatorias no distingue el resultado del azar (percentil 85.7%). Fragilidad adicional: un vecino en la grilla destruye más de la mitad del retorno sin cambiar de signo.",
    chips: ["Short interest (FINRA)", "Reversión técnica", "Deflated Sharpe", "Placebo", "Sensibilidad a vecinos"],
  },
  {
    slug: "exp-005-reverse-winners",
    id: "EXP-005",
    nombre: "Reverse Winners",
    dominio: "Return Predictability",
    // EXPERIMENTAL | VALIDATED | REJECTED | INCONCLUSIVE | MIXED (ver nota en la página del experimento)
    estado: "INCONCLUSIVE",
    fecha: "2026-11-23",
    imagen: "/research/exp-005.jpg",
    resumen:
      "Ingeniería inversa de las mayores ganadoras de 30 días: qué características tenían antes de subir, y si ese filtro supera a un baseline de momentum de un solo factor, fuera de muestra — sobre 1,501 acciones del S&P 1500, 2010–2026.",
    pregunta:
      "¿Las características observables de una acción antes de convertirse en una de las mayores ganadoras de 30 días, usadas como filtro, superan claramente un baseline de momentum de un solo factor fuera de muestra, o es solo una redescripción del momentum ya documentado?",
    hallazgo:
      "El bucket descubierto (volatilidad realizada alta, poco drawdown, cerca de su máximo de 20d, beta alto) supera a los 4 baselines en el locked test 2022–2026, con 87.9% de réplicas de bootstrap a favor — pero el Deflated Sharpe Ratio (0.534, corregido por las 81 variantes probadas) no alcanza el umbral de 0.95 exigido para validar. Validación forward congelada en curso.",
    chips: ["Momentum con volatilidad", "Deflated Sharpe", "PBO", "Placebo", "Forward validation en curso"],
  },
  {
    slug: "exploratorio-cortos-5-dias",
    id: "EXPLORATORIO",
    nombre: "Cortos simulados a 5 días",
    dominio: "Return Predictability",
    // EXPERIMENTAL | VALIDATED | REJECTED | INCONCLUSIVE | MIXED (ver nota en la página del experimento)
    estado: "EXPERIMENTAL",
    fecha: "2026-12-04",
    imagen: "/research/exploratorio-cortos-5-dias.jpg",
    resumen:
      "Seguimiento exploratorio, en papel y sin rigor científico, de cortos simulados durante 5 días: 3 acciones que cumplen señales técnicas bajistas y no están en EXP-005 (DAN, BHF, WAFD) y un corto de Bitcoin, con grupo de control y SPY como referencia. La cohorte 1 cerró el 2026-12-10; la cohorte 2 (RH, FIS, FLG, 5,000 MXN de papel) corre del 14 al 18 de diciembre.",
    pregunta:
      "¿Las acciones que cumplen señales técnicas bajistas y no están en EXP-005 caen en 5 sesiones, y valdría la pena abrir cortos?",
    hallazgo:
      "Sin resultado todavía: el seguimiento arrancó el 2026-12-04 y se actualiza a diario durante la ventana. Con 3 acciones y una sola ventana de 5 días no se puede concluir nada estadístico.",
    chips: ["Cortos simulados", "Señales técnicas", "Bitcoin", "Sin rigor científico", "En curso"],
  },
];

export function getExperimento(slug) {
  return EXPERIMENTOS.find((e) => e.slug === slug) || null;
}

export function contarPorEstado() {
  const c = { EXPERIMENTAL: 0, VALIDATED: 0, REJECTED: 0, INCONCLUSIVE: 0, MIXED: 0 };
  for (const e of EXPERIMENTOS) if (e.estado in c) c[e.estado] += 1;
  return c;
}
