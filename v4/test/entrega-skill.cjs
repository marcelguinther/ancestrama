// Prova ponta a ponta apenas do ZIP local reproduzido, em diretório sem checkout.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { empacotar } = require('../skill.cjs');
const { zipSync, unzipSync } = require('../vendor/fflate.js');
const { exemplo } = require('./perfil.cjs');

test('skill instalada · prévia, revisão e entrega offline', async t => {
  const dist = fs.readFileSync(path.join(__dirname,'../dist/ancestrama-skill-4.3.0.zip'));
  assert.ok(dist.equals(empacotar()));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'Livro local · '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const local = nome => path.join(dir, nome);
  for (const [nome, bytes] of Object.entries(unzipSync(dist))) {
    const destino = local(nome);
    assert.ok(destino.startsWith(local('ancestrama/') ));
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, bytes, { flag: 'wx' });
  }
  const script = local('ancestrama/scripts/entregar.cjs');
  const matriz = 'ancestrama/exemplo/familia.json';
  const original = fs.readFileSync(local(matriz));
  const { Verificar, Projeto, Nomes } = require(local('ancestrama/scripts/adaptador.cjs'));
  function rodar(args, erro) {
    const r = spawnSync(process.execPath, [script, ...args], {cwd:dir, encoding:'utf8', timeout:120000});
    if (r.error) throw r.error;
    if (erro) {
      assert.equal(r.status, 1);
      assert.match(r.stderr, erro);
      return;
    }
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  }
  function conferir(entrada, publico, pasta, perfil = []) {
    const opcoes = ['--publico', publico, ...perfil];
    const previa = rodar([entrada, pasta+'-prévia', ...opcoes]);
    const sha = createHash('sha256').update(fs.readFileSync(local(pasta+'-prévia/Previa.html'))).digest('hex');
    assert.equal(previa.sha256Previa, sha);
    const r = rodar([entrada, pasta, ...opcoes, '--revisado', sha]);
    assert.ok(r.paginas > 0);
    const prefixo = publico === 'privado' ? 'Familia-privado' : 'Familia';
    assert.deepEqual(fs.readdirSync(local(pasta)).sort(), [prefixo+'.html', prefixo+'.pdf']);
    const html = fs.readFileSync(local(pasta+'/'+prefixo+'.html'), 'utf8');
    const pdf = fs.readFileSync(local(pasta+'/'+prefixo+'.pdf'));
    assert.ok(pdf.equals(Verificar.incorporado(html)));
    const dados = Nomes.ler(html);
    assert.equal(dados.edicao, publico === 'privado' ? 'Privada' : 'Familiar');
    assert.deepEqual(Verificar.par(dados, html, pdf), []);
    return { html, dados, sha, paginas: r.paginas };
  }
  await t.test('público obrigatório e único, pasta e perfil preservados', () => {
    rodar([matriz,'erro'],/publico/);
    rodar([matriz,'erro','--publico','privado','--publico','familiar'],/publico/);
    rodar([matriz,'ancestrama','--publico','familiar'],/existe/);
    rodar([matriz,'ancestrama/novo','--publico','familiar'],/fora da pasta/);
    fs.writeFileSync(local('ancestrama/exemplo/familia.atlantico.json'),'{}');
    rodar([matriz,'erro','--publico','privado'],/vinculada/);
    fs.unlinkSync(local('ancestrama/exemplo/familia.atlantico.json'));
    assert.ok(!fs.existsSync(local('erro')));
  });
  await t.test('JSON familiar, troca de público recusada e retomada privada do ZIP', async () => {
    const f = conferir(matriz, 'familiar', 'Leitura');
    assert.equal(f.paginas, 8);
    assert.ok(!f.html.includes('Iara do Vale'));
    assert.ok(f.dados.documentos.some(d => d.id === 'livro-1907'));
    assert.equal(f.dados.pessoas.find(p => p.id === 'eva').ligacao_mae.nivel, 'pista');
    rodar([matriz,'erro','--publico','privado','--revisado',f.sha],/prévia mudou/);
    assert.ok(!fs.existsSync(local('erro')));
    const projeto = await Projeto.novo(JSON.parse(original));
    const zip = await Projeto.salvar(projeto, projeto.dados, new Map());
    fs.writeFileSync(local('Projeto.zip'),zip);
    const p = conferir('Projeto.zip', 'privado', 'Somente eu');
    assert.equal(p.paginas, 8);
    assert.ok(p.html.includes('Iara do Vale'));
    assert.ok(fs.readFileSync(local('Projeto.zip')).equals(zip));
    assert.ok(fs.readFileSync(local(matriz)).equals(original));
  });
  await t.test('uma grafia anterior reservada no perfil não passa para a prévia', () => {
    const { arquivos, chave } = exemplo(2, ({matriz, perfil}) => {
      matriz.grafias_reservadas_anteriores = ['Marcador Sigiloso'];
      perfil.edicoes.familiar.editorial.assinatura = 'Por Marcador Sigiloso';
    });
    fs.writeFileSync(local('Marcador.zip'), zipSync(arquivos));
    rodar(['Marcador.zip','erro','--publico','familiar','--perfil-revisado',chave], /Nome reservado/);
    assert.ok(!fs.existsSync(local('erro')));
  });
  await t.test('perfil declarativo do projeto exige chave externa e preserva a composição', () => {
    const { arquivos, chave } = exemplo(2);
    fs.writeFileSync(local('Perfil.zip'), zipSync(arquivos));
    rodar(['Perfil.zip','erro','--publico','familiar','--perfil-revisado','0'.repeat(64)], /perfil editorial/);
    assert.ok(!fs.existsSync(local('erro')));
    const { dados } = conferir('Perfil.zip','familiar','Perfil', ['--perfil-revisado',chave]);
    assert.ok(dados.editorial.quadros.length);
    assert.ok(!JSON.stringify(dados).includes('Iara Fictícia'));
  });
});
