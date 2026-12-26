import { NextResponse } from "next/server";
import {
  getControlSettings,
  setControlSettings,
  getConsumoMes,
  contarSesionesPorEstado,
  listComputeJobs,
  reabrirHipotesisParaReintento,
} from "@/lib/aqr/db";
import { listarProveedores } from "@/lib/aqr/compute";
import { listarProveedoresLlm } from "@/lib/aqr/llm";

/* Control Center de AQR — /pulso-mercado/aqr/control. Mismo patrón que
   /api/admin/llm y /api/trading: una clave simple en AQR_CONTROL_SECRET,
   no un sistema de usuarios. Separada de ADMIN_MODERATION_SECRET y de
   TRADING_DASHBOARD_SECRET a propósito (ver blueprint FASE 1 §8: "sin
   escritura irrestricta", cada subsistema con su propio secreto). */

function autorizado(request) {
  const secret = request.headers.get("x-admin-secret");
  const expected = process.env.AQR_CONTROL_SECRET;
  return Boolean(expected) && secret === expected;
}

export async function GET(request) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const [config, consumoMes, sesionesPorEstado, jobsRecientes] = await Promise.all([
    getControlSettings(),
    getConsumoMes(),
    contarSesionesPorEstado(),
    listComputeJobs(20),
  ]);
  return NextResponse.json({
    config, consumoMes, sesionesPorEstado, jobsRecientes,
    proveedoresComputo: listarProveedores(),
    proveedoresLlm: listarProveedoresLlm(),
    proveedorLlmActivo: process.env.AQR_LLM_PROVIDER || "anthropic",
  });
}

const CLAVES_PERMITIDAS = new Set([
  "pausado",
  "presupuesto_mensual_usd",
  "limite_experimentos_mes",
  "limite_ciclo_minutos",
]);

export async function POST(request) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Cuerpo inválido." }, { status: 400 });
  }

  // Acción administrativa puntual: reabrir una hipótesis mal clasificada
  // por un fallo técnico (p.ej. de antes de que el ciclo distinguiera
  // fallo técnico de resultado real) -- la devuelve a DESIGNED para que
  // el backlog la retome, nunca borra ni "mejora" nada más.
  if (body.reabrirHipotesisId) {
    await reabrirHipotesisParaReintento(Number(body.reabrirHipotesisId), {
      regenerarCodigo: Boolean(body.regenerarCodigo),
    });
    return NextResponse.json({ ok: true, reabierta: Number(body.reabrirHipotesisId), regenerarCodigo: Boolean(body.regenerarCodigo) });
  }

  const parcial = {};
  for (const [k, v] of Object.entries(body)) {
    if (CLAVES_PERMITIDAS.has(k)) parcial[k] = v;
  }
  if (Object.keys(parcial).length === 0) {
    return NextResponse.json({ error: "Nada que actualizar." }, { status: 400 });
  }
  const config = await setControlSettings(parcial);
  return NextResponse.json({ config });
}
