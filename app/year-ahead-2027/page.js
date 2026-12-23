import NewsletterForm from "@/components/NewsletterForm";
import { absUrl } from "@/lib/site";

export const metadata = {
  title: "Year Ahead 2027 — Predicciones con probabilidades",
  description:
    "Reporte gratuito de 37 páginas (ES/EN): 10 apuestas para 2027, cuatro escenarios, México, IA, oro y bitcoin, el método de mi laboratorio, el proyecto COMUNIA (primer lugar en el HackatónIA × DIF Huixquilucan) y un marcador público de 15 predicciones.",
  alternates: { canonical: "/year-ahead-2027" },
  openGraph: {
    type: "website",
    url: absUrl("/year-ahead-2027"),
    title: "Year Ahead 2027 — jgonzalez.app",
    description:
      "Predicciones con probabilidades y un marcador público para revisar el 31 de diciembre de 2027.",
    images: [absUrl("/year-ahead-2027/portada-es.jpg")],
  },
};

const css = `
.ya{background:radial-gradient(circle at 80% 0,#7a1230 0,#4a0a18 50%,#2d0510 100%);color:#f3e6c9;padding:56px 0 72px}
.ya-wrap{max-width:1040px;margin:0 auto;padding:0 20px}
.ya-eyebrow{letter-spacing:.28em;text-transform:uppercase;font-size:12px;font-weight:700;color:#e8cd86}
.ya h1{font-family:Georgia,'Playfair Display',serif;font-size:clamp(40px,7vw,76px);line-height:1;margin:12px 0 16px;color:#fff;font-weight:900}
.ya h1 em{color:#e8cd86}
.ya-lede{font-size:19px;line-height:1.5;max-width:640px;color:#ecd9ad}
.ya-grid{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:40px}
.ya-card{border:1px solid rgba(232,205,134,.4);border-radius:14px;padding:18px;background:rgba(255,255,255,.05)}
.ya-card img{width:100%;height:auto;border-radius:8px;display:block;box-shadow:0 14px 40px rgba(0,0,0,.45)}
.ya-card h2{font-size:20px;margin:16px 0 4px;color:#fff}
.ya-card p{font-size:14px;color:#d9c79b;margin:0 0 14px}
.ya-btn{display:inline-block;background:linear-gradient(135deg,#e8cd86,#c9a24a);color:#3a0714;font-weight:800;padding:12px 22px;border-radius:999px;text-decoration:none}
.ya ul{margin:36px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(2,1fr);gap:10px 28px;font-size:15px}
.ya li::before{content:"◆ ";color:#e8cd86}
.ya-note{margin-top:28px;font-size:13px;color:#bfa97a;max-width:760px;line-height:1.5}
.ya .newsletter-box{margin-top:36px}
@media(max-width:720px){.ya-grid,.ya ul{grid-template-columns:1fr}}
`;

export default function YearAhead2027() {
  return (
    <section className="ya">
      <style>{css}</style>
      <div className="ya-wrap">
        <div className="ya-eyebrow">Pulso de Mercado · Edición especial</div>
        <h1>
          Year Ahead <em>2027</em>
        </h1>
        <p className="ya-lede">
          Predicciones con números, no frases cómodas: un nivel, un rango y una
          probabilidad para cada apuesta, más un marcador público que
          revisaremos el 31 de diciembre de 2027. Gratis, 37 páginas, en español
          e inglés.
        </p>

        <div className="ya-grid">
          <div className="ya-card">
            <img src="/year-ahead-2027/portada-es.jpg" alt="Portada Year Ahead 2027 en español" />
            <h2>Español</h2>
            <p>37 páginas · PDF</p>
            <a className="ya-btn" href="/year-ahead-2027/Year-Ahead-2027-ES.pdf" download>
              Descargar PDF
            </a>
          </div>
          <div className="ya-card">
            <img src="/year-ahead-2027/portada-en.jpg" alt="Year Ahead 2027 cover in English" />
            <h2>English</h2>
            <p>37 pages · PDF</p>
            <a className="ya-btn" href="/year-ahead-2027/Year-Ahead-2027-EN.pdf" download>
              Download PDF
            </a>
          </div>
        </div>

        <ul>
          <li>10 apuestas para 2027 con su probabilidad</li>
          <li>Cuatro escenarios con base histórica de caídas: de la «meseta cara» al «pinchazo de la IA»</li>
          <li>S&amp;P 500, Fed, petróleo, oro, bitcoin y bono a 10 años</li>
          <li>México: PIB, inflación, Banxico, peso y T-MEC</li>
          <li>Cómo pruebo ideas antes de creerlas, y COMUNIA: primer lugar de 21 equipos en el HackatónIA × DIF Huixquilucan (UTEL)</li>
          <li>Marcador de 15 predicciones para revisar en enero de 2028</li>
        </ul>

        <NewsletterForm
          titulo="Recibe la revisión del marcador"
          desc="Te aviso cuando publique cada nota nueva y la revisión de estas predicciones. Sin spam."
        />

        <p className="ya-note">
          Contenido educativo, no asesoría de inversión. Las predicciones son
          estimaciones del autor apoyadas en datos y pronósticos de terceros
          citados con su fuente; no garantizan resultados. Datos al 14 de
          diciembre de 2026.
        </p>
      </div>
    </section>
  );
}
