/* Datos reales de la Muestra 01 para que Script Lab arranque con historial.
   No se inventan puntajes: ambos guiones nacen SIN evaluación. */

export const SEMILLA = {
  concepto: {
    titulo: "La conversación que nunca ocurrió",
    linea: "A · Estoicismo moderno",
    premisa: "Sufrimos por conversaciones que todavía no existen; la espera se llena de ensayos mentales.",
  },
  guiones: [
    {
      enfoque: "v5 · primera muestra",
      origen: "manual",
      videoUrl: "/lab/studio/muestra-01.mp4",
      titulo: "La conversación que nunca ocurrió (v5)",
      segmentos: [
        { rol: "hook", texto: "¿Cuántas noches has perdido discutiendo con una conversación que nunca ocurrió?" },
        { rol: "identificacion", texto: "Mandas el mensaje. Refrescas la pantalla. Ensayas respuestas. Y a las tres de la mañana, ya perdiste una pelea que nadie ha empezado." },
        { rol: "reflexion", texto: "Séneca lo escribió, más o menos, así: sufrimos más en la imaginación que en la realidad. Esperar es pagar por adelantado una factura que quizá nunca llegue." },
        { rol: "idea_central", texto: "Epicteto empezaba su manual con una sola distinción: lo que depende de ti, y lo que no. No controlas la respuesta. Controlas quién eres mientras esperas." },
        { rol: "cierre", texto: "Nadie se define por lo que le contestan, sino por lo que hizo mientras no sabía. Cierra la pantalla." },
      ],
      cita: { tipo: "parafrasis", autor: "Séneca", obra: "Cartas a Lucilio", pasaje: "13" },
      notas: "Incluye dos filósofos (Séneca y Epicteto) y dos cierres muy parecidos; ver versión 2.",
    },
    {
      enfoque: "v6 · versión JG (reescritura)",
      origen: "revisión editorial externa",
      videoUrl: "/lab/studio/muestra-02.mp4",
      titulo: "La conversación que nunca ocurrió (versión JG)",
      segmentos: [
        { rol: "hook", texto: "¿Cuántas noches has perdido discutiendo con alguien que ni siquiera está ahí?" },
        { rol: "identificacion", texto: "Envías un mensaje. Revisas el teléfono. Imaginas qué quiso decir. Preparas respuestas para preguntas que nadie te ha hecho." },
        { rol: "reflexion", texto: "Y sin darte cuenta, conviertes una posibilidad en un problema real. Sufres por una conversación que todavía no existe." },
        { rol: "idea_central", texto: "Séneca reflexionaba sobre esto: muchas veces sufrimos más por lo que imaginamos que por lo que realmente sucede." },
        { rol: "cierre", texto: "No puedes controlar lo que alguien piensa de ti. Pero sí puedes decidir cuánto espacio le das en tu mente. Esta noche, recupera tu tranquilidad. No todas las conversaciones merecen suceder dos veces." },
      ],
      cita: { tipo: "parafrasis", autor: "Séneca", obra: "Cartas a Lucilio", pasaje: "13" },
      notas: "Un solo filósofo; historia con tensión y resolución. La frase final es reflexión original, no atribuida.",
    },
  ],
};
