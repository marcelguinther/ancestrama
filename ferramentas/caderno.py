"""Folhas de nomes, pôster e índice por país da composição Atlântico."""

import base64
import io

from pypdf import PdfReader, PdfWriter
from pypdf.annotations import Link
from reportlab.lib.colors import HexColor as C
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


def imprimir(t, perfil, privado, pdf):
    for k, f in [("r", "Arial"), ("b", "Arial Bold"), ("d", "DIN Condensed Bold")]:
        fm.registerFont(TTFont(k, "/System/Library/Fonts/Supplemental/" + f + ".ttf"))
    dark = "#112f42"
    paper = "#f5f8fa"
    muted = "#476175"

    def txt(x, y, t, sz, font="b", color=dark, center=True, maxw=320):
        sz = min(sz, maxw / fm.stringWidth(t, font, 1))
        c.setFillColor(C(color))
        c.setFont(font, sz)
        (c.drawCentredString if center else c.drawString)(x, H - y, t)

    def wire(y):
        c.setStrokeColor(C(color))
        c.setLineWidth(1.65)
        c.setLineJoin(1)
        c.line(87, H - y, 87, H - y - 13)
        c.line(258, H - y, 258, H - y - 13)
        c.line(87, H - y - 13, 258, H - y - 13)
        c.line(172.5, H - y - 13, 172.5, H - y - 27)
        c.setFillColor(C(color))
        c.circle(172.5, H - y - 13, 3, fill=1, stroke=0)

    def node(x, y, name, sub, tag, wide=False):
        w = 230 if wide else 157
        c.setFillColor(C("#ffffff"))
        c.setStrokeColor(C(color))
        c.setLineWidth(1)
        c.roundRect(x - w / 2, H - y - 83, w, 83, 8, fill=1, stroke=1)
        txt(x, y + 20, tag, 8.7, "b", muted, maxw=w - 10)
        txt(x, y + 42, name, 14.5, "b", dark, maxw=w - 12)
        txt(x, y + 63, sub, 12.6, "b", color, maxw=w - 12)

    pages = perfil["grupos"]
    urls = perfil["links"]
    imgs = {
        key: ImageReader(io.BytesIO(base64.b64decode(f.split(",")[1])))
        for key, f in perfil["bandeiras"].items()
    }
    keys = [a for page in pages for a, b, d in page["items"]]
    original = PdfReader(t / "miolo.pdf")
    out = PdfWriter(clone_from=original)
    poster = PdfReader(t / "arvore.pdf").pages[0]
    W, H = map(
        float, [original.pages[0].mediabox.width, original.pages[0].mediabox.height]
    )
    buf = io.BytesIO()
    c = Canvas(buf, pagesize=(W, H), invariant=1)
    quadros = perfil["quadros"]
    for i, q in enumerate(quadros):
        color = q["cor"]
        c.setFillColor(C(paper))
        c.rect(0, 0, W, H, fill=1, stroke=0)
        c.setFillColor(C(color))
        c.rect(0, H - 5, W, 5, fill=1, stroke=0)
        txt(16, 33, q["ramo"], 10, "b", color, False)
        txt(15, 79, q["titulo"], 34, "d", dark, False, 313)
        for j, line in enumerate(q["intro"]):
            txt(16, 106 + 16 * j, line, 12.3, "r", muted, False, 313)
        a, b, m, n = q["nos"]
        node(87, 150, *a)
        node(258, 150, *b)
        wire(233)
        node(172.5, 260, *m, True)
        if not q.get("uniao"):
            c.setStrokeColor(C(color))
            c.line(172.5, H - 343, 172.5, H - 378)
        node(172.5, 378, *n, True)
        if q.get("uniao"):
            txt(172.5, 364, q["uniao"], 11, "b", color)
        txt(172.5, 490, q["linha"], 13 if q.get("uniao") else 12, "b", color)
        if len(q["texto"]) > 6 or len(q["intro"]) > 2:
            raise ValueError("Divida o texto do quadro.")
        for j, line in enumerate(q["texto"]):
            txt(16, 524 + j * 17, line, 12.4, "r", dark, False, 312)
        c.setStrokeColor(C("#c4d3d6"))
        c.line(16, H - 617, W - 16, H - 617)
        txt(16, 641, q["fonte"], 10, "b", muted, False, 277)
        txt(316, 641, str(len(original.pages) + 1 + i), 11, "b", color)
        c.showPage()
    c.save()
    for q, page in zip(
        quadros, PdfReader(io.BytesIO(buf.getvalue())).pages, strict=True
    ):
        out.add_page(page)
        out.add_outline_item(title=q["rotulo"], page_number=len(out.pages) - 1)
    final = out.add_page(poster)
    final.scale_by(W / float(final.mediabox.width))
    final.compress_content_streams()
    out.add_outline_item(title="Árvore completa", page_number=len(out.pages) - 1)
    out.write(t / "livro.pdf")
    nav = "#102F44"
    gray = "#395463"
    teal = "#00675F"
    white = "#FFFFFF"
    paper = "#F7F9FA"
    sep = "#C4D5D9"
    palette = dict(
        at="#A3214F",
        pl="#9D2146",
        nl="#25478E",
        br="#00675F",
        pt="#00725D",
        de="#844314",
    )
    W, H = 345.12, 667.92

    def lab(x, y, t, s=11, f="b", co=nav, m=313, right=False):
        s = min(s, m / fm.stringWidth(t, f, 1))
        ww = fm.stringWidth(t, f, s)
        if right:
            x -= ww
        c.setFillColor(C(co))
        c.setFont(f, s)
        c.drawString(x, H - y, t)
        assert 0 <= x and x + ww < W and y < H
        return s

    def rect(x, y, w, h, co):
        c.setFillColor(C(co))
        c.rect(x, H - y - h, w, h, stroke=0, fill=1)

    def line(x, y, w, co=sep):
        rect(x, y, w, 0.55, co)

    def para(x, y, s, w, sz, n, co=gray):
        while True:
            if sz <= 9.3:
                raise ValueError("Reduza o texto da referência.")
            slots = [""]
            for word in s.split():
                row = (slots[-1] + " " + word).strip()
                if fm.stringWidth(row, "r", sz) > w:
                    slots.append(word)
                else:
                    slots[-1] = row
            if len(slots) <= n:
                break
            sz -= 0.15
        assert sz > 9.3, (s, sz)
        for j, t in enumerate(slots):
            lab(x, y + j * (sz * 1.22), t, sz, "r", co, w)
        return y + (len(slots) - 1) * sz * 1.22

    def flagsrow(iso, x, y, w):
        for code in iso:
            h = w * 2 / 3
            rect(x - 0.4, y - 0.4, w + 0.8, h + 0.8, "#B8CDD1")
            c.drawImage(imgs[code], x, H - y - h, w, h, mask="auto")
            x += w + 4
        return x

    def arrow(x, y, co):
        c.setStrokeColor(C(co))
        c.setLineWidth(1.3)
        for a, b, g, d in [(0, 0, 7, 7), (1, 7, 7, 7), (7, 7, 7, 1)]:
            c.line(x + a, H - y + b, x + g, H - y + d)

    def ref(src, dest, x, y, w, h):
        jumps.append((src, dest, (x, H - y - h, x + w, H - y)))

    def footer(n, idx):
        line(16, 624, W - 32)
        lab(
            16,
            648,
            "‹   ÍNDICE DE FONTES" if n != idx else "‹   ÁRVORE COMPLETA",
            9,
            "b",
            teal,
        )
        ref(n, idx if n != idx else idx - 1, 10, 630, 127, 32)
        lab(206, 648, ("ACERVO PRIVADO" if priv else "EDIÇÃO FAMILIAR"), 8.2, "b", gray)
        lab(329, 648, str(n), 10, "b", nav, right=True)

    priv = privado
    p = PdfReader(t / "livro.pdf")
    n0 = len(p.pages)
    idx = n0 + 1
    file = pdf
    indices = (len(pages) + 12) // 13
    if not indices:
        raise ValueError("Caderno personalizado sem fontes.")
    out = PdfWriter(clone_from=p)
    buf = io.BytesIO()
    c = Canvas(buf, pagesize=(W, H), pageCompression=1, invariant=1, lang="pt-BR")
    jumps = []
    for lote in range(indices):
        rect(0, 0, W, H, paper)
        rect(0, 0, W, 146, nav)
        lab(
            16,
            26,
            f"CADERNO DE FONTES    /    {len(perfil['ramos'])} CAPÍTULOS",
            9.3,
            "b",
            "#81E9D0",
        )
        lab(15, 64, "De onde vêm os nomes?", 34, "d", white)
        para(
            16,
            86,
            f"As {len(keys)} referências incluem imagens, índices, livros e relatos. Toque em um tema para ver as fontes. As setas abrem {len(urls)} links externos. Alguns acervos exigem login ou restringem o acesso.",
            312,
            11.4,
            4,
            "#E1F1F5",
        )
        for j, page in enumerate(pages[lote * 13 : lote * 13 + 13]):
            y = 153 + j * 33.45
            flagsrow(page["countries"], 16, y + 10, 17)
            lab(60, y + 14, page["heading"], 11.7, "b", nav, 236)
            lab(
                60,
                y + 26,
                page["country"] + "   /   Cap. " + page["chap"],
                9.45,
                "r",
                gray,
                236,
            )
            lab(
                329,
                y + 22,
                str(idx + indices + lote * 13 + j),
                15,
                "d",
                teal,
                right=True,
            )
            line(16, y + 32.6, 313)
            ref(idx + lote, idx + indices + lote * 13 + j, 10, y, 325, 32)
        lab(
            16,
            607,
            "Várias referências podem corresponder ao mesmo ato.",
            10.1,
            "r",
            gray,
            313,
        )
        footer(idx + lote, idx)
        c.showPage()
    for j, page in enumerate(pages):
        n = idx + j + indices
        co = palette.get(page["countries"][0], teal)
        rect(0, 0, W, H, paper)
        rect(0, 0, W, 4, co)
        x = flagsrow(page["countries"], 16, 17, 20)
        lab(x + 4, 28, page["country"].upper(), 9.8, "b", co, 202 - x)
        lab(329, 28, "CAP. " + page["chap"], 9.6, "b", gray, 113, True)
        lab(15, 66, page["heading"], 30, "d", nav)
        end = para(16, 88, page["desc"], 313, 11.6, 4)
        start = max(end + 11, 128)
        rows = page["items"]
        dy = (616 - start) / len(rows)
        for r, (key, title, desc) in enumerate(rows):
            y = start + r * dy
            line(16, y, 313)
            l = key in urls
            if not l:
                rect(16, y + 1, 313, dy - 1, "#E8EFF2")
            top = y + dy * 0.32
            lab(20, top, key, 9.4, "b", co if l else gray, 34)
            lab(57, top, title, 12.1, "b", nav, 252)
            if l:
                arrow(317, top - 1, co)
                c.linkURL(
                    urls[key], (16, H - y - dy, 329, H - y), relative=0, thickness=0
                )
            last = para(57, top + 14, desc, 268, 11.2, 2 if dy < 63 else 3)
            assert last < y + dy - 3, (key, last, y + dy, dy)
        footer(n, idx)
        c.showPage()
    c.save()
    ap = PdfReader(io.BytesIO(buf.getvalue()))
    for page in ap.pages:
        out.add_page(page)
    rootref = out.add_outline_item(
        title="Fontes por país e por família", page_number=n0
    )
    for j, page in enumerate(pages):
        out.add_outline_item(
            title=page["heading"], page_number=n0 + indices + j, parent=rootref
        )
    for a, b, box in jumps:
        out.add_annotation(
            page_number=a - 1, annotation=Link(rect=box, target_page_index=b - 1)
        )
    out.write(file)
    check = PdfReader(file)
    assert len(check.pages) == n0 + len(pages) + indices
    for j in range(n0):
        assert (
            check.pages[j].get_contents().get_data()
            == p.pages[j].get_contents().get_data()
        )
    for k in p.named_destinations:
        assert check.get_destination_page_number(
            check.named_destinations[k]
        ) == p.get_destination_page_number(p.named_destinations[k])
    uris = []
    inside = 0
    for page in check.pages[n0:]:
        for link in page.get("/Annots", []):
            a = link.get_object()
            if a.get("/A"):
                uris.append(a["/A"]["/URI"])
            else:
                assert (
                    a["/Dest"][0].idnum
                    == check.pages[jumps[inside][1] - 1].indirect_reference.idnum
                )
                inside += 1
    assert uris == [urls[x] for x in keys if x in urls] and inside == len(jumps)
    txt = " ".join(" ".join(p.extract_text().split()) for p in check.pages[n0:])
    for key in keys:
        assert key in txt, key
