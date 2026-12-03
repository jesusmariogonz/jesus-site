import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { absUrl } from "@/lib/site";

const REPO_URL = "https://github.com/jesusmariogonz/jesus-site/tree/main/driver-monitor";
const VIDEO_URL = "/proyectos/driver-monitoring";

export const metadata = {
  title: "RoadSense AI — expediente de proyecto independiente",
  description:
    "Expediente de RoadSense AI, un proyecto independiente y reproducible: detección de somnolencia al volante en tiempo real, directamente en el dispositivo. Un prototipo local que usa la webcam de una laptop para estimar fatiga y distracción de un conductor, con análisis temporal, un puntaje de riesgo explicable, pruebas automáticas y mediciones reales con una persona y una cámara.",
  alternates: { canonical: "/proyectos/driver-monitoring" },
  openGraph: {
    type: "article",
    url: absUrl("/proyectos/driver-monitoring"),
    title: "RoadSense AI — expediente de proyecto independiente",
  },
};

/* El video se publica soltando los archivos en public/proyectos/driver-monitoring/
   (demo.webm y/o demo.mp4, y opcionalmente poster.jpg). Si no existen, la sección
   muestra un aviso en vez de un reproductor roto. Se revisa en el build. */
function archivosDeVideo() {
  const dir = path.join(process.cwd(), "public", "proyectos", "driver-monitoring");
  const hay = (f) => fs.existsSync(path.join(dir, f));
  return { webm: hay("demo.webm"), mp4: hay("demo.mp4"), poster: hay("poster.jpg") };
}

export default function DriverMonitoring() {
  const video = archivosDeVideo();
  const hayVideo = video.webm || video.mp4;

  return (
    <section className="section pc-page">
      <div className="container prose-container">
        <Link href="/proyectos" className="lib-back">
          ← Proyectos
        </Link>

        <span className="lib-hero-eyebrow" style={{ marginTop: 20 }}>
          Proyecto independiente · reproducible
        </span>
        <h1 style={{ margin: "14px 0 10px" }}>RoadSense AI</h1>
        <p className="pmap-intro" style={{ marginBottom: 8 }}>
          Detección de somnolencia al volante en tiempo real, directamente en el dispositivo.
        </p>
        <p style={{ color: "var(--ink-soft)", maxWidth: "70ch", lineHeight: 1.6 }}>
          RoadSense AI es un prototipo que corre completo en una laptop: usa la webcam para estimar,
          en vivo, señales de fatiga y distracción de un conductor, y las resume en un puntaje de
          riesgo de 0 a 100 que se puede explicar señal por señal. El objetivo no era construir un producto ni un sistema de seguridad vehicular, sino mostrar
          de punta a punta cómo se diseña un sistema de monitoreo: visión por computadora, análisis
          temporal, un motor de riesgo explicable, alertas, almacenamiento local y pruebas. Todo el
          video se procesa en la propia máquina y no se envía a ningún servidor.
        </p>

        <div className="pc-advertencia">
          <strong>Es un prototipo de demostración.</strong> No es un sistema certificado de seguridad
          automotriz y no debe usarse como único mecanismo para prevenir accidentes. Los umbrales son
          experimentales y todas las mediciones de esta página provienen de <strong>una sola persona
          con una sola cámara</strong>: sirven para orientar el diseño, no son cifras de precisión.
        </div>

        {/* En una mirada */}
        <div className="article-highlights article-highlights--top" style={{ marginTop: 32 }}>
          <span className="article-highlights-titulo">En una mirada</span>
          <div className="highlights-grid">
            <div className="highlight-item">
              <span className="highlight-valor">0,30 → 0,04</span>
              <span className="highlight-etiqueta">EAR (apertura del ojo) con los ojos abiertos frente a cerrados</span>
              <span className="highlight-meta">1 persona, 1 cámara · sonda de consola</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-valor">0,01 → 0,82</span>
              <span className="highlight-etiqueta">MAR (apertura de la boca) en reposo frente a un bostezo</span>
              <span className="highlight-meta">1 persona, 1 cámara · sonda de consola</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-valor">26%</span>
              <span className="highlight-etiqueta">de los cuadros sin rostro detectado con la cabeza hacia abajo</span>
              <span className="highlight-meta">el hallazgo que cambió el diseño, ver sección 05</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-valor">0–100</span>
              <span className="highlight-etiqueta">Puntaje de riesgo, con el desglose de qué señal aportó cuántos puntos</span>
              <span className="highlight-meta">pesos configurables, no entrenados</span>
            </div>
          </div>
        </div>

        {/* Índice del expediente */}
        <div className="prose">
          <h2>Índice del expediente</h2>
          <ol className="pc-indice">
            <li><a href="#video">Demostración en video</a></li>
            <li><a href="#tesis">Tesis de negocio</a></li>
            <li><a href="#datos">Datos y contrato de información</a></li>
            <li><a href="#diseno">Diseño metodológico</a></li>
            <li><a href="#implementacion">Implementación reproducible</a></li>
            <li><a href="#resultados">Resultados: lo que se midió</a></li>
            <li><a href="#arquitectura">Arquitectura de solución</a></li>
            <li><a href="#gobierno">Privacidad y operación</a></li>
            <li><a href="#evaluacion">Límites y siguientes pasos</a></li>
          </ol>

          <h2 id="video">Demostración en video</h2>
        </div>

        {hayVideo ? (
          <>
            <div className="dm-video">
              <video
                controls
                preload="metadata"
                playsInline
                poster={video.poster ? `${VIDEO_URL}/poster.jpg` : undefined}
                aria-label="Grabación de pantalla del dashboard de RoadSense AI funcionando con la webcam"
              >
                {video.webm && <source src={`${VIDEO_URL}/demo.webm`} type="video/webm" />}
                {video.mp4 && <source src={`${VIDEO_URL}/demo.mp4`} type="video/mp4" />}
                Tu navegador no puede reproducir este video.
              </video>
            </div>
            <p className="dm-video-nota">
              Grabación de pantalla del dashboard corriendo en mi laptop con su webcam, de unos 80 s. Se recortó el arranque inicial (la terminal) y el video no tiene audio. En la grabación el dashboard todavía muestra el nombre anterior del proyecto, «AI Driver Monitoring».
            </p>
          </>
        ) : (
          <p className="dm-video-pendiente">
            La grabación de pantalla de la demostración se publicará aquí.
          </p>
        )}

        <div className="prose">
          <h2 id="tesis">01 · Tesis de negocio</h2>
          <p>
            Los sistemas de monitoreo de conductor suelen presentarse como una caja negra que
            "detecta somnolencia". La pregunta de este proyecto es otra: <strong>¿se puede construir,
            con herramientas ligeras y sin enviar video a ninguna parte, un monitor cuyo puntaje de
            riesgo se pueda explicar y cuyas decisiones dependan del tiempo y no de un solo
            cuadro?</strong>
          </p>
          <p>
            <strong>Cómo se mide el éxito:</strong> que el sistema funcione en una laptop común, que
            un parpadeo no se confunda con un microsueño, que el riesgo suba y baje de forma gradual
            (no de 10 a 90 por un solo cuadro), que cada puntaje venga con su desglose, y que todo lo
            que se afirme esté respaldado por pruebas automáticas o por mediciones declaradas como
            tales.
          </p>

          <h2 id="datos">02 · Datos y contrato de información</h2>
          <p>
            La entrada es el video de la webcam, procesado cuadro por cuadro y nunca almacenado. De
            cada cuadro se extraen solo números (geometría del rostro), y de esos números se derivan
            eventos. Lo único que se guarda, en una base SQLite local, son los eventos:
          </p>
          <table>
            <thead>
              <tr>
                <th>Campo</th>
                <th>Descripción</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><code>timestamp</code>, <code>event_type</code></td><td>Cuándo y de qué tipo: cierre ocular prolongado, bostezo, distracción de cabeza, celular sospechado o detectado, riesgo crítico.</td></tr>
              <tr><td><code>risk_score</code>, <code>duration</code></td><td>Puntaje de riesgo en ese momento y duración del evento en segundos.</td></tr>
              <tr><td><code>ear</code>, <code>perclos</code>, <code>mar</code></td><td>Apertura del ojo, fracción de tiempo con ojos cerrados y apertura de la boca.</td></tr>
              <tr><td><code>head_yaw</code>, <code>head_pitch</code>, <code>head_roll</code></td><td>Orientación de la cabeza en grados.</td></tr>
              <tr><td><code>snapshot_path</code></td><td>Vacío por defecto: la captura de imagen en un evento crítico existe como opción y está desactivada.</td></tr>
            </tbody>
          </table>
          <p>
            No hay reconocimiento de identidad: el sistema solo mide geometría. La cámara se enciende
            únicamente cuando el usuario pulsa el botón de inicio.
          </p>

          <h2 id="diseno">03 · Diseño metodológico</h2>
          <h3>Las señales</h3>
          <ul>
            <li><strong>EAR (Eye Aspect Ratio):</strong> relación entre la altura y el ancho del ojo a partir de seis puntos. Cae hacia cero al cerrar. No se usa "EAR bajo = dormido": el cierre se clasifica por <em>duración</em> — menos de 0,5 s es un parpadeo; de 0,5 a 1 s, aviso; de 1 a 2 s, cierre prolongado; desde 2 s, crítico.</li>
            <li><strong>PERCLOS:</strong> fracción del tiempo con los ojos cerrados dentro de una ventana de 60 s, ponderada por tiempo. Los huecos sin rostro no cuentan ni como abierto ni como cerrado. Estados: normal, elevado (desde 15%) y crítico (desde 30%).</li>
            <li><strong>MAR (Mouth Aspect Ratio):</strong> apertura de la boca respecto de su ancho. Un bostezo exige una apertura sostenida de al menos 1,5 s: un cuadro aislado, o hablar, no cuentan.</li>
            <li><strong>Orientación de la cabeza:</strong> yaw, pitch y roll desde la matriz de transformación del modelo de rostro, medidos respecto de la postura neutra del usuario. Distracción: más de 25° de yaw o 20° de pitch durante al menos 2 s.</li>
            <li><strong>Uso del celular, con dos señales:</strong> una de postura (cabeza inclinada al menos 12° hacia abajo con los ojos abiertos, sostenida 2 s) y un detector de objetos que busca un celular en cuadro. La primera es una sospecha y la segunda una detección; pesan distinto.</li>
          </ul>

          <h3>El puntaje de riesgo</h3>
          <p>
            No hay aprendizaje automático: cada señal aporta puntos fijos y configurables, se suman
            (con tope de 100) y el resultado se suaviza en el tiempo — sube en cerca de 1 s y baja en
            cerca de 3 s — para que un solo cuadro no mueva el puntaje. Cada resultado trae la lista
            de qué señales sumaron.
          </p>
          <table>
            <thead>
              <tr>
                <th>Señal</th>
                <th>Puntos</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Cierre ocular: aviso / prolongado / crítico (reemplaza, no suma)</td><td>10 / 35 / 50</td></tr>
              <tr><td>PERCLOS elevado / crítico</td><td>15 / 25</td></tr>
              <tr><td>Bostezo</td><td>10</td></tr>
              <tr><td>Yaw fuera de umbral / pitch fuera de umbral</td><td>20 / 10</td></tr>
              <tr><td>Distracción prolongada (2 s) + larga (5 s)</td><td>20 + 25</td></tr>
              <tr><td>Celular sospechado / detectado</td><td>15 / 35</td></tr>
            </tbody>
          </table>
          <p>
            Los estados son NORMAL (0–29), WARNING (30–59), HIGH (60–79) y CRITICAL (80–100). En
            CRITICAL suena una alarma, con un tiempo de espera para que no se repita en cada cuadro.
            <strong> Estos pesos son decisiones de diseño, no valores calibrados con datos.</strong>
          </p>

          <h2 id="implementacion">04 · Implementación reproducible</h2>
          <p>
            Python con MediaPipe (modelo de rostro y detector de objetos), OpenCV, NumPy, Streamlit,
            Plotly y SQLite. El núcleo —métricas, análisis temporal, motor de riesgo, alarma y
            almacenamiento— son funciones y clases puras que reciben números y un tiempo, de modo que
            se prueban sin cámara. Solo la captura de video y la carga del modelo tocan el hardware.
          </p>
          <pre><code>{`python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/download_model.py   # baja los modelos y verifica su hash
python -m pytest                   # pruebas automáticas
streamlit run app.py               # dashboard con la cámara
python -m demo.simulation          # motor de riesgo sin cámara, con señales sintéticas`}</code></pre>
          <p>
            Las pruebas automáticas cubren EAR, MAR, PERCLOS, el puntaje, los estados, los umbrales
            temporales, el tiempo de espera de la alarma, el esquema de la base, la calibración y la
            lógica del dashboard. Las pruebas de visión usan <strong>landmarks sintéticos construidos
            a mano</strong>: prueban la matemática y la lógica temporal, no validan el sistema con
            personas. Hay además un modo de demostración sin cámara con cinco escenarios sintéticos
            (normal, distracción, somnolencia, crítico y celular).
          </p>

          <h2 id="resultados">05 · Resultados: lo que se midió</h2>
          <p>
            Se escribió una sonda de consola que guía al usuario por fases (frente, ojos cerrados,
            bostezo, giros, cabeza arriba y abajo) e imprime las métricas reales. <strong>Una persona,
            una webcam de laptop, 4 s por fase.</strong> Son medianas; entre paréntesis, el
            rango. En el pitch, positivo es hacia arriba (signo ya normalizado).
          </p>
          <table>
            <thead>
              <tr>
                <th>Fase</th>
                <th>EAR</th>
                <th>MAR</th>
                <th>Yaw</th>
                <th>Pitch</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Frente</td><td>0,30</td><td>0,01</td><td>+2,9°</td><td>≈ +1°</td></tr>
              <tr><td>Ojos cerrados</td><td>0,04 (0,02–0,05)</td><td>0,01</td><td>+4,3°</td><td>≈ +3°</td></tr>
              <tr><td>Bostezo</td><td>0,16 (los ojos se entrecierran)</td><td>0,82 (0,01–0,88)</td><td>−0,7°</td><td>≈ +13°</td></tr>
              <tr><td>Giro a la derecha</td><td>0,41 (sube por perspectiva)</td><td>0,02</td><td>+43°</td><td>≈ −5°</td></tr>
              <tr><td>Giro a la izquierda</td><td>0,52 (sube por perspectiva)</td><td>0,02</td><td>−36°</td><td>≈ +1°</td></tr>
              <tr><td>Cabeza arriba</td><td>0,29</td><td>0,01</td><td>+3,2°</td><td>+31°</td></tr>
              <tr><td>Cabeza abajo</td><td>0,11</td><td>0,01</td><td>+2,7°</td><td>−29°</td></tr>
            </tbody>
          </table>

          <h3>Qué cambió en el diseño por estas mediciones</h3>
          <ul>
            <li><strong>El signo del pitch estaba invertido</strong> respecto de lo esperado (la matriz cruda da positivo hacia abajo). Se normalizó para que positivo sea hacia arriba. La detección usa valor absoluto, así que solo cambiaba lo que se ve en pantalla.</li>
            <li><strong>Con la cabeza abajo el modelo perdió el rostro en el 26% de los cuadros</strong> (31 de 120). Con la lógica inicial, un cabeceo profundo —justo la señal más importante de somnolencia— hacía bajar el riesgo. Ahora, si el rostro se pierde cuando la cabeza ya estaba desviada, se mantiene esa postura durante 2 s.</li>
            <li><strong>Con la cabeza muy girada el EAR sube</strong> (0,41–0,52): detectar ojos cerrados es menos fiable en esa postura. No genera falsos cierres, pero puede ocultar uno.</li>
            <li><strong>Un bostezo hace caer el EAR</strong> por debajo del umbral de cierre, así que un bostezo largo puede sumar también como cierre ocular. No se resolvió: queda como observación.</li>
          </ul>

          <h3>Uso del celular: una segunda sonda, con una corrección en el camino</h3>
          <p>
            La primera sonda del detector de objetos dio "celular" en el 94% de las corridas de una
            fase en la que se pretendía no tener celular. La causa no se pudo confirmar (puede que
            hubiera uno a la vista), así que el detector se dejó <strong>desactivado por defecto</strong>.
            Con la escena despejada, una segunda sonda dio estos resultados (misma persona, misma
            cámara, 6 s por fase):
          </p>
          <table>
            <thead>
              <tr>
                <th>Fase</th>
                <th>Pitch (mediana)</th>
                <th>Detector, corridas con celular</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Mirando el celular abajo (fuera de cuadro)</td><td>−21°</td><td>0%</td></tr>
              <tr><td>Celular en la mano, en cuadro</td><td>−5°</td><td>96%</td></tr>
              <tr><td>Celular junto a la cara</td><td>−5°</td><td>11%</td></tr>
              <tr><td>Celular quieto sobre la mesa</td><td>+1°</td><td>0%</td></tr>
              <tr><td>Sin celular a la vista, mirando abajo</td><td>−3°</td><td>0%</td></tr>
            </tbody>
          </table>
          <p>
            Dos lecturas, ambas con una sola persona. Primero, <strong>la señal que separa "leer el
            celular" de las demás es la inclinación de la cabeza</strong>; la mirada hacia abajo no
            discriminó (fue mayor mirando el teclado que leyendo). Segundo, el detector de objetos
            acierta cuando el celular está en la mano y bien visible, y falla cuando lo tapan la mano
            o la cabeza. Un celular quieto que sí estuviera a la vista dispararía la alerta de forma
            permanente; no hay filtro para eso todavía.
          </p>
          <p>
            Además, el detector corría dentro del bucle principal y bajaba los cuadros por segundo de
            unos 30 a unos 13 en la laptop de prueba, por lo que se movió a un hilo aparte. En una
            prueba de laboratorio en otro equipo, esa misma prueba dio 115 cuadros por segundo sin
            detector, 46 con el detector dentro del bucle y 105 con el hilo aparte; <strong>en la
            laptop del autor, durante la grabación de la demostración, el panel marcó 5</strong> cuadros
            por segundo, con el detector de celular activo y la grabación de pantalla a 1080p corriendo
            al mismo tiempo; no se separó cuánto se debe a cada cosa. Con 5 cuadros por segundo la
            lógica por duración sigue funcionando (mide segundos, no cuadros), pero un parpadeo de
            150 ms puede pasar entre dos cuadros sin verse.
          </p>

          <h3 id="dashboard">El dashboard en uso</h3>
          <p>
            Dos capturas de la misma demostración. La sesión se hizo <strong>sin calibrar</strong>
            (el panel lo indica: "sin calibrar, valores por defecto").
          </p>
        </div>

        <figure className="dm-figura">
          <img
            src={`${VIDEO_URL}/dashboard-celular.jpg`}
            alt="Captura del dashboard con el rostro del autor, el celular junto a la oreja marcado con un recuadro rojo, el aviso PHONE USE DETECTED, riesgo 51 de 100 en WARNING y la tabla de métricas"
            width="1600"
            height="852"
            loading="lazy"
          />
          <figcaption>
            Celular junto a la oreja: el detector lo marca con el recuadro rojo, el panel muestra
            "PHONE USE DETECTED" y el riesgo está en 51 (WARNING). Las pastillas de eventos activos
            indican también PERCLOS crítico.
          </figcaption>
        </figure>

        <figure className="dm-figura">
          <img
            src={`${VIDEO_URL}/dashboard-historial.jpg`}
            alt="Captura del Risk Timeline, con una curva de riesgo que sube hasta la banda crítica y baja, y la tabla de historial de eventos guardados en SQLite"
            width="1600"
            height="824"
            loading="lazy"
          />
          <figcaption>
            Timeline de riesgo de la sesión (la curva llegó a la banda crítica y volvió a bajar de
            forma gradual) e historial de eventos guardados en SQLite: cierres oculares
            prolongados, celular detectado y un evento de riesgo crítico, cada uno con sus métricas
            y su duración.
          </figcaption>
        </figure>

        <div className="prose">
          <h2 id="arquitectura">06 · Arquitectura de solución</h2>
          <pre><code>{`Cámara (OpenCV)
  → Modelo de rostro (MediaPipe)        landmarks + matriz de pose
  → Métricas por cuadro                  EAR · MAR · yaw/pitch/roll · mirada
  → Análisis temporal                    duración mínima · PERCLOS · retención sin rostro
  → Motor de riesgo                      suma ponderada · suavizado · estado
  → Alertas                              banner visual · alarma con tiempo de espera
  → Analítica local                      SQLite: solo eventos y números

  (hilo aparte)  Detector de objetos → ¿celular en cuadro?`}</code></pre>
          <p>
            La separación es deliberada: la visión, el motor de riesgo, las alertas, el
            almacenamiento y la interfaz son capas independientes. La lógica de sesión del dashboard
            (calibración, alarma, historial, registro de eventos) no depende de Streamlit, de modo que
            se prueba con métricas sintéticas. El diseño deja preparado el camino para una fase
            posterior con procesamiento en el borde, una API de eventos y analítica de flota, que
            <strong> no está implementada ni diseñada en detalle</strong>.
          </p>

          <h2 id="gobierno">07 · Privacidad y operación</h2>
          <ul>
            <li><strong>Procesamiento local:</strong> el video no sale de la máquina. El único acceso a red del proyecto es la descarga de los modelos, que se verifican por tamaño y hash.</li>
            <li><strong>Sin identidad:</strong> solo se mide geometría; no hay reconocimiento facial.</li>
            <li><strong>Sin video guardado:</strong> la base solo guarda eventos y números. La captura en un evento crítico es opcional y viene desactivada.</li>
            <li><strong>Control del usuario:</strong> la cámara solo se enciende al pulsar el botón; las estadísticas de uso de la propia herramienta de interfaz están desactivadas.</li>
            <li><strong>Calibración:</strong> cinco segundos mirando a la cámara fijan la apertura normal del ojo y la postura neutra del usuario, para reducir falsos positivos; se rechaza si hay pocos cuadros con rostro o si la apertura sale demasiado baja.</li>
          </ul>

          <h2 id="evaluacion">08 · Límites y siguientes pasos</h2>
          <p>
            Todo lo medido proviene de una persona y una cámara, así que no hay una cifra de precisión
            y el comportamiento con otras personas, con lentes, con poca luz o con otros ángulos de
            cámara es desconocido. Los umbrales y pesos son experimentales. Sin rostro en cuadro, el
            sistema no declara riesgo: un conductor fuera de cuadro no se considera dormido (salvo la
            retención de 2 s con la cabeza desviada). El detector de celular puede fallar con ángulos y
            oclusiones, y la sospecha por postura se activa igual al mirar el tablero o un mapa.
            En la grabación de la demostración el panel marcó 5 cuadros por segundo (con el detector de celular activo y la grabación de pantalla en marcha). Solo se ha verificado en Linux; macOS y Windows no se han probado.
          </p>
          <p>
            Siguientes pasos razonables, no implementados: medir con más personas y condiciones y
            ajustar umbrales con esos datos, un filtro para celulares estáticos a la vista, calibración
            que persista entre sesiones, y evaluar la lógica de bostezo frente a cierre ocular.
          </p>

          <h2>Código fuente completo</h2>
          <p>
            El código, las pruebas, las notas de MediaPipe con todas las mediciones y la guía para
            grabar la demostración están en el repositorio del sitio:
          </p>
          <p>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="btn">
              Ver código en GitHub →
            </a>
          </p>
        </div>

        <div className="lib-cta-final">
          <p>¿Quieres ver los demás proyectos independientes?</p>
          <div className="lib-cta-botones">
            <Link href="/proyectos" className="btn ghost">
              ← Volver a Proyectos
            </Link>
            <Link href="/proyectos/tesis-rag" className="btn ghost">
              Ver el proyecto Tesis RAG →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
