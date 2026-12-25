import { NextResponse } from "next/server";
import { autorizado } from "@/lib/studio/auth";
import { ensureStudioSchema, listarMemoria } from "@/lib/studio/db";
import { detectarRedundancias, redundanciaInterna, resumenParaPrompt, filosofosCitados } from "@/lib/studio/memoria";
import { detectarCliches } from "@/lib/studio/esquemas";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!autorizado(request)) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  try {
    await ensureStudioSchema();
    const items = await listarMemoria();
    return NextResponse.json({ items, resumen: resumenParaPrompt(items) });
  } catch (e) {
    return NextResponse.json({ error: String(e.message || e) }, { status: 500 });
  }
}

/** Revisión determinista de un texto contra la memoria (no usa LLM). */
export async function POST(request) {
  if (!autorizado(request)) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const { texto } = await request.json().catch(() => ({}));
  if (!texto?.trim()) return NextResponse.json({ error: "Falta texto." }, { status: 400 });
  let items;
  try {
    await ensureStudioSchema();
    items = await listarMemoria();
  } catch (e) {
    return NextResponse.json({ error: String(e.message || e) }, { status: 500 });
  }
  return NextResponse.json({
    contraMemoria: detectarRedundancias(texto, items),
    internas: redundanciaInterna(texto),
    cliches: detectarCliches(texto),
    filosofos: filosofosCitados(texto),
    nota: "Detección léxica. Las repeticiones de idea con otras palabras las evalúa Claude en Script Lab.",
  });
}
