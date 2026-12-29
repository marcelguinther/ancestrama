// NODE_PATH=... node v4/test/editor.cjs
'use strict';
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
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

    await page.click('#salvar');
    const [download] = await Promise.all([page.waitForEvent('download'), onclick('Baixar projeto privado')]);
    const arquivo = await download.path();
    const pacote = fflate.unzipSync(require('node:fs').readFileSync(arquivo));
    assert.deepEqual(Buffer.from(pacote[imagem.src]), png);
    assert.ok(!Object.keys(pacote).some(k => k.includes('documento-secreto.png')));
    assert.deepEqual(Buffer.from(pacote['notas.md']), Buffer.from('# Nota fictícia que deve ser preservada\r\n'));
    assert.deepEqual(pedidos, []);
    console.log('Editor offline · primeira base, lugar, fatos, grafias, informante, diagrama e anexo privado conferidos');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
