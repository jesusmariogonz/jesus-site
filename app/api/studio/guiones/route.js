import { NextResponse } from "next/server";
import { autorizado } from "@/lib/studio/auth";
import * as S from "@/lib/studio/db";
import { SEMILLA } from "@/lib/studio/semilla";
import { ENFOQUES, validarGuion } from "@/lib/studio/esquemas";
import { generarVersion, evaluarGuion, desglosarEscenas, regenerarEscena } from "@/lib/studio/llm";
import { construirPromptEscena } from "@/lib/studio/esquemas";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // cada acción de LLM es UNA llamada: se lanza una por versión/escena

const err = (m, status = 400) => NextResponse.json({ error: m }, { status });

export async function GET(request) {
  if (!autorizado(request)) return err("No autorizado.", 401);
  try {
    await S.ensureStudioSchema();
    const id = new URL(request.url).searchParams.get("escenas");
    if (id) return NextResponse.json({ escenas: await S.listarEscenas(Number(id)) });
    return NextResponse.json({ conceptos: await S.listarConceptos(), enfoques: ENFOQUES });
  } catch (e) {
    return err(String(e.message || e), 500);
  }
}

export async function POST(request) {
  if (!autorizado(request)) return err("No autorizado.", 401);
  let b;
  try { b = await request.json(); } catch { return err("JSON inválido."); }
  try {
    await S.ensureStudioSchema();
    switch (b.accion) {
      case "sembrar": {
        if ((await S.listarConceptos()).length) return err("Ya hay conceptos; no se siembra de nuevo.", 409);
        const c = await S.crearConcepto(SEMILLA.concepto);
        for (const g of SEMILLA.guiones) await S.crearGuion({ conceptoId: c.id, ...g });
        return NextResponse.json({ ok: true });
      }
      case "crear_concepto": {
        if (!b.titulo?.trim()) return err("Falta título.");
        return NextResponse.json({ concepto: await S.crearConcepto({ titulo: b.titulo.trim(), linea: b.linea || null, premisa: b.premisa || null }) });
      }
      case "crear_guion": { // versión escrita a mano
        const v = validarGuion(b.guion);
        if (!v.ok) return err(v.errores.join(" | "));
        return NextResponse.json({ guion: await S.crearGuion({ conceptoId: b.conceptoId, ...b.guion, origen: "manual" }) });
      }
      case "generar": { // una versión por llamada (una sola llamada a Claude por request)
        const concepto = (await S.listarConceptos()).find((c) => c.id === b.conceptoId);
        if (!concepto) return err("Concepto no existe.", 404);
        const memoria = await S.listarMemoria();
        const g = await generarVersion({ concepto, enfoque: b.enfoque, memoria });
        return NextResponse.json({ guion: await S.crearGuion({ conceptoId: concepto.id, ...g, origen: "claude" }) });
      }
      case "evaluar": {
        const g = await S.getGuion(b.guionId);
        if (!g) return err("Guion no existe.", 404);
        const e = await evaluarGuion({ guion: g, memoria: await S.listarMemoria() });
        return NextResponse.json({ guion: await S.guardarEvaluacion(g.id, e) });
      }
      case "aprobar": return NextResponse.json({ guion: await S.aprobarGuion(b.guionId) });
      case "descartar": return NextResponse.json({ guion: await S.descartarGuion(b.guionId) });
      case "escenas": {
        const g = await S.getGuion(b.guionId);
        if (!g) return err("Guion no existe.", 404);
        const esc = await desglosarEscenas({ guion: g });
        return NextResponse.json({ escenas: await S.reemplazarEscenas(g.id, esc) });
      }
      case "regenerar_escena": {
        const e = await S.getEscena(b.escenaId);
        if (!e) return err("Escena no existe.", 404);
        const g = await S.getGuion(e.guion_id);
        const nueva = await regenerarEscena({ guion: g, escena: e, indicacion: b.indicacion });
        return NextResponse.json({ escena: await S.actualizarEscena(e.id, { ...nueva, estado: "regenerada" }) });
      }
      case "editar_escena": {
        const e = await S.getEscena(b.escenaId);
        if (!e) return err("Escena no existe.", 404);
        const n = { ...e, ...b.cambios };
        n.prompt = construirPromptEscena(n);
        return NextResponse.json({ escena: await S.actualizarEscena(e.id, { ...n, estado: "editada" }) });
      }
      default: return err("Acción desconocida.");
    }
  } catch (e) {
    return err(String(e.message || e), 500);
  }
}
