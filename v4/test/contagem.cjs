'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const test = require('node:test');
const { chromium } = require('playwright-core');

globalThis.fflate = require('../vendor/fflate.js');
const Enxerto = require('../src/enxerto.js');
require('../src/acabamento.js');

function python(codigo, pasta, ...args) {
  const r = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', codigo, pasta, ...args], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || String(r.error));
}

test('corrige o total da capa e do caderno e insere a chamada clicável nos dois sumários', async t => {
  const pasta = await mkdtemp(join(tmpdir(), 'ancestrama-contagem-'));
  t.after(() => rm(pasta, { recursive: true, force: true }));
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
      @page { size: 460.16px 890.56px; margin: 0 }
      body { margin: 0 }
      article { break-after: page; padding: 16px }
      b { font: bold 13px Arial; letter-spacing: 1.25px }
    </style>
    <article><b>FAMÍLIA &nbsp; / &nbsp; 32 CAPÍTULOS</b></article>
    <article><b>SUMÁRIO &nbsp; / &nbsp; 1 DE 2</b><p><a href="#cap">A casa do cedro</a></p></article>
    <article><b>SUMÁRIO &nbsp; / &nbsp; 2 DE 2</b></article>
    <article id="cap"><b>0123456789</b><p>O capítulo 32 é fictício.</p></article>`);
    await writeFile(join(pasta, 'miolo.pdf'), await page.pdf({ preferCSSPageSize: true, tagged: true }));
  } finally {
    await browser.close();
  }

  python(String.raw`
from pathlib import Path
import sys
from pypdf import PdfReader, PdfWriter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

pasta = Path(sys.argv[1])
pdfmetrics.registerFont(TTFont("Amostra", sys.argv[2]))
c = Canvas(str(pasta / "caderno.pdf"), pagesize=(345.12, 667.92), pageCompression=1, invariant=1)
c.setFont("Amostra", 9.3)
c.drawString(16, 641.92, "CADERNO DE FONTES    /    32 CAPÍTULOS")
c.drawString(16, 600, "A fonte 32 traz uma passagem fictícia")
c.save()
livro = PdfWriter(clone_from=pasta / "miolo.pdf")
livro.append(pasta / "caderno.pdf")
livro.write(pasta / "original.pdf")
`, pasta, join(__dirname, '../vendor/Arimo700.ttf'));

  const original = await readFile(join(pasta, 'original.pdf'));
  const poster = await readFile(join(pasta, 'caderno.pdf'));
  const capa = Enxerto.abrir(original);
  const fonte = capa.paginas[4].pg.get('/Contents');
  assert.deepEqual(capa.objeto(fonte).valor.get('/Filter'), ['/ASCII85Decode', '/FlateDecode']);
  assert.equal(Acabamento.contagem(original, 32, 32, 5), original);
  await writeFile(join(pasta, 'editado.pdf'), Acabamento.contagem(original, 32, 105, 5));
  await writeFile(join(pasta, 'poster.pdf'), Acabamento.contagem(poster, 32, 105, 1, true));
  assert.throws(() => Acabamento.contagem(original, 33, 105, 5), /total.*capítulos/i);

  python(String.raw`
from pathlib import Path
import re
import sys
from pypdf import PdfReader

pasta = Path(sys.argv[1])
def ler(arquivo):
    return PdfReader(pasta / arquivo, strict=True)

antes, depois = ler("original.pdf"), ler("editado.pdf")
def texto(p):
    return re.sub(r"\s+", " ", p.extract_text()).strip()

assert [p.indirect_reference.idnum for p in antes.pages] == [p.indirect_reference.idnum for p in depois.pages]
assert "105 CAPÍTULOS" in texto(depois.pages[0])
for i in (1, 2):
    assert f"{i} DE 3" in texto(depois.pages[i])
    assert "MAIS CAPÍTULOS" in texto(depois.pages[i])
    pos = []
    def trecho(txt, cm, tm, font, size):
        if "MAIS CAPÍTULOS" in txt:
            pos.append((cm, tm))
    depois.pages[i].extract_text(visitor_text=trecho)
    assert pos == [([1.0, 0.0, 0.0, 1.0, 0.0, 0.0], [1.0, 0.0, 0.0, 1.0, 19.0, 43.0])], pos
    assert b"0 0.424 0.38 rg" in depois.pages[i].get_contents().get_data()
assert depois.pages[1]["/Annots"][0].idnum == antes.pages[1]["/Annots"][0].idnum
assert depois.pages[3].get_contents().get_data() == antes.pages[3].get_contents().get_data()
for p in (depois.pages[4], ler("poster.pdf").pages[0]):
    assert "CADERNO DE FONTES / 105 CAPÍTULOS" in texto(p)
    assert "A fonte 32" in texto(p)
    assert "MAIS CAPÍTULOS" not in texto(p)
`, pasta);
});
