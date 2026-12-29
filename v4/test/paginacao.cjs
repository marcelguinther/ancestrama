'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { spawnSync } = require('node:child_process');
const { mkdtemp, rm, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');

globalThis.fflate = require('../vendor/fflate.js');
const Enxerto = require('../src/enxerto.js');
require('../src/paginacao.js');
require('../src/recompor.js');

const antigo = 'Uma família fictícia vive perto das trilhas da antiga vila. Os registros descrevem a praça, a casa e o jardim.';
const segundo = 'Em outra aldeia encontramos uma passagem da história.';
const trocado = 'Em outra aldeia ficam os registros da antiga casa.';
const extenso = 'Uma família fictícia vive na vila. '.repeat(106).trim();
const norm = s => s.normalize('NFC').replace(/\s+/gu, '');

async function criarAmostra() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><meta charset="UTF-8"><title>Livro fictício</title><style>
      @page {size: 460px 890px; margin:0}
      body {margin:0;font-family:Arial}
      section {box-sizing:border-box;break-after:page;height:890px;padding:30px 26px;position:relative}
      p {font:17.1px/1.32 Arial;margin:0 0 20px}
      footer {position:absolute;bottom:24px;left:26px;right:26px;font:12px Arial}
      .regua {height:1px;background:#abc;width:408px;margin-bottom:7px}
      footer span {float:right}
      h1,h2 {font:bold 26px Arial}
      header {background:#006c61;color:white;padding:8px}
      svg {position:absolute;top:39px;left:179px;z-index:1}
    </style>
      <section id="sum"><h1>Sumário fictício</h1><a href="#cap">A Casa de Cedro</a>
        <p><a href="#nota">Nota do capítulo</a></p></section>
      <section id="cap"><header>RAMO DO CEDRO
        <img width="12" height="12" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe0gOy/gAAAABJRU5ErkJggg=="></header>
        <h2>A Casa de Cedro</h2>
        <p>${antigo}</p><p>${segundo}</p>
        <div class="regua"></div><a id="nota" href="#fontes">Fontes</a>
        <svg width="71" height="21"><path d="M1 4 C9 9 23 3 70 17" fill="none" stroke="gold"/></svg>
        <footer><a href="#sum">Sumário</a><span>1</span></footer></section>
      <section id="fontes"><h2>Fontes da pesquisa</h2><a href="#cap">Capítulo</a></section>`);
    return await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
  } finally {
    await browser.close();
  }
}

test('repagina dois parágrafos, desloca fontes e âncoras e preserva a forma e os recursos do livro', async t => {
  const original = await criarAmostra(), antes = Buffer.from(original);
  const res = Recompor.repaginar(original, [
    { i: 0, antigo: segundo, texto: trocado },
    { i: 0, antigo, texto: extenso }
  ], { paginasCapitulos: [2] });

  assert.deepEqual(original, antes);
  assert.deepEqual(res.paginas.slice(1), [1, 2, 5]);
  assert.deepEqual(res.paginasExtras, [[3, 4]]);
  assert.deepEqual([...res.alteradas], [2, 3, 4]);
  assert.equal(norm(res.trechos.map(x => x.texto).join(' ')), norm(extenso + trocado));

  const pasta = await mkdtemp(join(tmpdir(), 'ancestrama-paginacao-'));
  t.after(() => rm(pasta, { recursive: true, force: true }));
  await writeFile(join(pasta, 'antes.pdf'), original);
  await writeFile(join(pasta, 'depois.pdf'), res.pdf);
  await writeFile(join(pasta, 'trechos.json'), JSON.stringify(res.trechos));
  const script = String.raw`
import json, sys
import re
from pathlib import Path
from pypdf import PdfReader

pasta = Path(sys.argv[1])
antes = PdfReader(pasta / "antes.pdf", strict=True)
depois = PdfReader(pasta / "depois.pdf", strict=True)
tex = lambda s: "".join(s.split())
texto = [p.extract_text() for p in depois.pages]
for trecho in json.loads((pasta / "trechos.json").read_text()):
    assert tex(trecho["texto"]) in tex(texto[trecho["pagina"] - 1])
assert "registros descrevem a praça" not in " ".join(texto)
assert "Fontes" in texto[3] and "Fontes" not in texto[1] + texto[2]
assert " c\n" in depois.pages[1].get_contents().get_data().decode()
assert all(" c\n" not in p.get_contents().get_data().decode() for p in depois.pages[2:4])
foto = re.findall(rb"q\n[0-9. -]+ cm\n(?:(?!\n[Qq]\n).){0,300}?/X\d+ Do\nQ", antes.pages[1].get_contents().get_data(), re.S)
assert len(foto) == 1 and foto[0].replace(b"EMC\n", b"") in depois.pages[1].get_contents().get_data()
assert all(b" Do\n" not in p.get_contents().get_data() for p in depois.pages[2:4])
assert all(b"81.25 37.5 1271.875 3.125 re f" in p.get_contents().get_data() for p in depois.pages[2:4])
assert b"1321.875 53.125 12.5 4.6875 re f" in depois.pages[3].get_contents().get_data()
orig = antes.pages[1]["/Resources"]["/Font"]
for p in depois.pages[1:4]:
    assert p.mediabox == antes.pages[1].mediabox
    fontes = p["/Resources"]["/Font"]
    assert {k: fontes[k].indirect_reference.idnum for k in fontes} == {k: orig[k].indirect_reference.idnum for k in orig}
    links = [r.get_object() for r in p["/Annots"]]
    assert any(a.get("/Dest") == "/sum" for a in links)
    assert "Sumário" in p.extract_text() and "1" in p.extract_text()
for i, j in [(0, 0), (2, 4)]:
    assert antes.pages[i].indirect_reference.idnum == depois.pages[j].indirect_reference.idnum
    assert antes.pages[i].get_contents().get_data() == depois.pages[j].get_contents().get_data()
assert antes.pages[1].indirect_reference.idnum == depois.pages[1].indirect_reference.idnum
assert len(antes.outline) == len(depois.outline)
assert depois.get_destination_page_number(depois.named_destinations["/cap"]) == 1
assert b"408 1 re" not in depois.pages[1].get_contents().get_data()
assert b"408 1 re" in depois.pages[3].get_contents().get_data()
assert depois.get_destination_page_number(depois.named_destinations["/fontes"]) == 4
assert depois.get_destination_page_number(depois.named_destinations["/nota"]) == 3
assert antes.named_destinations["/nota"].top != depois.named_destinations["/nota"].top
link = next(r.get_object() for r in depois.pages[3]["/Annots"] if r.get_object().get("/Dest") == "/fontes")
assert abs(float(link["/Rect"][3]) - float(depois.named_destinations["/nota"].top)) < 1
`;
  const python = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', script, pasta], { encoding: 'utf8' });
  assert.equal(python.status, 0, python.stderr || String(python.error));
  assert.equal(Enxerto.abrir(res.pdf).paginas.length, 5);
  const enxertado = await Enxerto.substituir(res.pdf, original, [[5, 3]]);
  assert.equal(Enxerto.abrir(enxertado).paginas.length, 5);

  // Na fronteira do rodapé, a continuação leva texto do capítulo e as fontes.
  const fronteira = Recompor.repaginar(original, [
    { i: 0, antigo, texto: 'Uma família fictícia vive na vila. '.repeat(51).trim() },
    { i: 0, antigo: segundo, texto: trocado }
  ], { paginasCapitulos: [2] });
  assert.deepEqual(fronteira.paginasExtras, [[3]]);
  assert(fronteira.trechos.some(({pagina, texto}) => pagina === 3 && texto === trocado));
  assert(fronteira.trechos.some(({pagina, texto}) => pagina === 3 && texto !== trocado && texto.length > 54));

  assert.throws(() => Recompor.repaginar(original, [{ i: 0, antigo: 'Ausente', texto: extenso }],
    { paginasCapitulos: [2] }), /correspondência/);
  assert.throws(() => Recompor.repaginar(original, [{ i: 0, antigo, texto: 'Ideograma 鶴' }],
    { paginasCapitulos: [2] }), /caracteres ausentes/);
});
