import { NextResponse } from "next/server";
import { exportarTodo } from "@/lib/aqr/db";

/* Export completo de solo lectura de todas las tablas aqr.* -- uso
   único para migrar el historial de investigación hacia Alfia. Mismo
   secreto que /api/aqr/control. */
function autorizado(request) {
  const secret = request.headers.get("x-admin-secret");
  const expected = process.env.AQR_CONTROL_SECRET;
  return Boolean(expected) && secret === expected;
}

export const maxDuration = 60;

export async function GET(request) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  try {
    const data = await exportarTodo();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message || String(err) }, { status: 500 });
  }
}
