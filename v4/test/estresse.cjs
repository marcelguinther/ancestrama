// node --test v4/test/estresse.cjs
// Chrome offline. O ZIP privado é o ponto de recuperação. Uma alteração que só
// chegou à memória do navegador se perde caso a aba seja encerrada à força.
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const app = pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href;
const MiB = 1024 ** 2;
const mib = bytes => +(bytes / MiB).toFixed(1);

async function abrir(navegador, erros) {
  const p = await navegador.newPage({ offline: true, acceptDownloads: true });
  p.on('pageerror', e => erros.push(e.message));
  p.on('crash', () => erros.push('O renderizador encerrou inesperadamente.'));
  await p.route(/^https?:/i, r => { erros.push('Tentativa de rede'); return r.abort(); });
  await p.goto(app);
  return p;
}

async function salvar(p) {
  await p.locator('#salvar').press('Enter');
  const [d] = await Promise.all([
    p.waitForEvent('download', { timeout: 60000 }),
    p.getByRole('button', { name: 'Baixar projeto privado', exact: true }).press('Enter'),
  ]);
  const partes = [];
  for await (const parte of await d.createReadStream()) partes.push(parte);
  return Buffer.concat(partes);
}

async function restaurar(p, buffer) {
  await p.click('#abrir');
  await p.locator('#arquivos').setInputFiles({ name: 'projeto.zip', mimeType: 'application/zip', buffer });
}

async function alterar(p, numero) {
  await p.frameLocator('#previa').locator('.selo').first().waitFor();
  await p.locator('#editar').press('Enter');
  const botao = name => p.getByRole('button', { name, exact: true }).press('Enter');
  await botao('Livro');
  await p.getByLabel('Título do livro', { exact: true }).fill('Projeto fictício ' + numero);
  await botao('Aplicar alterações');
  await p.locator('#janela').waitFor({ state: 'hidden' });
  await p.frameLocator('#previa').locator('.capa h1').filter({hasText:'Projeto fictício '+numero}).first().waitFor({state:'attached'});
  await p.evaluate(numero => {
    const registro = { livro: 'Exemplo', numero, texto: 'Nota de revisão ' + numero };
    Oficina.registrar(Memoria.registrar(Oficina.projetoAtivo(), 'pagina', registro));
  }, numero);
}

async function conferir(p, numero, revisao) {
  await p.locator('#mesa').waitFor();
  await p.frameLocator('#previa').locator('.capa h1').filter({hasText:'Projeto fictício '+numero}).first().waitFor({state:'attached'});
  assert.equal(await p.innerText('#nomeLivro'), 'Projeto fictício ' + numero);
  const salvo = await p.evaluate(() => {
    const projeto = Oficina.state.projeto;
    const notas = Memoria.ler(projeto, projeto.manifesto.diario + '/paginas.jsonl');
    return [projeto.indice.revisao, projeto.manifesto.ancestrama4, notas.map(n => n.texto)];
  });
  assert.deepEqual(salvo, [revisao, revisao, Array.from({ length: numero }, (_, i) => 'Nota de revisão ' + (i + 1))]);
}

test('interrupção, ZIP parcial e recuperação das duas últimas revisões salvas', async t => {
  const b = await chromium.launch({ channel: 'chrome' }), erros = [];
  t.after(() => b.close());
  let p = await abrir(b, erros);
  await p.click('#demo');
  const zips = [], revisoes = [];
  for (const n of [1, 2]) {
    await alterar(p, n);
    zips[n] = await salvar(p);
    revisoes[n] = await p.evaluate(() => Oficina.state.projeto.indice.revisao);
    await conferir(p, n, revisoes[n]);
  }
  await alterar(p, 3);
  // Interromper a gravação na fase posterior à montagem dos arquivos, antes da
  // compactação. O erro é injetado no callback público de criação dos índices.
  assert.deepEqual(await p.evaluate(async () => {
    const s = Oficina.state;
    try {
      await Projeto.salvar(s.projeto, s.dados, s.alteracoes, () => { throw new Error('Interrupção simulada'); });
    } catch (e) {
      return [e.message, s.pendente, s.dados.capa.titulo, s.projeto.indice.revisao, s.alteracoes.size];
    }
  }), ['Interrupção simulada', true, 'Projeto fictício 3', revisoes[2], 1]);
  await p.close({ runBeforeUnload: false });
  p = await abrir(b, erros);
  await restaurar(p, zips[2].subarray(0, -11));
  await p.locator('#conteudo .erro').filter({ hasText: /ZIP|truncado/i }).waitFor();
  assert.equal(await p.isVisible('#mesa'), false);
  await p.click('#fechar');
  await restaurar(p, zips[2]);
  await conferir(p, 2, revisoes[2]);
  await p.click('#anterior');
  await p.waitForFunction(r => Oficina.state.projeto.indice.revisao === r, revisoes[1]);
  await conferir(p, 1, revisoes[1]);
  await p.locator('#inicio').press('Enter');
  await restaurar(p, zips[1]);
  await conferir(p, 1, revisoes[1]);
  assert.deepEqual(erros, []);
});

test('limites de entrada recusam excesso antes de carregar bytes', async t => {
  const b = await chromium.launch({ channel: 'chrome' }), erros = [];
  t.after(() => b.close());
  const p = await abrir(b, erros);
  const avisos = await p.evaluate(async () => {
    const { arquivo, arquivos, total, zip } = Projeto.limites;
    const item = (name, size) => ({ name, size, arrayBuffer() { throw Error('leitura indevida'); } });
    const casos = [
      [item('a.zip', zip + 1)], [item('a.json', arquivo + 1)],
      [item('a', arquivo), item('b', total - arquivo), item('c', 1)],
      Array.from({ length: arquivos + 1 }, (_, i) => item('f' + i, 0)),
    ];
    const mensagens = [];
    for (const files of casos) {
      try { await Projeto.abrir(files); } catch (e) { mensagens.push(e.message); }
    }
    return mensagens;
  });
  assert.equal(avisos.length, 4);
  for (const msg of avisos) assert.match(msg, /limite/i);
  assert.deepEqual(erros, []);
});

// A amostragem não mede o pico exato. O heap da página exclui imagens
// decodificadas fora do V8. No macOS/Linux também medimos a soma do RSS dos
// renderizadores deste Chrome isolado. O RSS pode contar páginas compartilhadas
// mais de uma vez e exclui a GPU e o processo principal do navegador.
async function medir(b, p) {
  const aba = await p.context().newCDPSession(p);
  const processos = await b.newBrowserCDPSession();
  const amostras = [];
  async function amostrar() {
    let rss = null;
    if (['darwin', 'linux'].includes(process.platform)) {
      const { processInfo } = await processos.send('SystemInfo.getProcessInfo');
      const ids = processInfo.filter(x => x.type === 'renderer').map(x => x.id);
      if (ids.length) {
        const { stdout } = await promisify(execFile)('ps', ['-o', 'rss=', '-p', ids.join(',')]);
        rss = stdout.trim().split(/\s+/).reduce((s, x) => s + Number(x) * 1024, 0);
      }
    }
    const heap = await aba.send('Runtime.getHeapUsage');
    amostras.push({ heap: heap.usedSize, externo: heap.backingStorageSize, rss });
  }
  await amostrar();
  let pendente, erro;
  const timer = setInterval(() => {
    if (!pendente && !erro) pendente = amostrar().catch(e => { erro = e; }).finally(() => { pendente = null; });
  }, 250);
  return async () => {
    clearInterval(timer);
    await pendente;
    if (erro) throw erro;
    await amostrar();
    const metricas = { amostras: amostras.length };
    for (const k of ['heap', 'externo', 'rss']) {
      if (amostras[0][k] != null) {
        const valores = amostras.map(a => a[k]);
        metricas[k + 'MiB'] = { inicial: mib(valores[0]), maior: mib(Math.max(...valores)), final: mib(valores.at(-1)) };
      }
    }
    return metricas;
  };
}

test('Chrome offline com 5000 pessoas e 240 imagens JPEG diferentes', { timeout: 180000 }, async t => {
  const b = await chromium.launch({ channel: 'chrome' }), erros = [];
  t.after(() => b.close());
  const p = await abrir(b, erros), inicio = Date.now();
  const fim = await medir(b, p);
  try {
    const dados = await p.evaluate(async () => {
      const matriz = structuredClone(RECURSOS.exemplo);
      const fotos = 240, pessoas = 5000;
      const entradas = new DataTransfer();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(256, 256);
      let s = 401, bytes = 0;
      for (let i = 0; i < fotos; i++) {
        // Ruído determinístico para que cada arquivo tenha bytes distintos.
        for (let j = 0; j < pixels.data.length; j += 4) {
          s = (Math.imul(1664525, s) + 1013904223) >>> 0;
          pixels.data[j] = s >>> 24;
          pixels.data[j + 1] = (s >>> 16) & 255;
          pixels.data[j + 2] = (s >>> 8) & 255;
          pixels.data[j + 3] = 255;
        }
        ctx.putImageData(pixels, 0, 0);
        const foto = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', 0.8));
        entradas.items.add(new File([foto], 'foto-' + i + '.jpg', { type: 'image/jpeg' }));
        bytes += foto.size;
      }
      const quantidade = pessoas - matriz.pessoas.length;
      for (let i = 0; i < quantidade; i++) {
        const ficha = { id: 't' + i, nome: 'Exemplo sintético ' + i, vivo: false };
        if (i) {
          ficha.pai = 't' + Math.floor((i - 1) / 2);
          ficha.ligacao_pai = { nivel: 'pista', porque: 'Hipótese fictícia' };
        }
        if (i < fotos) ficha.foto = { src: 'foto-' + i + '.jpg', revisado_circulacao: true };
        matriz.pessoas.push(ficha);
      }
      // O PDF contém apenas os retratos usados nas páginas. O HTML inclui as 240 fichas com foto.
      matriz.pessoas[1].foto = { src: 'foto-0.jpg', revisado_circulacao: true };
      matriz.livro[0].imagem = { src: 'foto-1.jpg', revisado_circulacao: true };
      entradas.items.add(new File([JSON.stringify(matriz)], 'familia.json', { type: 'application/json' }));
      const input = document.querySelector('#arquivos');
      input.files = entradas.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return { pessoas, fotos, bytes, ultimo: matriz.pessoas.at(-1).nome };
    });
    await p.locator('#mesa').waitFor();
    assert.equal(await p.innerText('#pendencias'), '');
    await p.frameLocator('#previa').locator('#busca').waitFor();
    await p.check('#revisao');
    await p.click('#gerar');
    await p.locator('#resultado').waitFor({ timeout: 95000 });
    await p.frameLocator('#previa').locator('#pdf-integral').waitFor({ state: 'attached' });
    const livro = await p.evaluate(ultimo => {
      const html = document.querySelector('#previa').srcdoc;
      const pdf = Verificar.incorporado(html);
      return { html: new TextEncoder().encode(html).length, pdf: pdf.length,
        ultimo: html.includes(ultimo), sigilo: !html.includes('Iara do Vale') };
    }, dados.ultimo);
    assert.ok(livro.ultimo && livro.sigilo && livro.pdf > 0);
    const zip = await salvar(p);
    await p.locator('#inicio').press('Enter');
    await restaurar(p, zip);
    await p.locator('#mesa').waitFor();
    const volta = await p.evaluate(async () => {
      const salvo = Oficina.state.projeto, anterior = await Projeto.anterior(salvo);
      const fotos = salvo.indice.arquivos.filter(i => i.nome.endsWith('.jpg'));
      return [salvo.dados.pessoas.length, salvo.dados.pessoas.at(-1).nome, new Set(fotos.map(i => i.sha256)).size,
        JSON.stringify(salvo.dados) === JSON.stringify(anterior.dados), Oficina.state.edicao.pessoas.filter(f => f.foto).length];
    });
    assert.deepEqual(volta, [dados.pessoas, dados.ultimo, dados.fotos, true, dados.fotos + 1]);
    assert.deepEqual(erros, []);
    t.diagnostic(JSON.stringify({ chrome: b.version(), ms: Date.now() - inicio, pessoas: dados.pessoas,
      fotos: dados.fotos, originaisMiB: mib(dados.bytes), zipMiB: mib(zip.length), htmlMiB: mib(livro.html), pdfMiB: mib(livro.pdf) }));
  } finally { t.diagnostic(JSON.stringify(await fim())); }
});
