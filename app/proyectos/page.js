import Link from "next/link";
import ProjectsMap from "@/components/ProjectsMap";
import ProjectShowcase from "@/components/ProjectShowcase";
import { PROYECTOS_PROXIMOS } from "@/lib/proyectos";

export const metadata = {
  title: "Proyectos",
  description:
    "Proyectos de datos, analítica e inteligencia artificial en México, Latinoamérica y Europa.",
  alternates: { canonical: "/proyectos" },
};

export default function Proyectos() {
  return (
    <section className="section">
      <div className="container">
        <header>
          <span className="sql-meta">proyectos · 14 · 7 países</span>
          <h1>Proyectos en el mundo</h1>
          <p className="pmap-intro">
            Ocho casos de experiencia profesional anonimizada, en México,
            Latinoamérica y Europa; cinco proyectos independientes y
            reproducibles donde sí puedo mostrar el detalle técnico completo
            sin restricciones de confidencialidad; y COMUNIA, un prototipo de
            concurso en equipo con datos de ejemplo.
          </p>
        </header>

        <ProjectShowcase />

        {PROYECTOS_PROXIMOS.length > 0 && (
          <>
          <h2 style={{ marginTop: 8 }}>Próximamente</h2>
          <p className="pmap-intro">
            Lo siguiente en el taller: otro proyecto independiente y reproducible.
            Todavía no está construido; aquí queda anunciado.
          </p>
          <ProjectShowcase proyectos={PROYECTOS_PROXIMOS} />
          </>
        )}

        <h2 style={{ marginTop: 8 }}>¿Dónde?</h2>
        <ProjectsMap />

        <div className="lib-cta-final">
          <p>¿Quieres conocer mi trayectoria completa, leer cómo pienso estos problemas, o llevarte plantillas listas para usar?</p>
          <div className="lib-cta-botones">
            <Link href="/sobre-mi" className="btn ghost">
              Sobre mí →
            </Link>
            <Link href="/blog" className="btn ghost">
              Leer el blog →
            </Link>
            <Link href="/the-toolkit" className="btn-gold">
              Ver Toolkit →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
