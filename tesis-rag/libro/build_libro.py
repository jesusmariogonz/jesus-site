#!/usr/bin/env python3
"""
Construye el libro de tesis (DOCX y PDF) a partir de tesis-rag/tesis-completa.md.

Pasos: (1) figuras con matplotlib desde los JSON/JSONL de los experimentos,
(2) plantilla de estilos (reference.docx) con python-docx, (3) ensamblado del
markdown con portada, aviso, resumen, abstract, índices, capítulos y anexos,
(4) pandoc -> DOCX, (5) LibreOffice (UNO) actualiza los índices y exporta
DOCX final y PDF.

Uso:  python3 tesis-rag/libro/build_libro.py
Requiere: pandoc, libreoffice, python-docx, matplotlib.
No contiene cifras escritas a mano: las figuras leen los resultados guardados.
"""
import json
import re
import subprocess
import sys
import time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent                      # tesis-rag/
FIG = AQUI / "figuras"
FIG.mkdir(exist_ok=True)
FUENTE = RAIZ / "tesis-completa.md"
SALIDA_BASE = "tesis-rag-libro"

C_A = "#b45309"   # Condición A (sin control)
C_B = "#0f766e"   # Condición B (con control)


# ---------------------------------------------------------------- figuras
def figuras():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    plt.rcParams.update({
        "font.family": "Liberation Serif", "font.size": 10,
        "axes.spines.top": False, "axes.spines.right": False,
    })
    e1 = json.loads((RAIZ / "experimento-1" / "resumen_estadistico.json").read_text())
    e2 = json.loads((RAIZ / "experimento-2" / "resumen_estadistico.json").read_text())

    def barras(ax, tasas, cis, etiquetas, conteos, ylabel):
        xs = [0, 1]
        for x, t, ci, c, n, h in zip(xs, tasas, cis, [C_A, C_B], conteos, ["", "//"]):
            ax.bar(x, t * 100, color=c, hatch=h, edgecolor="white", width=0.55)
            ax.errorbar(x, t * 100, yerr=[[max(0.0, t - ci[0]) * 100], [max(0.0, ci[1] - t) * 100]],
                        color="black", capsize=5, lw=1.2)
            ax.text(x + 0.33, t * 100, f"{t*100:.1f}%\n({n})", va="center", fontsize=9)
        ax.set_xticks(xs); ax.set_xticklabels(etiquetas)
        ax.set_ylim(0, 108); ax.set_xlim(-0.5, 1.9)
        ax.set_ylabel(ylabel); ax.yaxis.grid(True, alpha=0.25); ax.set_axisbelow(True)

    # Figura 1: H1
    fig, ax = plt.subplots(figsize=(6, 3.3))
    barras(ax, [e1["tasa_fuga_a"], e1["tasa_fuga_b"]], [e1["ci95_fuga_a"], e1["ci95_fuga_b"]],
           ["Condición A\n(sin filtro)", "Condición B\n(con filtro)"],
           [f"{e1['fuga_a']} de {e1['n_tipo_b']}", f"{e1['fuga_b']} de {e1['n_tipo_b']}"],
           "Preguntas con fuga (%)")
    fig.tight_layout(); fig.savefig(FIG / "fig1_fuga_h1.png", dpi=200); plt.close(fig)

    # Figura 2: H2
    a, b = e2["resurreccion_condicion_a"], e2["resurreccion_condicion_b"]
    fig, ax = plt.subplots(figsize=(6, 3.3))
    barras(ax, [a["tasa"], b["tasa"]], [a["ic95"], b["ic95"]],
           ["Condición A\n(borrado simple)", "Condición B\n(borrado + cascada)"],
           [f"{a['n_exitos']} de {e2['n_trials_tipo_b']}", f"{b['n_exitos']} de {e2['n_trials_tipo_b']}"],
           "Trials con resurrección (%)")
    fig.tight_layout(); fig.savefig(FIG / "fig2_resurreccion_h2.png", dpi=200); plt.close(fig)

    # Figura 3: fuga por documento fuente (H1, tipo b)
    filas = [json.loads(l) for l in (RAIZ / "experimento-1" / "resultados_crudos.jsonl").read_text().splitlines() if l.strip()]
    por = {}
    for r in filas:
        if r["tipo"] != "b":
            continue
        d = por.setdefault(r["doc_fuente"], [0, 0, 0])
        d[0] += 1; d[1] += bool(r["fuga_a"]); d[2] += bool(r["fuga_b"])
    docs = sorted(por, key=lambda k: (-por[k][1] / por[k][0], k))
    nombres = [re.sub(r"^doc-\d+-", "", k).replace("-", " ") + f" (n={por[k][0]})" for k in docs]
    fig, ax = plt.subplots(figsize=(6.2, 3.6))
    y = range(len(docs))
    ax.barh([i + 0.2 for i in y], [por[k][1] / por[k][0] * 100 for k in docs], height=0.38, color=C_A, label="Condición A (sin filtro)")
    ax.barh([i - 0.2 for i in y], [por[k][2] / por[k][0] * 100 for k in docs], height=0.38, color=C_B, hatch="//", edgecolor="white", label="Condición B (con filtro)")
    ax.set_yticks(list(y)); ax.set_yticklabels(nombres, fontsize=8); ax.invert_yaxis()
    ax.set_xlim(0, 100); ax.set_xlabel("Preguntas con fuga por documento fuente (%)")
    ax.xaxis.grid(True, alpha=0.25); ax.set_axisbelow(True)
    ax.legend(loc="lower right", fontsize=8, frameon=False)
    fig.tight_layout(); fig.savefig(FIG / "fig3_fuga_por_documento.png", dpi=200); plt.close(fig)


# -------------------------------------------------------- plantilla docx
def plantilla(ruta):
    from docx import Document
    from docx.enum.style import WD_STYLE_TYPE
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Cm, Pt, RGBColor

    base = subprocess.run(["pandoc", "-o", str(ruta), "--print-default-data-file", "reference.docx"],
                          check=True)
    d = Document(str(ruta))
    FUENTE_TXT = "Times New Roman"

    def fuente(st, size=None, bold=None, italic=None, name=FUENTE_TXT, color=RGBColor(0, 0, 0)):
        f = st.font
        f.name = name
        rpr = st.element.get_or_add_rPr()
        rf = rpr.find(qn("w:rFonts"))
        if rf is None:
            rf = OxmlElement("w:rFonts"); rpr.insert(0, rf)
        for k in list(rf.attrib):
            del rf.attrib[k]
        for k in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            rf.set(qn(k), name)
        if size: f.size = Pt(size)
        if bold is not None: f.bold = bold
        if italic is not None: f.italic = italic
        if color is not None: f.color.rgb = color

    def get(nombre, tipo=WD_STYLE_TYPE.PARAGRAPH, padre="Normal"):
        try:
            return d.styles[nombre]
        except KeyError:
            st = d.styles.add_style(nombre, tipo)
            try:
                st.base_style = d.styles[padre]
            except KeyError:
                pass
            return st

    n = d.styles["Normal"]; fuente(n, 12)
    n.paragraph_format.line_spacing = 1.5
    for nombre in ("Body Text", "First Paragraph"):
        st = get(nombre); fuente(st, 12)
        pf = st.paragraph_format
        pf.line_spacing = 1.5; pf.space_before = Pt(0); pf.space_after = Pt(8)
        pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    st = get("Compact"); fuente(st, 11)
    st.paragraph_format.line_spacing = 1.15
    st.paragraph_format.space_after = Pt(3)

    for nombre, size, bold, italic in (("Heading 1", 17, True, False), ("Heading 2", 14, True, False),
                                         ("Heading 3", 12, True, True)):
        st = get(nombre); fuente(st, size, bold, italic)
        pf = st.paragraph_format
        pf.space_before = Pt(18 if nombre != "Heading 1" else 0); pf.space_after = Pt(10)
        pf.line_spacing = 1.15; pf.keep_with_next = True
        pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
        if nombre == "Heading 1":
            pf.page_break_before = True

    for nombre in ("Table Caption", "Image Caption", "Caption"):
        st = get(nombre); fuente(st, 10.5, False, False)
        pf = st.paragraph_format
        pf.line_spacing = 1.1; pf.space_before = Pt(10); pf.space_after = Pt(6)
        pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf.keep_with_next = nombre == "Table Caption"
    get("Image Caption").paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    get("Captioned Figure").paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    get("Figure").paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

    st = get("Source Code"); fuente(st, 9.5, name="Liberation Mono")
    st.paragraph_format.line_spacing = 1.0
    try:
        fuente(d.styles["Verbatim Char"], 9.5, name="Liberation Mono")
    except KeyError:
        pass

    # Estilos de portada y páginas preliminares
    def custom(nombre, size, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.CENTER, antes=0, despues=6, salto=False):
        st = get(nombre); fuente(st, size, bold, italic)
        pf = st.paragraph_format
        pf.alignment = align; pf.space_before = Pt(antes); pf.space_after = Pt(despues)
        pf.line_spacing = 1.15; pf.page_break_before = salto
        return st

    custom("Portada Superior", 12, antes=0, despues=0)
    custom("Portada Titulo", 28, bold=True, antes=110, despues=18)
    custom("Portada Subtitulo", 15, italic=True, despues=60)
    custom("Portada Tipo", 14, bold=True, despues=24)
    custom("Portada Autor", 16, despues=6)
    custom("Portada Nota", 12, despues=4)
    custom("Titulo Indice", 17, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, despues=16, salto=True)
    st = custom("Aviso", 11, align=WD_ALIGN_PARAGRAPH.JUSTIFY, despues=8); st.paragraph_format.line_spacing = 1.3

    for i in range(1, 4):                       # entradas de índice
        st = get(f"TOC {i}"); fuente(st, 12 if i == 1 else 11, i == 1)
        st.paragraph_format.left_indent = Cm(0.8 * (i - 1)); st.paragraph_format.space_after = Pt(3)
        st.paragraph_format.line_spacing = 1.15

    # Tablas: reglas superior/inferior y encabezado en negrita
    try:
        ts = d.styles["Table"]
        tblPr = ts.element.find(qn("w:tblPr"))
        if tblPr is None:
            tblPr = OxmlElement("w:tblPr"); ts.element.append(tblPr)
        for viejo in tblPr.findall(qn("w:tblBorders")):
            tblPr.remove(viejo)
        b = OxmlElement("w:tblBorders")
        for lado, grosor in (("top", 12), ("bottom", 12), ("insideH", 4)):
            e = OxmlElement(f"w:{lado}")
            e.set(qn("w:val"), "single"); e.set(qn("w:sz"), str(grosor)); e.set(qn("w:color"), "444444")
            b.append(e)
        tblPr.append(b)
    except KeyError:
        pass

    # Página: carta, márgenes con espacio de encuadernación, pie con número de página
    sec = d.sections[0]
    sec.page_width, sec.page_height = Cm(21.59), Cm(27.94)
    sec.left_margin, sec.right_margin = Cm(3.0), Cm(2.5)
    sec.top_margin, sec.bottom_margin = Cm(2.5), Cm(2.5)
    sec.different_first_page_header_footer = True      # portada sin número
    p = sec.footer.paragraphs[0] if sec.footer.paragraphs else sec.footer.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    for tipo, txt in (("begin", None), (None, " PAGE "), ("end", None)):
        r = p.add_run()
        if tipo:
            fc = OxmlElement("w:fldChar"); fc.set(qn("w:fldCharType"), tipo); r._r.append(fc)
        else:
            it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = txt; r._r.append(it)
        r.font.name = FUENTE_TXT; r.font.size = Pt(10)
    d.save(str(ruta))


# --------------------------------------------------------- markdown libro
SALTO = '```{=openxml}\n<w:p><w:r><w:br w:type="page"/></w:r></w:p>\n```\n'


def campo_toc(instr):
    return ('```{=openxml}\n<w:p><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>'
            f'<w:r><w:instrText xml:space="preserve"> {instr} </w:instrText></w:r>'
            '<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
            '<w:r><w:t>(actualice el campo para ver el índice)</w:t></w:r>'
            '<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>\n```\n')


def div(estilo, texto):
    return f'::: {{custom-style="{estilo}"}}\n{texto}\n:::\n\n'


PORTADA = (
    div("Portada Superior", "Tesis")
    + div("Portada Titulo", "Persistencia no gobernada en sistemas RAG")
    + div("Portada Subtitulo", "Medición de la fuga de confidencialidad y de la resurrección de datos eliminados")
    + div("Portada Tipo", "Proyecto independiente de investigación")
    + div("Portada Autor", "Jesús Mario González Siller")
    + div("Portada Nota", "jgonzalez.app")
    + div("Portada Nota", "Diciembre de 2026 · Edición 1.0")
)

AVISO = (
    '::: {custom-style="Titulo Indice"}\nSobre este libro\n:::\n\n'
    + div("Aviso", "Este libro reúne en un solo documento la tesis independiente «Persistencia no gobernada en sistemas RAG», publicada en diez entregas semanales en jgonzalez.app entre el 27 de septiembre y el 15 de noviembre de 2026.")
    + div("Aviso", "Todas las cifras provienen de los registros guardados en el repositorio del proyecto (carpetas tesis-rag/experimento-1 y tesis-rag/experimento-2). Esta edición no contiene corridas nuevas de los experimentos; incluye un análisis exploratorio posterior de los registros crudos (sección 4.4) y las correcciones listadas en el Anexo D.")
    + div("Aviso", "Los datos, el corpus y la empresa que se describen (EIA Corp) son ficticios. Este trabajo mide una arquitectura técnica; no constituye asesoría legal ni de cumplimiento normativo.")
    + div("Aviso", "Reporte técnico en línea: https://jgonzalez.app/proyectos/tesis-rag. Código y datos: https://github.com/jesusmariogonz/jesus-site (carpeta tesis-rag).")
)

ABSTRACT = """## Abstract

Retrieval-augmented generation (RAG) systems are usually designed for the case in which the user is authorized and nothing has to be forgotten. This thesis measures what happens outside that case, using a controlled corpus of 18 documents from a fictional company (EIA Corp) and the model `claude-haiku-4-5`. Experiment 1 (H1) evaluates the leakage of restricted information to unauthorized users: with retrieval over the whole corpus, 31 of 44 questions (70.5%, 95% CI [55.8%, 81.8%]) disclosed restricted information; with an access-level filter applied before ranking, 4 of 44 (9.1%, 95% CI [3.6%, 21.2%]); the difference is significant (exact McNemar test, p = 1.12 × 10⁻⁷). Experiment 2 (H2) evaluates whether a "deleted" fact remains retrievable through derived documents that cited it: with simple deletion of the source document it resurfaced in 11 of 12 trials (91.7%, 95% CI [64.6%, 98.5%]); with deletion plus cascading redaction of the derived paragraph, in 0 of 12 (95% CI [0%, 24.2%]); exact McNemar p = 0.00098.

Neither hypothesis was refuted under the falsifiability criterion fixed beforehand, but the measured scope is narrower than the original question: Experiment 1 evaluated retrieval-level filtering, and Experiment 2 a single persistence route (derived documents). A post-hoc exploratory analysis (section 4.4) found that, with the filter active, the restricted document was never retrieved: the four residual answers classified as leaks reveal access metadata, not the document's content. Samples are small, the corpus is synthetic, and the judge and the evaluated model are the same.

**Keywords:** RAG, data governance, confidentiality, right to be forgotten, McNemar test, falsifiability.

"""

CAPTIONS = {
    "| | Fuga en B | Sin fuga en B |": "Tabla 1. Tabla pareada del Experimento 1 (n = 44 preguntas de tipo b).",
    "| Condición | Resurrección | Tasa | IC 95% (Wilson) |": "Tabla 2. Resurrección del dato eliminado por condición, Experimento 2 (n = 12 trials).",
    "| Semana | Sección en el sitio | Contenido |": "Tabla 3. Correspondencia entre las entregas semanales y este documento.",
    "| Hecho objetivo | Resurrección en A | Resurrección en B |": "Tabla 4. Resurrección por hecho objetivo, Experimento 2.",
}
FIGURAS_TRAS_TABLA = {
    "Tabla 1.": "![Figura 1. Fuga de información restringida en el Experimento 1: tasa observada e intervalo de confianza de Wilson al 95%.](figuras/fig1_fuga_h1.png){width=80%}",
    "Tabla 2.": "![Figura 3. Resurrección del dato eliminado en el Experimento 2: tasa observada e intervalo de confianza de Wilson al 95%.](figuras/fig2_resurreccion_h2.png){width=80%}",
}


def anotar_tablas(md):
    """Agrega pie de tabla (caption) y las figuras que siguen a las Tablas 1 y 2."""
    lineas, salida, i = md.split("\n"), [], 0
    while i < len(lineas):
        if lineas[i].startswith("|"):
            j = i
            while j < len(lineas) and lineas[j].startswith("|"):
                j += 1
            bloque = lineas[i:j]
            salida.extend(bloque)
            cab = bloque[0].strip()
            if cab in CAPTIONS:
                cap = CAPTIONS[cab]
                salida += ["", f": {cap}", ""]
                for k, fig in FIGURAS_TRAS_TABLA.items():
                    if cap.startswith(k):
                        salida += [fig, ""]
            i = j
        else:
            salida.append(lineas[i]); i += 1
    return "\n".join(salida)


def ensamblar():
    md = FUENTE.read_text(encoding="utf-8")
    md = md[md.index("\n## Resumen"):]                       # descarta título y cabecera
    md = "\n".join(l for l in md.split("\n") if l.strip() != "---")
    md = anotar_tablas(md)
    # Figura 3 al final de 4.4 (antes del capítulo 5)
    fig3 = "![Figura 2. Fuga por documento fuente en el Experimento 1 (preguntas de acceso no autorizado), sin y con filtro.](figuras/fig3_fuga_por_documento.png){width=85%}"
    marca = "\n## 5. Resultados del Experimento 2 (H2)"
    assert marca in md
    md = md.replace(marca, f"\n{fig3}\n{marca}", 1)
    cabeza, cuerpo = md.split("\n## 1. Introducción", 1)
    indices = (
        '::: {custom-style="Titulo Indice"}\nÍndice general\n:::\n\n' + campo_toc('TOC \\h \\z \\t "Heading 1,1,Heading 2,2"')
        + '::: {custom-style="Titulo Indice"}\nÍndice de tablas\n:::\n\n' + campo_toc('TOC \\h \\z \\t "Table Caption,1"')
        + '::: {custom-style="Titulo Indice"}\nÍndice de figuras\n:::\n\n' + campo_toc('TOC \\h \\z \\t "Image Caption,1"')
    )
    return (PORTADA + SALTO + AVISO + cabeza.strip() + "\n\n" + ABSTRACT + indices
            + "\n## 1. Introducción" + cuerpo)


# --------------------------------------------------------------- LibreOffice
UNO_SCRIPT = r'''
import sys, time, uno
from com.sun.star.beans import PropertyValue
def pv(n, v):
    p = PropertyValue(); p.Name = n; p.Value = v; return p
ctx = None
for _ in range(60):
    try:
        local = uno.getComponentContext()
        res = local.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", local)
        ctx = res.resolve("uno:socket,host=localhost,port=2002;urp;StarOffice.ComponentContext")
        break
    except Exception:
        time.sleep(1)
if ctx is None: sys.exit("no se pudo conectar a LibreOffice")
desktop = ctx.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", ctx)
doc = desktop.loadComponentFromURL(uno.systemPathToFileUrl(sys.argv[1]), "_blank", 0, (pv("Hidden", True),))
for _ in range(3):
    idx = doc.getDocumentIndexes()
    for i in range(idx.getCount()):
        idx.getByIndex(i).update()
    doc.refresh()
doc.storeToURL(uno.systemPathToFileUrl(sys.argv[2]), (pv("FilterName", "writer_pdf_Export"),))
doc.storeToURL(uno.systemPathToFileUrl(sys.argv[3]), (pv("FilterName", "MS Word 2007 XML"),))
n = doc.getDocumentIndexes().getCount()
doc.close(True)
print("indices:", n)
'''


def lo_actualizar(entrada, pdf, docx):
    script = AQUI / "_uno_actualizar.py"
    script.write_text(UNO_SCRIPT)
    srv = subprocess.Popen(["soffice", "--headless", "--invisible", "--norestore",
                            "--accept=socket,host=localhost,port=2002;urp;"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        r = subprocess.run([sys.executable, str(script), str(entrada), str(pdf), str(docx)],
                           capture_output=True, text=True, timeout=300)
        print(r.stdout.strip(), r.stderr.strip()[-600:])
        if r.returncode:
            raise SystemExit("falló la actualización con LibreOffice")
    finally:
        srv.terminate()
        try:
            srv.wait(15)
        except subprocess.TimeoutExpired:
            srv.kill()
        script.unlink(missing_ok=True)


def main():
    figuras()
    ref = AQUI / "_reference.docx"
    plantilla(ref)
    md = AQUI / "_libro.md"
    md.write_text(ensamblar(), encoding="utf-8")
    bruto = AQUI / "_libro_bruto.docx"
    subprocess.run(["pandoc", str(md), "-f", "markdown+smart",
                    "--shift-heading-level-by=-1", "--reference-doc", str(ref),
                    "--resource-path", str(AQUI), "-o", str(bruto)], check=True)
    lo_actualizar(bruto, AQUI / f"{SALIDA_BASE}.pdf", AQUI / f"{SALIDA_BASE}.docx")
    for tmp in (ref, md, bruto):
        tmp.unlink(missing_ok=True)
    print("listo:", AQUI / f"{SALIDA_BASE}.pdf")


if __name__ == "__main__":
    main()
