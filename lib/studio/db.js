/* Persistencia de JG Content Studio (Neon Postgres, el mismo de lib/db.js).
   Trazabilidad: concepto → versiones de guion → escenas, con historial,
   estado editorial y memoria editorial alimentada solo por guiones APROBADOS. */

import { extraerMemoria } from "./memoria.js";

let _db = null;
/** Solo para pruebas: inyecta un cliente con la misma interfaz de plantilla. */
export function _inyectarDb(fn) { _db = fn; }
async function db() {
  if (_db) return _db;
  const { sql } = await import("../db.js");
  return sql();
}

export async function ensureStudioSchema() {
  const q = await db();
  await q`CREATE TABLE IF NOT EXISTS studio_conceptos (
    id SERIAL PRIMARY KEY, titulo TEXT NOT NULL, linea TEXT, premisa TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS studio_guiones (
    id SERIAL PRIMARY KEY,
    concepto_id INTEGER NOT NULL REFERENCES studio_conceptos(id) ON DELETE CASCADE,
    version INTEGER NOT NULL, enfoque TEXT, titulo TEXT NOT NULL,
    segmentos JSONB NOT NULL, cita JSONB, notas TEXT,
    evaluacion JSONB, puntaje INTEGER,
    estado TEXT NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador','aprobado','descartado')),
    origen TEXT NOT NULL DEFAULT 'manual', video_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), aprobado_at TIMESTAMPTZ,
    UNIQUE (concepto_id, version))`;
  await q`CREATE TABLE IF NOT EXISTS studio_memoria (
    id SERIAL PRIMARY KEY,
    guion_id INTEGER NOT NULL REFERENCES studio_guiones(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL, texto TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS studio_escenas (
    id SERIAL PRIMARY KEY,
    guion_id INTEGER NOT NULL REFERENCES studio_guiones(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL, segmento INTEGER, narracion TEXT, imagen TEXT, refuerza TEXT,
    duracion_s NUMERIC(5,1), encuadre TEXT, iluminacion TEXT, movimiento TEXT, transicion TEXT,
    prompt TEXT, estado TEXT NOT NULL DEFAULT 'propuesta',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (guion_id, orden))`;
}

export async function crearConcepto({ titulo, linea = null, premisa = null }) {
  const q = await db();
  const r = await q`INSERT INTO studio_conceptos (titulo, linea, premisa) VALUES (${titulo}, ${linea}, ${premisa}) RETURNING *`;
  return r[0];
}

export async function crearGuion({ conceptoId, enfoque = null, titulo, segmentos, cita = null, notas = null, origen = "manual", videoUrl = null }) {
  const q = await db();
  const r = await q`INSERT INTO studio_guiones (concepto_id, version, enfoque, titulo, segmentos, cita, notas, origen, video_url)
    VALUES (${conceptoId},
      (SELECT COALESCE(MAX(version),0)+1 FROM studio_guiones WHERE concepto_id = ${conceptoId}),
      ${enfoque}, ${titulo}, ${JSON.stringify(segmentos)}::jsonb, ${cita ? JSON.stringify(cita) : null}::jsonb, ${notas}, ${origen}, ${videoUrl})
    RETURNING *`;
  return r[0];
}

export async function getGuion(id) {
  const q = await db();
  return (await q`SELECT * FROM studio_guiones WHERE id = ${id}`)[0] || null;
}

export async function listarConceptos() {
  const q = await db();
  const cs = await q`SELECT * FROM studio_conceptos ORDER BY created_at DESC`;
  const gs = await q`SELECT * FROM studio_guiones ORDER BY concepto_id, version`;
  return cs.map((c) => ({ ...c, guiones: gs.filter((g) => g.concepto_id === c.id) }));
}

export async function guardarEvaluacion(guionId, evaluacion) {
  const q = await db();
  return (await q`UPDATE studio_guiones SET evaluacion = ${JSON.stringify(evaluacion)}::jsonb, puntaje = ${evaluacion.total} WHERE id = ${guionId} RETURNING *`)[0];
}

/** Aprobar = decisión humana. Alimenta la memoria editorial. Idempotente. */
export async function aprobarGuion(guionId) {
  const q = await db();
  const g = await getGuion(guionId);
  if (!g) throw new Error("Guion no existe.");
  await q`UPDATE studio_guiones SET estado = 'aprobado', aprobado_at = now() WHERE id = ${guionId}`;
  await q`DELETE FROM studio_memoria WHERE guion_id = ${guionId}`;
  for (const it of extraerMemoria(g.segmentos)) {
    await q`INSERT INTO studio_memoria (guion_id, tipo, texto) VALUES (${guionId}, ${it.tipo}, ${it.texto})`;
  }
  return getGuion(guionId);
}

export async function descartarGuion(guionId) {
  const q = await db();
  await q`DELETE FROM studio_memoria WHERE guion_id = ${guionId}`;
  return (await q`UPDATE studio_guiones SET estado = 'descartado' WHERE id = ${guionId} RETURNING *`)[0];
}

export async function listarMemoria() {
  const q = await db();
  return q`SELECT m.id, m.tipo, m.texto, m.guion_id, g.titulo AS guion_titulo FROM studio_memoria m JOIN studio_guiones g ON g.id = m.guion_id ORDER BY m.id`;
}

export async function reemplazarEscenas(guionId, escenas) {
  const q = await db();
  await q`DELETE FROM studio_escenas WHERE guion_id = ${guionId}`;
  for (const [i, e] of escenas.entries()) {
    await q`INSERT INTO studio_escenas (guion_id, orden, segmento, narracion, imagen, refuerza, duracion_s, encuadre, iluminacion, movimiento, transicion, prompt)
      VALUES (${guionId}, ${i + 1}, ${e.segmento}, ${e.narracion}, ${e.imagen}, ${e.refuerza}, ${e.duracion_s}, ${e.encuadre}, ${e.iluminacion}, ${e.movimiento}, ${e.transicion}, ${e.prompt})`;
  }
  return listarEscenas(guionId);
}

export async function listarEscenas(guionId) {
  const q = await db();
  return q`SELECT * FROM studio_escenas WHERE guion_id = ${guionId} ORDER BY orden`;
}

export async function actualizarEscena(id, e) {
  const q = await db();
  return (await q`UPDATE studio_escenas SET imagen=${e.imagen}, refuerza=${e.refuerza}, duracion_s=${e.duracion_s}, encuadre=${e.encuadre},
    iluminacion=${e.iluminacion}, movimiento=${e.movimiento}, transicion=${e.transicion}, prompt=${e.prompt}, estado=${e.estado || "editada"}, updated_at=now()
    WHERE id=${id} RETURNING *`)[0];
}

export async function getEscena(id) {
  const q = await db();
  return (await q`SELECT * FROM studio_escenas WHERE id = ${id}`)[0] || null;
}
