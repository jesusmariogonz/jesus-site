import { NextResponse } from "next/server";
import { correrCiclo } from "@/lib/aqr/engine/ciclo";

/* Disparo manual de un ciclo DISCOVER→DECIDE, gateado por el mismo
   secreto que el Control Center. La activación programada/autónoma es
   FASE 5 — por ahora todo ciclo lo inicia una persona a propósito. */

function autorizado(request) {
  const secret = request.headers.get("x-admin-secret");
  const expected = process.env.AQR_CONTROL_SECRET;
  return Boolean(expected) && secret === expected;
}

// 240s: deja margen para el sondeo acotado de EXPERIMENT (hasta 90s) sumado
// a DISCOVER/HYPOTHESIZE/DESIGN/DECIDE, sin acercarse al techo de 300s de
// Vercel (Fluid compute).
export const maxDuration = 240;

export async function POST(request) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  try {
    const resultado = await correrCiclo({ disparadoPor: "manual" });
    return NextResponse.json(resultado);
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || String(err) }, { status: 500 });
  }
}
