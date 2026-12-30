// node v4/test/intervalos.cjs [--navegador] [--webkit]
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { File } = require('node:buffer');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
globalThis.crypto ??= require('node:crypto').webcrypto;
globalThis.fflate = require('../vendor/fflate.js');
require('../src/projeto.js');
require('../src/busca.js');
require('../src/memoria.js');

const enc = new TextEncoder();
const codificar = entrada => enc.encode(JSON.stringify(entrada));
const busca = {
  lugar: 'Vila Fictícia', tipo: 'Batismos', anos: '1900–1903',
  leu: 'Leitura direta do volume digitalizado', quem: 'Íris Fictícia',
  achou: 'Consulta parcial',
};
const parcial = {
  ...busca, unidade: 'Arquivo de Ensaio · Livro B2', total_imagens: 5,
  imagens_vistas: '1,2,4', imagens_bloqueadas: '3', lacunas: 'A imagem 5 ainda não foi aberta.',
};
const original = enc.encode('Nota fictícia original.\r\n');
const abrir = zip => Projeto.abrir([new File([zip], 'ficticio.zip')]);
async function ficticio(numero, linhas) {
  const diario = 'pesquisa/diário-' + numero;
  const nome = diario + '/buscas.jsonl';
  const base = 'fontes/Base fictícia.json';
  const entradas = {
    'genealogia.json': codificar({ versao: 1, base, diario }),
    [base]: codificar({ pessoas: [{ id: 'iris-' + numero, nome: 'Íris Fictícia' }] }),
    'RETOMADA.md': original,
  };
  if (linhas) entradas[nome] = linhas;
  return { entrada: await abrir(fflate.zipSync(entradas)), nome };
}
async function roundtrip(p, dados) {
  const alteracoes = Memoria.registrar(p, 'busca', dados);
  const zip = await Projeto.salvar(p, p.dados, alteracoes, Memoria.atualizar);
  const q = await abrir(zip);
  assert.equal(q.indice.projeto, p.indice.projeto);
  assert.equal(q.manifesto.diario, p.manifesto.diario);
  assert.equal(dirname(q.base), dirname(p.base));
  assert.deepEqual(q.arquivos.get(p.base), p.arquivos.get(p.base));
  assert.equal(q.dados.pessoas[0].id, p.dados.pessoas[0].id);
  assert.deepEqual(q.arquivos.get('RETOMADA.md'), original);
  assert.deepEqual((await Projeto.anterior(q)).arquivos, p.arquivos);
  return q;
}

test('projeto 1 · conserva o intervalo parcial e calcula imagem 5 e cópia alternativa da 3', async () => {
  const { entrada, nome } = await ficticio(1);
  const reaberto = await roundtrip(entrada, parcial);
  const [item] = Memoria.consultar(reaberto, 'Vila Fictícia', 1902);
  assert.equal(item.unidade, parcial.unidade);
  assert.equal(item.total_imagens, 5);
  assert.equal(item.imagens_vistas, '1,2,4');
  assert.equal(item.imagens_bloqueadas, '3');
  assert.equal(item.lacunas, parcial.lacunas);
  assert.match(item.retomada, /Tentar imagem 5.*cópia alternativa.*imagem 3/);
  assert.equal(item.resultado, undefined);
  assert.equal(Memoria.ler(reaberto, nome).length, 1);
});

test('projeto 2 · exige controle positivo e escopo para negativo, inclusive resultado textual explícito', async () => {
  const { entrada } = await ficticio(2);
  const negativo = { ...parcial, resultado: 'negativo', achou: 'Íris não apareceu nas imagens vistas' };
  assert.throws(() => Memoria.registrar(entrada, 'busca', negativo), /controle positivo/i);
  assert.throws(() => Memoria.registrar(entrada, 'busca', { ...negativo, controle: {} }), /controle positivo/i);
  const controle = 'Outro batismo identificável nas imagens 1–2, mesmo acervo e leitura direta';
  assert.throws(() => Memoria.registrar(entrada, 'busca', { ...negativo, controle, escopo: '  ' }), /escopo/i);
  assert.throws(() => Memoria.registrar(entrada, 'busca', { ...parcial, achou: 'Negativo no recorte' }), /controle positivo/i);
  const escopo = 'Batismos de Vila Fictícia, 1900–1903, nas imagens 1, 2 e 4 do Livro B2';
  const reaberto = await roundtrip(entrada, { ...negativo, controle, escopo });
  const [item] = Memoria.consultar(reaberto, 'Vila Fictícia', 1901);
  assert.equal(item.resultado, 'negativo');
  assert.equal(item.controle, controle);
  assert.equal(item.escopo, escopo);
  assert.equal(item.imagens_bloqueadas, '3');
  assert.match(item.retomada, /imagem 5/);
});

test('projeto 3 · abre o legado sem inventar cobertura nem regravar o JSONL original', async () => {
  const legado = enc.encode(JSON.stringify({ dia: '2020-05-01', ...busca, achou: 'Negativo', controle: null }, null, 0));
  const { entrada, nome } = await ficticio(3, legado);
  const [antes] = Memoria.consultar(entrada, 'Vila Fictícia', 1901);
  assert.equal(antes.unidade, undefined);
  assert.equal(antes.imagens_vistas, undefined);
  assert.equal(antes.retomada, undefined);
  const reaberto = await roundtrip(entrada, { ...parcial, imagens_vistas: '5', retomada: 'Ler o verso da imagem 5.' });
  assert.deepEqual(reaberto.arquivos.get(nome).slice(0, legado.length), legado);
  const [antigo, novo] = Memoria.consultar(reaberto, 'Vila Fictícia', 1901);
  assert.deepEqual(antigo, antes);
  assert.equal(novo.retomada, 'Ler o verso da imagem 5.');
});

test('projeto 4 · distingue nova cobertura e exige motivo de repetição para as mesmas imagens', async () => {
  const { entrada } = await ficticio(4);
  const primeiro = await roundtrip(entrada, parcial);
  const repetido = { ...parcial, lugar: 'vila ficticia', imagens_vistas: '4, 1–2', achou: 'Nova observação' };
  assert.throws(() => Memoria.registrar(primeiro, 'busca', { ...repetido, justificativa_repeticao: ' ' }), /busca.*já.*justific/i);
  const reaberto = await roundtrip(primeiro, { ...repetido, justificativa_repeticao: 'Nova leitura do sobrenome com contraste.' });
  const proximo = await roundtrip(reaberto, {
    ...busca, unidade: parcial.unidade, imagens_vistas: '5',
  });
  const itens = Memoria.consultar(proximo, 'Vila Fictícia', 1903);
  assert.equal(itens.length, 3);
  assert.match(itens[1].justificativa_repeticao, /contraste/);
  assert.equal(itens[2].imagens_vistas, '5');
  assert.equal(itens[2].retomada, 'Buscar cópia alternativa para a imagem 3.');
  const concluido = await roundtrip(proximo, { ...busca, unidade: parcial.unidade, imagens_vistas: '3' });
  const historico = Memoria.consultar(concluido, 'Vila Fictícia', 1903);
  assert.equal(historico[0].imagens_bloqueadas, '3');
  assert.equal(historico[3].retomada, undefined);

  const outro = { ...busca, quem: 'Outra pessoa fictícia', justificativa_repeticao: '' };
  const plano = await roundtrip(concluido, outro);
  assert.throws(() => Memoria.registrar(plano, 'busca', outro), /busca.*já.*justific/i);
});

test('projeto 5 · aceita fólios e conserva a retomada manual', async () => {
  const { entrada } = await ficticio(5);
  const reaberto = await roundtrip(entrada, {
    ...busca, unidade: 'Livro encadernado', imagens_vistas: '1v, 2r–3v', imagens_bloqueadas: '4r',
    lacunas: 'Numeração original por fólio.',
  });
  const [item] = Memoria.consultar(reaberto, 'Vila Fictícia');
  assert.equal(item.imagens_vistas, '1v, 2r–3v');
  assert.equal(item.imagens_bloqueadas, '4r');
  assert.equal(item.retomada, undefined);

  const manual = await roundtrip(reaberto, { ...busca, unidade: 'Outra digitalização', imagens_vistas: '1–5', total_imagens: 5 });
  assert.equal(Memoria.consultar(manual, 'Vila Fictícia')[1].retomada, undefined);
  const final = await roundtrip(manual, {
    ...busca, unidade: 'Terceira digitalização', imagens_vistas: '1–1999999999',
    imagens_bloqueadas: '2000000000',
  });
  assert.match(Memoria.consultar(final, 'Vila Fictícia')[2].retomada,
    /imagem 2000000001 se houver.*imagem 2000000000/);
});

if (process.argv.includes('--navegador')) test('oficina offline · registra, salva e reabre um intervalo', async t => {
  const { chromium, webkit } = require('playwright-core');
  const browser = process.argv.includes('--webkit')
    ? await webkit.launch(process.env.WEBKIT_BIN ? { executablePath: process.env.WEBKIT_BIN } : {})
    : await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const dir = mkdtempSync(join(tmpdir(), 'ancestrama-intervalos-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const caminho = join(dir, 'projeto-ficticio.zip');
  const p = await browser.newPage({ viewport: { width: 390, height: 840 }, acceptDownloads: true });
  const erros = [], rede = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route(/^https?:/i, r => { rede.push(r.request().url()); return r.abort(); });
  p.setDefaultTimeout(12000);
  await p.goto(pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href);
  const botao = nome => p.getByRole('button', { name: nome, exact: true });
  const campo = nome => p.getByLabel(nome, { exact: true });
  await p.locator('#demo').click();
  await p.locator('#pesquisar').click();
  await botao('Diário').click();
  await campo('Atividade').selectOption('busca');
  for (const [rotulo, valor] of [
    ['Local', parcial.lugar], ['Tipo de documento', parcial.tipo], ['Período', parcial.anos],
    ['O que foi consultado', parcial.leu], ['Pessoa procurada', parcial.quem], ['Resultado', parcial.achou],
  ]) await campo(rotulo).fill(valor);
  await p.getByText('Cobertura por intervalo (opcional)', { exact: true }).click();
  for (const [rotulo, valor] of [
    ['Unidade consultada', parcial.unidade], ['Total de imagens', String(parcial.total_imagens)],
    ['Imagens vistas', parcial.imagens_vistas], ['Imagens bloqueadas', parcial.imagens_bloqueadas],
    ['Lacunas', parcial.lacunas],
  ]) await campo(rotulo).fill(valor);
  await campo('Classificação do resultado').selectOption('negativo');
  await botao('Registrar no diário').click();
  await p.getByRole('alert').filter({ hasText: /controle positivo/i }).waitFor();
  await campo('Classificação do resultado').selectOption('');
  await botao('Registrar no diário').click();
  await botao('Consultar diário').click();
  const retomada = p.getByText(/Ponto de retomada.*imagem 5.*imagem 3/);
  await retomada.waitFor();
  assert.equal(await p.locator('#janela').evaluate(janela => janela.scrollWidth <= janela.clientWidth), true);
  await p.locator('#fechar').click();

  await botao('Salvar projeto privado').click();
  const [download] = await Promise.all([p.waitForEvent('download'), botao('Baixar projeto privado').click()]);
  await download.saveAs(caminho);
  const reaberto = await abrir(readFileSync(caminho));
  assert.equal(Memoria.consultar(reaberto, 'Vila Fictícia')[0].imagens_bloqueadas, '3');
  await p.locator('#copiaLocal').setInputFiles(caminho);
  await p.getByText(/Cópia conferida/).waitFor();
  await botao('Início').click();
  await botao('Abrir projeto').click();
  await p.locator('#arquivos').setInputFiles(caminho);
  await p.locator('#pesquisar').click();
  await botao('Diário').click();
  await botao('Consultar diário').click();
  await retomada.waitFor();
  await p.getByText('Imagens vistas · 1,2,4', { exact: true }).waitFor();
  assert.deepEqual(erros, []);
  assert.deepEqual(rede, []);
});
