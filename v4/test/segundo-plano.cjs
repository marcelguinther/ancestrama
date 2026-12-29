// Depois do build local, rode node --test v4/test/segundo-plano.cjs.
'use strict';
const assert = require('node:assert/strict');
const { copyFile, mkdtemp, readFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright-core');

const motores = {
  Chrome: () => chromium.launch({ channel: 'chrome' }),
  WebKit: () => webkit.launch({ executablePath: process.env.WEBKIT_BIN }),
};

function simularSegundoPlano() {
  // O Playwright em modo headless pode manter as duas abas visíveis.
  const raf = window.requestAnimationFrame.bind(window);
  const cancelar = window.cancelAnimationFrame.bind(window);
  const fila = new Map();
  let oculto = false, bloqueado = false, id = 0;
  Object.defineProperties(document, {
    hidden: { get: () => oculto },
    visibilityState: { get: () => oculto ? 'hidden' : 'visible' },
  });
  window.requestAnimationFrame = fn => {
    if (!bloqueado) return raf(fn);
    fila.set(--id, fn);
    return id;
  };
  window.cancelAnimationFrame = id => id < 0 ? fila.delete(id) : cancelar(id);

  window.segundoPlano = {
    suspenderQuadros() { bloqueado = true; },
    liberarQuadros() {
      bloqueado = false;
      for (const fn of fila.values()) raf(fn);
      fila.clear();
    },
    visibilidade(ocultar) {
      oculto = ocultar;
      document.dispatchEvent(new Event('visibilitychange'));
    },
    quadrosPendentes: () => fila.size,
  };
}

for (const [motor, iniciar] of Object.entries(motores)) {
  test(`${motor} offline · gerar e conferir as duas edições com quadros suspensos`, { timeout: 60000 }, async t => {
    const pasta = await mkdtemp(join(tmpdir(), 'ancestrama-segundo-plano-'));
    t.after(() => rm(pasta, { recursive: true, force: true }));
    const app = join(pasta, 'Ancestrama.html');
    await copyFile(resolve(__dirname, '../dist/Ancestrama.html'), app);
    const navegador = await iniciar();
    t.after(() => navegador.close());

    const pagina = await navegador.newPage({ offline: motor === 'Chrome', acceptDownloads: true });
    const rede = [], erros = [];
    await pagina.route(/^https?:/i, rota => {
      rede.push(rota.request().url());
      return rota.abort();
    });
    pagina.on('pageerror', erro => erros.push(erro.message));
    await pagina.addInitScript(simularSegundoPlano);
    await pagina.goto(pathToFileURL(app).href);
    await pagina.locator('#demo').click();
    const campo = nome => pagina.getByLabel(nome, { exact: true });
    const conferir = pagina.getByRole('button', { name: 'Conferir edição', exact: true });
    const status = '#conteudo [role="status"]';
    const esperarTexto = async (seletor, texto) => {
      try {
        // A própria espera do teste deve funcionar com a fila de quadros suspensa.
        await pagina.waitForFunction(({ seletor, texto }) =>
          document.querySelector(seletor)?.textContent.includes(texto),
        { seletor, texto }, { polling: 50, timeout: 12000 });
      } catch (erro) {
        const estado = await pagina.evaluate(seletor => ({
          texto: document.querySelector(seletor)?.textContent,
          erro: document.querySelector('#conteudo .erro')?.textContent,
          aviso: document.getElementById('noticia').textContent,
          quadrosPendentes: segundoPlano.quadrosPendentes(),
        }), seletor);
        throw Error(`Esperava ${JSON.stringify(texto)} em ${seletor}. ${JSON.stringify(estado)}`, { cause: erro });
      }
    };
    async function baixar(id, nome) {
      const [download] = await Promise.all([pagina.waitForEvent('download'), pagina.locator(id).click()]);
      const destino = join(pasta, nome);
      await download.saveAs(destino);
      return destino;
    }

    let pdfFamiliar;
    for (const [valor, nome, rotulo] of [
      ['familia', 'Familia', 'familiar'],
      ['privado', 'Familia-privado', 'privada'],
    ]) {
      const privado = valor === 'privado';
      await pagina.locator(`[name="publico"][value="${valor}"]`).check();
      assert.equal(await pagina.locator('#resultado').isVisible(), false);
      assert.equal(await pagina.locator('#resultado a[href]').count(), 0);
      await pagina.locator('#revisao').check();

      await pagina.evaluate(() => {
        segundoPlano.suspenderQuadros();
        segundoPlano.visibilidade(true);
        document.getElementById('gerar').click();
      });
      await pagina.evaluate(() => segundoPlano.visibilidade(false));
      await esperarTexto('#feito', `Edição ${rotulo}`);
      assert.equal(await pagina.locator('iframe.oficina').count(), 0);
      await pagina.evaluate(() => segundoPlano.liberarQuadros());

      const html = await baixar('#html', nome + '.html');
      const pdf = await baixar('#pdf', nome + '.pdf');
      const texto = await readFile(html, 'utf8');
      const bytes = await readFile(pdf);
      const anexo = texto.match(/<script id="pdf-integral" type="application\/octet-stream">([^<]+)<\/script>/);
      assert.ok(anexo, 'O leitor inclui o PDF');
      assert.deepEqual(Buffer.from(anexo[1], 'base64'), bytes);
      assert.equal(texto.includes('Iara do Vale'), privado);
      assert.match(bytes.subarray(-32).toString('ascii'), /%%EOF\s*$/);

      await pagina.locator('#conferir').click();
      await campo('Livro em HTML').setInputFiles(html);
      await campo('PDF separado').setInputFiles(pdf);
      await campo('Fontes exigidas · um ID por linha').fill('livro-1907');
      if (!privado) await campo('Termos reservados · um por linha').fill('Iara do Vale');
      await conferir.evaluate((botao, privado) => {
        segundoPlano.suspenderQuadros();
        if (privado) {
          // Oculta a aba durante a primeira rasterização, depois da nova composição.
          const extrair = Extrair.paginas;
          Extrair.paginas = (bytes, imagens, verificar) => {
            Extrair.paginas = extrair;
            segundoPlano.visibilidade(true);
            return extrair(bytes, imagens, verificar);
          };
        }
        botao.click();
      }, privado);
      if (privado) {
        await pagina.waitForFunction(() => document.hidden, null, { polling: 50 });
        await pagina.evaluate(() => segundoPlano.visibilidade(false));
      }
      await esperarTexto(status, 'imagem das páginas conferidos');
      await pagina.evaluate(() => segundoPlano.liberarQuadros());
      assert.equal(await pagina.locator('#conteudo .erro').count(), 0);

      if (privado) {
        await campo('PDF separado').setInputFiles(pdfFamiliar);
        await conferir.click();
        await esperarTexto('#conteudo .erro', 'PDF incorporado diverge');
        await esperarTexto(status, 'Conferência incompleta');
      } else pdfFamiliar = pdf;
      await pagina.locator('#fechar').click();
    }
    assert.deepEqual(rede, []);
    assert.deepEqual(erros, []);
  });
}
