'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
for (const modulo of ['verificar', 'livro', 'acervo', 'legado-editorial']) require('../src/' + modulo + '.js');

const raiz = resolve(__dirname, '../..');
const ler = caminho => readFileSync(resolve(raiz, caminho), 'utf8');
const logo = readFileSync(resolve(raiz, 'assets/monograma.png')).toString('base64');
globalThis.RECURSOS = { legado: {
  css: ler('modelo/quadros.css'),
  marca: '<meta name="generator" content="Ancestrama"><link rel="icon" href="data:image/png;base64,' + logo +
    '"><!--' + ler('modelo/OFL.txt').replaceAll('--', '—') + '-->',
  atalhos: ler('modelo/atalhos.js'),
} };

const utf8 = new TextEncoder();
const codificar = x => utf8.encode(JSON.stringify(x));
const deBase64 = s => new Uint8Array(Buffer.from(s, 'base64'));
let fixture;

before(() => {
  // O processo de referência cria e remove apenas arquivos fictícios em sua pasta temporária.
  const script = `
from pathlib import Path
import base64, copy, hashlib, json, tempfile
from edicao import perfil

def guardar(arq, d):
    arq.write_text(json.dumps(d, ensure_ascii=True, indent=2), encoding="utf8")
    return hashlib.sha256(arq.read_bytes()).hexdigest()

def b64(b):
    return base64.b64encode(b).decode("ascii")

with tempfile.TemporaryDirectory() as pasta:
    raiz = Path(pasta)
    sub = raiz / "perfil"
    sub.mkdir()
    entrada = sub / "matriz.json"
    arq_perfil = entrada.with_suffix(".atlantico.json")
    d = dict(
        pessoas=[dict(id="ficha", nome="Éva <Fictícia>")], capa=dict(privada=True),
        livro=[dict(titulo="Livro 1", fontes=["registro", "folha"], medidas={
            "10": 1.0, "2": 1e-5, "30": 1e-4, "1": 999999999999999999999999999999999999,
            "0": -0.0, "9": 1e16, "8": 1e15, "4": 5e-324, "3": 1.7976931348623157e308
        })], outros=["𐐀", "linha\\nseguinte", "aba\\t\u2028", chr(31), "$& e $$"]
    )
    d["livro"] += [dict(titulo="Capítulo " + str(i), fontes=["folha"]) for i in range(2, 5)]
    p = dict(
        versao=1, sha256=guardar(entrada, d), edicoes={},
        ramos=[["Ramo 'Éva'", "#123456"]] * 2 + [["Outro", "#abcdef"], ["Ramo 'Éva'", "#123456"]], pares={"ficha": ["nome", "grafia"]}, assinatura="A & B 'C' \\"D\\" <$&>",
        quadros=[{"1": "Éva </script>", "7": 1e-7}], links={"registro": "https://exemplo.invalid/folha"},
        grupos=[dict(country="Brasil", heading="Legado", items=[
            ["registro", "A < B", "Folha $&"], ["folha", "Ato", "Outra folha"]
        ])]
    )
    for tipo in ("familiar", "privada"):
        recorte = copy.deepcopy(d)
        recorte["capa"]["privada"] = tipo == "privada"
        if tipo == "privada":
            medidas = recorte["livro"][0]["medidas"]
            medidas["10"] = 1
            recorte["livro"][0]["medidas"] = dict(reversed(list(medidas.items())))
        else:
            recorte["livro"][0]["titulo"] = "Capítulo em circulação"
        p["edicoes"][tipo] = dict(
            arquivo="../" + tipo + ".json", revisado=True, sha256=guardar(raiz / (tipo + ".json"), recorte),
            modelo="<html><head><title>" + tipo + "</title></head><body>"
                 + "<script type=\\"application/json\\" id=\\"dados\\">@@BASE@@</script>"
                 + "<script>globalThis.legadoExecutado = true;</script>"
                 + "<script>let a=@@FONTES@@,b=@@PARES@@;const bookGroup=n=>(@@RAMOS@@)[n-1];</script>"
                 + "<a data-url=\\"@@PDF@@\\">@@ASSINATURA@@</a> @@DESCONHECIDO@@</body></html>"
        )
    chave = guardar(arq_perfil,p)
    pares = {}
    for tipo in ("familiar", "privada"):
        _, _, html = perfil(entrada, tipo == "privada", chave)
        pdf = ("%PDF-1.4\\n" + tipo + "\\n%%EOF").encode()
        pares[tipo] = dict(html=html.replace("@@PDF@@", b64(pdf)), pdf=b64(pdf),
                           dados=b64((raiz / (tipo + ".json")).read_bytes()))
    print(json.dumps(dict(base=b64(entrada.read_bytes()), perfil=b64(arq_perfil.read_bytes()), chave=chave, pares=pares)))
`;
  const saida = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', script], {
    cwd: resolve(raiz, 'ferramentas'), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(saida.status, 0, saida.stderr || String(saida.error));
  const dados = JSON.parse(saida.stdout);
  fixture = { base: deBase64(dados.base), perfil: deBase64(dados.perfil), chave: dados.chave, pares: {} };
  for (const [tipo, par] of Object.entries(dados.pares)) {
    fixture.pares[tipo] = { html: par.html, pdf: deBase64(par.pdf), dados: deBase64(par.dados) };
  }
});

function validar(alteracoes = {}) {
  const { base, perfil, chave, pares } = { ...fixture, ...alteracoes };
  return LegadoEditorial.validar(base, perfil, chave, pares);
}

async function editarPerfil(mudar, pares = fixture.pares) {
  const p = Verificar.lerDados(Acervo.texto(fixture.perfil));
  await mudar(p);
  const perfil = codificar(p), chave = await Acervo.sha(perfil);
  return { perfil, chave, pares };
}

function editarPar(tipo, novosCampos) {
  return { ...fixture.pares, [tipo]: { ...fixture.pares[tipo], ...novosCampos } };
}

test('reconstrói os dois leitores de edicao.perfil, com chaves ordenadas, floats, identidade e assinatura', async () => {
  assert.equal(await validar(), true);
  assert.equal(globalThis.legadoExecutado, undefined);
  const familiar = fixture.pares.familiar.html;
  assert.match(familiar, /"10": 1\.0, "2": 1e-05, "30": 0\.0001, "1": 999999999999999999999999999999999999, "0": -0\.0/);
  assert.match(familiar, /A &amp; B &#x27;C&#x27; &quot;D&quot; &lt;\$&amp;&gt;/);
  assert.ok(familiar.includes('Éva \\u003cFictícia>'));
  assert.ok(familiar.includes(' @@DESCONHECIDO@@'));
});

test('recompõe a variante anterior com faixas consecutivas e aceita somente os bytes exatos', async () => {
  const { css, marca, atalhos } = globalThis.RECURSOS.legado;
  const quadros = String.raw`<script id="quadros-editoriais" type="application/json">[{"1": "Éva \u003c/script>", "7": 1e-07}]</script>`;
  const atual = `const bookGroup=n=>([["Ramo 'Éva'", "#123456"], ["Ramo 'Éva'", "#123456"], ["Outro", "#abcdef"], ["Ramo 'Éva'", "#123456"]])[n-1];`;
  const anterior = String.raw`const bookGroup=n=> n<=2?['Ramo \'Éva\'','#123456']:n<=3?['Outro','#abcdef']:['Ramo \'Éva\'','#123456'];`;
  const fontesAtuais = String.raw`[{"id": "registro", "titulo": "A \u003c B", "nota": "Folha $&", "grupo": "Brasil · Legado", "link": "https://exemplo.invalid/folha"}, {"id": "folha", "titulo": "Ato", "nota": "Outra folha", "grupo": "Brasil · Legado", "link": null}]`;
  const fontesAnteriores = String.raw`[{"id": "registro", "grupo": "Brasil · Legado", "titulo": "A \u003c B", "nota": "Folha $&", "link": "https://exemplo.invalid/folha"}, {"id": "folha", "grupo": "Brasil · Legado", "titulo": "Ato", "nota": "Outra folha", "link": null}]`;
  const pares = Object.fromEntries(Object.entries(fixture.pares).map(([tipo, par]) => {
    const html = par.html.replace('<style media="screen">' + css + '</style>', '')
      .replace(quadros, '').replace(marca, '').replace('<script>' + atalhos + '</script>', '')
      .replace(atual, () => anterior).replace(fontesAtuais, () => fontesAnteriores);
    assert.ok(html.includes(anterior));
    assert.ok(!html.includes('id="quadros-editoriais"'));
    return [tipo, { ...par, html }];
  }));
  assert.equal(await validar({ pares }), true);
  const ordemAtual = pares.familiar.html.replace(fontesAnteriores, () => fontesAtuais);
  await assert.rejects(validar({ pares: { ...pares, familiar: { ...pares.familiar, html: ordemAtual } } }), /HTML da edição familiar diverge/);
  for (const variante of [anterior.replace('n<=2', 'n<=1'), anterior.replace("['Outro'", "['Outros'"), anterior + 'globalThis.legadoExecutado=true;']) {
    const familiar = { ...pares.familiar, html: pares.familiar.html.replace(anterior, () => variante) };
    await assert.rejects(validar({ pares: { ...pares, familiar } }), /HTML da edição familiar diverge/);
  }
  assert.equal(globalThis.legadoExecutado, undefined);
});

test('exige a soma externa e confere os bytes do perfil, matriz e dados de cada edição', async () => {
  await assert.rejects(validar({ chave: '' }), /SHA-256 externo/);
  await assert.rejects(validar({ chave: '0'.repeat(64) }), /perfil Atlântico.*SHA-256/);
  await assert.rejects(validar({ base: codificar({}) }), /matriz privada.*SHA-256/);
  for (const tipo of ['familiar', 'privada']) {
    const pares = editarPar(tipo, { dados: codificar({}) });
    await assert.rejects(validar({ pares }), new RegExp('dados da edição ' + tipo + '.*SHA-256'));
  }
});

test('recusa alterações no código, nos dados visíveis, no anexo e no estilo do HTML', async () => {
  const html = fixture.pares.familiar.html;
  for (const alterado of [
    html.replace('legadoExecutado = true', 'legadoExecutado = false'),
    html.replace('Capítulo em circulação', 'Outro capítulo'),
    html.replace('<style media="screen">', '<style>'),
    html + '\n',
  ]) {
    await assert.rejects(validar({ pares: editarPar('familiar', { html: alterado }) }), /HTML da edição familiar diverge/);
  }
  await assert.rejects(validar({ pares: editarPar('privada', { pdf: fixture.pares.familiar.pdf }) }), /HTML da edição privada diverge/);
  assert.equal(globalThis.legadoExecutado, undefined);
});

test('valida público, capítulos, revisão, cobertura de referências, links, pares e marcadores', async () => {
  for (const [mudar, erro] of [
    [p => { p.versao = 2 }, /Versão de perfil/],
    [p => { p.edicoes.privada.revisado = 1 }, /edição privada ainda precisa de revisão/],
    [p => { p.ramos.push('excedente') }, /capítulos e ramos/],
    [p => { p.grupos[0].items.push(['registro', 'duplicado', 'folha']) }, /referência citada uma vez/],
    [p => { p.grupos[0].items.pop() }, /referência citada uma vez/],
    [p => { p.grupos[0].items[0] = ['registro', 'incompleto'] }, /Item do caderno/],
    [p => { p.links.registro = 'http://exemplo.invalid' }, /links HTTPS/],
    [p => { p.links.inexistente = 'https://exemplo.invalid' }, /links HTTPS/],
    [p => { p.pares.inexistente = 'Outra pessoa' }, /Nome paralelo sem pessoa/],
    [p => { p.edicoes.familiar.modelo = p.edicoes.familiar.modelo.replace('@@FONTES@@', '') }, /marcadores/],
    [p => { p.edicoes.familiar.modelo += '@@BASE@@' }, /marcadores/],
    [p => { p.assinatura += '@@PDF@@' }, /posição do download/],
  ]) {
    await assert.rejects(validar(await editarPerfil(mudar)), erro);
  }
  const trocarPublico = dados => dados.replace('"privada": false', '"privada": true');
  const mudarInteiro = dados => dados.replace('999999999999999999999999999999999999', '999999999999999999999999999999999998');
  for (const [tipo, mudar, erro] of [
    ['familiar', trocarPublico, /Público incompatível/],
    ['privada', mudarInteiro, /Capítulos da matriz privada alterados/],
  ]) {
    const dados = utf8.encode(mudar(Acervo.texto(fixture.pares[tipo].dados)));
    const caso = await editarPerfil(async p => { p.edicoes[tipo].sha256 = await Acervo.sha(dados); }, editarPar(tipo, { dados }));
    await assert.rejects(validar(caso), erro);
  }
});

test('reabertura preserva o perfil e revalida os recortes mesmo com título familiar distinto', async () => {
  for (const modulo of ['projeto','nucleo','nomes']) require('../src/'+modulo+'.js');
  globalThis.fflate = require('../vendor/fflate.js');
  // Isola o contrato do arquivo. Os PDFs reais são exercitados em acervo.cjs.
  globalThis.Extrair = { paginas: async b => [Acervo.texto(b).includes('privada')?'EDIÇÃO PRIVADA':'EDIÇÃO DA FAMÍLIA'] };
  const { base, perfil, pares } = structuredClone(fixture);
  const modelo = JSON.parse(Acervo.texto(perfil));
  for (const t of ['familiar','privada']) {
    const alterar = s => s.replace(/<a data-url="([^"]+)">/, '<script id="pdf-integral" type="application/octet-stream">$1</script><a>');
    modelo.edicoes[t].modelo = alterar(modelo.edicoes[t].modelo);
    pares[t].html = alterar(pares[t].html);
  }
  const bytes = codificar(modelo), chave = await Acervo.sha(bytes);
  const {zip,recibo} = await Acervo.preparar(base,pares,bytes,chave);
  const a = await Acervo.abrir(zip,recibo);
  assert.equal(a.selo.perfil,chave);
  const arquivos = fflate.unzipSync(zip);
  assert.deepEqual(arquivos['perfil.json'],bytes);
  arquivos['familiar/apresentacao.json'][4]^=1;
  const adulterado = fflate.zipSync(arquivos);
  const novo = codificar({...a.selo, zip: await Acervo.sha(adulterado)});
  await assert.rejects(Acervo.abrir(adulterado, novo), /dados da edição/);
});
