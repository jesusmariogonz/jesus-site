"use client";
import { useEffect, useMemo, useRef, useState } from "react";

/* Mapa de notas de jgonzalez.app (519 notas). Diseñado para no saturarse:
   - por defecto solo se dibujan los enlaces explícitos entre notas (]( /blog/... ));
   - las conexiones por tema aparecen al pasar el cursor o seleccionar una nota,
     o con el interruptor "Todas las conexiones";
   - las etiquetas solo salen en los nodos más conectados y aparecen con el zoom;
   - cada categoría se puede apagar y la búsqueda atenúa el resto. */

const COLORES = ["#7c9cff", "#ff8fa3", "#ffc86b", "#6fe0b0", "#c59bff", "#ff9f6b", "#5fd0e6", "#b8c36a", "#a0a7b8"];
const NOMBRES = {
  fintech: "Fintech", geopolitics: "Geopolitics", business: "Business", opinion: "Opinión", ia: "IA",
  "business-analytics": "Business analytics", leadership: "Liderazgo",
};
const nombreCat = (c) => NOMBRES[c] ?? c.replace(/-/g, " ").replace(/^./, (m) => m.toUpperCase());

export default function NeuromapaGrafo({ datos }) {
  const { cats, nodos, aristas } = datos;
  const ref = useRef(null);
  const est = useRef({ k: 0.6, ox: 0, oy: 0, hover: -1, sel: -1, w: 0, h: 0, drag: null, dpr: 1 });
  const [sel, setSel] = useState(-1);
  const [todas, setTodas] = useState(false);
  const [q, setQ] = useState("");
  const [off, setOff] = useState(() => new Set());
  const [, forzar] = useState(0);

  const vecinos = useMemo(() => {
    const v = nodos.map(() => []);
    aristas.forEach(([a, b, enlace], i) => { v[a].push([b, i]); v[b].push([a, i]); });
    return v;
  }, [nodos, aristas]);
  const topGrado = useMemo(() => [...nodos.keys()].sort((a, b) => nodos[b].g - nodos[a].g).slice(0, 25), [nodos]);
  const etiquetados = useMemo(() => new Set(topGrado), [topGrado]);
  const conteo = useMemo(() => { const c = cats.map(() => 0); nodos.forEach((n) => c[n.c]++); return c; }, [cats, nodos]);

  const filtroQ = q.trim().toLowerCase();
  const coincide = (n) => !filtroQ || n.t.toLowerCase().includes(filtroQ);

  useEffect(() => { est.current.sel = sel; dibujar(); }); // eslint-disable-line

  function dibujar() {
    const cv = ref.current; if (!cv) return;
    const e = est.current; const ctx = cv.getContext("2d");
    ctx.setTransform(e.dpr, 0, 0, e.dpr, 0, 0);
    ctx.clearRect(0, 0, e.w, e.h);
    const px = (x) => x * e.k + e.ox, py = (y) => y * e.k + e.oy;
    const foco = e.sel >= 0 ? e.sel : e.hover;
    const enFoco = new Set(); if (foco >= 0) { enFoco.add(foco); vecinos[foco].forEach(([j]) => enFoco.add(j)); }
    const visible = (i) => !off.has(nodos[i].c);
    const atenuado = (i) => (foco >= 0 && !enFoco.has(i)) || !coincide(nodos[i]);

    // aristas
    ctx.lineWidth = 1;
    aristas.forEach(([a, b, enlace, w]) => {
      if (!visible(a) || !visible(b)) return;
      const delFoco = foco >= 0 && (a === foco || b === foco);
      if (!delFoco && !enlace && !todas) return;
      if (!delFoco && foco >= 0) { ctx.globalAlpha = 0.04; }
      else ctx.globalAlpha = delFoco ? 0.85 : enlace ? 0.22 : 0.1;
      ctx.strokeStyle = delFoco ? COLORES[nodos[foco].c % 9] : enlace ? "#9fb0ff" : "#8892a8";
      ctx.beginPath(); ctx.moveTo(px(nodos[a].x), py(nodos[a].y)); ctx.lineTo(px(nodos[b].x), py(nodos[b].y)); ctx.stroke();
    });
    // nodos
    nodos.forEach((n, i) => {
      if (!visible(i)) return;
      const r = (2.2 + Math.min(n.g, 12) * 0.45) * Math.max(0.7, Math.min(e.k, 2));
      ctx.globalAlpha = atenuado(i) ? 0.12 : 0.95;
      ctx.fillStyle = COLORES[n.c % 9];
      ctx.beginPath(); ctx.arc(px(n.x), py(n.y), i === foco ? r + 2 : r, 0, 6.2832); ctx.fill();
    });
    // etiquetas: las más conectadas, y las del foco
    ctx.globalAlpha = 1; ctx.font = "12px system-ui, sans-serif"; ctx.textBaseline = "middle";
    const etiqueta = (i, fuerte) => {
      const n = nodos[i]; const t = n.t.length > 56 ? n.t.slice(0, 55) + "…" : n.t;
      const x = px(n.x) + 8, y = py(n.y);
      ctx.fillStyle = "rgba(10,12,22,0.78)"; const w = ctx.measureText(t).width;
      ctx.fillRect(x - 3, y - 9, w + 6, 18);
      ctx.fillStyle = fuerte ? "#fff" : "#c9d0e4"; ctx.fillText(t, x, y);
    };
    if (e.k >= 0.9) topGrado.forEach((i) => { if (visible(i) && !atenuado(i) && i !== foco) etiqueta(i, false); });
    if (foco >= 0) { vecinos[foco].forEach(([j]) => { if (visible(j) && e.k >= 1.4) etiqueta(j, false); }); etiqueta(foco, true); }
  }

  function ajustar() {
    const cv = ref.current; if (!cv) return;
    const e = est.current; const r = cv.getBoundingClientRect();
    e.dpr = window.devicePixelRatio || 1; e.w = r.width; e.h = r.height;
    cv.width = r.width * e.dpr; cv.height = r.height * e.dpr;
  }
  function encuadrar() {
    const e = est.current; const xs = nodos.map((n) => n.x), ys = nodos.map((n) => n.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    e.k = Math.min(e.w / (x1 - x0 + 80), e.h / (y1 - y0 + 80));
    e.ox = e.w / 2 - ((x0 + x1) / 2) * e.k; e.oy = e.h / 2 - ((y0 + y1) / 2) * e.k; dibujar();
  }
  useEffect(() => { ajustar(); encuadrar(); const f = () => { ajustar(); dibujar(); }; window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []); // eslint-disable-line

  const buscar = (mx, my) => {
    const e = est.current; let mejor = -1, md = 12 * 12;
    nodos.forEach((n, i) => {
      if (off.has(n.c)) return;
      const dx = n.x * e.k + e.ox - mx, dy = n.y * e.k + e.oy - my, d = dx * dx + dy * dy;
      if (d < md) { md = d; mejor = i; }
    });
    return mejor;
  };
  const pos = (ev) => { const r = ref.current.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  const onDown = (ev) => { const [x, y] = pos(ev); est.current.drag = { x, y, ox: est.current.ox, oy: est.current.oy, mov: false }; ref.current.setPointerCapture(ev.pointerId); };
  const onMove = (ev) => {
    const e = est.current; const [x, y] = pos(ev);
    if (e.drag) { if (Math.abs(x - e.drag.x) + Math.abs(y - e.drag.y) > 3) e.drag.mov = true; e.ox = e.drag.ox + x - e.drag.x; e.oy = e.drag.oy + y - e.drag.y; dibujar(); return; }
    const h = buscar(x, y); if (h !== e.hover) { e.hover = h; ref.current.style.cursor = h >= 0 ? "pointer" : "grab"; dibujar(); }
  };
  const onUp = (ev) => { const e = est.current; const d = e.drag; e.drag = null; if (d && !d.mov) { const [x, y] = pos(ev); const h = buscar(x, y); setSel(h); } };
  const onWheel = (ev) => {
    ev.preventDefault(); const e = est.current; const [x, y] = pos(ev);
    const k2 = Math.max(0.2, Math.min(8, e.k * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
    e.ox = x - ((x - e.ox) / e.k) * k2; e.oy = y - ((y - e.oy) / e.k) * k2; e.k = k2; dibujar();
  };
  useEffect(() => { const cv = ref.current; cv.addEventListener("wheel", onWheel, { passive: false }); return () => cv.removeEventListener("wheel", onWheel); }); // eslint-disable-line

  const n = sel >= 0 ? nodos[sel] : null;
  const alternarCat = (c) => setOff((p) => { const s = new Set(p); s.has(c) ? s.delete(c) : s.add(c); return s; });

  return (
    <div className="nm-wrap">
      <style>{`
        .nm-wrap{display:grid;grid-template-columns:230px 1fr;gap:12px;margin:18px 0}
        .nm-side{background:#0e1220;color:#d8def0;border-radius:12px;padding:14px;font-size:14px}
        .nm-side input[type=search]{width:100%;padding:8px;border-radius:8px;border:1px solid #2a3150;background:#151a2e;color:#fff;margin-bottom:12px}
        .nm-cat{display:flex;align-items:center;gap:8px;padding:3px 0;cursor:pointer}
        .nm-dot{width:10px;height:10px;border-radius:50%;flex:none}
        .nm-cat small{margin-left:auto;opacity:.6}
        .nm-canvas{background:#0a0c16;border-radius:12px;position:relative;height:620px;overflow:hidden}
        .nm-canvas canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:none}
        .nm-info{position:absolute;left:12px;bottom:12px;max-width:min(420px,90%);background:rgba(14,18,32,.92);color:#fff;border-radius:10px;padding:12px;font-size:14px}
        .nm-info a{color:#9fb0ff;font-weight:600}
        .nm-ayuda{position:absolute;right:12px;top:10px;font-size:12px;color:#8892a8}
        @media(max-width:760px){.nm-wrap{grid-template-columns:1fr}.nm-canvas{height:480px}}
      `}</style>
      <aside className="nm-side">
        <input type="search" placeholder="Buscar nota…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar nota" />
        <label className="nm-cat" style={{ marginBottom: 10 }}>
          <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} /> Todas las conexiones
        </label>
        {cats.map((c, i) => (
          <label key={c} className="nm-cat">
            <input type="checkbox" checked={!off.has(i)} onChange={() => alternarCat(i)} />
            <span className="nm-dot" style={{ background: COLORES[i % 9] }} />
            {nombreCat(c)} <small>{conteo[i]}</small>
          </label>
        ))}
        <p style={{ opacity: 0.65, fontSize: 12, marginTop: 12 }}>
          Arrastra para mover, rueda para acercar. Pasa el cursor o haz clic en una nota para ver sus conexiones.
        </p>
      </aside>
      <div className="nm-canvas">
        <canvas ref={ref} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={() => { est.current.hover = -1; dibujar(); }} />
        <span className="nm-ayuda">{nodos.length} notas · {aristas.length} conexiones</span>
        {n && (
          <div className="nm-info">
            <div style={{ opacity: 0.65, fontSize: 12 }}>{nombreCat(cats[n.c])} · {n.d} · {vecinos[sel].length} conexiones</div>
            <div style={{ margin: "4px 0 8px" }}>{n.t}</div>
            <a href={`/blog/${n.id}`}>Leer la nota →</a>{" "}
            <button onClick={() => setSel(-1)} style={{ marginLeft: 10, background: "none", border: 0, color: "#8892a8", cursor: "pointer" }}>cerrar</button>
          </div>
        )}
      </div>
    </div>
  );
}
