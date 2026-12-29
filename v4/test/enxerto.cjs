'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const PDFDocument = require('../vendor/pdfkit.js');
const Enxerto = require('../src/enxerto.js');
globalThis.fflate = require('../vendor/fflate.js');
require('../src/acabamento.js');

const preparar = String.raw`
from pathlib import Path
import sys
from pypdf import PdfReader, PdfWriter
from pypdf.annotations import Link
from pypdf.generic import DecodedStreamObject, NameObject

pasta = Path(sys.argv[1])
w = PdfWriter(clone_from=PdfReader(pasta / "base-kit.pdf", strict=True))
w.add_annotation(page_number=2, annotation=Link(rect=(3, 4, 13, 14), target_page_index=3))
metadados = DecodedStreamObject()
metadados.set_data(b"MARCAMETADADOSEXCLUSIVOS")
w.pages[1][NameObject("/Metadata")] = w._add_object(metadados)
w.write(pasta / "original.pdf")
w.encrypt("ficticia")
w.write(pasta / "cifrado.pdf")
`;

const verificar = String.raw`
from pathlib import Path
import sys
from pypdf import PdfReader

pasta = Path(sys.argv[1])
velho = PdfReader(pasta / "original.pdf", strict=True)
novo = PdfReader(pasta / "doador.pdf", strict=True)
res = PdfReader(pasta / "enxertado.pdf", strict=True)
pareadas = {1: 1, 3: 0}

def rpg(pdf, n):
    return pdf.pages[n].indirect_reference.idnum

def descritores(pdf):
    return [(b.title, pdf.get_destination_page_number(b)) for b in pdf.outline]

def destinos(pdf):
    return {n: pdf.get_destination_page_number(d) for n, d in pdf.named_destinations.items()}

def fpg(pdf, n):
    return pdf.pages[n].get_contents().get_data()

assert len(velho.pages) == len(res.pages) == 4
assert [rpg(velho, i) for i in range(4)] == [rpg(res, i) for i in range(4)]
assert descritores(res) == descritores(velho) == [(f"Marcador {i}", i) for i in range(4)]
assert destinos(res) == destinos(velho) == {f"orig-{i}": i for i in range(4)}

for i in range(4):
    p = res.pages[i]
    if i in pareadas:
        j = pareadas[i]
        d = novo.pages[j]
        assert p.mediabox == d.mediabox
        assert p.cropbox == d.cropbox
        assert p.extract_text() == d.extract_text() == f"Árvore nova {j}"
        assert fpg(res, i) == fpg(novo, j)
        assert b" c\n" in fpg(res, i), "curva vetorial ausente"
        fontes = p["/Resources"]["/Font"]
        assert any(fontes[k]["/ToUnicode"].get_data() for k in fontes)
        assert "/Metadata" not in p
        assert "/StructParents" not in p
        antigas = [velho.pages[i].raw_get("/Contents").idnum]
        antigas.extend(a.idnum for a in velho.pages[i]["/Annots"])
        antigas.extend(a.get_object().raw_get("/A").idnum for a in velho.pages[i]["/Annots"])
        assert all(k not in res.xref[0] for k in antigas), antigas
        a0, a1, a2 = [a.get_object() for a in p["/Annots"]]
        d0, d1, d2 = [a.get_object() for a in d["/Annots"]]
        assert a0["/Rect"] == d0["/Rect"] and a1["/Rect"] == d1["/Rect"]
        assert a0["/A"]["/S"] == "/URI"
        assert a0["/A"]["/URI"] == f"https://novo.example/{j}"
        assert a1["/A"]["/S"] == "/GoTo"
        assert a1["/A"]["/D"][0].idnum == rpg(res, 3 if i == 1 else 1)
        original_destino = novo.named_destinations[f"doador-{1-j}"].dest_array
        assert a1["/A"]["/D"][1:] == original_destino[1:]
        assert a2["/A"]["/D"][0].idnum == rpg(res, 0)
        assert a2["/A"]["/D"][1:] == velho.named_destinations["orig-0"].dest_array[1:]
        assert a2["/Rect"] == d2["/Rect"]
    else:
        v = velho.pages[i]
        assert p.mediabox == v.mediabox
        assert p.extract_text() == v.extract_text() == f"Texto original {i}"
        assert fpg(res, i) == fpg(velho, i)
        assert p["/StructParents"] == v["/StructParents"]
        assert [a.idnum for a in p["/Annots"]] == [a.idnum for a in v["/Annots"]]
        a0, a1 = [a.get_object() for a in p["/Annots"][:2]]
        assert a0["/A"]["/URI"] == f"https://original.example/{i}"
        nome = a1["/A"]["/D"]
        assert res.get_destination_page_number(res.named_destinations[nome]) == i + 1

assert res.pages[2]["/Annots"][2].get_object()["/Dest"][0].idnum == rpg(res, 3)
estrutura = res.trailer["/Root"]["/StructTreeRoot"]
assert [k.get_object()["/ActualText"] for k in estrutura["/K"]] == ["Legível 0", "Legível 2"]
assert estrutura["/ParentTree"]["/Nums"][::2] == [0, 2]
for antigo in (b"MARCATAGANTIGA", b"MARCAMETADADOSEXCLUSIVOS"):
    assert antigo in (pasta / "original.pdf").read_bytes()
    assert antigo not in (pasta / "enxertado.pdf").read_bytes()
`;

function python(codigo, pasta) {
  const r = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', codigo, pasta], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || String(r.error));
}

function pdfkit(conteudo, opcoes = {}) {
  return new Promise((resolver, rejeitar) => {
    const pdf = new PDFDocument({ autoFirstPage: false, margin: 0, compress: true, ...opcoes });
    const partes = [];
    pdf.on('data', p => partes.push(p));
    pdf.on('error', rejeitar);
    pdf.on('end', () => resolver(Buffer.concat(partes)));
    conteudo(pdf);
    pdf.end();
  });
}

async function amostra(t) {
  const pasta = await mkdtemp(join(tmpdir(), 'ancestrama-enxerto-'));
  t.after(() => rm(pasta, { recursive: true, force: true }));
  const fonte = Uint8Array.from(await readFile(join(__dirname, '../vendor/Arimo400.ttf'))).buffer;
  const baseKit = await pdfkit(pdf => {
    for (let i = 0; i < 4; i++) {
      pdf.addPage({ size: [321, 602] });
      pdf.addNamedDestination('orig-' + i, 'XYZ', 20, 20, null);
      pdf.outline.addItem('Marcador ' + i);
      pdf.addStructure(pdf.struct('Span', { actual: i % 2 ? 'MARCATAGANTIGA ' + i : 'Legível ' + i },
        () => pdf.text('Texto original ' + i, 22, 23)));
      pdf.link(20, 30, 90, 12, 'https://original.example/' + i);
      pdf.goTo(20, 51, 90, 12, 'orig-' + (i + 1) % 4);
    }
  }, { tagged: true });
  const novo = await pdfkit(pdf => {
    pdf.registerFont('Arimo', fonte);
    for (let i = 0; i < 2; i++) {
      pdf.addPage({ size: i ? [345.12, 326.81] : [4273.9199, 4042.0798] });
      pdf.addNamedDestination('doador-' + i, 'XYZ', 22, 25 + i, null);
      pdf.moveTo(30, 70).bezierCurveTo(50, 30, 60, 96, 90, 70).stroke();
      pdf.font('Arimo').text('Árvore nova ' + i, 22, 23);
      pdf.link(22, 25, 90, 13, 'https://novo.example/' + i);
      pdf.goTo(22, 51, 90, 13, 'doador-' + (1 - i));
      pdf.goTo(22, 67, 90, 13, 'orig-0');
    }
  });
  await writeFile(join(pasta, 'base-kit.pdf'), baseKit);
  await writeFile(join(pasta, 'doador.pdf'), novo);
  python(preparar, pasta);
  const original = await readFile(join(pasta, 'original.pdf'));
  return { pasta, original, novo };
}

test('troca páginas vetoriais em pypdf com doador PDFKit e conserva os destinos do original', async t => {
  const { pasta, original, novo } = await amostra(t);
  const res = await Enxerto.substituir(original, novo, [[2, 2], [4, 1]]);
  assert(res instanceof Uint8Array);
  assert.deepEqual(await readFile(join(pasta, 'original.pdf')), original);
  assert.deepEqual(await readFile(join(pasta, 'doador.pdf')), novo);
  const saida = join(pasta, 'enxertado.pdf');
  await writeFile(saida, res);
  python(verificar, pasta);
});

test('recusa seleção ambígua, PDF cifrado e link doador sem página correspondente', async t => {
  const { pasta, original, novo } = await amostra(t);
  const cifrado = await readFile(join(pasta, 'cifrado.pdf'));
  await assert.rejects(Enxerto.substituir(original, novo, [[1, 0]]), /ausente/);
  await assert.rejects(Enxerto.substituir(original, novo, [[1, 1], [1, 2]]), /repetida/);
  await assert.rejects(Enxerto.substituir(original, novo, [[1, 1], [2, 1]]), /repetida/);
  await assert.rejects(Enxerto.substituir(cifrado, novo, [[1, 1]]), /cifrado/);
  await assert.rejects(Enxerto.substituir(original, novo, [[1, 1]]), /destino correspondente/);
  const iguais = await Enxerto.substituir(original, novo, []);
  assert.deepEqual(Buffer.from(iguais), original);
  assert.notEqual(iguais, original);
});

test('troca a única página do pôster e remove a estrutura textual antiga', async t => {
  const pasta = await mkdtemp(join(tmpdir(), 'ancestrama-enxerto-poster-'));
  t.after(() => rm(pasta, { recursive: true, force: true }));
  const kit = await pdfkit(pdf => {
    pdf.addPage();
    pdf.addStructure(pdf.struct('Span', { actual: 'ESTRUTURAANTIGA' }, () => pdf.text('Pôster antigo', 16, 20)));
  }, { tagged: true });
  const doador = await pdfkit(pdf => {
    pdf.addPage({ size: [4273.9199, 4042.0798] });
    pdf.text('Pôster vetorial', 16, 20);
  });
  await writeFile(join(pasta, 'kit.pdf'), kit);
  python(String.raw`
from pathlib import Path
from pypdf import PdfWriter
import sys
p = Path(sys.argv[1])
PdfWriter(clone_from=p / "kit.pdf").write(p / "original.pdf")
`, pasta);
  const base = await readFile(join(pasta, 'original.pdf'));
  const res = await Enxerto.substituir(base, doador, [[1, 1]]);
  assert(!Buffer.from(res).includes('ESTRUTURAANTIGA'));
  await writeFile(join(pasta, 'enxertado.pdf'), res);
  python(String.raw`
from pathlib import Path
from pypdf import PdfReader
import sys
pdf = PdfReader(Path(sys.argv[1]) / "enxertado.pdf", strict=True)
assert len(pdf.pages) == 1
assert pdf.pages[0].extract_text() == "Pôster vetorial"
assert "/StructTreeRoot" not in pdf.trailer["/Root"]
assert "/StructParents" not in pdf.pages[0]
`, pasta);
});

test('edita a árvore de páginas e liga o sumário preservado aos novos capítulos', async t => {
  const { pasta, original } = await amostra(t);
  const doador = await pdfkit(pdf => {
    for (let i = 1; i <= 5; i++) {
      pdf.addPage({ size: [321, 602] });
      pdf.addNamedDestination('folha-' + i, 'Fit');
      pdf.text('Doadora ' + i, 16, 20);
      if (i === 1) pdf.goTo(20, 40, 90, 12, 'folha-3');
      if (i === 3) pdf.goTo(20, 40, 90, 12, 'orig-2');
      if (i === 4) pdf.link(20, 40, 90, 12, 'https://anexo.example/');
    }
  });
  const res = await Enxerto.editar(original, doador, [
    { pagina: 2, folhas: [1], titulo: 'Capítulo novo 🌊' },
    { pagina: 2, substituir: true, folhas: [2, 3] },
    { pagina: 2, folhas: [4] },
    { pagina: 5, folhas: [5], titulo: 'Apêndice' },
  ], [
    { pagina: 1, rect: [20, 310, 110, 322], destino: { folha: 1 } },
    { folha: 5, rect: [20, 40, 110, 52], url: 'https://fontes.example/' },
    { folha: 2, rect: [20, 310, 110, 322], destino: { pagina: 3 } },
  ]);
  const alvo = { pagina: 1, rect: [20, 310, 110, 322] };
  await assert.rejects(Enxerto.editar(original, doador, [], [{ ...alvo, url: 'https://' }]), /URL inválida|URL de link inválida/);
  await assert.rejects(Enxerto.editar(original, doador, [], [{ ...alvo, destino: { folha: 1 } }]), /Página do link ausente/);
  await assert.rejects(Enxerto.editar(original, doador, [
    { pagina: 1, substituir: true, folhas: [2] },
    { pagina: 1, substituir: true, folhas: [4] },
  ]), /repetida/);
  await writeFile(join(pasta, 'editado.pdf'), res);
  python(String.raw`
from pathlib import Path
import sys
from pypdf import PdfReader

pasta = Path(sys.argv[1])
antes = PdfReader(pasta / "original.pdf", strict=True)
depois = PdfReader(pasta / "editado.pdf", strict=True)
assert [p.extract_text() for p in depois.pages] == [
    "Texto original 0", "Doadora 1", "Doadora 4", "Doadora 2",
    "Doadora 3", "Texto original 2", "Texto original 3", "Doadora 5",
]
antigos = {0: 0, 1: 3, 2: 5, 3: 6}

def id_pagina(pdf, i):
    return pdf.pages[i].indirect_reference.idnum

for i, j in antigos.items():
    assert id_pagina(antes, i) == id_pagina(depois, j)
    if i != 1:
        assert antes.pages[i].get_contents().get_data() == depois.pages[j].get_contents().get_data()
        assert [a.idnum for a in antes.pages[i]["/Annots"]] == [a.idnum for a in depois.pages[j]["/Annots"]][:len(antes.pages[i]["/Annots"])]
assert [depois.get_destination_page_number(depois.named_destinations[f"orig-{i}"]) for i in antigos] == list(antigos.values())
assert [(m.title, depois.get_destination_page_number(m)) for m in depois.outline] == [
    ("Marcador 0", 0), ("Capítulo novo 🌊", 1), ("Marcador 1", 3),
    ("Marcador 2", 5), ("Marcador 3", 6), ("Apêndice", 7),
]

def link(i, j=0):
    return depois.pages[i]["/Annots"][j].get_object()

sumario = link(0, -1)
assert sumario["/Rect"] == [20, 310, 110, 322]
assert sumario["/Dest"][0].idnum == id_pagina(depois, 1)
assert link(1)["/A"]["/D"][0].idnum == id_pagina(depois, 4)
assert link(2)["/A"]["/URI"] == "https://anexo.example/"
assert len(depois.pages[3]["/Annots"]) == 1
assert link(3)["/Dest"][0].idnum == id_pagina(depois, 5)
assert link(4)["/A"]["/D"][0].idnum == id_pagina(depois, 5)
assert link(7)["/A"]["/URI"] == "https://fontes.example/"
estrutura = depois.trailer["/Root"]["/StructTreeRoot"]
assert estrutura["/ParentTree"]["/Nums"][::2] == [0, 2, 3]
assert [k.get_object()["/ActualText"] for k in estrutura["/K"]] == ["Legível 0", "Legível 2", "MARCATAGANTIGA 3"]
assert b"MARCATAGANTIGA 1" not in (pasta / "editado.pdf").read_bytes()
assert b"MARCAMETADADOSEXCLUSIVOS" not in (pasta / "editado.pdf").read_bytes()
`, pasta);
});

test('enxerta um JPEG sem carregar recursos herdados que ficaram sem uso', async t => {
  const { pasta } = await amostra(t);
  python(String.raw`
from pathlib import Path
import sys
from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, DecodedStreamObject, DictionaryObject, NameObject, NumberObject

pasta = Path(sys.argv[1])
Image.new("RGB", (8, 10), (12, 94, 118)).save(pasta / "ficticia.jpg")
w = PdfWriter(clone_from=PdfReader(pasta / "original.pdf", strict=True))
raiz = w._pages.get_object()
folha = w.pages[1]
r = folha.pop(NameObject("/Resources")).get_object()
marcador = DecodedStreamObject()
marcador.set_data(b"RECURSOHERDADODISPENSADO")
r[NameObject("/Fixture")] = w._add_object(marcador)
ramo = w._add_object(DictionaryObject({
    NameObject("/Type"): NameObject("/Pages"),
    NameObject("/Parent"): w._pages,
    NameObject("/Count"): NumberObject(1),
    NameObject("/Kids"): ArrayObject([folha.indirect_reference]),
    NameObject("/Resources"): r,
}))
raiz["/Kids"][1] = ramo
folha[NameObject("/Parent")] = ramo
w.root_object.pop(NameObject("/Outlines"))
w.write(pasta / "base-aninhada.pdf")
`, pasta);
  const jpg = Uint8Array.from(await readFile(join(pasta, 'ficticia.jpg')));
  const doador = await pdfkit(pdf => {
    pdf.addPage();
    pdf.text('Imagem de teste', 20, 20);
    pdf.image(jpg, 20, 40, { width: 80 });
    pdf.addPage();
    pdf.text('Crédito fictício', 20, 20);
  });
  const base = await readFile(join(pasta, 'base-aninhada.pdf'));
  const res = await Enxerto.editar(base, doador, [{ pagina: 2, substituir: true, folhas: [1, 2], titulo: 'Álbum fictício' }]);
  assert(base.includes('RECURSOHERDADODISPENSADO'));
  assert(!Buffer.from(res).includes('RECURSOHERDADODISPENSADO'));
  await writeFile(join(pasta, 'album.pdf'), res);
  python(String.raw`
from pathlib import Path
import sys
from pypdf import PdfReader

pasta = Path(sys.argv[1])
p = PdfReader(pasta / "album.pdf", strict=True)
assert len(p.pages) == 5
assert p.pages[1].extract_text().strip() == "Imagem de teste", repr(p.pages[1].extract_text())
assert p.pages[2].extract_text().strip() == "Crédito fictício"
assert p.pages[3].extract_text() == "Texto original 2"
assert p.pages[1].raw_get("/Parent") == p.pages[2].raw_get("/Parent")
assert p.pages[1]["/Parent"]["/Count"] == 2
imagem, = p.pages[1]["/Resources"]["/XObject"].values()
assert imagem.get_object()["/Filter"] == "/DCTDecode"
assert imagem.get_object().get_data() == (pasta / "ficticia.jpg").read_bytes()
assert [(m.title, p.get_destination_page_number(m)) for m in p.outline] == [("Álbum fictício", 1)]
`, pasta);
});

test('etiqueta folhas intercaladas sem reescrever os conteúdos nem os objetos de navegação', async t => {
  const original = await pdfkit(pdf => {
    const doc = pdf.struct('Document'), miolo = pdf.struct('NonStruct');
    pdf.addStructure(doc);
    doc.add(miolo);
    for (let i = 1; i <= 4; i++) {
      pdf.addPage();
      pdf.addNamedDestination('folha-' + i, 'Fit');
      pdf.outline.addItem('Folha ' + i);
      if (i % 2) miolo.add(pdf.struct('Art', () => pdf.text('Texto original ' + i, 20, 25)));
      else pdf.text('Texto novo ' + i, 20, 25);
      if (i === 2) {
        pdf.goTo(20, 40, 90, 12, 'folha-3');
        pdf.link(20, 60, 90, 12, 'https://fontes.example/termo');
      }
    }
  }, {tagged: true, pdfVersion: '1.7'});
  const desc = new Map([[4, {titulo: 'Árvore', alternativa: 'Árvore radial. Pessoa inicial: Lúcia fictícia.'}],
    [2, {titulo: 'Capítulo revisto'}]]);
  const etiquetado = Enxerto.estruturar(original, desc);
  assert.notEqual(etiquetado, original);
  assert.equal(Enxerto.estruturar(etiquetado, desc), etiquetado);
  const antes = Enxerto.abrir(original), depois = Enxerto.abrir(etiquetado);
  assert.deepEqual(depois.paginas.map(p => p.r), antes.paginas.map(p => p.r));
  for (const i of [0, 2]) assert.deepEqual(Buffer.from(depois.objeto(depois.paginas[i].r).bruto), antes.objeto(antes.paginas[i].r).bruto);
  for (const i of [1, 3]) {
    const fluxo = antes.paginas[i].pg.get('/Contents');
    assert.deepEqual(depois.paginas[i].pg.get('/Contents')[1], fluxo);
    assert.deepEqual(Buffer.from(depois.objeto(fluxo).bruto), antes.objeto(fluxo).bruto);
  }

  const pasta = await mkdtemp(join(tmpdir(), 'ancestrama-testar-tags-'));
  t.after(() => rm(pasta, {recursive: true, force: true}));
  await writeFile(join(pasta, 'antes.pdf'), original);
  await writeFile(join(pasta, 'depois.pdf'), etiquetado);
  python(String.raw`
from pathlib import Path
import sys
from pypdf import PdfReader

pasta = Path(sys.argv[1])
antes = PdfReader(pasta / 'antes.pdf', strict=True)
depois = PdfReader(pasta / 'depois.pdf', strict=True)
assert [p.extract_text() for p in depois.pages] == [p.extract_text() for p in antes.pages]
assert [(i.title, depois.get_destination_page_number(i)) for i in depois.outline] == [
    (i.title, antes.get_destination_page_number(i)) for i in antes.outline
]
raiz = depois.trailer['/Root']['/StructTreeRoot']
doc, = [i.get_object() for i in raiz['/K']]
assert doc['/S'] == '/Document'
grupo, poster = [i.get_object() for i in doc['/K']]
assert grupo['/S'] == '/NonStruct'
assert [i.get_object()['/S'] for i in grupo['/K']] == ['/Art', '/Sect', '/Art']
artigo, capitulo, ultimo = [i.get_object() for i in grupo['/K']]
assert capitulo['/T'] == 'Capítulo revisto'
assert [i.raw_get('/Pg') for i in (artigo, capitulo, ultimo, poster)] == [p.indirect_reference for p in depois.pages]
figura = poster['/K'][0].get_object()
assert figura['/S'] == '/Figure' and figura['/Alt'] == 'Árvore radial. Pessoa inicial: Lúcia fictícia.'
nums = raiz['/ParentTree']['/Nums']
pais = dict(zip(nums[::2], nums[1::2]))
for i, tag, tipo in [(1, capitulo, b'P'), (3, poster, b'Figure')]:
    pagina = depois.pages[i]
    assert pagina['/Tabs'] == '/S'
    fluxo = pagina.get_contents().get_data()
    assert fluxo.lstrip().startswith(b'/' + tipo + b' << /MCID 0 >> BDC')
    assert fluxo.count(b'/MCID') == 1 and fluxo.rstrip().endswith(b'EMC')
    assert pais[pagina['/StructParents']][0] == tag['/K'][0]
    assert tag['/K'][0].get_object()['/K'] == 0
for ref, r0, r1 in zip(capitulo['/K'][1:], antes.pages[1]['/Annots'], depois.pages[1]['/Annots']):
    no = ref.get_object()
    anexo = r1.get_object()
    assert no['/S'] == '/Link' and no['/K'][0]['/Type'] == '/OBJR'
    assert no['/K'][0].raw_get('/Obj') == r1
    assert pais[anexo['/StructParent']] == ref
    assert r0.idnum == r1.idnum and r0.get_object()['/Rect'] == anexo['/Rect']
    assert r0.get_object()['/A'] == anexo['/A']
assert depois.pages[1]['/Annots'][0].get_object()['/Contents'] == 'Ir à página 3'
assert depois.pages[1]['/Annots'][1].get_object()['/Contents'] == 'Abrir link em fontes.example'
`, pasta);
});

test('estrutura um PDF sem tags e preserva o array de fluxos já existente', async () => {
  const original = await pdfkit(pdf => {
    pdf.addPage();
    pdf.text('Trecho fictício A', 20, 25);
    pdf.addPage();
    pdf.text('Trecho fictício B', 20, 25);
  });
  const base = Enxerto.abrir(original);
  const [primeira, segunda] = base.paginas;
  const pg = new Map(primeira.pg);
  const fluxos = [primeira.pg.get('/Contents'), segunda.pg.get('/Contents')];
  pg.set('/Contents', fluxos);
  const anterior = base.objeto(fluxos[1]);
  const ascii85 = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c',
    'import base64, sys; sys.stdout.buffer.write(base64.a85encode(sys.stdin.buffer.read()) + b"~>")'], {input: anterior.dados});
  assert.equal(ascii85.status, 0, String(ascii85.stderr));
  const valor = new Map(anterior.valor);
  valor.set('/Filter', ['/ASCII85Decode', '/FlateDecode']);
  valor.set('/Length', String(ascii85.stdout.length));
  const alterados = new Map([[primeira.r.id, {valor: pg}], [fluxos[1].id, {valor, dados: ascii85.stdout}]]);
  const preparado = Enxerto.gravar(base, base.versao, alterados, new Set());
  const rotulos = new Map([[1, {titulo: 'Primeiro'}], [2, {titulo: 'Segundo'}]]);
  const resultado = Enxerto.estruturar(preparado, rotulos);
  assert.notEqual(resultado, preparado);
  const {catalogo, resolver, paginas, objeto} = Enxerto.abrir(resultado);
  assert.equal(catalogo.get('/Lang'), '(pt-BR)');
  assert.equal(resolver(catalogo.get('/MarkInfo')).get('/Marked'), 'true');
  const raiz = resolver(catalogo.get('/StructTreeRoot'));
  const doc = resolver(raiz.get('/K')[0]);
  assert.equal(doc.get('/S'), '/Document');
  assert.deepEqual(doc.get('/K').map(r => resolver(r).get('/S')), ['/Sect', '/Sect']);
  assert.deepEqual(paginas[0].pg.get('/Contents').slice(1, -1), fluxos);
  assert.deepEqual(Buffer.from(objeto(fluxos[1]).dados), ascii85.stdout);
  assert.equal(Enxerto.estruturar(preparado, new Map([[1, {titulo: 'Primeiro'}]])), preparado);
});

test('preserva os bytes se a inserção dividir um parágrafo original ou encontrar MCID órfão', async () => {
  const orig = await pdfkit(pdf => {
    const doc = pdf.struct('Document'), p = pdf.struct('P');
    pdf.addStructure(doc);
    doc.add(p);
    pdf.addPage();
    p.add(() => pdf.text('Início do parágrafo fictício'));
    pdf.addPage();
    pdf.text('Página intercalada');
    pdf.addPage();
    p.add(() => pdf.text('Fim do parágrafo fictício'));
  }, {tagged: true});
  assert.equal(Enxerto.estruturar(orig, new Map([[2, {titulo: 'Anexo intercalado'}]])), orig);
  const orfao = await pdfkit(pdf => {
    pdf.addPage();
    pdf.markContent('P', {mcid: 0});
    pdf.text('Trecho com marca sem estrutura');
    pdf.endMarkedContent();
  });
  assert.equal(Enxerto.estruturar(orfao, new Map([[1, {titulo: 'Página fictícia'}]])), orfao);
});
