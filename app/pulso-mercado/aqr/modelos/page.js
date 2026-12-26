import Link from "next/link";
import { absUrl } from "@/lib/site";
import AqrSubnav from "@/components/AqrSubnav";

export const metadata = {
  title: "Model Intelligence — AQR",
  description: "Modelos cuantitativos propios entrenados por AQR: arquitectura, datos, versión y rendimiento fuera de muestra.",
  alternates: { canonical: "/pulso-mercado/aqr/modelos" },
  openGraph: { type: "website", url: absUrl("/pulso-mercado/aqr/modelos"), title: "Model Intelligence — AQR" },
};

export default function AqrModelosPage() {
  return (
    <section className="section">
      <div className="container horizonte-page activo-page">
        <span className="pulsodash-eyebrow">
          <Link href="/pulso-mercado/aqr">AQR</Link> · Model Intelligence
        </span>
        <h1>Model Intelligence</h1>
        <AqrSubnav activo="/pulso-mercado/aqr/modelos" />
        <p className="activo-descripcion">
          El módulo más importante del proyecto: los modelos cuantitativos propios que AQR entrena con
          el conocimiento acumulado (LightGBM, XGBoost, CatBoost y afines sobre CPU) — su arquitectura,
          dataset de entrenamiento, features, métricas fuera de muestra, versión vigente y{" "}
          <strong>Model Learning History</strong> (qué cambió respecto a la versión anterior).
        </p>
        <div className="rr-callout">
          <strong>Pendiente — Learning Engine (FASE 4).</strong> AQR todavía no entrena ningún modelo:
          eso requiere primero que el Research Engine (FASE 3) acumule suficiente evidencia en{" "}
          <Link href="/pulso-mercado/aqr/hipotesis">Hypothesis Lab</Link> y{" "}
          <Link href="/pulso-mercado/aqr/experimentos">Experiment Lab</Link>. No se declara ningún
          modelo &ldquo;propio&rdquo; sin evidencia medible — ver blueprint, criterios de éxito.
        </div>
      </div>
    </section>
  );
}
