"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ESTADOS, TEMAS } from "@/lib/research/registro";

/* Registro consultable de TODOS los experimentos del Research Lab:
   búsqueda de texto + filtro por veredicto + filtro por tema. Los
   resultados se agrupan por veredicto (de más a menos relevante) para
   que "qué se probó y qué pasó" se lea de arriba abajo. */

function Insignia({ estado }) {
  const e = ESTADOS[estado];
  return (
    <span
      className="exp-badge"
      style={{
        color: e.color,
        borderColor: e.color,
        background: `color-mix(in srgb, ${e.color} 12%, var(--surface))`,
      }}
    >
      {e.etiqueta}
    </span>
  );
}

export default function ResearchRegistro({ registro }) {
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("TODOS");
  const [tema, setTema] = useState("TODOS");

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    return registro.filter((r) => {
      if (estado !== "TODOS" && r.estado !== estado) return false;
      if (tema !== "TODOS" && r.tema !== tema) return false;
      if (!t) return true;
      return `${r.id} ${r.nombre} ${r.resumen} ${r.veredicto} ${r.tema}`.toLowerCase().includes(t);
    });
  }, [registro, q, estado, tema]);

  const grupos = Object.keys(ESTADOS)
    .sort((a, b) => ESTADOS[a].orden - ESTADOS[b].orden)
    .map((k) => ({ k, items: filtrados.filter((r) => r.estado === k) }))
    .filter((g) => g.items.length);

  return (
    <div className="rr">
      <div className="rr-controles">
        <input
          type="search"
          className="rr-buscar"
          placeholder="Buscar por ID, nombre o palabra (ej. momentum, DSR, futuros)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Buscar experimentos"
        />
        <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por veredicto">
          <option value="TODOS">Todos los veredictos</option>
          {Object.entries(ESTADOS).map(([k, v]) => (
            <option key={k} value={k}>{v.etiqueta}</option>
          ))}
        </select>
        <select value={tema} onChange={(e) => setTema(e.target.value)} aria-label="Filtrar por tema">
          <option value="TODOS">Todos los temas</option>
          {TEMAS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <p className="rr-conteo">
        {filtrados.length} de {registro.length} experimentos
      </p>

      {grupos.length === 0 && <p className="activo-descripcion">Ningún experimento coincide con ese filtro.</p>}

      {grupos.map((g) => (
        <section key={g.k} className="rr-grupo">
          <h3 className="rr-grupo-titulo" style={{ color: ESTADOS[g.k].color }}>
            {ESTADOS[g.k].etiqueta} <span>· {g.items.length}</span>
          </h3>
          <ul className="rr-lista">
            {g.items.map((r, i) => (
              <li key={`${r.id}-${i}`} className="rr-item" style={{ borderLeftColor: ESTADOS[r.estado].color }}>
                <div className="rr-item-cab">
                  <span className="rr-id">{r.id}</span>
                  <strong>{r.nombre}</strong>
                  <Insignia estado={r.estado} />
                </div>
                <div className="rr-meta">{r.tema} · {r.fecha}</div>
                <p className="rr-resumen">{r.resumen}</p>
                <p className="rr-veredicto"><strong>Resultado:</strong> {r.veredicto}</p>
                <div className="rr-enlaces">
                  {r.slug && <Link href={`/pulso-mercado/research/${r.slug}`}>Reporte completo →</Link>}
                  {r.interno && <Link href={r.interno}>Ver en Trading Algorítmico →</Link>}
                  <a href={r.doc} target="_blank" rel="noopener noreferrer">Documento fuente (GitHub) ↗</a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
