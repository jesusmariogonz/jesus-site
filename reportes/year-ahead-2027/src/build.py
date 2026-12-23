import re, sys, os, html, importlib, base64
from charts import *
BASE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(BASE)
FONT=os.path.join(ROOT,"node_modules/@fontsource")
def b64(p): return base64.b64encode(open(p,"rb").read()).decode()
def face(fam,pkg,w,style):
    f=f"{FONT}/{pkg}/files/{pkg}-latin-{w}-{style}.woff2"
    return f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:{style};src:url(data:font/woff2;base64,{b64(f)}) format('woff2');}}"
FONTS="".join([face("Playfair Display","playfair-display",w,s) for w in (400,700,900) for s in ("normal","italic")]+
              [face("Inter","inter",w,"normal") for w in (400,500,600,700,800)])

CSS="""
@page{size:8.5in 11in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#2a0510}
body{font-family:'Inter',sans-serif;color:#2a0a10;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:8.5in;height:11in;position:relative;overflow:hidden;page-break-after:always;break-after:page}
.light{background:#f7f1e6;color:#2a0a10}
.light::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 100% 0,rgba(201,162,74,.18),transparent 45%),radial-gradient(circle at 0 100%,rgba(122,18,48,.10),transparent 40%);}
.dark{background:radial-gradient(circle at 85% 8%,#7a1230 0,#4a0a18 55%,#2d0510 100%);color:#f3e6c9}
.inner{position:absolute;inset:0;padding:.62in .7in .7in .7in;display:flex;flex-direction:column}
.kicker{font-size:8.5pt;letter-spacing:.28em;text-transform:uppercase;font-weight:700;color:#a67c1a;margin-bottom:.12in;display:flex;align-items:center;gap:.12in}
.kicker::after{content:"";height:1px;flex:1;background:linear-gradient(90deg,#c9a24a,transparent)}
.dark .kicker{color:#e8cd86}
h1{font-family:'Playfair Display',serif;font-weight:900;font-size:30pt;line-height:1.06;letter-spacing:-.01em;color:#5a0f22}
.dark h1{color:#fff}
h1 em{font-style:italic;color:#a67c1a}.dark h1 em{color:#e8cd86}
.lede{font-family:'Playfair Display',serif;font-style:italic;font-size:13pt;line-height:1.4;margin:.14in 0 .2in;color:#6b2a38;max-width:6.4in}
.dark .lede{color:#ecd9ad}
.body{columns:2;column-gap:.32in;font-size:9.4pt;line-height:1.52;text-align:left;hyphens:auto}
.body p{margin-bottom:.09in;break-inside:auto}
.body p:first-child::first-letter{font-family:'Playfair Display',serif;font-weight:900;font-size:34pt;float:left;line-height:.82;padding:.03in .06in 0 0;color:#7a1230}
.dark .body p:first-child::first-letter{color:#e8cd86}
.body h3{font-family:'Playfair Display',serif;font-size:12pt;color:#7a1230;margin:.06in 0 .05in;break-after:avoid}
.dark .body h3{color:#e8cd86}
.body.one{columns:1}
.card{border:1px solid rgba(166,124,26,.45);border-radius:10px;padding:.16in .2in;background:rgba(255,255,255,.55);margin:0 0 .16in}
.dark .card{background:rgba(255,255,255,.05);border-color:rgba(232,205,134,.4)}
.tbl td:first-child,table td:first-child{white-space:nowrap}
.au{display:flex;gap:.3in;align-items:center;margin:.05in 0 .1in}
.ph{width:2.1in;height:2.1in;border-radius:50%;padding:5px;background:linear-gradient(135deg,#e8cd86,#a67c1a);flex:none;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.ph img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.role{font-size:10.5pt;letter-spacing:.14em;text-transform:uppercase;color:#e8cd86;font-weight:600;margin-top:.1in;line-height:1.5}
.astats{display:grid;grid-template-columns:repeat(3,1fr);gap:.18in;margin:.22in 0 .18in}
.as{border-top:2px solid #c9a24a;padding-top:.08in}.as b{display:block;font-family:'Playfair Display',serif;font-size:22pt;color:#e8cd86}.as span{font-size:8.6pt;color:#ecd9ad}
.adis{border:1px solid rgba(232,205,134,.4);border-radius:10px;padding:.14in .18in;font-size:8.6pt;line-height:1.5;color:#d9c79b;background:rgba(255,255,255,.04)}
.toc{columns:2;column-gap:.4in;margin-top:.1in}
.tsec{break-after:avoid;display:flex;gap:.1in;align-items:baseline;break-inside:avoid;margin:.16in 0 .05in;font-family:'Playfair Display',serif;font-weight:900;color:#7a1230;font-size:12.5pt}
.tsec b{color:#a67c1a;font-size:15pt;min-width:.35in}
.trow{display:flex;align-items:baseline;gap:.06in;break-inside:avoid;font-size:9.4pt;line-height:1.35;padding:.025in 0 .025in .45in}
.tt{flex:none;max-width:2.55in}.td{flex:1;border-bottom:1px dotted #b08d3a;transform:translateY(-3px)}.tp{font-weight:700;color:#7a1230;font-variant-numeric:tabular-nums}
.bl{list-style:none;margin:.3in 0 0;padding:.16in .22in;background:rgba(30,4,12,.62);border:1px solid rgba(232,205,134,.35);border-radius:10px;font-size:12pt;line-height:1.9;color:#f3e6c9;max-width:4.1in;font-size:10.5pt;line-height:1.7;text-shadow:0 2px 12px rgba(0,0,0,.7)}.bl li::before{content:"◆ ";color:#e8cd86}
.xtra{display:grid;grid-template-columns:repeat(3,1fr);gap:.14in;margin-top:.14in}
.xtra>div{border-top:2px solid #c9a24a;padding-top:.07in}
.xtra h5{font-size:7.6pt;letter-spacing:.16em;text-transform:uppercase;color:#7a1230;margin-bottom:.05in}
.dark .xtra h5{color:#e8cd86}
.xtra p{font-size:8pt;line-height:1.42}
.srcl{margin-top:.1in;font-size:7.4pt;line-height:1.4;opacity:.75}
.card>svg{max-height:1.85in;width:auto;max-width:100%;display:block;margin:0 auto}
.card h4{font-size:8pt;letter-spacing:.2em;text-transform:uppercase;font-weight:700;color:#7a1230;margin-bottom:.07in}
.dark .card h4{color:#e8cd86}
.note{font-size:7.6pt;opacity:.75;line-height:1.4;margin-top:.05in}
.pred{margin-top:auto;border-radius:12px;padding:.18in .24in;background:linear-gradient(135deg,#5a0f22,#7a1230);color:#f7ecd0;border:1.5px solid #c9a24a;box-shadow:0 8px 24px rgba(74,10,24,.25);display:flex;gap:.22in;align-items:center;break-inside:avoid}
.dark .pred{background:linear-gradient(135deg,rgba(232,205,134,.16),rgba(232,205,134,.06))}
.pred .tag{font-size:7.5pt;letter-spacing:.24em;text-transform:uppercase;font-weight:800;color:#e8cd86;margin-bottom:.05in}
.pred .claim{font-family:'Playfair Display',serif;font-weight:700;font-size:13.5pt;line-height:1.22;color:#fff;margin-bottom:.06in}
.pred .det{font-size:8.6pt;line-height:1.45;color:#ecd9ad}
.pred .g{flex:0 0 .95in;text-align:center;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#e8cd86}
.stats{display:flex;gap:.2in;margin:.02in 0 .2in}
.stat{flex:1;border-top:3px solid #c9a24a;padding-top:.08in}
.stat b{display:block;font-family:'Playfair Display',serif;font-weight:900;font-size:25pt;color:#7a1230;line-height:1}
.dark .stat b{color:#e8cd86}
.stat span{display:block;font-size:8pt;line-height:1.35;margin-top:.05in;opacity:.85}
.stat i{display:block;font-size:7pt;opacity:.6;margin-top:.03in;font-style:normal}
.foot{position:absolute;left:.7in;right:.7in;bottom:.3in;display:flex;justify-content:space-between;font-size:7pt;letter-spacing:.2em;text-transform:uppercase;opacity:.65;z-index:2}
.foot b{color:#a67c1a}.dark .foot b{color:#e8cd86}
table{width:100%;border-collapse:collapse;font-size:8.6pt}
th{font-size:7.4pt;letter-spacing:.14em;text-transform:uppercase;text-align:left;padding:.07in .09in;background:#5a0f22;color:#e8cd86}
td{padding:.075in .09in;border-bottom:1px solid rgba(90,15,34,.18);vertical-align:top;line-height:1.35}
tr:nth-child(even) td{background:rgba(201,162,74,.09)}
.dark th{background:rgba(232,205,134,.18)}.dark td{border-color:rgba(232,205,134,.2)}.dark tr:nth-child(even) td{background:rgba(255,255,255,.04)}
td.n{font-family:'Playfair Display',serif;font-weight:900;color:#7a1230;font-size:11pt}.dark td.n{color:#e8cd86}
.pill{display:inline-block;padding:.015in .07in;border-radius:20px;font-size:7pt;font-weight:700;letter-spacing:.08em;background:#7a1230;color:#f7ecd0}
.pill.g{background:#c9a24a;color:#2a0a10}.pill.r{background:#a02030}.pill.n{background:#6b6b6b}
/* portada */
.cover{background:#2d0510}
.cover .art{position:absolute;inset:0;background-size:cover;background-position:center}
.cover .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(45,5,16,.1) 0%,rgba(45,5,16,.0) 40%,rgba(45,5,16,.65) 100%)}
.cover .t{position:absolute;left:.75in;top:.8in;right:.75in}
.cover .mast{font-size:9pt;letter-spacing:.42em;text-transform:uppercase;color:#e8cd86;font-weight:700}
.cover .big{font-family:'Playfair Display',serif;font-weight:900;font-size:88pt;line-height:.9;color:#fff;margin:.22in 0 .1in;letter-spacing:-.02em;text-shadow:0 4px 30px rgba(0,0,0,.4)}
.cover .big span{display:block;color:#e8cd86;font-style:italic;font-weight:400;font-size:62pt}
.cover .sub{font-family:'Playfair Display',serif;font-style:italic;font-size:16pt;color:#f3e6c9;max-width:5in;line-height:1.3}
.cover .b{position:absolute;left:.75in;right:.75in;bottom:.7in;display:flex;justify-content:space-between;align-items:flex-end;color:#f3e6c9}
.cover .b .l{font-size:9pt;letter-spacing:.24em;text-transform:uppercase;line-height:1.8}
.cover .b .l b{color:#e8cd86}
.cover .seal{width:1.15in;height:1.15in;border:2px solid #e8cd86;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Playfair Display',serif;font-weight:900;color:#e8cd86;font-size:9pt;line-height:1.2;letter-spacing:.06em;background:rgba(45,5,16,.45)}
/* divider */
.div{background:#2d0510}.div .art{position:absolute;inset:0;background-size:cover}
.div .art::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(45,5,16,.55),rgba(45,5,16,.25) 40%,rgba(45,5,16,.75))}
.div .c{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 .9in}
.div .num{font-family:'Playfair Display',serif;font-weight:900;font-size:190pt;line-height:.8;color:transparent;-webkit-text-stroke:2px #e8cd86;opacity:.9}
.div h2{font-family:'Playfair Display',serif;font-weight:900;font-size:44pt;line-height:1.02;color:#fff;margin:.3in 0 .15in}
.div h2 em{color:#e8cd86;font-weight:400}
.div p{font-family:'Playfair Display',serif;font-style:italic;font-size:14.5pt;color:#f3e6c9;max-width:5.4in;line-height:1.4;border-left:3px solid #c9a24a;padding-left:.2in}
.div .rule{width:1.2in;height:3px;background:#c9a24a;margin-top:.3in}
.ten{display:grid;grid-template-columns:1fr 1fr;gap:.12in .22in;margin-top:.12in}
.ten div{display:flex;gap:.12in;align-items:flex-start;padding:.1in .12in;border:1px solid rgba(232,205,134,.35);border-radius:8px;background:rgba(255,255,255,.04)}
.ten b{font-family:'Playfair Display',serif;font-weight:900;font-size:21pt;color:#e8cd86;line-height:1;flex:0 0 .38in}
.ten span{font-size:8.4pt;line-height:1.35;color:#f3e6c9}.ten span strong{display:block;color:#fff;font-size:9.2pt;margin-bottom:.02in}
.quote{font-family:'Playfair Display',serif;font-style:italic;font-size:17pt;line-height:1.28;color:#7a1230;border-left:4px solid #c9a24a;padding:.04in 0 .04in .2in;margin:.14in 0}
.dark .quote{color:#f3e6c9}
.sign{font-family:'Playfair Display',serif;font-style:italic;font-size:15pt;margin-top:.1in;color:#7a1230}.dark .sign{color:#e8cd86}
ul.ck{list-style:none}ul.ck li{padding:.05in 0 .05in .26in;position:relative;font-size:9.4pt;line-height:1.45;border-bottom:1px solid rgba(90,15,34,.12)}
ul.ck li::before{content:"◆";position:absolute;left:0;color:#c9a24a;font-size:8pt;top:.075in}
"""

def pg(content, theme, n, total, label, extra=""):
    return f'<section class="page {theme} {extra}"><div class="inner">{content}</div><div class="foot"><span><b>{label}</b></span><span>{n:02d} / {total:02d}</span></div></section>'

def para(ps): return "".join(f"<p>{p}</p>" for p in ps)

def render_page(p, n, total, label, T):
    t=p["t"]; theme=p.get("theme","light")
    if t=="cover":
        return f'''<section class="page cover"><div class="art" style="background-image:url(data:image/png;base64,{b64(os.path.join(ROOT,"art/cover.png"))})"></div><div class="shade"></div>
<div class="t"><div class="mast">{p["mast"]}</div><div class="big">Year<br>Ahead<span>2027</span></div><div class="sub">{p["sub"]}</div></div>
<div class="b"><div class="l"><b>{p["by"]}</b><br>{p["edition"]}<br>jgonzalez.app</div><div class="seal">{p["seal"]}</div></div></section>'''
    if t=="divider":
        return f'''<section class="page div"><div class="art" style="background-image:url(data:image/png;base64,{b64(os.path.join(ROOT,"art/divider.png"))});background-position:{p.get("pos","center")}"></div>
<div class="c"><div class="num">{p["num"]}</div><h2>{p["title"]}</h2><p>{p["sub"]}</p><div class="rule"></div></div><div class="foot" style="color:#e8cd86"><span><b>{label}</b></span><span>{n:02d} / {total:02d}</span></div></section>'''
    if t=="toc":
        rows=""
        for e in p["entries"]:
            if e["sec"]: rows+=f'<div class="tsec"><b>{e["num"]}</b><span>{e["title"]}</span></div>'
            else: rows+=f'<div class="trow"><span class="tt">{e["title"]}</span><span class="td"></span><span class="tp">{e["page"]:02d}</span></div>'
        return f'''<section class="page light"><div class="inner"><div class="kicker">{p["kicker"]}</div><h1>{p["title"]}</h1><div class="lede">{p["lede"]}</div><div class="toc">{rows}</div></div>
<div class="foot"><span><b>{label}</b></span><span>{n:02d} / {total:02d}</span></div></section>'''
    if t=="back":
        lk="".join(f"<li>{x}</li>" for x in p["links"])
        return f'''<section class="page cover"><div class="art" style="background-image:url(data:image/png;base64,{b64(os.path.join(ROOT,"art/cover.png"))})"></div><div class="shade"></div>
<div class="t" style="top:.8in"><div class="mast">{p["mast"]}</div><div class="big" style="font-size:40pt;line-height:1;max-width:4.6in">{p["title"]}</div><div class="sub">{p["sub"]}</div>
<ul class="bl">{lk}</ul></div><div class="b"><div class="l" style="max-width:5.6in;letter-spacing:.04em;text-transform:none;font-size:7.8pt;line-height:1.55;opacity:.85">{p["disclaimer"]}</div><div class="seal">{p["seal"]}</div></div></section>'''
    if t=="author":
        st="".join(f'<div class="as"><b>{v}</b><span>{l}</span></div>' for v,l in p["stats"])
        return f'''<section class="page dark"><div class="inner"><div class="kicker">{p["kicker"]}</div>
<div class="au"><div class="ph"><img src="data:image/jpeg;base64,{b64(os.path.join(ROOT,"art/autor.jpg"))}"></div>
<div class="ai"><h1>{p["title"]}</h1><div class="role">{p["role"]}</div></div></div>
<div class="lede">{p["lede"]}</div><div class="body one" style="columns:1;font-size:10.2pt;line-height:1.6">{para(p["body"])}</div>
<div class="astats">{st}</div><div class="adis">{p["disclaimer"]}</div></div>
<div class="foot"><span><b>{label}</b></span><span>{n:02d} / {total:02d}</span></div></section>'''
    c=f'<div class="kicker">{p["kicker"]}</div><h1>{p["title"]}</h1>'
    if p.get("lede"): c+=f'<div class="lede">{p["lede"]}</div>'
    if t=="letter":
        c+=f'<div class="body one" style="columns:1;font-size:10.4pt;line-height:1.62">{para(p["body"])}</div>'
        if p.get("quote"): c+=f'<div class="quote">{p["quote"]}</div>'
        c+=f'<div class="sign">{p["sign"]}</div>'
    elif t=="ten":
        c+='<div class="ten">'+"".join(f'<div><b>{i+1}</b><span><strong>{h}</strong>{d}</span></div>' for i,(h,d) in enumerate(p["items"]))+'</div>'
        if p.get("note"): c+=f'<div class="note">{p["note"]}</div>'
        if p.get("body"): c+=f'<div class="body one" style="columns:1;margin-top:.18in;font-size:9.6pt;line-height:1.55">{para(p["body"])}</div>'
    elif t=="table":
        c+='<table><tr>'+"".join(f'<th>{h}</th>' for h in p["head"])+'</tr>'+"".join('<tr>'+"".join(f'<td class="{"n" if j==0 and p.get("numcol") else ""}">{x}</td>' for j,x in enumerate(r))+'</tr>' for r in p["rows"])+'</table>'
        if p.get("note"): c+=f'<div class="note">{p["note"]}</div>'
        if p.get("body"): c+=f'<div class="body" style="margin-top:.16in">{para(p["body"])}</div>'
    elif t=="list":
        c+='<ul class="ck">'+"".join(f'<li>{x}</li>' for x in p["items"])+'</ul>'
        if p.get("body"): c+=f'<div class="body" style="margin-top:.16in">{para(p["body"])}</div>'
    else: # article
        if p.get("stats"):
            c+='<div class="stats">'+"".join(f'<div class="stat"><b>{v}</b><span>{l}</span>{"<i>"+s+"</i>" if s else ""}</div>' for v,l,s in p["stats"])+'</div>'
        if p.get("chart"):
            ch=p["chart"]; c+=f'<div class="card"><h4>{ch["title"]}</h4>{ch["svg"]}'+(f'<div class="note">{ch["note"]}</div>' if ch.get("note") else "")+'</div>'
        if p.get("quote"): c+=f'<div class="quote">{p["quote"]}</div>'
        if p.get("body"): c+=f'<div class="body">{para(p["body"])}</div>'
    if p.get("how"):
        c+=f'<div class="xtra"><div><h5>{T["x_how"]}</h5><p>{p["how"]}</p></div><div><h5>{T["x_counter"]}</h5><p>{p["counter"]}</p></div><div><h5>{T["x_watch"]}</h5><p>{p["watch"]}</p></div></div>'
    if p.get("src"): c+=f'<div class="srcl"><b>{T["x_src"]}</b> {p["src"]}</div>'
    if p.get("pred"):
        pr=p["pred"]; det="<br>".join(pr.get("lines",[]))
        g=f'<div class="g">{gauge(pr["prob"])}<br>{pr.get("glabel",T["prob"])}</div>' if pr.get("prob") is not None else ""
        c+=f'<div class="pred"><div style="flex:1"><div class="tag">{T["pred_tag"]}</div><div class="claim">{pr["claim"]}</div><div class="det">{det}</div></div>{g}</div>'
    return pg(c,theme,n,total,label)

ENCSS=".en .body{font-size:8.9pt;line-height:1.4}.en .xtra p{font-size:7.7pt;line-height:1.38}.en .card>svg{max-height:1.6in}.en .srcl{font-size:7pt}.en .lede{font-size:12.4pt}"
def strip(s): return re.sub(r"<[^>]+>","",s.replace("<br>"," ")).replace("&amp;","&")
def build(lang):
    mod=importlib.import_module(f"content_{lang}")
    pages=mod.PAGES; T=mod.T; total=len(pages)
    ids={p["id"]:i+1 for i,p in enumerate(pages) if p.get("id")}
    for p in pages:
        if p["t"]=="toc":
            ents=[dict(sec=True,num="·",title=T["intro"])]
            for i,q in enumerate(pages):
                if q["t"]=="divider": ents.append(dict(sec=True,num=q["num"],title=strip(q["title"])))
                elif q["t"] in("cover","back","toc"): continue
                else:
                    ents.append(dict(sec=False,title=q.get("toc") or strip(q["title"]),page=i+1))
            p["entries"]=ents
    body="".join(render_page(p,i+1,total,T["foot"],T) for i,p in enumerate(pages))
    body=re.sub(r"\[\[p:(\w+)\]\]",lambda m:str(ids[m.group(1)]),body)
    h=f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><title>{T["doc_title"]}</title><style>{FONTS}{CSS}{ENCSS}</style></head><body class="{lang}">{body}</body></html>'
    h=h.replace('{{COMUNIA}}','data:image/jpeg;base64,'+b64(os.path.join(ROOT,'art','comunia.jpg')))
    out=os.path.join(ROOT,f"year-ahead-2027-{lang}.html"); open(out,"w",encoding="utf-8").write(h); print(out,total,"pages"); return out

if __name__=="__main__":
    for l in (sys.argv[1:] or ["es"]): build(l)
