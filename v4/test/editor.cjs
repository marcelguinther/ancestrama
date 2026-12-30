// NODE_PATH=... node v4/test/editor.cjs
'use strict';
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const fflate = require('../vendor/fflate.js');

const app = pathToFileURL(path.resolve(__dirname, '../dist/Ancestrama.html')).href;
const json = obj => Buffer.from(JSON.stringify(obj));
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==', 'base64',
);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, acceptDownloads: true });
    page.setDefaultTimeout(6500);
    const pedidos = [];
    await page.route(/^https?:/i, r => { pedidos.push(r.request().url()); return r.abort(); });
    await page.goto(app);
    const onclick = n => page.getByRole('button', { name: n, exact: true }).click();
    const input = n => page.getByLabel(n, { exact: true });
    const etapa = async (aba, fn) => {
      await page.click('#editar');
      if (aba) await onclick(aba);
      await fn();
      await onclick('Aplicar alterações');
      try { await page.locator('#janela').waitFor({ state: 'hidden' }); }
      catch (e) { throw Error((await page.locator('#janela .erro').textContent()) || e.message); }
    };
    const abrirResumo = prefixo => page.locator('summary').filter({ hasText: prefixo }).click();

    const primeiro = fflate.zipSync({
      'genealogia.json': json({ versao: 1, base: null, diario: 'diario' }),
      'notas.md': Buffer.from('# Nota fictícia que deve ser preservada\r\n'),
    });
    await page.click('#abrir');
    await page.locator('#arquivos').setInputFiles({ name: 'origem.zip', mimeType: 'application/zip', buffer: Buffer.from(primeiro) });
    await page.locator('#mesa').waitFor();
    await etapa('', async () => {
      await input('Nome').fill('Ana Fictícia');
      await input('Privacidade').selectOption('falecida');
    });
    await etapa('Lugares', async () => {
      await input('Nome do lugar').fill('Porto Fictício');
      await input('Latitude').fill('-30.03');
      await input('Longitude').fill('-51.22');
      await input('Código do país').fill('br');
    });
    await etapa('Fontes', async () => {
      await input('Título da fonte').fill('Livro de ensaio');
      await input('Transcrição').fill('Texto fictício em duas grafias.');
      await input('URL do acervo').fill('https://example.invalid/arquivo');
      await input('Link e texto revisados para circulação familiar').selectOption('sim');
      await abrirResumo(/^Informantes$/);
      await onclick('+ informante');
      await input('Pessoa da afirmação').selectOption('p1');
      await input('Afirmação').selectOption('nasc');
      await input('Informante').selectOption('nome');
      await input('Nome do informante sem ficha').fill('Declarante Fictício');
      await input('Conhecimento').selectOption('indireto');
      await abrirResumo(/^Imagem do documento$/);
      await input('Arquivo de imagem').setInputFiles({ name: 'documento-secreto.png', mimeType: 'image/png', buffer: png });
    });
    await etapa('', async () => {
      await input('Nascimento · ano').fill('1880');
      await input('Nascimento · lugar').selectOption('l1');
      await abrirResumo(/^Fontes de nascimento/);
      await page.locator('details[open]').filter({ has: page.locator('summary').filter({hasText:/^Fontes de nascimento/}) })
        .getByRole('checkbox', { name: 'Livro de ensaio · d1', exact: true }).check();
      await abrirResumo(/^Outros fatos$/);
      await onclick('+ fato');
      await input('Fato · ano').fill('1919');
      await input('Fato · lugar').selectOption('l1');
      await input('Texto ou justificativa de fato').fill('Chegada ao porto.');
      await abrirResumo(/^Nomes e grafias$/);
      await abrirResumo(/^Grafias com fonte$/);
      await onclick('+ grafia');
      await input('Grafia registrada').fill('Anna Fictícia');
      await input('Tipo de grafia').selectOption('assinatura');
      await input('Fonte da grafia').selectOption('d1');
    });
    await etapa('Capítulos', async () => {
      await input('Título do capítulo').fill('Duas grafias em um registro');
      await abrirResumo(/^Fontes do capítulo/);
      await input('Livro de ensaio · d1').check();
      await abrirResumo(/^Diagrama comparativo$/);
      await onclick('+ comparação');
      await input('Rótulo da comparação').fill('No registro');
      await input('Texto comparado').fill('Anna Fictícia');
      await input('Texto e diagrama revisados para circulação familiar').selectOption('sim');
    });

    const base = await page.evaluate(() => Oficina.state.dados);
    assert.equal(base.raiz, 'p1');
    assert.deepEqual(base.lugares[0], { id: 'l1', nome: 'Porto Fictício', lat: -30.03, lon: -51.22, pais: 'br' });
    assert.deepEqual(base.pessoas[0].nasc, { ano: 1880, lugar: 'l1', docs: ['d1'] });
    assert.deepEqual(base.pessoas[0].fatos, [{ ano: 1919, lugar: 'l1', texto: 'Chegada ao porto.' }]);
    assert.deepEqual(base.pessoas[0].grafias, [{ nome: 'Anna Fictícia', tipo: 'assinatura', doc: 'd1' }]);
    assert.deepEqual(base.documentos[0].informantes, [{ sobre: { pessoa: 'p1', campo: 'nasc' }, informante_nome: 'Declarante Fictício', conhecimento: 'indireto' }]);
    assert.deepEqual(base.livro[0].diagrama, [['No registro', 'Anna Fictícia']]);
    const imagem = base.documentos[0].imagem;
    assert.match(imagem.src, /^midia\/[a-f0-9]{32}\.png$/);
    assert.equal(imagem.revisado_circulacao, false);
    const pub = await page.evaluate(() => Nucleo.preparar(Oficina.state.dados, false).dados);
    assert.equal(pub.documentos[0].imagem, undefined);
    assert.equal(pub.documentos[0].informantes, undefined);
    assert.equal(pub.documentos[0].link, 'https://example.invalid/arquivo');
    await etapa('Fontes', async () => {
      await input('URL do acervo').fill('https://example.invalid/arquivo-novo');
      assert.equal(await input('Link e texto revisados para circulação familiar').inputValue(), 'nao');
    });
    const aposTroca = await page.evaluate(() => Nucleo.preparar(Oficina.state.dados, false).dados);
    assert.equal(aposTroca.documentos[0].link, undefined);
    assert.equal(aposTroca.documentos[0].imagem, undefined);

    // Uma falha na leitura da foto acontece depois da validação dos campos.
    // Ao corrigir, não reaproveitar a autorização, o link nem os itens aninhados.
    const antesDoErro = await page.evaluate(() => structuredClone(Oficina.state.dados));
    await etapa('Fontes', async () => {
      const link = input('URL do acervo'), revisao = input('Link e texto revisados para circulação familiar');
      const anterior = await link.inputValue();
      await link.fill('https://example.invalid/nao-aprovado');
      await revisao.selectOption('sim');
      await abrirResumo(/^Informantes$/);
      await input('Conhecimento').selectOption({ index: 0 });
      await abrirResumo(/^Imagem do documento$/);
      const arquivo = input('Arquivo de imagem');
      await arquivo.setInputFiles({ name: 'ilegivel.png', mimeType: 'image/png', buffer: Buffer.from('inválido') });
      await onclick('Aplicar alterações');
      await page.locator('#janela .erro').waitFor();
      assert.deepEqual(await page.evaluate(() => Oficina.state.dados), antesDoErro);
      await arquivo.setInputFiles([]);
      await input('Conhecimento').selectOption('indireto');
      await link.fill(anterior);
      assert.equal(await revisao.inputValue(), 'nao');
    });
    assert.deepEqual(await page.evaluate(() => Oficina.state.dados), antesDoErro);
    await etapa('Livro', async () => {
      await input('Título do livro').fill('Capa de ensaio');
      await input('Assinatura da pesquisa').fill('ASSINATURA FICTÍCIA');
      await input('Mostrar assinatura à família').selectOption('sim');
      await abrirResumo(/^Imagem da capa$/);
      const arquivo = input('Arquivo de imagem');
      await arquivo.setInputFiles({ name: 'ilegivel.png', mimeType: 'image/png', buffer: Buffer.from('inválido') });
      await onclick('Aplicar alterações');
      await page.locator('#janela .erro').waitFor();
      await arquivo.setInputFiles([]);
      await input('Mostrar assinatura à família').selectOption('nao');
    });
    assert.equal(await page.evaluate(() => Oficina.state.edicao.assinatura), undefined);
    await page.click('#salvar');
    const [download] = await Promise.all([page.waitForEvent('download'), onclick('Baixar projeto privado')]);
    const arquivo = await download.path();
    const pacote = fflate.unzipSync(readFileSync(arquivo));
    assert.deepEqual(Buffer.from(pacote[imagem.src]), png);
    assert.ok(!Object.keys(pacote).some(k => k.includes('documento-secreto.png')));
    assert.deepEqual(Buffer.from(pacote['notas.md']), Buffer.from('# Nota fictícia que deve ser preservada\r\n'));
    // A troca de ascendente não pode transferir uma prova de um homônimo.
    await page.goto(app);
    const homonimos = { raiz: 'f', pessoas: [
      { id: 'f', nome: 'Filho de ensaio', pai: 'a', vivo: false,
        ligacao_pai: { nivel: 'provado', docs: ['d'], porque: 'Registro de 1835.' } },
      { id: 'a', nome: 'Rui de Ensaio', nasc: { ano: 1835 }, vivo: false },
      { id: 'b', nome: 'Rui de Ensaio', nasc: { ano: 1848 }, vivo: false },
    ], documentos: [{ id: 'd', titulo: 'Termo', pessoas: ['a', 'f'] }] };
    await page.click('#abrir');
    await page.locator('#arquivos').setInputFiles({ name: 'teste.json', mimeType: 'application/json', buffer: json(homonimos) });
    await page.click('#editar');
    const grau = input('Nível do vínculo').first();
    await input('Pai').selectOption('b');
    assert.equal(await grau.inputValue(), '');
    assert.equal(await input('Justificativa do vínculo com pai').inputValue(), '');
    await onclick('Aplicar alterações');
    assert.match(await page.innerText('#janela .erro'), /nível de evidência/);
    assert.deepEqual(await page.evaluate(() => Oficina.state.dados.pessoas[0]), homonimos.pessoas[0]);
    await input('Pai').selectOption('a');
    assert.equal(await grau.inputValue(), 'provado');
    await input('Pai').selectOption('b');
    await grau.selectOption('pista');
    page.once('dialog', d => d.accept());
    await onclick('Aplicar alterações');
    await page.locator('#janela').waitFor({ state: 'hidden' });
    const filho = await page.evaluate(() => Oficina.state.dados.pessoas[0]);
    assert.equal(filho.pai, 'b');
    assert.deepEqual(filho.ligacao_pai, { nivel: 'pista' });

    await page.goto(app);
    const reservada = {
      raiz: 'p1', pessoas: [{ id: 'p1', nome: 'Nome Reservado', vivo: true, outros_nomes: ['Grafia Conservada'] }],
      documentos: [{ id: 'd1', titulo: 'Termo de ensaio', onde: 'Livro C', pessoas: ['p1'] }],
      livro: [{ titulo: 'Capítulo de ensaio', pessoas: ['p1'], fontes: ['d1'], texto: ['O texto cita GRÁFIA, Conservada.'] }],
    };
    const abrirProjeto = async entrada => {
      await page.click('#abrir');
      await page.locator('#arquivos').setInputFiles(entrada);
      await page.locator('#mesa').waitFor();
    };
    await abrirProjeto({ name: 'ensaio.json', mimeType: 'application/json', buffer: json(reservada) });
    assert.match(await page.innerText('#pendencias'), /Nome reservado/);
    await etapa('', async () => {
      await input('Nome').fill('Rui Atual');
      await input('Privacidade').selectOption('falecida');
      await abrirResumo(/^Nomes e grafias$/);
      await input('Outros nomes · um por linha').fill('');
    });
    assert.match(await page.innerText('#pendencias'), /Nome reservado/);
    assert.equal(await page.locator('#gerar').isDisabled(), true);
    const baixar = async nome => {
      const [arquivo] = await Promise.all([page.waitForEvent('download'), onclick(nome)]);
      return arquivo.path();
    };
    await page.click('#salvar');
    const zip = await baixar('Baixar projeto privado');
    await page.locator('#copiaLocal').setInputFiles(zip);
    await page.waitForFunction(() => document.getElementById('mudancas').textContent.includes('Cópia conferida'));
    await page.click('#assistente');
    await input('Registro').selectOption('d1');
    await input('Acervo, livro ou página').check();
    await input('Permitir alterar Leitura do registro').check();
    await input('Pergunta').fill('O que consta no termo?');
    await onclick('Conferir contexto');
    const c = JSON.parse(await page.locator('#janela pre').textContent());
    assert.deepEqual(c.campos, { onde: 'Livro C' });
    assert.deepEqual(c.permitidos, ['lido']);
    const comprovante = await baixar('Baixar comprovante local');
    // Um comprovante escolhido explicitamente não pode ser substituído pelo cache.
    await onclick('Conferir contexto');
    const outroComprovante = await baixar('Baixar comprovante local');
    const proposta = { versao: c.versao, projeto: c.projeto, revisao: c.revisao, recorte: c.recorte,
      operacao: c.operacao, colecao: c.colecao, id: c.id, campos: { lido: 'Nova leitura fictícia.' },
      justificativa: 'Conferência fictícia da folha 1.' };
    await onclick('Revisar proposta');
    await input('Abrir comprovante local').setInputFiles(outroComprovante);
    await page.getByText('Comprovante local aberto. Compare agora a proposta.').waitFor();
    await input('Proposta JSON').fill(JSON.stringify(proposta));
    await onclick('Conferir diferenças');
    assert.match(await page.innerText('#janela .erro'), /não corresponde ao recorte/);
    assert.equal(await page.getByRole('button', { name: 'Aplicar proposta', exact: true }).count(), 0);
    await page.goto(app);
    await abrirProjeto({ name: 'copia.zip', mimeType: 'application/zip', buffer: readFileSync(zip) });
    assert.match(await page.innerText('#pendencias'), /Nome reservado/);
    assert.equal(await page.locator('#gerar').isDisabled(), true);
    await page.click('#assistente');
    await onclick('Revisar proposta');
    await input('Proposta JSON').fill(JSON.stringify(proposta));
    await onclick('Conferir diferenças');
    assert.match(await page.innerText('#janela .erro'), /comprovante local/);
    await input('Abrir comprovante local').setInputFiles(comprovante);
    await page.getByText('Comprovante local aberto. Compare agora a proposta.').waitFor();
    await onclick('Conferir diferenças');
    const textoImpactos = await page.innerText('#janela');
    assert.match(textoImpactos, /Impactos a conferir/);
    assert.match(textoImpactos, /Rui Atual · p1/);
    assert.match(textoImpactos, /1\. Capítulo de ensaio/);
    assert.equal(await page.evaluate(() => Oficina.state.dados.documentos[0].lido), undefined);
    await onclick('Aplicar proposta');
    assert.equal(await page.evaluate(() => Oficina.state.dados.documentos[0].lido), 'Nova leitura fictícia.');
    assert.match(await page.innerText('#pendencias'), /Nome reservado/);
    assert.deepEqual(pedidos, []);
    console.log('Editor offline · fichas, fontes e anexos; grafias reservadas e revisão de proposta após reabertura conferidas');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
