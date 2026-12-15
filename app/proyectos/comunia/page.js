import Link from "next/link";
import { absUrl } from "@/lib/site";

/* Página de proyecto: COMUNIA (HackatónIA × DIF Huixquilucan, UTEL, dic-2026).
   Regla de contenido: solo datos entregados por el autor. Todo caso, reporte,
   mensaje y cifra del prototipo es de ejemplo/sintético; Doña Rosa es ficticia.
   Sin conexión oficial con el DIF. Sin calificación ni retroalimentación del
   comité. Sin datos personales de terceros. */

const URL_PROTOTIPO = "https://enlace-claro.vercel.app";

export const metadata = {
  title: "COMUNIA · Primer lugar HackatónIA × DIF Huixquilucan",
  description:
    "Prototipo de plataforma web con IA para escuchar necesidades de la comunidad que no llegan a una ventanilla y apoyar decisiones humanas. Primer lugar de 21 equipos en HackatónIA × DIF Huixquilucan (UTEL, diciembre de 2026). Datos y casos de ejemplo.",
  alternates: { canonical: "/proyectos/comunia" },
  openGraph: {
    type: "article",
    url: absUrl("/proyectos/comunia"),
    title: "COMUNIA · Primer lugar HackatónIA × DIF Huixquilucan",
    images: [{ url: absUrl("/images/proyectos/comunia.jpg") }],
  },
};

const F = (n) => `/proyectos/comunia/fig/fig-${String(n).padStart(2, "0")}.webp`;
const C = (n) => `/proyectos/comunia/cap/${n}.webp`;

const FIGURAS = {
  1: ["Problema y solución: una necesidad que no está en ningún registro, escuchada con sus palabras y revisada por una persona. Doña Rosa es un personaje ficticio.", "Esquema de tres pasos: el caso ficticio de Doña Rosa, escucharla con sus palabras y una persona del DIF que decide."],
  2: ["Contexto del municipio de Huixquilucan con cifras del INEGI (Censo de Población y Vivienda 2020). Son cifras de contexto, no resultados de COMUNIA, y están pendientes de verificar contra la fuente original.", "Tarjetas con cifras de población y gráfica de barras de limitación para realizar actividades por localidad."],
  3: ["Ciclo del prototipo: Escuchar (Connect), Comprender (Intelligence), Descubrir (Territory) y Actuar (Impact).", "Cuatro tarjetas en secuencia con los módulos Connect, Intelligence, Territory e Impact."],
  4: ["Un proceso, tres canales: promotor comunitario (funciona sin internet), WhatsApp (pantalla simulada) y chat web, con funciones de accesibilidad.", "Tres tarjetas de canales y capturas del prototipo debajo."],
  5: ["Flujo de atención, de una necesidad a una decisión humana. El folio es de ejemplo y no promete traslados, citas ni tiempos.", "Seis pasos numerados, de contar la necesidad al seguimiento, con tres avisos sobre auxilio, lengua indígena y datos personales."],
  6: ["Arquitectura técnica del prototipo. Línea continua: implementado; línea punteada: pendiente de activar (WhatsApp Business y Vercel Blob privado).", "Diagrama con el sitio de una sola página en Vercel, funciones de API, IA generativa vía AI Gateway y componentes pendientes."],
  7: ["Seis reglas de IA responsable: la IA prepara y una persona decide; se abstiene sin fuente; sin puntaje automático de urgencia; sin promesas; datos mínimos; transparencia.", "Seis tarjetas con las reglas de diseño responsable."],
  8: ["Mapa tipo semáforo de Huixquilucan con 300 reportes de ejemplo en 15 localidades. Demuestra el método; no mide la prevalencia real del municipio.", "Mapa del municipio con círculos verdes, amarillos y rojos por localidad."],
  9: ["Recorrido guiado de 2 minutos del prototipo, siguiendo al personaje ficticio de Doña Rosa.", "Siete pasos del recorrido y un código QR al prototipo."],
  10: ["Estado del prototipo: qué funciona hoy y qué es simulación o está pendiente.", "Dos paneles comparando lo que funciona con lo simulado o pendiente."],
  11: ["Costo aproximado de operar un piloto: cerca de US$100 al mes de infraestructura base, sin IVA, con precios públicos de lista consultados el 9-dic-2026.", "Cifra aproximada de 100 dólares al mes con el desglose por plataforma, WhatsApp, IA y capacitación."],
  12: ["Ruta del prototipo al piloto: una localidad con un equipo del DIF, aviso de privacidad y consentimiento, datos reales anonimizados y pruebas con promotoras e intérpretes. Trabajo futuro, no logrado aún.", "Cuatro pasos numerados de la ruta de validación."],
  13: ["Línea de tiempo del hackatón, del 5 al 12 de diciembre de 2026.", "Línea de tiempo con cinco hitos, del primer brief al primer lugar."],
  15: ["Reconocimiento al equipo ganador del 1.er lugar de HackatónIA (UTEL con DIF Huixquilucan), del 7 al 12 de diciembre de 2026.", "Diploma verde con una copa y el texto de reconocimiento al equipo ganador del primer lugar de HackatónIA, con el nombre del autor y dos firmas."],
  14: ["Mar IA, el robot del sitio del prototipo: responde dudas sobre el prototipo y explica sus límites.", "Ilustración del robot Mar IA."],
};

const CAPTURAS = [
  ["01_inicio", "Inicio del prototipo.", "Pantalla de inicio de COMUNIA con el mensaje «Hay necesidades que nunca llegan a una oficina»."],
  ["02_canales", "Los tres canales por los que llega la voz de la comunidad.", "Pantalla con las tarjetas de promotor, WhatsApp y chat web."],
  ["03_promotor", "Promotor comunitario: formato de registro que funciona sin conexión.", "Pantalla del formato de registro con aviso de sin internet."],
  ["04_whatsapp", "WhatsApp: pantalla simulada de la conversación y de la ficha que recibe la persona del DIF.", "Teléfono simulado con un chat y la ficha de la solicitud."],
  ["05_chatweb", "Chat web con letra grande, voz y lectura en voz alta.", "Chat web con botones de respuesta rápida y la ficha en borrador."],
  ["06_inteligencia_mapa", "Módulo Intelligence: indicadores de ejemplo (300 reportes, 15 localidades) y señales para revisar. Los porcentajes son de ejemplo y no miden necesidad real.", "Panel con tarjetas de cifras y tres señales de revisión."],
  ["11_mar_ia", "Mar IA responde dudas sobre el prototipo.", "Ventana de chat de Mar IA sobre la pantalla de inicio."],
  ["12_demo_2", "Recorrido guiado, paso 2: una promotora visita y registra una necesidad.", "Tarjeta del recorrido guiado sobre la pantalla del promotor."],
  ["12_demo_4", "Recorrido guiado, paso 4: el caso se junta con otros parecidos.", "Tarjeta del recorrido guiado sobre el panel de inteligencia."],
  ["12_demo_5", "Recorrido guiado, paso 5: el mapa muestra dónde se repite la dificultad.", "Tarjeta del recorrido guiado sobre el mapa de Huixquilucan."],
  ["13_lengua", "Aviso «Hablo una lengua indígena»: no traduce; marca la ficha para que una persona decida cómo atender.", "Ventana con opciones de lengua y aviso de que la IA no entiende lenguas indígenas."],
  ["14_auxilio", "Botón de auxilio: siempre ofrece llamar al 911; el aviso al personal del DIF es de ejemplo.", "Ventana de auxilio con el botón para llamar al 911."],
  ["mapa_movilidad", "Mapa de Huixquilucan filtrado por «movilidad» (datos de ejemplo).", "Mapa con círculos de colores por localidad."],
];
const MOVIL = [["m1_inicio", "Inicio"], ["m2_whatsapp", "WhatsApp"], ["m3_chat", "Chat web"], ["m4_mapa", "Mapa"]];

function Fig({ n, w = 1600, h = 900 }) {
  const [pie, alt] = FIGURAS[n];
  return (
    <figure className="cm-fig" id={`figura-${n}`}>
      <a href={F(n)} target="_blank" rel="noopener"><img src={F(n)} alt={alt} width={w} height={h} loading="lazy" /></a>
      <figcaption><strong>Figura {n}.</strong> {pie}</figcaption>
    </figure>
  );
}
function Sec({ id, n, titulo, children }) {
  return <section id={id} className="cm-sec"><h2>{n}. {titulo}</h2>{children}</section>;
}

export default function Comunia() {
  return (
    <section className="section">
      <style>{`
        .cm-sec{margin:38px 0;scroll-margin-top:80px}
        .cm-sec h2{font-size:1.35rem;margin:0 0 12px}
        .cm-sec p,.cm-sec li{line-height:1.65}
        .cm-sello{display:inline-block;font-weight:700;font-size:.8rem;letter-spacing:.04em;padding:5px 12px;border-radius:999px;background:#f5c542;color:#3a2a00;margin-bottom:10px}
        .cm-abstract{border-left:4px solid #1fb5a8;padding:4px 16px;margin:18px 0;background:rgba(31,181,168,.07)}
        .cm-cta{display:flex;flex-wrap:wrap;gap:12px;margin:18px 0}
        .cm-aviso{border:1px solid #d0a21c;background:rgba(208,162,28,.1);border-radius:10px;padding:12px 14px;font-size:.92rem;margin:14px 0}
        .cm-fig{margin:22px 0}
        .cm-fig img{width:100%;height:auto;border-radius:10px;border:1px solid var(--line)}
        .cm-fig figcaption,.cm-cap figcaption{font-size:.86rem;opacity:.85;margin-top:6px;line-height:1.5}
        .cm-galeria{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
        .cm-cap{margin:0}
        .cm-cap img{width:100%;height:auto;border-radius:8px;border:1px solid var(--line)}
        .cm-movil{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:16px}
        .cm-movil img{width:100%;height:auto;border-radius:12px;border:1px solid var(--line)}
        @media(max-width:700px){.cm-movil{grid-template-columns:repeat(2,1fr)}}
        .cm-video{width:100%;max-width:960px;border-radius:12px;border:1px solid var(--line);background:#000}
        .cm-tabla{width:100%;border-collapse:collapse;font-size:.92rem;margin:12px 0}
        .cm-tabla th,.cm-tabla td{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top}
      `}</style>
      <div className="container">
        <p><Link href="/proyectos">← Proyectos</Link></p>
        <header>
          <span className="cm-sello">Primer lugar · 1.° de 21 equipos</span>
          <h1>COMUNIA</h1>
          <p className="pmap-intro">
            <em>La inteligencia que conecta comunidades.</em> Prototipo de plataforma web con IA, presentado en{" "}
            <strong>HackatónIA × DIF Huixquilucan</strong> (UTEL, diciembre de 2026).
          </p>
          <div className="cm-cta">
            <a className="btn" href={URL_PROTOTIPO} target="_blank" rel="noopener">Probar el prototipo en línea →</a>
            <a className="btn ghost" href="#video">Ver mis respuestas en video</a>
          </div>
        </header>

        <div className="cm-aviso">
          <strong>Antes de leer:</strong> todos los casos, reportes (300), mensajes (120), localidades con reportes y la voz de Doña Rosa son{" "}
          <strong>de ejemplo o sintéticos</strong>. Doña Rosa es un <strong>personaje ficticio</strong>. COMUNIA es un prototipo de concurso:{" "}
          no tiene conexión oficial con el DIF y no se afirma que el DIF lo use. No promete traslados, citas, tiempos de atención ni cobertura.
        </div>

        <Sec id="resumen" n="1" titulo="Resumen">
          <div className="cm-abstract">
            <p>
              COMUNIA (Community Intelligence Platform) es un prototipo de plataforma web con inteligencia artificial para que una institución
              escuche necesidades de la comunidad que hoy no llegan a una ventanilla, las entienda, encuentre patrones en el territorio y apoye
              decisiones humanas. Una persona cuenta lo que necesita por un promotor comunitario (con formato que funciona sin internet), por
              WhatsApp (simulado) o por chat web. La IA ordena el mensaje, pide los datos que faltan y se abstiene cuando no tiene fuente.
              Los reportes se agrupan por localidad en un mapa y una persona revisa, decide y da seguimiento: no hay puntaje automático de
              urgencia. Todos los casos y cifras son de ejemplo. El prototipo obtuvo el primer lugar entre 21 equipos en HackatónIA × DIF
              Huixquilucan. No hay conexión oficial con el DIF ni evidencia de impacto: la validación con personas usuarias está por hacerse.
            </p>
          </div>
        </Sec>

        <Sec id="problema" n="2" titulo="Planteamiento del problema y contexto">
          <p>
            Hay necesidades que nunca llegan a una oficina: personas mayores, con discapacidad o en localidades dispersas que no saben a dónde
            acudir o no pueden trasladarse. Esas necesidades no están registradas ni estructuradas, y por eso una institución no puede
            analizarlas.
          </p>
          <p>
            <strong>Caso guía (ficticio).</strong> Doña Rosa vive en San Cristóbal Texcalucan, tiene diabetes y llegar al centro de
            Huixquilucan es muy difícil para ella. Dice: «me he sentido muy mal, necesito que me vea un médico». Su necesidad no está en ningún
            registro.
          </p>
          <Fig n={1} />
          <p>
            <strong>Contexto del territorio</strong> (INEGI, Censo de Población y Vivienda 2020; cifras de contexto, no resultados de COMUNIA;{" "}
            <em>pendientes de verificar contra la fuente original</em>): Huixquilucan tiene 284,965 habitantes; 36.5 % vive en zona no urbana;
            89,499 personas no están afiliadas a servicios de salud; 9,515 tienen discapacidad (mucha dificultad) y 25,266 alguna limitación.
            Limitación para realizar actividades por localidad: El Hielo 14.63 %, Santa Cruz Ayotuxco 13.51 % y San Francisco Dos Ríos 12.74 %.
            Según el grado de marginación de CONAPO, 24 localidades son de muy baja marginación, 5 de baja, 1 media y 2 alta.
          </p>
          <Fig n={2} />
        </Sec>

        <Sec id="objetivos" n="3" titulo="Objetivos">
          <p><strong>General.</strong> Probar, con un prototipo, que una institución puede escuchar necesidades que hoy no llegan a una ventanilla, entenderlas, ver dónde se repiten y apoyar decisiones humanas.</p>
          <p><strong>Específicos.</strong></p>
          <ul>
            <li>Ofrecer tres canales de entrada que se adapten a la persona, incluido uno que funcione sin internet.</li>
            <li>Convertir un mensaje libre en una ficha estructurada, pidiendo lo que falta y absteniéndose cuando no hay fuente.</li>
            <li>Agrupar reportes por localidad y mostrar evidencia, evolución y lo que no se sabe, sin puntaje automático de urgencia.</li>
            <li>Dejar la decisión y el seguimiento en una persona, con bitácora.</li>
            <li>Documentar con claridad qué funciona, qué es simulación y qué falta.</li>
          </ul>
        </Sec>

        <Sec id="solucion" n="4" titulo="Solución y propuesta de valor">
          <p>
            COMUNIA sigue un ciclo de cuatro pasos, cada uno con su módulo: <strong>Escuchar</strong> (Connect), <strong>Comprender</strong>{" "}
            (Intelligence), <strong>Descubrir</strong> (Territory) y <strong>Actuar</strong> (Impact). De una necesidad individual a inteligencia
            colectiva, siempre con una persona que decide.
          </p>
          <Fig n={3} />
          <p>
            La propuesta de valor es juntar en un solo lugar lo que hoy llega disperso o no llega, y hacerlo de forma que quien decide pueda ver
            la evidencia, la evolución y los límites de cada hallazgo. La IA prepara; una persona decide.
          </p>
        </Sec>

        <Sec id="metodo" n="5" titulo="Método y diseño del sistema">
          <h3>Canales</h3>
          <ol>
            <li><strong>Promotor comunitario</strong>, con un formato que <strong>funciona sin internet</strong>: guarda en el dispositivo, usa una cola local sin duplicados y envía al reconectar.</li>
            <li><strong>WhatsApp</strong>: hoy es una pantalla simulada. La API de WhatsApp Business de Meta tiene el webhook escrito, pendiente de activar.</li>
            <li><strong>Chat web</strong>, con letra grande, voz y lectura en voz alta.</li>
          </ol>
          <Fig n={4} />
          <h3>Flujo de atención</h3>
          <Fig n={5} />
          <h3>Arquitectura</h3>
          <p>
            Sitio de una sola página desplegado en Vercel; funciones <code>/api/cases</code>, <code>/api/status</code>, <code>/api/whatsapp</code> y{" "}
            <code>/api/sample</code>; lógica en el navegador (reglas, 300 reportes de ejemplo y cola sin conexión); IA generativa vía AI Gateway
            de Vercel. WhatsApp Business y Vercel Blob privado están pendientes de activar.
          </p>
          <Fig n={6} />
          <h3>IA responsable</h3>
          <p>
            Se usa el modelo de lenguaje Claude (Anthropic), a través del AI Gateway de Vercel, para estructurar el mensaje, pedir los datos que
            faltan y clasificar por significado. Hay reglas de respaldo si el modelo no responde. La IA <strong>se abstiene</strong> cuando no
            tiene fuente, <strong>no asigna urgencia automática</strong> y no promete apoyos. Cada hallazgo muestra evidencia, evolución y qué no
            se sabe.
          </p>
          <Fig n={7} />
        </Sec>

        <Sec id="prototipo" n="6" titulo="Prototipo: qué funciona, qué es simulación y qué falta">
          <p>Prototipo en línea: <a href={URL_PROTOTIPO} target="_blank" rel="noopener">{URL_PROTOTIPO}</a>.</p>
          <p><strong>Funciona hoy:</strong></p>
          <ul>
            <li>Chat web con IA que responde en tiempo real, con corrección y folio de ejemplo.</li>
            <li>Promotor sin conexión, con cola local sin duplicados.</li>
            <li>Panel, fichas, mapa y simulador con seguimiento trazable.</li>
            <li>Mar IA, modo voz de ejemplo, botón de auxilio y aviso de lengua indígena.</li>
          </ul>
          <p><strong>Es simulación o está pendiente:</strong></p>
          <ul>
            <li>WhatsApp: hoy es una pantalla simulada; la integración con la API de Meta está pendiente de activar.</li>
            <li>Conexión con sistemas del DIF: ninguna todavía.</li>
            <li>Datos: todos son de ejemplo.</li>
            <li>Modo voz: requiere internet y no entiende lenguas indígenas.</li>
            <li>Pruebas de usabilidad con promotoras y personal del DIF: por hacer.</li>
          </ul>
          <Fig n={10} />
          <h3>Territorio</h3>
          <p>
            El mapa de Huixquilucan muestra círculos tipo semáforo (verde, amarillo y rojo) según el número de reportes de cada localidad. Son 300
            reportes sintéticos en 15 localidades, creados para demostrar el método: <strong>no miden la prevalencia real</strong> del municipio.
          </p>
          <Fig n={8} />
          <h3>Recorrido guiado</h3>
          <Fig n={9} />
          <h3>Mar IA</h3>
          <p>
            Mar IA es el robot del sitio: responde dudas sobre el prototipo, explica sus límites y siempre deja la decisión a una persona.
          </p>
          <Fig n={14} />
        </Sec>

        <Sec id="evaluacion" n="7" titulo="Evaluación">
          <p>
            Para evaluar la clasificación de la IA se escribieron <strong>120 mensajes sintéticos</strong>, con ortografía imperfecta y datos
            incompletos, como los que podría escribir una persona real. Es una <strong>medición inicial con etiquetas propias</strong> del equipo, sobre
            mensajes sintéticos y no sobre datos reales.
          </p>
          <table className="cm-tabla">
            <thead><tr><th>Métrica</th><th>Qué mide</th><th>Valor</th></tr></thead>
            <tbody>
              <tr><td>Precisión</td><td>De lo que la IA clasificó en una categoría, qué parte era correcta</td><td>por confirmar</td></tr>
              <tr><td>Recall (exhaustividad)</td><td>De lo que pertenecía a una categoría, qué parte encontró la IA</td><td>por confirmar</td></tr>
              <tr><td>F1</td><td>Media armónica de precisión y recall</td><td>por confirmar</td></tr>
            </tbody>
          </table>
          <p>
            Los valores no se publican aquí hasta confirmarlos con el equipo. Para un piloto se proponen estos indicadores: solicitudes completadas
            por canal, tiempo para estructurar una solicitud, solicitudes con aclaraciones adicionales, calidad de clasificación y agrupación,
            tiempo entre recepción y primera revisión humana, y acciones con responsable y resultado documentado.
          </p>
        </Sec>

        <Sec id="mejoras" n="8" titulo="Mejoras previas a la final">
          <ul>
            <li><strong>Modo voz de ejemplo.</strong> Requiere internet y no entiende lenguas indígenas.</li>
            <li><strong>Botón de auxilio</strong> que siempre ofrece llamar al 911.</li>
            <li><strong>«Hablo una lengua indígena».</strong> No traduce: marca la ficha como «requiere intérprete o promotora» para revisión humana.</li>
            <li><strong>Mar IA</strong>, el robot del sitio que explica el prototipo y sus límites.</li>
            <li><strong>Mapa de Huixquilucan</strong> con círculos tipo semáforo según el número de reportes.</li>
          </ul>
        </Sec>

        <Sec id="costos" n="9" titulo="Costos de un piloto">
          <p>
            Aproximado, sin IVA, con precios públicos de lista consultados el 9 de diciembre de 2026 y sujetos a cambio. La infraestructura base
            cuesta cerca de <strong>US$100 al mes</strong> (unos US$1,200 al año): plataforma Vercel Pro, US$20 al mes, y WhatsApp, unos US$80 al
            mes por cerca de 10,000 mensajes de pago (cálculo base redondeado). La IA se paga por uso y se medirá en el piloto; la capacitación y
            la revisión jurídica se definen con el DIF.
          </p>
          <p>
            Ese costo es solo de infraestructura tecnológica para habilitar la IA: <strong>no incluye los dispositivos</strong> de los promotores
            (por ejemplo, tabletas).
          </p>
          <Fig n={11} />
        </Sec>

        <Sec id="etica" n="10" titulo="Ética, privacidad y marco legal">
          <ul>
            <li><strong>Datos mínimos:</strong> nombre y un apellido; nunca CURP, tarjetas ni contraseñas.</li>
            <li><strong>Sin promesas:</strong> ni traslados, ni citas, ni tiempos garantizados.</li>
            <li><strong>Transparencia:</strong> cada dato de ejemplo se marca como tal, y las imágenes de personas del sitio son ilustraciones generadas con IA.</li>
            <li>
              <strong>Marco aplicable:</strong> Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados (2017) y la ley
              estatal; Convención sobre los Derechos de las Personas con Discapacidad y Ley General para la Inclusión de las Personas con
              Discapacidad. Referencia de accesibilidad citada: WCAG 2.2 del W3C; aquí no se verifica su cumplimiento.
            </li>
          </ul>
          <p>
            Es orientación general del equipo, <strong>no asesoría legal</strong>: el aviso de privacidad y el consentimiento los define y valida el
            área jurídica del DIF.
          </p>
        </Sec>

        <Sec id="limites" n="11" titulo="Limitaciones y trabajo futuro">
          <ul>
            <li>Todos los datos son sintéticos: el prototipo no mide necesidades reales ni demuestra impacto.</li>
            <li>No hay conexión oficial con el DIF, y no se afirma que haya promotoras del DIF capacitadas ni sistemas conectados.</li>
            <li>La clasificación se evaluó solo con 120 mensajes sintéticos y etiquetas propias.</li>
            <li>El modo voz requiere internet y no entiende lenguas indígenas; la IA no traduce.</li>
            <li>Las cifras del INEGI están pendientes de verificar contra la fuente original.</li>
          </ul>
          <p><strong>Ruta de validación</strong> (trabajo futuro, no logrado aún):</p>
          <ol>
            <li>Pruebas de usabilidad con 3 a 5 promotoras o personal.</li>
            <li>Validar con intérpretes y hablantes el mensaje para lenguas indígenas.</li>
            <li>Probar el modo sin conexión en campo.</li>
            <li>Piloto en una localidad con aviso de privacidad y consentimiento.</li>
            <li>Datos reales anonimizados para calibrar y medir la IA.</li>
          </ol>
          <Fig n={12} />
        </Sec>

        <Sec id="resultado" n="12" titulo="Resultado del concurso">
          <p>
            <strong>Primer lugar de 21 equipos</strong> (Equipo 3) en HackatónIA × DIF Huixquilucan, organizado por UTEL del 7 al 12 de diciembre de
            2026. El equipo fue de 10 personas. Premio: <strong>$50,000 MXN en efectivo</strong> para el equipo, repartido de forma equitativa entre
            los participantes activos, y beca del 100 % para licenciatura o posgrado en UTEL.
          </p>
          <p>
            Cronología: 5 de diciembre, primer brief y plan; 10 de diciembre, entrega de idea y primer entregable; 11 de diciembre, evaluación
            previa a la final; 12 de diciembre, semifinal y gran final con pitch de 5 minutos y demo en vivo.
          </p>
          <Fig n={13} />
          <Fig n={15} w={1280} h={744} />
          <h3 id="video">En video: respuestas sobre el prototipo</h3>
          <video className="cm-video" controls preload="metadata" playsInline poster="/proyectos/comunia/comunia-respuestas-poster.jpg">
            <source src="/proyectos/comunia/comunia-respuestas.mp4" type="video/mp4" />
            Tu navegador no reproduce video. <a href="/proyectos/comunia/comunia-respuestas.mp4">Descargar el video</a>.
          </video>
          <p style={{ fontSize: ".88rem", opacity: 0.85 }}>
            Extracto de mi participación respondiendo preguntas sobre el prototipo durante el hackatón (1 min 2 s). Se recortó la grabación para
            mostrar solo la pantalla del prototipo y se dejaron únicamente mis respuestas.
          </p>
          <details>
            <summary>Transcripción (generada automáticamente y revisada de forma básica)</summary>
            <p>
              «Cuando nosotros gestionamos este prototipo, estuvimos investigando si podíamos utilizar información real. Por protección de datos
              personales, pues no nos fue posible. Por eso generamos data sintética. Al final, lo que nosotros queremos es que todas y cada una de
              las necesidades que haya en Huixquilucan sean escuchadas. Luego, a partir de esa escucha, viene la inteligencia artificial a hacer
              una definición y un análisis de esa información. Es importantísimo entender que seguramente la inteligencia artificial, en algunos
              casos, no sea tan efectiva, y entonces tendríamos que contemplar sí o sí una figura que esté revisando que la información generada
              sea la correcta. En proyectos de información como este siempre hay una revisión, no nada más durante la gestión o el desarrollo,
              sino posterior.»
            </p>
            <p>
              «No lo está [el costo de los equipos]. Lo que planteamos aquí es únicamente para el tema de infraestructura tecnológica para la
              habilitación de la inteligencia artificial.»
            </p>
          </details>
        </Sec>

        <Sec id="equipo" n="13" titulo="Equipo">
          <p>
            Equipo 3, de 10 personas. Integrante del equipo y autor de este sitio: <strong>Jesús Mario González Siller</strong>. Los nombres del resto del
            equipo: <em>por confirmar</em> (solo se publicarán con el consentimiento de cada persona).
          </p>
        </Sec>

        <Sec id="referencias" n="14" titulo="Referencias">
          <ol>
            <li>INEGI (2020). <em>Censo de Población y Vivienda 2020: Huixquilucan, Estado de México.</em> inegi.org.mx</li>
            <li>CONAPO. <em>Índice de marginación por localidad.</em></li>
            <li>Sistema Municipal DIF Huixquilucan. <em>Portal de trámites y servicios</em> (catálogo del prototipo).</li>
            <li>ONU (2006). <em>Convención sobre los Derechos de las Personas con Discapacidad</em>, arts. 9 y 19.</li>
            <li>
              <em>Ley General para la Inclusión de las Personas con Discapacidad</em> (2011) y <em>Ley General de Protección de Datos Personales
              en Posesión de Sujetos Obligados</em> (2017).
            </li>
            <li>W3C (2023). <em>Web Content Accessibility Guidelines (WCAG) 2.2.</em></li>
            <li>Meta, WhatsApp Business Platform: tarifas vigentes desde el 1 de octubre de 2026. Vercel: planes y AI Gateway. Anthropic: Claude.</li>
          </ol>
        </Sec>

        <Sec id="galeria" n="15" titulo="Galería: así se ve">
          <p style={{ fontSize: ".9rem", opacity: 0.85 }}>
            Capturas del prototipo. Todos los casos y cifras son de ejemplo. Las imágenes de personas son ilustraciones generadas con IA
            (imagen ilustrativa generada con IA).
          </p>
          <div className="cm-galeria">
            {CAPTURAS.map(([f, pie, alt], i) => (
              <figure key={f} className="cm-cap">
                <a href={C(f)} target="_blank" rel="noopener"><img src={C(f)} alt={alt} loading="lazy" /></a>
                <figcaption><strong>Captura {i + 1}.</strong> {pie}</figcaption>
              </figure>
            ))}
          </div>
          <h3>Versión móvil</h3>
          <div className="cm-movil">
            {MOVIL.map(([f, t]) => (
              <figure key={f} className="cm-cap">
                <a href={C(f)} target="_blank" rel="noopener"><img src={C(f)} alt={`Captura móvil: ${t}`} loading="lazy" /></a>
                <figcaption>{t} (móvil)</figcaption>
              </figure>
            ))}
          </div>
        </Sec>

        <div className="cm-cta">
          <a className="btn" href={URL_PROTOTIPO} target="_blank" rel="noopener">Probar el prototipo →</a>
          <Link className="btn ghost" href="/proyectos">← Todos los proyectos</Link>
        </div>
      </div>
    </section>
  );
}
