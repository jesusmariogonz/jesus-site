# Gráficas SVG a mano (sin dependencias). Paleta vino/dorado.
W_BG="#f7f1e6"; WINE="#5a0f22"; WINE2="#7a1230"; GOLD="#c9a24a"; GOLD2="#e8cd86"; INK="#2a0a10"; MUTE="#8a6a5a"

def esc(s): return str(s).replace("&","&amp;").replace("<","&lt;")

def hbars(items, w=700, bar_h=26, gap=12, vmin=None, vmax=None, marker=None, marker_label="", unit="", dark=False, fmt=lambda v:f"{v:,.0f}", label_w=170):
    """items: [(label, value, highlight_bool)]"""
    fg = "#f3e6c9" if dark else INK
    track = "rgba(255,255,255,.08)" if dark else "rgba(90,15,34,.08)"
    vmin = vmin if vmin is not None else min(v for _,v,_ in items)*0.9
    vmax = vmax if vmax is not None else max(v for _,v,_ in items)*1.04
    h = len(items)*(bar_h+gap)+ (34 if marker is not None else 8)
    plot_w = w-label_w-70
    def x(v): return label_w+ (v-vmin)/(vmax-vmin)*plot_w
    o=[f'<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif">']
    for i,(lab,v,hi) in enumerate(items):
        y=i*(bar_h+gap)+6
        o.append(f'<text x="{label_w-12}" y="{y+bar_h/2+4}" text-anchor="end" font-size="13" fill="{fg}" font-weight="{600 if hi else 400}">{esc(lab)}</text>')
        o.append(f'<rect x="{label_w}" y="{y}" width="{plot_w}" height="{bar_h}" rx="3" fill="{track}"/>')
        col = (GOLD if dark else WINE2) if not hi else (GOLD2 if dark else GOLD)
        if hi and not dark: col="#b8860b"
        o.append(f'<rect x="{label_w}" y="{y}" width="{max(2,x(v)-label_w)}" height="{bar_h}" rx="3" fill="{col}"/>')
        o.append(f'<text x="{x(v)+8}" y="{y+bar_h/2+5}" font-size="13" font-weight="700" fill="{fg}">{fmt(v)}{unit}</text>')
    if marker is not None:
        mx=x(marker); 
        o.append(f'<line x1="{mx}" y1="0" x2="{mx}" y2="{h-26}" stroke="{GOLD2 if dark else WINE}" stroke-width="2" stroke-dasharray="5 4"/>')
        o.append(f'<text x="{mx}" y="{h-8}" text-anchor="middle" font-size="12" font-weight="700" fill="{GOLD2 if dark else WINE}">{esc(marker_label)}</text>')
    o.append('</svg>'); return "".join(o)

def ranges(items, w=700, row_h=44, vmin=None, vmax=None, unit="", dark=False, fmt=lambda v:f"{v:,.0f}", label_w=170, now=None, now_label=""):
    """items: [(label, lo, central, hi, consensus_or_None)]"""
    fg = "#f3e6c9" if dark else INK
    vmin = vmin if vmin is not None else min(i[1] for i in items)
    vmax = vmax if vmax is not None else max(i[3] for i in items)
    plot_w=w-label_w-30
    def x(v): return label_w+(v-vmin)/(vmax-vmin)*plot_w
    h=len(items)*row_h+30
    o=[f'<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif">']
    for i,(lab,lo,c,hi,cons) in enumerate(items):
        y=i*row_h+10
        o.append(f'<text x="{label_w-12}" y="{y+14}" text-anchor="end" font-size="13" fill="{fg}" font-weight="600">{esc(lab)}</text>')
        o.append(f'<line x1="{label_w}" x2="{label_w+plot_w}" y1="{y+10}" y2="{y+10}" stroke="{"rgba(255,255,255,.12)" if dark else "rgba(90,15,34,.15)"}"/>')
        o.append(f'<rect x="{x(lo)}" y="{y+2}" width="{max(3,x(hi)-x(lo))}" height="16" rx="8" fill="{GOLD if dark else WINE2}" opacity=".9"/>')
        o.append(f'<circle cx="{x(c)}" cy="{y+10}" r="8" fill="{GOLD2 if dark else GOLD}" stroke="{fg}" stroke-width="2"/>')
        o.append(f'<text x="{x(lo)}" y="{y+34}" text-anchor="middle" font-size="11" fill="{fg}" opacity=".8">{fmt(lo)}{unit}</text>')
        o.append(f'<text x="{x(hi)}" y="{y+34}" text-anchor="middle" font-size="11" fill="{fg}" opacity=".8">{fmt(hi)}{unit}</text>')
        o.append(f'<text x="{x(c)}" y="{y-2}" text-anchor="middle" font-size="12" font-weight="800" fill="{GOLD2 if dark else "#8a5a00"}">{fmt(c)}{unit}</text>')
        if cons is not None:
            o.append(f'<path d="M{x(cons)} {y+1} l6 -8 l-12 0 z" fill="{fg}" opacity=".85"/>')
    if now is not None:
        o.append(f'<line x1="{x(now)}" y1="0" x2="{x(now)}" y2="{h-10}" stroke="{fg}" stroke-dasharray="3 4" opacity=".6"/>')
        o.append(f'<text x="{x(now)}" y="{h-1}" text-anchor="middle" font-size="11" fill="{fg}" opacity=".9">{esc(now_label)}</text>')
    o.append('</svg>'); return "".join(o)

def line(series, w=700, h=230, dark=False, ylab=lambda v:f"{v:,.0f}", base=None, xlabels=None, color=None):
    """series: [(label, [y...], color)] mismo largo."""
    fg = "#f3e6c9" if dark else INK
    allv=[v for _,ys,_ in series for v in ys]+([base] if base is not None else [])
    lo,hi=min(allv),max(allv); pad=(hi-lo)*0.12 or 1; lo-=pad; hi+=pad
    L,R,T,B=52,16,14,30; pw=w-L-R; ph=h-T-B
    n=max(len(ys) for _,ys,_ in series)
    def X(i): return L+ (i/(max(1,n-1)))*pw
    def Y(v): return T+(hi-v)/(hi-lo)*ph
    o=[f'<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif">']
    for k in range(5):
        v=lo+(hi-lo)*k/4; y=Y(v)
        o.append(f'<line x1="{L}" x2="{w-R}" y1="{y}" y2="{y}" stroke="{"rgba(255,255,255,.12)" if dark else "rgba(90,15,34,.12)"}"/>')
        o.append(f'<text x="{L-8}" y="{y+4}" text-anchor="end" font-size="11" fill="{fg}" opacity=".75">{ylab(v)}</text>')
    if base is not None:
        o.append(f'<line x1="{L}" x2="{w-R}" y1="{Y(base)}" y2="{Y(base)}" stroke="{fg}" stroke-dasharray="4 4" opacity=".7"/>')
    for lab,ys,col in series:
        pts=" ".join(f"{X(i):.1f},{Y(v):.1f}" for i,v in enumerate(ys))
        area=f"{X(0):.1f},{Y(lo):.1f} "+pts+f" {X(len(ys)-1):.1f},{Y(lo):.1f}"
        o.append(f'<polygon points="{area}" fill="{col}" opacity=".12"/>')
        o.append(f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="3" stroke-linejoin="round"/>')
        o.append(f'<circle cx="{X(len(ys)-1)}" cy="{Y(ys[-1])}" r="5" fill="{col}" stroke="{fg}" stroke-width="1.5"/>')
    if xlabels:
        for i,t in xlabels:
            o.append(f'<text x="{X(i)}" y="{h-8}" text-anchor="middle" font-size="11" fill="{fg}" opacity=".8">{esc(t)}</text>')
    o.append('</svg>'); return "".join(o)

def prob_bars(items, w=700, dark=False):
    """items: [(label, pct, color)] — barras horizontales apiladas de probabilidad."""
    fg = "#f3e6c9" if dark else INK
    o=[f'<svg viewBox="0 0 {w} 92" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif">']
    x=0; tot=sum(p for _,p,_ in items)
    for lab,p,col in items:
        ww=p/tot*w
        o.append(f'<rect x="{x}" y="8" width="{ww-3}" height="44" rx="4" fill="{col}"/>')
        o.append(f'<text x="{x+ww/2-1.5}" y="36" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">{p}%</text>')
        o.append(f'<text x="{x+ww/2-1.5}" y="72" text-anchor="middle" font-size="11.5" font-weight="600" fill="{fg}">{esc(lab)}</text>')
        x+=ww
    o.append('</svg>'); return "".join(o)

def gauge(pct, dark=True, w=120):
    fg = "#f3e6c9" if dark else INK
    r=44; c=2*3.14159*r; d=c*pct/100
    return (f'<svg viewBox="0 0 120 120" width="{w}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif">'
            f'<circle cx="60" cy="60" r="{r}" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="11"/>'
            f'<circle cx="60" cy="60" r="{r}" fill="none" stroke="{GOLD2}" stroke-width="11" stroke-linecap="round" stroke-dasharray="{d:.1f} {c:.1f}" transform="rotate(-90 60 60)"/>'
            f'<text x="60" y="68" text-anchor="middle" font-size="26" font-weight="800" fill="{fg}" font-family="Playfair Display, serif">{pct}%</text></svg>')
