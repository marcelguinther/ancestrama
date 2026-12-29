// node v4/test/memoria.cjs [--referencia]
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { File } = require('node:buffer');
globalThis.crypto ??= require('node:crypto').webcrypto;
globalThis.fflate = require('../vendor/fflate.js');
require('../src/projeto.js');
require('../src/busca.js');
require('../src/memoria.js');

const bytes = s => new TextEncoder().encode(s);
const json = x => bytes(JSON.stringify(x));
const diario = 'pesquisa/diário';
const paginas = diario + '/paginas.jsonl', pasta = diario + '/campanhas/Ramo (A)/';
const dados = {
  pessoas: [{ id: 'a', nome: 'Exemplo', pai: 'b', grafias: [{ tipo: 'Busca', nome: 'Łúcia' }],
    outros_nomes: ['Ana'], variantes_busca: ['Anna'], nome_paralelo: { nome: 'Anita', tipo: 'registro', docs: ['d'] } }],
  documentos: [{ id: 'd', titulo: '[Índice] | livro', lido: 'A < B', imagem: 'data:image/jpeg;base64,SIGILOSO',
    link: 'https://example.org/a(b)' }, { id: 'e', link: 'javascript:alert(123)' }]
};
const nota = bytes('Versão antiga.json\r\nDecisão manual');
const arquivos = {
  'genealogia.json': json({ versao: 1, base: 'dados/árvore nova.json', diario }),
  'dados/árvore nova.json': json(dados), 'RETOMADA.md': nota,
  [pasta + 'fila.json']: json({ objetivo: 'Identidade', tarefas: [{ id: 'a' }] }),
  [pasta + 'decisoes.jsonl']: bytes('{"id":"a","resultado":"pista"}\n{"id":"a","resultado":"conflito"}')
};
const abrir = zip => Projeto.abrir([new File([zip], 'ficticio.zip')]);
const projeto = () => abrir(fflate.zipSync(arquivos));
const aplicar = (p, mudancas) => ({ ...p, arquivos: new Map([...p.arquivos, ...mudancas]) });
const busca = { lugar: 'São João', tipo: 'Batismo', anos: '1900–1910', leu: 'Tudo', quem: 'A', achou: 'Nada' };

test('acrescenta sem regravar bytes, com e sem quebra, inclusive decisões', async () => {
  const p = await projeto();
  for (const fim of ['', '\n', '\r\n']) {
    const anterior = bytes('{"texto": "Página 1"}' + fim);
    const antes = aplicar(p, [[paginas, anterior]]);
    const alteracoes = Memoria.registrar(antes, 'pagina', { livro: 'C', numero: 2, texto: 'Página 2' });
    assert.equal(alteracoes.size, 1);
    assert.deepEqual(alteracoes.get(paginas).slice(0, anterior.length), anterior);
    assert.deepEqual(Memoria.consultar(aplicar(antes, alteracoes), 'pagina').map(r => r.texto), ['Página 1', 'Página 2']);
    assert.equal(Memoria.ler(antes, paginas).length, 1);
  }
  const log = pasta + 'decisoes.jsonl';
  const depois = aplicar(p, [[log, Memoria.adicionar(p, log, { id: 'a', resultado: 'reabrir' })]]);
  assert.deepEqual(Memoria.ler(depois, log).map(r => r.resultado), ['pista', 'conflito', 'reabrir']);
});

test('consulta por lugar e intervalo mantém a ordem e as páginas sem data', async () => {
  const p = await projeto();
  const b = aplicar(p, Memoria.registrar(p, 'busca', busca));
  const c = aplicar(b, Memoria.registrar(b, 'pagina', { livro: 'São João', numero: '4v', texto: 'Visto' }));
  assert.equal(Memoria.consultar(p, '').length, 0);
  for (const ano of [1900, 1905, 1910]) {
    const rows = Memoria.consultar(c, 'Sao-Joao', ano);
    assert.equal(rows.length, 2);
    assert.match(rows[0].dia, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(rows[0].controle, null);
    assert.equal(rows[1].numero, '4v');
  }
  assert.equal(Memoria.consultar(c, 'são', 1911).length, 1);
  assert.throws(() => Memoria.registrar(p, 'busca', {}), /lugar/);
  for (const nome of ['../fora.jsonl', diario + '/../a.jsonl', '/abs', 'a.jsonl', 'RETOMADA.md']) {
    assert.throws(() => Memoria.adicionar(p, nome, {}));
  }
  const invalido = aplicar(p, [[paginas, bytes('{}\nSIGILOSO')]]);
  assert.throws(() => Memoria.adicionar(invalido, paginas, {}), /linha 2\.$/);
});

test('índices, marca anterior, colisões e retomada sem modificar notas', async () => {
  const p = await projeto();
  const md = Memoria.indices(p);
  assert.equal(md.size, 5);
  assert.match(md.get('indices/FONTES.md'), /&#124; livro.*a%28b%29.*&lt;/);
  assert.doesNotMatch(md.get('indices/FONTES.md'), /SIGILOSO|javascript/);
  assert.match(md.get('indices/CAMPANHAS.md'), /Ramo%20%28A%29.*conflito \(1\)/);
  assert.doesNotMatch(md.get('indices/CAMPANHAS.md'), /pista/);
  assert.equal(Memoria.buscar(p, 'lucia')[0].nome, 'indices/GRAFIAS.md');
  assert.throws(() => Memoria.retomar(p), /desatualizados/);
  assert.throws(() => Memoria.indices(p, { pessoas: [...dados.pessoas, ...dados.pessoas] }), /repetidos/);
  const atual = aplicar(p, Memoria.atualizar(p));
  const nome = 'indices/PESSOAS.md';
  for (const marca of ['genealogia-autonoma', 'genealogia-com-fontes']) {
    const antiga = bytes(md.get(nome).replace('ancestrama:', marca + ':'));
    const legado = aplicar(atual, [[nome, antiga]]);
    assert.match(Memoria.retomar(legado), /árvore nova.json[\s\S]*antiga.json/);
    assert.deepEqual(legado.arquivos.get(nome), antiga);
    assert.deepEqual(Memoria.atualizar(legado).get(nome), bytes(md.get(nome)));
  }
  assert.throws(() => Memoria.atualizar(aplicar(p, [[nome, nota]])), /manual/);
  assert.deepEqual(atual.arquivos.get('RETOMADA.md'), nota);
});

test('ZIP atualizado retoma a base correta, mantém o diário e permite voltar', async () => {
  const p = await projeto();
  const q = await abrir(await Projeto.salvar(p, dados, Memoria.registrar(p, 'busca', busca), Memoria.atualizar));
  assert.ok(Memoria.retomar(q).includes(q.base));
  assert.equal(Memoria.consultar(q, 'Joao').length, 1);
  assert.deepEqual((await Projeto.anterior(q)).arquivos, p.arquivos);
  const r = await abrir(await Projeto.salvar(q, dados, Memoria.registrar(q, 'busca', busca), Memoria.atualizar));
  assert.equal(Memoria.consultar(r, 'Joao').length, 2);
  assert.equal(Memoria.atualizar(r).size, 0);
  assert.deepEqual((await Projeto.anterior(r)).arquivos, q.arquivos);
});

if (process.argv.includes('--referencia')) test('os cinco índices coincidem com a 3.5', async () => {
  const { execFileSync } = require('node:child_process');
  const p = await projeto();
  const md = Object.fromEntries(Memoria.indices(p));
  const esperado = execFileSync('python3', ['-B', '-c', `
import json, sys, tempfile, zipfile, io
from pathlib import Path
sys.path.insert(0, 'ferramentas')
import projeto
with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
        z.extractall(tmp)
    print(json.dumps({'indices/'+k:v for k,v in projeto.montar(Path(tmp).resolve()).items()}))
`], { cwd: require('node:path').resolve(__dirname, '../..'), input: fflate.zipSync(arquivos) });
  assert.deepEqual(md, JSON.parse(esperado));
});

test('manifesto sem base permite consultar a cobertura inicial e retomar sem inventar uma soma', async () => {
 const p=await abrir(fflate.zipSync({'genealogia.json':json({versao:1,base:null,diario})}));
 const ativos=aplicar(p,Memoria.atualizar(p));
 assert.match(Memoria.retomar(ativos),/Base ativa do manifesto · a definir/);
 const resumo=new TextDecoder().decode(ativos.arquivos.get('indices/RESUMO.md'));
 assert.match(resumo,/Sem base definida/);assert.doesNotMatch(resumo,/SHA-256/);
 assert.deepEqual(Memoria.buscar(ativos,'João'),[]);
});
