// node v4/test/reconciliar.cjs --referencia também compara os resultados com a 3.5.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { File } = require('node:buffer');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
globalThis.crypto ??= require('node:crypto').webcrypto;
globalThis.fflate = require('../vendor/fflate.js');
require('../src/projeto.js');
require('../src/reconciliar.js');
const { comparar, anexos, texto } = Reconciliar;
const base = require('../../exemplo/familia.json');
const editar = fn => {
  const d = structuredClone(base);
  fn(d);
  return d;
};

const versoes = [
  editar(d => d.documentos[0].lido = 'Outra leitura'),
  editar(d => d.pessoas[1].nasc.ano = 1902),
  editar(d => d.pessoas[1].nome = 'Outra pessoa'),
  editar(d => d.livro.reverse()),
  editar(d => d.lugares.pop()),
  editar(d => d.pessoas.reverse().forEach((p, i) => {
    d.pessoas[i] = Object.fromEntries(Object.entries(p).reverse());
  })),
  editar(d => d.pessoas.push(...['__proto__', '𐐀', 'Ａ'].map(id => ({ id })))),
];
const matriz = {
  pessoas: [
    { id: 'a', pai: 'b', mae: 'e' }, { id: 'b', mae: 'c' },
    { id: 'c', grafias: [{ doc: 'd' }] }, { id: 'e' },
    { id: 'f', fatos: [{ docs: ['d'] }] }, { id: 'g', nasc: { lugar: 'l' } },
  ],
  documentos: [{ id: 'd', pessoas: ['h'] }], lugares: [{ id: 'l' }],
  livro: [
    { titulo: 'A filha', pessoas: ['a'] }, { titulo: 'Imagem', imagem: { documento: 'd' } },
    { titulo: 'Lugar', lugares: ['l'] }, { titulo: 'Fonte', fontes: ['d'] },
    { titulo: 'Outro ramo', pessoas: ['e'] },
  ],
};
const removidas = { ...matriz, documentos: [], lugares: [] };

test('ano, nome, leitura, ordem, IDs especiais e referências nas duas versões', () => {
  assert.ok(comparar(base, versoes[0]).caminhos_a_rever.includes('iara'));
  for (const v of versoes.slice(1, 3)) {
    assert.deepEqual(comparar(base, v).alterados.pessoas, [base.pessoas[1].id]);
  }
  assert.ok(comparar(base, versoes[3]).livro_mudou);
  assert.deepEqual(comparar(base, versoes[5]).caminhos_a_rever, []);
  assert.deepEqual(comparar(base, versoes[6]).alterados.pessoas, ['__proto__', 'Ａ', '𐐀']);
  for (const [a, b] of [[matriz, removidas], [removidas, matriz]]) {
    const r = comparar(a, b);
    assert.deepEqual(r.caminhos_a_rever, ['a', 'b', 'c', 'f', 'g', 'h']);
    assert.deepEqual(r.capitulos_a_reler.map(c => c.numero), [1, 2, 3, 4]);
    assert.equal(r.livro_mudou, false);
  }
  assert.throws(() => comparar(base, { pessoas: [{ id: 'x' }, { id: 'x' }] }), /duplicado/);
});

test('duas revisões reabertas recuperam a comparação de cada etapa', async () => {
  const inicial = await Projeto.novo(base);
  const salvar = async (p, dados) =>
    Projeto.abrir([new File([await Projeto.salvar(p, dados)], 'teste.zip')]);
  const fim = await salvar(await salvar(inicial, versoes[0]), versoes[1]);
  const meio = await Projeto.anterior(fim), inicio = await Projeto.anterior(meio);
  assert.deepEqual(comparar(inicio.dados, meio.dados), comparar(base, versoes[0]));
  assert.deepEqual(comparar(meio.dados, fim.dados), comparar(versoes[0], versoes[1]));
  assert.deepEqual(inicial.dados, inicio.dados);
});

const arquivos = new Map([['a', Uint8Array.of(0, 255)], ['b', Uint8Array.of(0, 254)],
  ['c', Uint8Array.of(5, 0, 255).subarray(1)], ['d', new Uint8Array()]]);
test('reenvios por bytes, inclusive subarray e arquivo vazio', async () => {
  const esperado = [['a', 'c'], ['b'], ['d']];
  assert.deepEqual(await anexos(arquivos), esperado);
  assert.deepEqual(await anexos([...arquivos].map(([k, b]) => new File([b], k))), esperado);
});

const livro = { documentos: [{ id: 'd' }], livro: [
  { titulo: 'Aurora', texto: ['Chuva'], fontes: ['d'] },
  { titulo: 'Noite', texto: ['Estrelas'] },
] };
const paginas = [
  ['Aurora Chuva Noite Estrelas'], ['Noite Estrelas Aurora Chuva'], ['Aurora Chuva'],
  ['Aurora', 'Chuva Noite Estre', 'las'], ['AURÓRA Chuva', 'Noite Es-tre\nlas'],
  ['Aurora Chuva Noite Estrelas Łódź', 'Straße'],
];
const restrito = ['Outro', 'Lodz Strasse'];
test('ordem e página, extração ausente, exigência do documento e sigilo dos erros', () => {
  assert.deepEqual(paginas.map(p => texto(livro, p, ['d'], restrito).length), [0, 1, 1, 1, 0, 1]);
  for (const p of [undefined, [], [' '], [null], Array(1)]) assert.ok(texto({}, p).length);
  const erros = texto(livro, paginas[5], ['MARCADOR-PRIVADO'], restrito);
  assert.equal(erros.length, 2);
  assert.ok(texto({}, ['data:image/png;base64,MARCADOR'], [], ['MARCADOR']).length);
  assert.doesNotMatch(erros.join(), /MARCADOR|Lodz|Łódź|Strasse|Straße/);
  assert.ok(texto({ ...livro, documentos: [] }, paginas[0], ['d']).length);
  assert.ok(texto({ ...livro, livro: [livro.livro[1]] }, paginas[0], ['d']).length);
});

if (process.argv.includes('--referencia')) test('diferencial com ferramentas/reconciliar.py', async () => {
  const pares = versoes.map(v => [base, v]).concat([[matriz, removidas], [removidas, matriz]]);
  const programa = `
import json, sys, tempfile
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, 'ferramentas')
import reconciliar as r
pares, arquivos, livro, paginas, restrito = json.load(sys.stdin)
with tempfile.TemporaryDirectory() as tmp:
    caminhos = []
    for nome, conteudo in arquivos:
        arq = Path(tmp) / nome
        arq.write_bytes(bytes(conteudo))
        caminhos.append(arq)
    grupos = [[Path(n).name for n in g] for g in r.anexos(caminhos)]
    base = Path(tmp) / 'base.json'
    base.write_text(json.dumps(livro), encoding='utf-8')
    erros = []
    for p in paginas:
        with patch.object(r, 'texto_pdf', return_value=chr(12).join(p)):
            erros.append(r.verificar(base, pdf=True, exigir=['d'], restrito=restrito)['erros'])
    print(json.dumps([[r.comparar(*par) for par in pares], grupos, erros]))
`;
  const esperado = JSON.parse(execFileSync('python3', ['-B', '-c', programa], {
    cwd: path.resolve(__dirname, '../..'),
    input: JSON.stringify([pares, [...arquivos].map(([k, v]) => [k, [...v]]), livro, paginas, restrito]),
  }));
  assert.deepEqual([pares.map(p => comparar(...p)), await anexos(arquivos),
    paginas.map(p => texto(livro, p, ['d'], restrito))], esperado);
});
