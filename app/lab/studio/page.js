/* Zona de pruebas de JG Content Studio.
   No indexada, sin enlaces desde el sitio ni en el sitemap.
   Solo para revisar borradores de video antes de decidir cómo publicarlos. */

import Link from "next/link";
import { descripcion } from "@/lib/studio/promos";

const muestras = [
  {
    id: "muestra-03",
    titulo: "Muestra 03 · Liderazgo y carácter: la decisión que pospones (con promoción del libro)",
    nota: "Borrador · 69 s · 9:16 · promoción a mitad del video (Control Cognitivo Empresarial) y cierre con la Biblioteca · voz y música sintéticas · imágenes generadas con IA",
    video: "/lab/studio/muestra-03.mp4",
    poster: "/lab/studio/muestra-03.jpg",
    gancho: "¿Cuánto te está costando una decisión que ya sabes que tienes que tomar?",
    guion: [
      "¿Cuánto te está costando una decisión que ya sabes que tienes que tomar?",
      "Lo sabes desde hace semanas. Una conversación incómoda. Un proyecto que ya no funciona. Alguien en el equipo que ya no encaja.",
      "Y esperas. A que mejore. A que el momento sea mejor. A que alguien más lo diga primero.",
      "Pero el equipo casi nunca es ciego. Ve lo mismo que tú. Y lo que más pesa no es el problema: es cuánto tardas en enfrentarlo.",
      "[Promoción] Escribí un libro sobre quién decide de verdad en una organización: Control Cognitivo Empresarial. Las primeras páginas son gratis en jgonzalez.app.",
      "Posponer una decisión difícil también es decidir. Solo que decides sin mirar, y lo pagan otros.",
      "Liderar no es evitar el costo. Es elegir quién lo paga. Y cuándo.",
      "Tú, hoy. O tu equipo, mañana.",
      "[Cierre] Libros gratis y recursos, en jgonzalez.app.",
    ],
  },
  {
    id: "muestra-02",
    titulo: "Muestra 02 · La conversación que nunca ocurrió (versión JG)",
    nota: "Borrador v6 · 51 s · 9:16 · reescritura editorial: un solo filósofo, historia con tensión y resolución · voz y música sintéticas · imágenes generadas con IA",
    video: "/lab/studio/muestra-02.mp4",
    poster: "/lab/studio/muestra-02.jpg",
    guion: [
      "¿Cuántas noches has perdido discutiendo con alguien que ni siquiera está ahí?",
      "Envías un mensaje. Revisas el teléfono. Imaginas qué quiso decir. Preparas respuestas para preguntas que nadie te ha hecho.",
      "Y sin darte cuenta, conviertes una posibilidad en un problema real. Sufres por una conversación que todavía no existe.",
      "Séneca reflexionaba sobre esto: muchas veces sufrimos más por lo que imaginamos que por lo que realmente sucede. (Cartas a Lucilio, 13 — paráfrasis)",
      "No puedes controlar lo que alguien piensa de ti. Pero sí puedes decidir cuánto espacio le das en tu mente.",
      "Esta noche, recupera tu tranquilidad.",
      "No todas las conversaciones merecen suceder dos veces.",
    ],
  },
  {
    id: "muestra-01",
    titulo: "Muestra 01 · Estoicismo moderno (v5, primera versión)",
    nota: "Borrador v5 · 50 s · 9:16 · voz y música sintéticas · imágenes generadas con IA",
    video: "/lab/studio/muestra-01.mp4",
    poster: "/lab/studio/muestra-01.jpg",
    guion: [
      "¿Cuántas noches has perdido discutiendo con una conversación que nunca ocurrió?",
      "Mandas el mensaje. Refrescas la pantalla. Ensayas respuestas.",
      "Y a las tres de la mañana, ya perdiste una pelea que nadie ha empezado.",
      "Séneca lo escribió, más o menos, así: sufrimos más en la imaginación que en la realidad. (Cartas a Lucilio, 13 — paráfrasis)",
      "Esperar es pagar por adelantado una factura que quizá nunca llegue.",
      "Epicteto empezaba su manual con una sola distinción: lo que depende de ti, y lo que no. (Enquiridión, 1 — paráfrasis)",
      "No controlas la respuesta. Controlas quién eres mientras esperas.",
      "Nadie se define por lo que le contestan, sino por lo que hizo mientras no sabía.",
      "Cierra la pantalla.",
    ],
  },
];

export default function StudioLab() {
  return (
    <section style={{ padding: "48px 0 96px" }}>
      <div className="container" style={{ maxWidth: 760 }}>
        <p style={{ letterSpacing: "0.3em", fontSize: 12, color: "#e8cd86", textTransform: "uppercase" }}>
          Laboratorio · no público
        </p>
        <h1 style={{ fontFamily: "var(--font-playfair, 'Playfair Display', serif)", fontSize: "2.2rem", margin: "8px 0 8px" }}>
          JG Content Studio
        </h1>
        <p style={{ opacity: 0.75, marginBottom: 16 }}>
          Borradores de video para revisión. Nada de esto está publicado en redes.
        </p>
        <p style={{ marginBottom: 40 }}>
          <Link href="/lab/studio/estudio" style={{ color: "#6ba5ff" }}>
            Abrir herramientas: Script Lab · Memoria editorial · Director visual →
          </Link>
        </p>

        {muestras.map((m) => (
          <article key={m.id} style={{ marginBottom: 56 }}>
            <h2 style={{ fontSize: "1.25rem", marginBottom: 6 }}>{m.titulo}</h2>
            <p style={{ opacity: 0.6, fontSize: 14, marginBottom: 16 }}>{m.nota}</p>
            <video
              src={m.video}
              poster={m.poster}
              controls
              playsInline
              preload="metadata"
              style={{ width: "100%", maxWidth: 420, aspectRatio: "9 / 16", background: "#05080f", borderRadius: 12, display: "block" }}
            />
            {m.gancho && (
              <details style={{ marginTop: 20 }}>
                <summary style={{ cursor: "pointer", color: "#6ba5ff" }}>Textos para publicar (Facebook, TikTok, LinkedIn)</summary>
                {["facebook", "tiktok", "linkedin"].map((pl) => (
                  <div key={pl} style={{ marginTop: 14 }}>
                    <p style={{ fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.6, margin: "0 0 6px" }}>{pl}</p>
                    <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", background: "#0a1121", padding: 12, borderRadius: 8, margin: 0, lineHeight: 1.5 }}>{descripcion(pl, { gancho: m.gancho })}</pre>
                  </div>
                ))}
              </details>
            )}
            <details style={{ marginTop: 20 }}>
              <summary style={{ cursor: "pointer", color: "#6ba5ff" }}>Ver guion</summary>
              <ol style={{ marginTop: 12, lineHeight: 1.6, paddingLeft: 20 }}>
                {m.guion.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ol>
            </details>
          </article>
        ))}
      </div>
    </section>
  );
}
