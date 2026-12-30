// Instalado em scripts/. Usa exclusivamente a oficina empacotada ao lado do SKILL.md.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { parseArgs } = require('node:util');
const { createHash } = require('node:crypto');

const uso = 'node scripts/entregar.cjs ENTRADA DESTINO_NOVO --publico familiar|privado [--revisado SOMA_DA_PREVIA] [--perfil-revisado SHA256]';
const existe = nome => !!fs.lstatSync(nome, { throwIfNoEntry: false });
const soma = texto => createHash('sha256').update(texto).digest('hex');
const exigir = (ok, mensagem) => { if (!ok) throw Error(mensagem); };

function argumentos(args) {
  const texto = { type: 'string', multiple: true };
  const { positionals, values } = parseArgs({ args, allowPositionals: true,
    options: { publico: texto, revisado: texto, 'perfil-revisado': texto } });
  exigir(positionals.length === 2 && Object.values(values).every(v => v.length === 1), uso);
  const publico = values.publico?.[0], revisado = values.revisado?.[0], perfil = values['perfil-revisado']?.[0];
  exigir(['familiar', 'privado'].includes(publico), uso);
  for (const valor of [revisado, perfil]) exigir(valor === undefined || /^[0-9a-f]{64}$/.test(valor), uso);
  const [entrada, destino] = positionals.map(n => path.resolve(n));
  exigir(!existe(destino), 'O destino já existe. Escolha outra pasta.');
  const pasta = fs.realpathSync(path.dirname(destino));
  const rel = path.relative(fs.realpathSync(path.join(__dirname, '..')), pasta);
  exigir(rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel),
    'Guarde a edição fora da pasta da skill.');
  exigir(fs.lstatSync(entrada).isFile() && /\.(json|zip)$/i.test(entrada),
    'Use um JSON avulso ou o ZIP do projeto. Não siga atalhos.');
  if (/\.json$/i.test(entrada)) {
    const vinculada = ['genealogia.json','edicao.json','ancestrama.projeto.json',path.parse(entrada).name + '.atlantico.json'];
    for (let dir = path.dirname(fs.realpathSync(entrada)); ; dir = path.dirname(dir)) {
      exigir(!vinculada.some(n => existe(path.join(dir,n))),
        'Matriz vinculada. Abra o ZIP completo do projeto para preservar o perfil e o histórico.');
      if (path.dirname(dir) === dir) break;
    }
  }
  return { entrada, destino, privado: publico === 'privado', revisado, perfil };
}

async function navegador() {
  let chromium;
  try { ({ chromium } = require('playwright-core')); }
  catch { throw Error('Falta playwright-core no ambiente de execução. Use a oficina offline.'); }
  for (const opcoes of [{}, { channel: 'chrome' }]) {
    try { return await chromium.launch(opcoes); } catch { /* tente o outro navegador local */ }
  }
  throw Error('Não foi possível abrir Chromium ou Chrome local. Use a oficina offline.');
}

// Executado no próprio motor da oficina. Nunca abrir HTML ou código vindo do projeto.
async function preparar({ privado, perfil }) {
  const projeto = await Projeto.abrir(document.querySelector('#entradaLocal').files, perfil);
  if (!projeto.dados.pessoas.length) throw Error('Falta a primeira pessoa.');
  const { dados, avisos } = Projecao.preparar(projeto, privado);
  Livro.midia(dados, projeto);
  const previa = Livro.leitor(dados);
  const erros = Verificar.par(dados, previa, null);
  if (erros.length) throw Error(erros.join('\n'));
  window.gerarPar = async () => {
    const { html, pdf, paginas, avisos: extras } = await Livro.gerar(dados);
    await Auditoria.verificar(dados, html, pdf);
    return { html, paginas, extras };
  };
  return { previa, avisos };
}

async function gerar({ entrada, privado, perfil, revisado }) {
  const app = path.join(__dirname, '..', 'Ancestrama.html');
  exigir(fs.lstatSync(app).isFile(), 'Use a pasta completa da skill extraída.');
  const browser = await navegador();
  try {
    const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
    await page.route(/^https?:/i, r => r.abort());
    await page.goto(pathToFileURL(app).href);
    await page.evaluate(() => {
      const campo = document.createElement('input');
      campo.type = 'file';
      campo.id = 'entradaLocal';
      document.body.append(campo);
    });
    await page.setInputFiles('#entradaLocal', entrada);
    const { previa, avisos } = await page.evaluate(preparar, { privado, perfil });
    const chave = soma(previa);
    if (!revisado) return { arquivos: { 'Previa.html': previa }, avisos, chave };
    exigir(revisado === chave, 'A prévia mudou ou pertence a outro público. Faça uma nova revisão.');
    const { html, paginas, extras } = await page.evaluate(() => window.gerarPar());
    const { Verificar } = require('./adaptador.cjs');
    const pdf = Verificar.incorporado(html);
    exigir(pdf?.length, 'O PDF não foi incorporado.');
    const nome = privado ? 'Familia-privado' : 'Familia';
    return { arquivos: { [nome+'.html']: html, [nome+'.pdf']: pdf }, paginas, avisos: avisos.concat(extras) };
  } finally { await browser.close(); }
}

function salvar(destino, arquivos) {
  // Só criar a pasta após todas as conferências. Nunca mesclar com uma edição existente.
  fs.mkdirSync(destino, { mode: 0o700 });
  const criados = [];
  try {
    for (const [nome, bytes] of Object.entries(arquivos)) {
      const arquivo = path.join(destino, nome);
      const fd = fs.openSync(arquivo, 'wx', 0o600);
      criados.push(arquivo);
      try { fs.writeFileSync(fd, bytes); } finally { fs.closeSync(fd); }
      exigir(fs.readFileSync(arquivo).equals(Buffer.from(bytes)), 'A cópia gravada diverge da edição.');
    }
  } catch (e) {
    for (const arquivo of criados) fs.rmSync(arquivo, { force: true });
    fs.rmdirSync(destino);
    throw e;
  }
}

async function executar(args) {
  if (args.length === 1 && args[0] === '--help') return console.log(uso);
  const opcoes = argumentos(args);
  const { arquivos, paginas, avisos, chave } = await gerar(opcoes);
  salvar(opcoes.destino, arquivos);
  for (const aviso of avisos) console.error(aviso);
  console.log(JSON.stringify({ publico: opcoes.privado ? 'privado' : 'familiar',
    arquivos: Object.keys(arquivos), paginas, sha256Previa: chave,
    proximo: chave ? 'Revise a prévia com a pessoa responsável antes de gerar o par.' :
      'Confira a diagramação e as permissões. Nenhum arquivo foi enviado.' }));
}
executar(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
