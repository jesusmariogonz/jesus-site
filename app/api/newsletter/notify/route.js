import { NextResponse } from "next/server";
import { getPosts, getPostsListado, formatFecha, CATEGORIAS } from "@/lib/posts";
import { calcularMinutos } from "@/lib/lectura";
import { absUrl } from "@/lib/site";
import { sendNewPostBroadcast, sendKindleCopy } from "@/lib/resend";
import { markdownToHtml } from "@/lib/mdToHtml";
import { postToFacebookPage } from "@/lib/facebook";
import { postToInstagram } from "@/lib/instagram";
import { postToLinkedIn } from "@/lib/linkedin";
import { ensureNotifySchema, reclamarAviso } from "@/lib/db";

/* ============================================================
   Aviso de nota nueva por correo
   ------------------------------------------------------------
   Cómo usarlo, cada que publiques una nota nueva:

   Visita en el navegador (o guárdalo como marcador/favorito):
   https://TU-SITIO/api/newsletter/notify?secret=TU_CLAVE

   Toma automáticamente la nota más reciente y le manda el aviso
   a todo el segmento de newsletter en Resend. TU_CLAVE es el
   valor que pongas en la variable de entorno
   NEWSLETTER_NOTIFY_SECRET (en Vercel).

   Parámetros opcionales, para recuperar un envío que falló o que
   salió mal (ej. una carrera de despliegues hizo que se tomara la
   nota equivocada) sin repetir TODO el aviso:
   - canal=facebook,linkedin  → solo dispara esos canales (valores:
     newsletter, kindle, facebook, linkedin; separados por coma).
   - slug=mi-nota             → usa esa nota en vez de "la más
     reciente" (por si el deploy que sirvió la corrida automática
     estaba momentáneamente desactualizado).
   - force=true               → reenvía aunque ya se haya avisado
     antes ese (slug, canal). Sin esto, cada (slug, canal) se envía
     una sola vez para siempre — así una corrida repetida del
     GitHub Action, un rerun manual o una llamada duplicada nunca
     vuelve a publicar lo mismo.
   ============================================================ */

const CANALES_VALIDOS = ["newsletter", "kindle", "facebook", "linkedin", "instagram"];

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret");
  const expected = process.env.NEWSLETTER_NOTIFY_SECRET;

  if (!expected) {
    return NextResponse.json(
      { error: "Falta configurar NEWSLETTER_NOTIFY_SECRET en Vercel." },
      { status: 500 }
    );
  }
  if (secret !== expected) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const canalParam = searchParams.get("canal");
  const canales = canalParam
    ? canalParam.split(",").map((c) => c.trim().toLowerCase()).filter((c) => CANALES_VALIDOS.includes(c))
    : CANALES_VALIDOS;

  const slugParam = searchParams.get("slug");
  const listado = getPostsListado();
  // Excluye notas de Pulso de Mercado y ocultas: no queremos mandar un
  // correo (ni Facebook/LinkedIn/Instagram) cada vez que se publica un
  // briefing diario de mercados. Excepción: si viene un slug explícito,
  // también se busca entre las notas ocultas (pero nunca entre las de Pulso
  // de Mercado salvo el caso de abajo) — permite mandar un envío privado
  // (ej. solo a Kindle) de una nota que a propósito no se quiere publicar ni
  // anunciar en el sitio.
  // Segunda excepción, más angosta: si el slug es explícito Y el único canal
  // pedido es "kindle", sí se permite encontrar una nota de Pulso de Mercado
  // — es el envío diario del resumen de Pulso de Mercado al Kindle del
  // usuario (nunca se dispara solo, siempre con slug+canal=kindle explícitos
  // desde el GitHub Action), que es independiente del aviso general.
  const permitePulsoPorKindle = canales.length === 1 && canales[0] === "kindle";
  const ultima = slugParam
    ? listado.find((p) => p.slug === slugParam) ||
      getPosts().find((p) => p.slug === slugParam && (!p.pulsoTipo || permitePulsoPorKindle))
    : listado[0];
  if (!ultima) {
    // Si vino un slug explícito (ej. desde el GitHub Action) y no aparece
    // en el listado, lo más probable es que sea una nota de Pulso de
    // Mercado/oculta (nunca se avisan) o que el deploy todavía no la tenga
    // — en ambos casos, no es un error: simplemente no hay nada que avisar.
    return NextResponse.json({
      ok: true,
      enviado: null,
      motivo: slugParam
        ? `"${slugParam}" no está en el listado avisable (Pulso de Mercado/oculta) o el deploy aún no la tiene.`
        : "No hay notas publicadas.",
    });
  }

  const url = absUrl(`/blog/${ultima.slug}`);
  const imagen = ultima.imagen ? absUrl(ultima.imagen) : null;
  // La tarjeta social estilo "portada de diario" (scripts/social_card.py)
  // queda reservada para el resumen semanal (one pager con las notas más
  // leídas según Vercel Analytics). En redes, cada nota individual usa su
  // portada normal (foto + título superpuesto) — más simple, se ve como
  // una foto real en el feed en vez de un recorte de periódico.
  const imagenSocial = imagen;
  const force = searchParams.get("force") === "true";

  // Anti-duplicado: cada (slug, canal) se reclama una sola vez en la base
  // de datos antes de enviarlo. Si ya se había reclamado (un rerun del
  // Action, una llamada manual repetida, una carrera de despliegues que
  // dispara el aviso dos veces), se omite en vez de volver a publicar.
  let dbDisponible = true;
  try {
    await ensureNotifySchema();
  } catch (err) {
    // Si la base no está disponible, no bloqueamos el aviso —mejor
    // arriesgar un duplicado ocasional que no avisar nada— pero lo
    // reportamos para poder investigarlo.
    dbDisponible = false;
    console.error("newsletter/notify (db):", err);
  }
  async function puedeEnviar(canal) {
    if (!dbDisponible || force) return true;
    try {
      return await reclamarAviso(ultima.slug, canal);
    } catch (err) {
      console.error(`newsletter/notify (reclamar ${canal}):`, err);
      return true; // ante la duda, no bloquear el envío
    }
  }

  const enviados = [];
  const omitidos = [];

  if (canales.includes("newsletter")) {
    if (await puedeEnviar("newsletter")) {
      try {
        await sendNewPostBroadcast({ titulo: ultima.titulo, resumen: ultima.resumen, url, imagen });
        enviados.push("newsletter");
      } catch (err) {
        console.error("newsletter/notify (newsletter):", err);
        return NextResponse.json({ error: String(err.message || err) }, { status: 500 });
      }
    } else {
      omitidos.push("newsletter");
    }
  }
  if (canales.includes("kindle")) {
    if (await puedeEnviar("kindle")) {
      try {
        // `nota=am|pm` distingue las dos ediciones diarias de Pulso de
        // Mercado Daily (mismo slug, mismo titulo) cuando ambas se mandan al
        // Kindle el mismo día — ver sendKindleCopy (lib/resend.js) para el
        // porqué. Para cualquier otra nota, este parámetro no aplica.
        const notaParam = (searchParams.get("nota") || "").toLowerCase();
        const etiqueta =
          notaParam === "am" ? "Edición de la mañana" : notaParam === "pm" ? "Edición de cierre" : null;
        // Falla independiente del newsletter: si el Kindle rechaza el
        // remitente o no está configurado, no debe tumbar el aviso ya enviado.
        await sendKindleCopy({
          titulo: ultima.titulo,
          resumen: ultima.resumen,
          url,
          contenidoHtml: markdownToHtml(ultima.content || ""),
          imagen,
          categoriaNombre: CATEGORIAS[ultima.categoria] || ultima.categoria,
          fecha: formatFecha(ultima.fecha),
          minutos: calcularMinutos(ultima.content || ""),
          etiqueta,
        });
        enviados.push("kindle");
      } catch (kindleErr) {
        console.error("newsletter/notify (kindle):", kindleErr);
      }
    } else {
      omitidos.push("kindle");
    }
  }
  let fbDebug = null;
  if (canales.includes("facebook")) {
    if (await puedeEnviar("facebook")) {
      try {
        // Falla independiente: si Facebook rechaza el token o no está
        // configurado, no debe tumbar el resto del aviso ya enviado.
        const fbResult = await postToFacebookPage({
          titulo: ultima.titulo,
          resumen: ultima.resumen,
          gancho: ultima.gancho,
          descripcionSocial: ultima.descripcionSocial,
          url,
          imagenUrl: imagenSocial,
          esTarjetaSocial: true,
        });
        if (fbResult === undefined) {
          fbDebug = "sin_credenciales_configuradas";
        } else {
          fbDebug = fbResult;
          enviados.push("facebook");
        }
      } catch (fbErr) {
        console.error("newsletter/notify (facebook):", fbErr);
        fbDebug = { error: String(fbErr.message || fbErr) };
      }
    } else {
      omitidos.push("facebook");
    }
  }
  let igDebug = null;
  if (canales.includes("instagram")) {
    if (await puedeEnviar("instagram")) {
      try {
        const igResult = await postToInstagram({ url, imagenUrl: imagenSocial, descripcionSocial: ultima.descripcionSocial });
        if (igResult === undefined) {
          igDebug = "sin_credenciales_o_imagen_configurada";
        } else {
          igDebug = igResult;
          enviados.push("instagram");
        }
      } catch (igErr) {
        console.error("newsletter/notify (instagram):", igErr);
        igDebug = { error: String(igErr.message || igErr) };
      }
    } else {
      omitidos.push("instagram");
    }
  }
  if (canales.includes("linkedin")) {
    if (await puedeEnviar("linkedin")) {
      try {
        // Falla independiente: si LinkedIn rechaza el token o no está
        // configurado, no debe tumbar el resto del aviso ya enviado.
        await postToLinkedIn({
          titulo: ultima.titulo,
          resumen: ultima.resumen,
          gancho: ultima.gancho,
          descripcionSocial: ultima.descripcionSocial,
          url,
          imagenUrl: imagenSocial,
          esTarjetaSocial: true,
        });
        enviados.push("linkedin");
      } catch (liErr) {
        console.error("newsletter/notify (linkedin):", liErr);
      }
    } else {
      omitidos.push("linkedin");
    }
  }

  return NextResponse.json({
    ok: true,
    enviado: ultima.titulo,
    slug: ultima.slug,
    canales_enviados: enviados,
    canales_omitidos_por_duplicado: omitidos,
    facebook_debug: fbDebug,
    instagram_debug: igDebug,
  });
}
