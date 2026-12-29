import Link from "next/link";

/* Subnav compartido entre los 8 módulos de AQR (/pulso-mercado/aqr/*).
   Mismo patrón visual que .trading-subnav, ya usado en /pulso-mercado/
   research y /pulso-mercado/trading para este tipo de navegación plana. */
const MODULOS = [
  { href: "/pulso-mercado/aqr", etiqueta: "Dashboard" },
  { href: "/pulso-mercado/aqr/explorador", etiqueta: "Research Explorer" },
  { href: "/pulso-mercado/aqr/hipotesis", etiqueta: "Hypothesis Lab" },
  { href: "/pulso-mercado/aqr/experimentos", etiqueta: "Experiment Lab" },
  { href: "/pulso-mercado/aqr/modelos", etiqueta: "Model Intelligence" },
  { href: "/pulso-mercado/aqr/conocimiento", etiqueta: "Knowledge Base" },
  { href: "/pulso-mercado/aqr/bitacora", etiqueta: "Research Log" },
  { href: "/pulso-mercado/aqr/papers", etiqueta: "Papers" },
  { href: "/pulso-mercado/aqr/paper-trading", etiqueta: "Paper Trading" },
  { href: "/pulso-mercado/aqr/control", etiqueta: "Control Center" },
];

export default function AqrSubnav({ activo }) {
  return (
    <nav className="trading-subnav" style={{ marginTop: 6, marginBottom: 20, flexWrap: "wrap" }}>
      {MODULOS.map((m) =>
        m.href === activo ? (
          <strong key={m.href}>{m.etiqueta}</strong>
        ) : (
          <Link key={m.href} href={m.href}>{m.etiqueta}</Link>
        )
      )}
    </nav>
  );
}
