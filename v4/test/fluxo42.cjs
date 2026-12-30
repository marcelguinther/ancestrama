'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createHash } = require('node:crypto');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const { unzipSync } = require('../vendor/fflate.js');

const original = Buffer.from('\ufeff' + [
  '0 HEAD', '1 GEDC', '2 VERS 7.0',
  '0 @I1@ INDI', '1 NAME Noé /Fictício/',
  '0 @I2@ INDI', '1 NAME Lídia /Fictícia/',
  '0 @I3@ INDI', '1 NAME Íris /Fictícia/',
  '1 FAMC @F1@', '2 PEDI BIRTH',
  '1 FAMC @F2@', '2 PEDI ADOPTED',
  '0 @I4@ INDI', '1 NAME Nora /Fictícia/',
  '0 @F1@ FAM', '1 HUSB @I1@', '1 WIFE @I2@', '1 CHIL @I3@',
  '0 @F2@ FAM', '1 WIFE @I4@', '1 CHIL @I3@',
  '0 @O1@ OBJE', '1 FILE https://ficticio.invalid/foto-externa.jpg',
  '0 TRLR',
].join('\r\n'));
const relatorio = bytes => JSON.parse(Buffer.from(bytes).toString('utf8'));

test('Chrome offline · revisa GEDCOM, exige confirmação, salva e reabre o original', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'ancestrama-fluxo42-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const entrada = join(dir, 'arvore-ficticia.ged');
  writeFileSync(entrada, original, { mode: 0o600 });
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const contexto = await browser.newContext({ offline: true, acceptDownloads: true });
  const rede = [], erros = [];
  contexto.on('request', r => { if (/^https?:/i.test(r.url())) rede.push(r.url()); });
  await contexto.route(/^https?:/i, route => route.abort());
  const p = await contexto.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', e => erros.push(e.message));
  p.on('websocket', socket => rede.push(socket.url()));
  await p.goto(pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href);
  assert.equal(await p.evaluate(() => navigator.onLine), false);

  await p.getByRole('button', { name: 'Importar GEDCOM', exact: true }).click();
  const dialogo = p.getByRole('dialog');
  const arquivo = dialogo.getByLabel('Arquivo GEDCOM 5.5.1 ou 7 em UTF-8');
  await arquivo.setInputFiles({name:'iguais.ged',mimeType:'text/plain',
    buffer:Buffer.from(original.toString().replace('Nora /Fictícia/','LIDIA /Ficticia/'))});
  await dialogo.getByText('Possíveis homônimos (1)',{exact:true}).waitFor();
  await dialogo.locator("li").filter({hasText:/^Lídia Fictícia .*LIDIA Ficticia/}).waitFor();
  await arquivo.setInputFiles(entrada);
  await dialogo.getByText('4 pessoas · 2 famílias · 7 referências resolvidas · 2 campos sem conversão', { exact: true }).waitFor();
  await dialogo.getByText(/Filiação na árvore · pista.*Íris Fictícia.*Pai Noé Fictício.*Mãe Lídia Fictícia/).waitFor();
  await dialogo.getByText(/Filiação em fatos a revisar · pista.*Íris Fictícia.*Nora Fictícia.*PEDI ADOPTED/).waitFor();
  await dialogo.getByText('Referências resolvidas no GEDCOM (7)', { exact: true }).click();
  await dialogo.getByText('Linha 10 · FAMC → @F1@ · FAM na linha 16', { exact: true }).waitFor();
  await dialogo.getByText('Campos sem conversão (2)', { exact: true }).click();
  await dialogo.getByText(/Linha 24 · FILE.*Nenhum destino foi aberto/).waitFor();

  async function baixar(nomeBotao, destino, projeto = false) {
    const alvo = p.getByRole('button', { name: nomeBotao, exact: true });
    await alvo.waitFor({state:'visible'});
    await alvo.click({ trial: true });
    // O diagnóstico e o ZIP são downloads consecutivos. Confira a solicitação
    // inicial antes de aceitar a recuperação pela própria interface.
    if (projeto) await p.evaluate(() => {
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) {
          window.primeiroZip = this.download;
          HTMLAnchorElement.prototype.click = click;
        }
        return click.call(this);
      };
    });
    const evento = p.waitForEvent('download', { timeout: 30000 }).catch(e => {
      if (projeto && e.name === 'TimeoutError') return null;
      throw e;
    });
    let [download] = await Promise.all([evento, alvo.click()]);
    if (!download) {
      assert.match(await p.evaluate(() => window.primeiroZip), /^Projeto-privado-[a-f0-9]{8}\.zip$/);
      assert.equal(await p.evaluate(() => Oficina.state.pendente), true);
      assert.deepEqual(erros, []);
      t.diagnostic('Segundo download sem resposta. Usando Tentar baixar de novo.');
      [download] = await Promise.all([
        p.waitForEvent('download', { timeout: 30000 }),
        p.getByRole('button', { name: 'Tentar baixar de novo', exact: true }).click(),
      ]);
      assert.equal(download.suggestedFilename(), await p.evaluate(() => window.primeiroZip));
    }
    await download.saveAs(destino);
    return download.suggestedFilename();
  }

  const caminhoDiagnostico = join(dir, 'diagnostico.json');
  assert.equal(await baixar('Baixar diagnóstico privado', caminhoDiagnostico), 'Revisao-GEDCOM.json');
  const diagnostico = relatorio(readFileSync(caminhoDiagnostico));
  assert.equal(diagnostico.familias.length, 2);
  assert.equal(diagnostico.referenciasResolvidas.length, 7);
  assert.equal(diagnostico.camposSemConversao, 2);
  assert.equal(diagnostico.parentescos.length, 3);
  assert.equal(diagnostico.listaPessoas[2].nome, 'Íris Fictícia');

  await dialogo.getByLabel('Pessoa inicial').selectOption('ged-p3');
  const iniciar = dialogo.getByRole('button', { name: 'Criar projeto a partir da árvore', exact: true });
  await iniciar.click();
  await dialogo.getByRole('alert').filter({ hasText: 'Escolha a pessoa inicial e confirme a revisão.' }).waitFor();
  assert.equal(await p.evaluate(() => Oficina.state.projeto), null);
  assert.equal(await p.locator('#mesa').isHidden(), true);
  await dialogo.getByRole('checkbox', { name: 'Revisei a importação e quero criar uma nova pesquisa privada.' }).check();
  await iniciar.click();
  await p.locator('#mesa').waitFor();
  await p.getByText('IMPORTAÇÃO GEDCOM · ÁREA PRIVADA', { exact: true }).waitFor();
  const id = await p.evaluate(() => Oficina.state.projeto.indice.projeto);
  assert.equal(await p.evaluate(() => Oficina.state.dados.raiz), 'ged-p3');

  await p.getByRole('button', { name: 'Salvar projeto privado', exact: true }).click();
  const saida = join(dir, 'projeto.zip');
  assert.match(await baixar('Baixar projeto privado', saida, true), /^Projeto-privado-[a-f0-9]{8}\.zip$/);
  const arquivos = unzipSync(readFileSync(saida));
  const pasta = 'importacao/gedcom/';
  assert.deepEqual(Buffer.from(arquivos[pasta + 'original.ged']), original);
  const salvo = relatorio(arquivos[pasta + 'relatorio.json']);
  assert.equal(salvo.sha256, createHash('sha256').update(original).digest('hex'));
  assert.deepEqual(salvo.parentescos, diagnostico.parentescos);
  assert.deepEqual(salvo.referenciasResolvidas, diagnostico.referenciasResolvidas);

  await p.locator('#copiaLocal').setInputFiles(saida);
  await p.getByText('Cópia conferida. O ZIP selecionado é idêntico ao desta sessão.', { exact: true }).waitFor();
  await p.getByRole('button', { name: 'Início', exact: true }).click();
  await p.getByRole('button', { name: 'Abrir projeto', exact: true }).click();
  await p.locator('#arquivos').setInputFiles(saida);
  await p.getByText('PROJETO LOCAL · ÁREA PRIVADA', { exact: true }).waitFor();
  const reaberto = await p.evaluate(caminho => ({
    id: Oficina.state.projeto.indice.projeto,
    raiz: Oficina.state.dados.raiz,
    bytes: [...Oficina.state.projeto.arquivos.get(caminho)],
  }), pasta + 'original.ged');
  assert.equal(reaberto.id, id);
  assert.equal(reaberto.raiz, 'ged-p3');
  assert.deepEqual(Buffer.from(reaberto.bytes), original);
  assert.deepEqual(rede, []);
  assert.deepEqual(erros, []);
});
