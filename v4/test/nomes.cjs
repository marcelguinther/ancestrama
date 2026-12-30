'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
globalThis.fflate = require('../vendor/fflate.js');
for (const m of ['verificar', 'projeto', 'busca', 'nomes']) require('../src/' + m + '.js');

const base = { raiz: 'a', pessoas: [
  { id: 'a', nome: '森 花', nome_paralelo: { nome: 'Hana Mori' }, nasc: { ano: 1821 } },
  { id: 'b', nome: 'Ana do Vale', nasc: { ano: 1870 }, morte: { ano: 1910 }, grafias: [{ nome: 'Anna' }] },
  { id: 'c', nome: 'Ana do Vale', nasc: { ano: 1910 } },
] };
const transcricoes = [
  { arquivo: 'Um.txt', texto: '森 花\r\nAna do Vale\f\fMaria\nMül-\r\nler' },
  { arquivo: 'Dois.txt', texto: 'Hana Mori\n\fAna do Vale\nИванъ\nŁódź Straße' },
];

test('índice v3 por JSON ou HTML inerte, nomes alternativos e blocos ambíguos', () => {
  const json = JSON.stringify(base);
  const html = '<script type="application/json" id="dados">' + json + '</script>';
  const lista = Nomes.montar(json);
  assert.deepEqual(lista, Nomes.montar('<script>throw Error()</script>' + html));
  assert.deepEqual(lista[0], { id: 'a', nome: '森 花', nasceu: 1821, morreu: null, outros_nomes: ['Hana Mori'] });
  assert.deepEqual(Busca.quem(lista, 'Hana Mori'), [{ id: 'a', nome: '森 花', forma: 'Hana Mori' }]);
  assert.throws(() => Nomes.montar(html + html), /único/);
  assert.throws(() => Nomes.montar('<script id="dados">{</script>'), /JSON inválido/);
  assert.throws(() => Nomes.montar('{"pessoas":[],"pessoas":[]}'), /repetidos/);
  assert.throws(() => Nomes.montar({ pessoas: [base.pessoas[0], base.pessoas[0]] }), /únicos/);
  assert.throws(() => Nomes.validar({ lista }), /edição 3/);
  assert.deepEqual(Nomes.formas('Ana do Vale').slice(0, 3), ['Ana do Vale', 'Ana Vale', 'A. Vale']);
});

test('homônimos e anotações por ID sobrevivem à atualização, ZIP e reabertura', async () => {
  const lista = Nomes.montar(base);
  assert.throws(() => Nomes.anotar(lista, { nome: 'Ana do Vale', formas: ['Anita'] }), /homônimos/);
  const anotada = Nomes.anotar(lista, { quem: 'b', formas: ['Anita'], ramo: 'Vale', lugar: 'Sul' });
  const proxima = Nomes.anotar(anotada, { nome: 'Outra ficha', lugar: 'Sul' });
  const nova = Nomes.montar(base, proxima);
  assert.equal(nova.at(-1).id, 'nota-4');
  assert.equal(nova[1].ramo, 'Vale');
  assert.equal(nova[2].ramo, undefined);
  assert.equal(lista[1].formas, undefined);
  const p = await Projeto.novo(base);
  const nome = p.manifesto.diario + '/nomes-v3.json';
  const mudancas = new Map([[nome, new TextEncoder().encode(JSON.stringify(nova))]]);
  const bytes = await Projeto.salvar(p, p.dados, mudancas);
  const salvo = await Projeto.abrir([new File([bytes], 'projeto.zip')]);
  assert.deepEqual(salvo.dados, base);
  const reaberto = Nomes.ler(new TextDecoder().decode(salvo.arquivos.get(nome)));
  assert.deepEqual(Busca.quem(reaberto, 'Anita').map(p => p.id), ['b']);
  assert.equal((await Projeto.anterior(salvo)).arquivos.has(nome), false);
});

test('cruzamento por página distingue alvo e menções, limita o ramo e inclui os extremos do ano', () => {
  const indice = Nomes.anotar(Nomes.montar(base), { quem: 'b', ramo: 'Vale' });
  const itens = Nomes.mencoes(indice, transcricoes, { procurava: 'b', ano: 1910 });
  assert.deepEqual(itens.map(x => x.id), ['a', 'b', 'c', 'a', 'b', 'c']);
  assert.equal(itens[1].tipo, 'alvo');
  assert.equal(itens[2].tipo, 'menção');
  assert.equal(itens[3].forma, 'Hana Mori');
  assert.deepEqual(Nomes.mencoes(indice, transcricoes, { so: 'Vale' }).map(x => x.pagina), [1, 2]);
  assert.deepEqual(Nomes.mencoes(indice, transcricoes, { so: 'b', ano: 1911 }), []);
  assert.equal(Nomes.mencoes(indice, transcricoes, { limite: 1 }).length, 1);
});

test('termos, grafias, hifens e limite entre arquivos sem duplicação de linhas', async () => {
  const localizar = async opcoes => (await Nomes.localizar(transcricoes, opcoes)).trechos;
  assert.deepEqual(await localizar({ termos: ['muller', 'Müller', 'lodz strasse'] }), [
    { arquivo: 'Um.txt', pagina: 3, linha: 2, trecho: 'Müller' },
    { arquivo: 'Dois.txt', pagina: 2, linha: 3, trecho: 'Łódź Straße' },
  ]);
  assert.deepEqual(await localizar({ termos: ['muller'], modo: 'literal' }), []);
  assert.equal((await localizar({ termos: ['Müll'], modo: 'literal' }))[0].linha, 2);
  assert.equal((await localizar({ termos: ['Mueller'], modo: 'grafias' }))[0].trecho, 'Müller');
  assert.equal((await localizar({ termos: ['Ana'], limite: 1 }))[0].arquivo, 'Um.txt');
  assert.deepEqual(await localizar({ termos: ['Ana'], limite: 0 }), []);
});

if (process.argv.includes('--navegador')) test('Chrome offline, Worker do aplicativo, revisão de proposta e consulta privada', async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(5000);
    const erros = [];
    p.on('pageerror', e => erros.push(e.message));
    p.on('request', r => { if (/^https?:/i.test(r.url())) erros.push('rede') });
    const botao = name => p.getByRole('button', { name, exact: true }).click();
    const campo = rotulo => p.getByLabel(rotulo, { exact: true });
    await p.goto(pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href);
    await p.click('#demo');
    await p.click('#pesquisar');
    await campo('Transcrições locais em TXT').setInputFiles(transcricoes.map(x => ({
      name: x.arquivo, buffer: Buffer.from(x.texto), mimeType: 'text/plain',
    })));
    await p.getByText('Opções de busca nas transcrições', { exact: true }).click();
    assert.equal(await campo('Sintaxe da expressão').inputValue(), 'python');
    await campo('Expressão regular (opcional)').fill(String.raw`\b(?P<nome>иванъ)\b`);
    await botao('Pesquisar no projeto');
    await p.getByText('Dois.txt · pág. 2, linha 2 · Иванъ', { exact: true }).waitFor();
    await campo('Expressão regular (opcional)').fill('(?<=И)ванъ');
    await botao('Pesquisar no projeto');
    await p.getByRole('alert').filter({ hasText: /modo Python.*Busca pendente/ }).waitFor();
    assert.equal(await p.getByRole('heading', { name: /^Trechos/ }).count(), 0);
    await campo('Sintaxe da expressão').selectOption('javascript');
    await campo('Expressão regular (opcional)').fill('(?<nome>M.ller)');
    await botao('Pesquisar no projeto');
    await p.getByText('Um.txt · pág. 3, linha 2 · Müller', { exact: true }).waitFor();
    await p.getByText(/limites de palavra do JavaScript/).waitFor();
    assert.equal(await p.getByRole('alert').filter({ hasText: /Busca pendente/ }).count(), 0);
    await p.getByText('Índice privado de nomes', { exact: true }).click();
    await campo('Pessoa no índice').selectOption('joao');
    await p.getByText('Acrescentar grafia ou pessoa ao índice', { exact: true }).click();
    await campo('Grafias adicionais, uma por linha').fill('VarianteTeste');
    await botao('Acrescentar anotação');
    assert.equal(await p.evaluate(() => Oficina.state.alteracoes.has('diario/nomes-v3.json')), true);
    assert.equal(await p.evaluate(() => document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth), true);
    await botao('Campanhas');
    async function criar(pergunta, temaAdicional) {
      await campo('Pergunta').fill(pergunta);
      await campo('Local e período').fill('Distrito de teste, 1907');
      await campo('Ramo').fill('Vale');
      if (temaAdicional) {
        await p.getByText('Combinar com outros temas', { exact: true }).click();
        await campo(temaAdicional).check();
      }
      await botao('Planejar campanha');
      assert.equal(await campo('Campanha').locator('option:checked').innerText(), pergunta);
    }
    await criar('Quem assinou?', '');
    await campo('Campanha').selectOption('');
    await criar('Que registro menciona os pais?', 'Migração');
    assert.match(await p.innerText('#conteudo'), /Filiação · Migração/);
    await campo('Filtrar por ramo').selectOption('Vale');
    await campo('Limite do lote').fill('1');
    await campo('Limite do lote').press('Tab');
    await campo('Justificativa').fill('A assinatura é uma pista.');
    await campo('Fonte ou registro do bloqueio').fill('Livro B, folha 17');
    await botao('Registrar resultado');
    assert.equal(await campo('Campanha').locator('option:checked').innerText(), 'Que registro menciona os pais?');
    assert.equal(await campo('Filtrar por ramo').inputValue(), 'Vale');
    assert.equal(await campo('Limite do lote').inputValue(), '1');
    assert.match(await p.innerText('#conteudo'), /1 registro/);
    await p.click('#fechar');
    await p.reload();
    await p.click('#demo');
    await p.click('#assistente');
    await campo('Registro').selectOption('livro-1907');
    await campo('Acervo, livro ou página').check();
    await campo('Permitir alterar Leitura do registro').check();
    await campo('Pergunta').fill('Qual é a referência?');
    await botao('Conferir contexto');
    const c = JSON.parse(await p.locator('#conteudo pre').innerText());
    await botao('Baixar contexto');
    delete c.pergunta; delete c.permitidos;
    c.campos = { lido: 'Outra leitura de teste.' };
    c.justificativa = 'Exemplo';
    await botao('Revisar proposta');
    await campo('Proposta JSON').fill(JSON.stringify(c));
    await botao('Conferir diferenças');
    assert.equal(await p.evaluate(() => Oficina.state.pendente), false);
    await botao('Aplicar proposta');
    assert.equal(await p.evaluate(() => Oficina.state.dados.documentos[0].lido), c.campos.lido);
    assert.equal(await p.isChecked('#revisao'), false);
    assert.deepEqual(erros, []);
  } finally { await browser.close() }
});
