import Link from "next/link";

/* Banner hacia /pulso-mercado/aqr, mismo patrón que ResearchLabBanner
   pero con acento violeta (.aqr-banner) para distinguirlo como el
   investigador autónomo, separado del Research Lab manual. Usa un SVG
   propio (public/pulso/aqr-banner.svg: curvas de distribución + red de
   nodos) en vez de una foto generada por IA — generar esa foto requiere
   HF_TOKEN y red externa que este entorno de desarrollo no tiene (ver
   scripts/generar-portadas-huggingface.mjs); se puede reemplazar después
   corriendo ese script a mano, igual que las demás portadas del banco. */
export default function AqrBanner() {
  return (
    <Link href="/pulso-mercado/aqr" className="aqr-banner">
      <span
        className="area-banner-img"
        style={{ backgroundImage: "url(/pulso/aqr-banner.svg)" }}
        aria-hidden="true"
      >
        <span className="area-banner-img-overlay" />
      </span>
      <span className="area-banner-body">
        <span className="aqr-banner-eyebrow">Autonomous Quant Researcher</span>
        <p className="aqr-banner-titulo">AQR</p>
        <p className="aqr-banner-desc">
          El investigador cuantitativo autónomo del sitio: formula hipótesis, las prueba con rigor
          estadístico y acumula lo aprendido en un modelo propio. En construcción (FASE 2).
        </p>
        <span className="aqr-banner-cta">Entrar al laboratorio →</span>
      </span>
    </Link>
  );
}
