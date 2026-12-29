// node --test v4/test/acervo.cjs
// A demonstração e os dois pôsteres são fictícios. Nenhum HTML selecionado é aberto como página.
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createHash } = require('node:crypto');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const PDF = require('../vendor/pdfkit.js');
const { unzipSync, zipSync } = require('../vendor/fflate.js');
require('../src/verificar.js');

const app = pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href;
const tipos = ['familiar', 'privada'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = obj => Buffer.from(JSON.stringify(obj));
const sentinela = 'MARCADOR_LEITOR_FICTICIO';
const mime = { zip: 'application/zip', json: 'application/json', html: 'text/html', pdf: 'application/pdf' };
const arquivo = (tipo, bytes) => ({ name: 'teste.' + tipo, mimeType: mime[tipo], buffer: Buffer.from(bytes) });

function pdfSintetico(tipo, marcador = '') {
  return new Promise((ok, erro) => {
    const info = marcador === 'autor' ? { Author: 'Lia Sigilosa' } : {};
    const pdf = new PDF({ size: [1240, 1180], info, tagged: marcador === 'alternativa' }), blocos = [];
    pdf.on('data', parte => blocos.push(parte));
    pdf.on('error', erro);
    pdf.on('end', () => ok(Buffer.concat(blocos)));
    if (marcador) {
      pdf.text('Edição da família');
      if (marcador === 'alternativa') pdf.addStructure(pdf.struct('Figure', { alt: 'Lia Sigilosa' },
        () => pdf.rect(70, 90, 50, 10).fill()));
      if (marcador === 'url') pdf.link(70, 90, 50, 10, 'https://acervo.invalid/Lia%20Sigilosa');
    } else {
      for (let n = 1; n <= 15; n++) {
        if (n > 1) pdf.addPage();
        pdf.fontSize(28).text('Árvore fictícia · ' + tipo + ' · folha ' + n);
      }
      pdf.text(tipo === 'privada' ? 'Lia Sigilosa' : 'Pessoa reservada');
    }
    pdf.end();
  });
}

async function demonstracao(p) {
  const amostra = await p.evaluate(async marca => {
    const matriz = structuredClone(RECURSOS.exemplo);
    matriz.fichas_pdf = true;
    matriz.pessoas.push({ id: 'sigilo1', nome: 'Lia Sigilosa', vivo: true, outros_nomes: ['Lya Protegida'] },
      { id: 'sigilo2', nome: 'Elias Secreto', vivo: false, privado: true });
    const edicoes = {};
    for (const tipo of ['familiar', 'privada']) {
      const d = Nucleo.preparar(matriz, tipo === 'privada').dados;
      Livro.midia(d, await Projeto.novo(matriz));
      const { html } = await Livro.gerar(d);
      // Detectar execução no documento principal, em um iframe ou numa nova aba.
      const script = '<script>console.info("' + marca + '");top.postMessage("' + marca + '","*")</script>';
      edicoes[tipo] = html.replace('</body>', () => script + '</body>');
    }
    return { matriz, edicoes };
  }, sentinela);
  const pares = {};
  for (const tipo of tipos) {
    const html = amostra.edicoes[tipo];
    assert.ok(html.includes(sentinela));
    assert.equal(html.includes('Lia Sigilosa'), tipo === 'privada');
    pares[tipo] = { html: Buffer.from(html), pdf: Buffer.from(Verificar.incorporado(html)), poster: await pdfSintetico(tipo) };
  }
  return { matriz: json(amostra.matriz), pares };
}

async function recusas(p, amostra) {
  const extras = {};
  for (const marcador of ['autor', 'url', 'alternativa']) extras[marcador] = (await pdfSintetico('familiar', marcador)).toString('base64');
  return p.evaluate(async ({ matriz, familiar, privada, posterPrivado, extras }) => {
    const base = new TextEncoder().encode(JSON.stringify(matriz));
    const bytes = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
    const f = { html: familiar, pdf: Verificar.incorporado(familiar) };
    const v = { html: privada, pdf: Verificar.incorporado(privada) };
    const d = Nomes.ler(familiar), integral = Nomes.ler(privada);
    const casos = {};
    async function recusar(nome, familia, particular = v) {
      try { await Acervo.preparar(base, { familiar: familia, privada: particular }); casos[nome] = ''; }
      catch (e) { casos[nome] = e.message; }
    }
    function leitor(dados, pdf) { return { html: Livro.leitor(dados, pdf), pdf }; }
    // Controle positivo também para edições antigas sem pôsteres opcionais.
    await Acervo.preparar(base, { familiar: f, privada: v });
    const vazado = structuredClone(d);
    vazado.livro[0].texto.push('Pessoa indicada no termo: Lia Sigilosa.');
    const outroPDF = (await Livro.gerar(vazado)).pdf;
    await recusar('nome apenas no texto do PDF familiar', leitor(d, outroPDF));
    await recusar('nome apenas no autor do PDF', leitor(d, bytes(extras.autor)));
    await recusar('nome apenas no texto alternativo do PDF', leitor(d, bytes(extras.alternativa)));
    await recusar('nome apenas na URL do PDF', leitor(d, bytes(extras.url)));
    await recusar('pares trocados', v, f);
    await recusar('PDF separado de outro público', { ...f, pdf: v.pdf });
    await recusar('PDF privado em ambos os exemplares familiares', leitor(d, v.pdf));
    await recusar('PDF sem páginas', leitor(d, new TextEncoder().encode('%PDF-1.7\n%%EOF\n')));
    await recusar('pessoa privada', leitor({ ...d, titulo: 'Elias Secreto' }, f.pdf));
    await recusar('variante reservada', leitor({ ...d, titulo: 'Lya Protegida' }, f.pdf));
    await recusar('nome fora do bloco JSON', { ...f, html: familiar.replace('</body>', '<p>Lia Sigilosa</p></body>') });
    await recusar('nome em atributo do leitor', { ...f, html: familiar.replace('</body>', '<img alt="Lia Sigilosa"></body>') });
    await recusar('pôster sem páginas', { ...f, poster: new TextEncoder().encode('%PDF-1.7\n%%EOF\n') });
    await recusar('nome reservado na folha 15 do pôster familiar', { ...f, poster: bytes(posterPrivado) });
    await recusar('pessoa duplicada no livro privado', f,
      leitor({ ...integral, pessoas: [...integral.pessoas, integral.pessoas[0]] }, v.pdf));
    return casos;
  }, { extras, matriz: JSON.parse(amostra.matriz), familiar: amostra.pares.familiar.html.toString(),
    privada: amostra.pares.privada.html.toString(), posterPrivado: amostra.pares.privada.poster.toString('base64') });
}

async function baixar(p, botao, esperado) {
  const [d] = await Promise.all([p.waitForEvent('download'), botao.press('Enter')]);
  assert.equal(d.suggestedFilename(), esperado);
  const partes = [];
  for await (const parte of await d.createReadStream()) partes.push(parte);
  return Buffer.concat(partes);
}

test('Acervo e Arquivo no Chrome offline', { timeout: 150000 }, async t => {
  const navegador = await chromium.launch({ channel: 'chrome' });
  t.after(() => navegador.close());
  const contexto = await navegador.newContext({ offline: true, acceptDownloads: true });
  const problemas = [];
  await contexto.route(/^https?:/i, r => { problemas.push('Tentativa de rede'); return r.abort(); });
  const gerador = await contexto.newPage();
  await gerador.goto(app);
  const amostra = await demonstracao(gerador);
  const negativos = await recusas(gerador, amostra);
  await gerador.close();
  const p = await contexto.newPage();
  p.setDefaultTimeout(15000);
  contexto.on('page', () => problemas.push('Outra página aberta'));
  contexto.on('console', m => { if (m.text().includes(sentinela)) problemas.push('Script do livro executado'); });
  p.on('pageerror', e => problemas.push(e.message));
  await p.goto(app);
  p.on('frameattached', () => problemas.push('Novo iframe no fluxo de arquivo'));
  await p.evaluate(marca => {
    window.addEventListener('message', e => { if (e.data === marca) window.leitorExecutado = true; });
  }, sentinela);
  for (const [caso, mensagem] of Object.entries(negativos)) await t.test('recusa ' + caso, () => {
    assert.ok(mensagem, 'Pacote indevido aceito');
    if (/^(nome|variante reservada|pessoa privada)/.test(caso)) assert.match(mensagem, /nome reservado/i);
    assert.doesNotMatch(mensagem, /Lia Sigilosa|Lya Protegida|Elias Secreto|is not a function|undefined/);
  });

  const box = p.locator('#conteudo');
  const campo = nome => box.getByLabel(nome, { exact: true });
  const botao = name => box.getByRole('button', { name, exact: true });
  const acionar = nome => botao(nome).press('Enter');
  const erro = padrao => box.locator('.erro').filter({ hasText: padrao }).waitFor();
  const { pares, matriz } = amostra;
  await p.locator('#abrir').press('Enter');
  await acionar('Edições aprovadas');
  await acionar('Preparar pacote');
  await campo('Matriz privada').setInputFiles(arquivo('json', matriz));
  for (const tipo of tipos) {
    await campo('HTML ' + tipo).setInputFiles(arquivo('html', pares[tipo].html));
    await campo('PDF ' + tipo).setInputFiles(arquivo('pdf', pares[tipo].pdf));
    await campo('Pôster ' + tipo + ' (opcional)').setInputFiles(arquivo('pdf', pares[tipo].poster));
  }
  await acionar('Criar pacote privado');
  await erro(/revisão/i);
  const confirmar = box.getByRole('checkbox', { name: /Conferi os originais/ });
  await confirmar.check();
  await campo('PDF familiar').setInputFiles(arquivo('pdf', pares.privada.pdf));
  await t.test('substituir arquivo exige rever a seleção', async () => assert.equal(await confirmar.isChecked(), false));
  await confirmar.check();
  await acionar('Criar pacote privado');
  await erro(/incorporado|PDF|diverge/i);
  await campo('PDF familiar').setInputFiles(arquivo('pdf', pares.familiar.pdf));
  await confirmar.check();
  await acionar('Criar pacote privado');
  const zip = await baixar(p, botao('Baixar pacote privado'), 'Edicoes-privadas.zip');
  const recibo = await baixar(p, botao('Baixar comprovante'), 'Comprovante-editorial.json');
  const selo = JSON.parse(recibo);
  assert.equal(selo.zip, sha(zip));
  assert.equal(selo.matriz, sha(matriz));
  for (const tipo of tipos) for (const k of ['html', 'pdf', 'poster']) assert.equal(selo[tipo][k], sha(pares[tipo][k]));
  assert.doesNotMatch(recibo.toString(), /Sigilosa|Secreto|Protegida|MARCADOR/);
  const lista = unzipSync(zip);
  assert.equal(sha(lista['matriz.json']), sha(matriz));
  assert.ok(!Object.values(lista).some(b => Buffer.from(b).equals(recibo)));
  await acionar('Voltar à abertura');

  async function selecionar(pacote, comprovante) {
    await campo('Pacote editorial privado').setInputFiles(arquivo('zip', pacote));
    await campo('Comprovante externo').setInputFiles(arquivo('json', comprovante));
    await acionar('Conferir e abrir');
  }
  const alterado = Buffer.from(zip);
  alterado[alterado.length >> 1] ^= 1;
  await selecionar(alterado, recibo);
  await erro(/pacote diverge/i);
  assert.equal(await box.locator('canvas').count(), 0);
  // Uma nova soma externa para o ZIP não deve dispensar a conferência dos itens internos.
  for (const [nome, bytes, motivo] of [
    ['matriz.json', json({ titulo: 'outra matriz' }), /matriz|JSON/i],
    ['familiar/fim', Buffer.concat([lista['familiar/fim'], Buffer.from(' ')]), /par diverge/i],
    ['familiar/poster', lista['privada/poster'], /pôster/i],
  ]) {
    const pacote = zipSync({ ...lista, [nome]: bytes }, { level: 1 });
    await selecionar(pacote, json({ ...selo, zip: sha(pacote) }));
    await erro(motivo);
    assert.equal(await box.locator('canvas').count(), 0);
  }
  await selecionar(zip, recibo);
  const escolha = campo('Edição');
  const aceite = box.getByRole('checkbox', { name: /Revisei esta edição/ });
  const pagina = (n, tipo) => box.getByRole('img', { name: 'Página ' + n + ' da edição ' + tipo, exact: true });
  await pagina(1, 'familiar').waitFor();
  assert.equal(await escolha.inputValue(), 'familiar');
  await acionar('Próxima');
  await pagina(2, 'familiar').waitFor();
  await acionar('Anterior');
  await pagina(1, 'familiar').waitFor();
  await acionar('Ampliar');
  await acionar('Ajustar');
  await box.getByText('Texto da página', { exact: true }).click();
  assert.match(await box.locator('.paginaLivro details p').innerText(), /família/i);
  for (const tipo of tipos) {
    if (tipo === 'privada') await escolha.selectOption(tipo);
    await pagina(1, tipo).waitFor();
    const gerar = botao('Gerar edição ' + tipo);
    assert.equal(await aceite.isChecked(), false);
    assert.equal(await gerar.isDisabled(), true);
    assert.equal(await botao('Livro HTML').count(), 0);
    await aceite.check();
    await gerar.press('Enter');
    for (const [nome, k, caminho] of [
      ['Livro HTML', 'html', 'Reedicao-' + tipo + '.html'],
      ['PDF', 'pdf', 'Reedicao-' + tipo + '.pdf'],
      ['Pôster da árvore', 'poster', 'Arvore-' + tipo + '.pdf'],
    ]) {
      const bytes = await baixar(p, botao(nome), caminho);
      assert.ok(bytes.equals(pares[tipo][k]), caminho + ' deve preservar cada byte');
    }
    const par = unzipSync(await baixar(p, botao('Par em ZIP'), 'Reedicao-' + tipo + '.zip'));
    assert.deepEqual(Object.keys(par).sort(), ['Reedicao-' + tipo + '.html', 'Reedicao-' + tipo + '.pdf']);
    for (const ext of ['html', 'pdf']) assert.equal(sha(par['Reedicao-' + tipo + '.' + ext]), sha(pares[tipo][ext]));
  }
  await escolha.selectOption('familiar');
  await pagina(1, 'familiar').waitFor();
  assert.equal(await aceite.isChecked(), false);
  assert.equal(await botao('Gerar edição familiar').isDisabled(), true);
  for (const nome of ['Livro HTML', 'PDF', 'Par em ZIP', 'Pôster da árvore']) assert.equal(await botao(nome).count(), 0);
  assert.doesNotMatch(await box.innerText(), /Lia Sigilosa|Elias Secreto/);
  await p.locator('#fechar').press('Enter');
  await p.locator('#janela').waitFor({ state: 'hidden' });
  assert.equal(await p.evaluate(() => !!window.leitorExecutado), false);
  assert.deepEqual(problemas, []);
});
