// Bancada local. Requer Chrome, Playwright Core e a distribuição já construída.
// node v4/test/seguranca.cjs
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { crc32 } = require('node:zlib');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const { exemplo } = require('./perfil.cjs');
require('../src/projecao.js');
require('../src/metadados.js');
require('../src/livro.js');

const app = pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href;
const base = () => structuredClone(require('../../exemplo/familia.json'));
const marca = 'TEXTO_PRIVADO_AZUL';
const link = 'https://acervo.invalid/folha-127';
const imagem = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==', 'base64');
function comMetadados() {
  const bloco = Buffer.from('tEXtAuthor\0' + marca, 'ascii');
  const n = Buffer.alloc(4), crc = Buffer.alloc(4);
  n.writeUInt32BE(bloco.length - 4);
  crc.writeUInt32BE(crc32(bloco));
  return Buffer.concat([imagem.subarray(0, -12), n, bloco, crc, imagem.subarray(-12)]);
}
const uri = bytes => 'data:image/png;base64,' + bytes.toString('base64');
const zip = arquivos => new File([fflate.zipSync(arquivos)], 'exemplo.zip');

test('pessoa viva e grafias reservadas em texto livre e endereço de fonte', async t => {
  for (const [caso, valor] of [
    ['quebra de linha', 'Iara\ndo Vale'], ['tabulação', 'Iara\tdo Vale'],
    ['espaço de largura zero', 'Ia\u200bra do Vale'], ['outro nome', 'YÁRA\r\nDA SERRA'],
    ['URL', 'https://acervo.invalid/Iara%20do%20Vale'],
    ['parágrafos do editor', ['Iara', 'do Vale']],
    ['legenda começando por URI', 'data:image/png;base64,QkMPNDQ= Iara do Vale'],
  ]) await t.test(caso, () => {
    const matriz = base();
    matriz.pessoas[0].outros_nomes = ['Yara da Serra'];
    if (caso === 'URL') Object.assign(matriz.documentos[0], { link: valor, revisado_circulacao: true });
    else matriz.livro[0].texto.push(...[valor].flat());
    const privada = Nucleo.preparar(matriz, true).dados;
    assert.deepEqual(privada.livro[0].texto, matriz.livro[0].texto);
    assert.equal(privada.documentos[0].link, matriz.documentos[0].link);
    assert.throws(() => Nucleo.preparar(matriz, false), /nome reservado/i);
  });
});

test('revisar uma fonte não autoriza endereço local nem credenciais na edição familiar', async t => {
  for (const [caso, valor] of [
    ['usuário e senha', 'https://usuario:SENHA_131@acervo.invalid/abc'],
    ['arquivo local', 'file:///tmp/FONTE_RESERVADA.txt'],
    ['esquema inválido', 'javascript:void(0)'],
  ]) await t.test(caso, () => {
    const matriz = base();
    Object.assign(matriz.documentos[0], { link: valor, revisado_circulacao: true });
    let familia;
    try { familia = Nucleo.preparar(matriz, false).dados; }
    catch (e) { assert.match(e.message, /link|endereço|URL|HTTP|credencia/i); }
    if (familia) assert.equal(familia.documentos[0].link, undefined);
    assert.equal(matriz.documentos[0].link, valor);
  });
});

test('perfil revisado conserva os originais e limpa também as bandeiras familiares', async () => {
  const original = uri(comMetadados());
  const { arquivos, chave } = exemplo(2, ({ perfil }) => {
    for (const e of Object.values(perfil.edicoes)) e.editorial.bandeiras.br = original;
  });
  const projeto = await Projeto.abrir([zip(arquivos)], chave);
  for (const privada of [true, false, true]) {
    const dados = Projecao.preparar(projeto, privada).dados;
    Livro.midia(dados, projeto);
    assert.equal(dados.editorial.bandeiras.br, privada ? original : uri(imagem));
    assert.equal(JSON.stringify(dados).includes('Iara Fictícia'), privada);
    assert.equal(JSON.stringify(dados).includes('Assinatura da edição privada'), privada);
  }
  assert.equal(projeto.perfil.edicoes.familiar.editorial.bandeiras.br, original);
});

function amostra() {
  const matriz = base();
  matriz.fichas_pdf = true;
  matriz.assinatura = 'AUTORIA_PRIVADA';
  matriz.assinatura_publica = false;
  matriz.pessoas[0].resumo = 'FICHA_PRIVADA';
  matriz.pessoas[1].foto = { src: 'retrato.png', revisado_circulacao: true };
  Object.assign(matriz.documentos[0], {
    link, revisado_circulacao: true,
    informantes: [{ sobre: { pessoa: 'joao', campo: 'nasc' }, informante_nome: 'INFORMANTE_PRIVADO' }],
  });
  matriz.livro[0].imagem = { src: 'retrato.png', legenda: 'LEGENDA_PRIVADA', revisado_circulacao: false };
  matriz.livro[1].texto.push('CAPITULO_PRIVADO');
  matriz.livro[1].privado = true;
  return [{ name: 'matriz.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(matriz)) },
    { name: 'retrato.png', mimeType: 'image/png', buffer: comMetadados() }];
}

async function gerar(p, privada) {
  await p.check('[name=publico][value=' + (privada ? 'privado' : 'familia') + ']');
  assert.equal(await p.isChecked('#revisao'), false);
  assert.equal(await p.isDisabled('#gerar'), true);
  assert.equal(await p.isDisabled('#avulso'), true);
  assert.equal(await p.locator('#resultado a[href]').count(), 0);
  const previa = p.frameLocator('#previa');
  await previa.locator('main .selo').filter({ hasText: privada ? 'Edição privada' : 'Edição da família' }).waitFor();
  await p.check('#revisao');
  await p.click('#gerar');
  await p.locator('#resultado').waitFor({ timeout: 30000 });
  await previa.locator('#pdf-integral').waitFor({ state: 'attached' });
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('#par')]);
  const nome = privada ? 'Familia-privado' : 'Familia';
  assert.equal(download.suggestedFilename(), nome + '.zip');
  const partes = [];
  for await (const bloco of await download.createReadStream()) partes.push(bloco);
  const arquivos = fflate.unzipSync(Buffer.concat(partes));
  assert.deepEqual(Object.keys(arquivos).sort(), [nome + '.html', nome + '.pdf']);
  const html = Buffer.from(arquivos[nome + '.html']).toString();
  const pdf = arquivos[nome + '.pdf'];
  assert.deepEqual(Verificar.incorporado(html), pdf);
  const json = JSON.parse(html.match(/<script type="application\/json" id="dados">([\s\S]*?)<\/script>/)[1]);
  assert.equal(json.edicao, privada ? 'Privada' : 'Familiar');
  assert.equal(json.pessoas[1].foto.src, uri(privada ? comMetadados() : imagem));
  assert.equal(json.documentos[0].link, link);
  assert.ok(Buffer.from(pdf).includes(link));
  const paginas = await p.evaluate(async html => {
    const bytes = Verificar.incorporado(html);
    await Auditoria.verificar(Oficina.state.edicao, html, bytes, ['livro-1907']);
    return Extrair.paginas(bytes);
  }, html);
  for (const termo of ['Iara do Vale', 'FICHA_PRIVADA', 'AUTORIA_PRIVADA', 'CAPITULO_PRIVADO']) {
    assert.equal(paginas.join(' ').replace(/\s+/g, '').includes(termo.replaceAll(' ', '')), privada, termo);
  }
  for (const termo of ['Iara do Vale', 'FICHA_PRIVADA', 'AUTORIA_PRIVADA', 'CAPITULO_PRIVADO',
    'INFORMANTE_PRIVADO', 'LEGENDA_PRIVADA']) assert.equal(html.includes(termo), privada, termo);
  return pdf;
}

test('Chrome offline, troca de público, ZIP, PDF incorporado e conferência de retorno', async t => {
  const navegador = await chromium.launch({ channel: 'chrome' });
  t.after(() => navegador.close());
  const p = await navegador.newPage({ offline: true, acceptDownloads: true });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route(/^https?:/i, r => { erros.push('Tentativa de rede'); return r.abort(); });
  await p.goto(app);
  await p.click('#abrir');
  await p.locator('#arquivos').setInputFiles(amostra());
  await p.locator('#mesa').waitFor();
  await p.frameLocator('#previa').locator('#busca').waitFor();
  await gerar(p, true);
  const familiar = Buffer.from(await gerar(p, false));

  await t.test('reconferir em outro segundo com a data coerente em Info e XMP', async () => {
    await new Promise(resolve => setTimeout(resolve, 1100));
    const mensagem = await p.evaluate(async b64 => {
      const pdf = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const dados = Oficina.state.edicao;
      return Auditoria.verificar(dados, Livro.leitor(dados, pdf), pdf);
    }, familiar.toString('base64'));
    assert.match(mensagem, /imagem das páginas conferidos/);
  });
  const dataXMP = familiar.toString('latin1').match(/<xmp:CreateDate>([^<]+)<\/xmp:CreateDate>/)[1];
  const rotulo = '/Contents ([livro-1907])';
  const inicio = familiar.indexOf(rotulo), fim = familiar.indexOf('>>', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const anotacao = familiar.toString('latin1', inicio, fim);
  assert.match(anotacao, /\/Subtype \/Link/);
  // Compactar apenas espaços entre tokens para inserir /T sem mudar a tabela
  // de posições, a aparência, o destino ou o rótulo /Contents do link.
  const comTitulo = anotacao.replace(/\s+(?=[(\[\/])/g, '').trimEnd() + '/T (OCULTO)';
  // Modificar os dois exemplares de modo idêntico. Comparar apenas bytes entre eles não basta.
  for (const [caso, antes, depois] of [
    ['link', link, link.replace('127', '128')],
    ['nome reservado no rótulo acessível do link', rotulo, '/Contents (Iara do Vale)'],
    ['título oculto da anotação de link', anotacao, comTitulo.padEnd(anotacao.length)],
    ['metadados', '(PDFKit)', '(OCULTO)'],
    ['hora XMP divergente', dataXMP, dataXMP.replace(/^./, '1')],
    ['texto oculto na data XMP', dataXMP, 'OCULTO' + dataXMP.slice(6)],
    ['dados depois do fim', null, '\n%OCULTO'],
  ]) await t.test(caso, async () => {
    let bytes = Buffer.from(familiar);
    if (antes) {
      const i = bytes.indexOf(antes);
      assert.ok(i >= 0, 'O PDF deve conter o alvo da substituição');
      assert.equal(antes.length, depois.length);
      bytes.write(depois, i, 'latin1');
    } else bytes = Buffer.concat([bytes, Buffer.from(depois)]);
    const erro = await p.evaluate(async b64 => {
      const pdf = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const dados = Oficina.state.edicao;
      try { await Auditoria.verificar(dados, Livro.leitor(dados, pdf), pdf, [], ['OCULTO', 'Iara do Vale']); }
      catch (e) { return e.message; }
      return '';
    }, bytes.toString('base64'));
    if (antes === rotulo || antes === anotacao) assert.match(erro, /difere|diverge|metadados/i);
    else assert.match(erro, /difere|diverge|reservado|metadados|inesperad|inválido|fim|EOF|adiciona/i);
    assert.doesNotMatch(erro, /Iara do Vale|OCULTO/);
  });
  assert.deepEqual(erros, []);
});
