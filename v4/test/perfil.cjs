'use strict';
const test = require('node:test');
const executar = (...args) => { if (require.main === module) test(...args); };
const assert = require('node:assert/strict');
const { createHash, webcrypto } = require('node:crypto');
const { File } = require('node:buffer');
globalThis.crypto ??= webcrypto;
globalThis.fflate = require('../vendor/fflate.js');
require('../src/nucleo.js');
require('../src/verificar.js');
require('../src/perfil.js');
require('../src/projeto.js');

const codificar = x => new TextEncoder().encode(JSON.stringify(x, null, 2) + '\n');
const somar = x => createHash('sha256').update(x).digest('hex');
const modelo = { miolo: 'atlantico', poster: 'radial', capa: 'atlantico', mapa: 'atlantico',
  estilo: 'atlantico', caderno: 'por-pais', pdf: 'download' };
const legado = '<html><head></head><body>@@BASE@@ @@PARES@@ @@RAMOS@@ @@FONTES@@ @@PDF@@ @@ASSINATURA@@</body></html>';
const caminhoBase = 'dados/matriz.json', caminhoPerfil = 'dados/matriz.atlantico.json';
const bandeira = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==';

function exemplo(versao = 1, mudar = () => {}) {
  const matriz = {
    titulo: 'Livro fictício', raiz: 'ana', capa: { titulo: 'Travessias do Vale' },
    pessoas: [{ id: 'ana', nome: 'Ana do Vale', vivo: false }, { id: 'iara', nome: 'Iara Fictícia', vivo: true }],
    lugares: [],
    documentos: [{ id: 'livro', titulo: 'Livro de registros', onde: 'Folha fictícia 17' }],
    livro: [{ titulo: 'Travessias', ramo: 'Vale', fontes: ['livro'], pessoas: ['ana'],
      texto: ['Uma passagem do registro fictício.'], revisado_circulacao: true }],
  };
  const familiar = Nucleo.preparar(matriz, false).dados;
  familiar.capa.privada = false;
  const privada = JSON.parse(JSON.stringify(matriz));
  privada.capa.privada = true;
  const editorial = {
    assinatura: 'Equipe fictícia do Vale', data: '28/12/2026', ramos: ['Vale'],
    links: { livro: 'https://example.invalid/livro' },
    pares: { ana: ['Ana do Vale', 'Anna do Vale'] },
    bandeiras: { br: bandeira },
    quadros: [{
      ramo: 'Vale', titulo: 'Grafias do Vale', linha: 'Duas leituras na folha', rotulo: 'Nomes no termo',
      fonte: 'Livro de registros', cor: '#112f42', intro: ['Introdução fictícia.'],
      nos: [['A', 'B', 'C'], ['D', 'E', 'F'], ['G', 'H', 'I'], ['J', 'K', 'L']], texto: ['Texto do quadro.'],
    }],
    grupos: [{
      country: 'Brasil', heading: 'Registros do Vale', chap: '1', desc: 'Registros fictícios.',
      countries: ['br'], items: [['livro', 'Livro de registros', 'Folha 17.']],
    }],
  };
  const perfil = { versao, edicoes: {
    familiar: { arquivo: '../edicoes/familiar.json', revisado: true, modelo: legado },
    privada: { arquivo: '../edicoes/privada.json', revisado: true, modelo: legado },
  }, ...editorial };
  const manifesto = { versao: 1, base: caminhoBase, diario: 'diario' };
  if (versao === 2) {
    const pasta = 'dados/edicoes/';
    for (const publico of ['familiar', 'privada']) {
      perfil.edicoes[publico] = { arquivo: 'edicoes/' + publico + '.json', revisado: true,
        modelo: { ...modelo }, editorial: structuredClone(editorial) };
    }
    for (const k of Object.keys(editorial)) delete perfil[k];
    perfil.edicoes.privada.editorial.assinatura = 'Assinatura da edição privada';
    manifesto.perfil = caminhoPerfil;
    perfil.pasta = pasta;
  }
  const adicionais = {};
  mudar({ matriz, familiar, privada, perfil, manifesto, adicionais });
  const pasta = versao === 2 ? perfil.pasta : 'edicoes/';
  delete perfil.pasta;
  const arquivos = {
    'genealogia.json': codificar(manifesto),
    [caminhoBase]: codificar(matriz),
    [pasta + 'familiar.json']: codificar(familiar),
    [pasta + 'privada.json']: codificar(privada),
    ...adicionais,
  };
  perfil.sha256 ??= somar(arquivos[caminhoBase]);
  for (const publico of ['familiar', 'privada']) perfil.edicoes[publico].sha256 ??= somar(arquivos[pasta + publico + '.json']);
  arquivos[caminhoPerfil] = codificar(perfil);
  const chave = somar(arquivos[caminhoPerfil]);
  return { arquivos, chave, pasta };
}

const abrir = (arquivos, chave) => Projeto.abrir([new File([fflate.zipSync(arquivos)], 'perfil-ficticio.zip')], chave);

executar('v1 exige chave externa e converte o modelo conhecido sem conservar HTML no perfil executável', async () => {
  const { arquivos, chave } = exemplo();
  for (const k of [undefined, '0'.repeat(64)]) await assert.rejects(abrir(arquivos, k), { code: 'PERFIL_REVISAO' });
  const p = await abrir(arquivos, chave);
  assert.deepEqual(Object.fromEntries(p.arquivos), arquivos);
  assert.equal(p.perfil.origem, 1);
  assert.deepEqual(p.perfil.modelo, modelo);
  const familiar = Perfil.paraPublico(p.perfil, 'familiar');
  const privada = Perfil.paraPublico(p.perfil, 'privada');
  assert.ok(!JSON.stringify(familiar).includes('Iara Fictícia'));
  assert.ok(JSON.stringify(privada).includes('Iara Fictícia'));
  assert.equal(familiar.editorial.quadros[0].titulo, 'Grafias do Vale');
  assert.equal(familiar.editorial.referencias[0].link, 'https://example.invalid/livro');
  assert.ok(!JSON.stringify(p.perfil).includes('@@BASE@@'));
  assert.ok(!JSON.stringify(familiar).includes(chave));
  assert.throws(() => Perfil.paraPublico(p.perfil, 'familiaridade'));
});

executar('v2 declarativo separa composição e assinatura por público e bloqueia modelo desconhecido', async () => {
  const { arquivos, chave } = exemplo(2);
  const { perfil } = await abrir(arquivos, chave);
  const familiar = Perfil.paraPublico(perfil, 'familiar');
  assert.equal(perfil.origem, 2);
  assert.ok(!JSON.stringify(familiar).includes('Assinatura da edição privada'));
  assert.equal(Perfil.paraPublico(perfil, 'privada').editorial.assinatura, 'Assinatura da edição privada');
  familiar.editorial.quadros[0].titulo = 'alteração da cópia';
  assert.equal(perfil.edicoes.familiar.editorial.quadros[0].titulo, 'Grafias do Vale');
  const invalido = exemplo(2, ({ perfil }) => { perfil.edicoes.familiar.modelo.estilo = 'customizado'; });
  await assert.rejects(abrir(invalido.arquivos, invalido.chave), /Modelo/);
});

executar('rejeita alteração, autorização embutida, script, público indevido, capítulos e referências', async () => {
  const original = exemplo();
  for (const nome of [caminhoBase, original.pasta + 'privada.json', caminhoPerfil]) {
    const arquivos = { ...original.arquivos, [nome]: Buffer.concat([original.arquivos[nome], Buffer.from(' ')]) };
    await assert.rejects(abrir(arquivos, original.chave), /soma|SHA-256/);
  }
  const casos = [
    [({ perfil }) => { perfil.edicoes.privada.revisado = false; }, /revisão/],
    [({ perfil }) => { perfil.edicoes.familiar.modelo += '<script>globalThis.rodou=1</script>'; }, /Modelo/],
    [({ perfil }) => { perfil.edicoes.familiar.arquivo = '../../familiar.json'; }, /Caminho/],
    [({ privada }) => { privada.capa.privada = false; }, /Público/],
    [({ privada }) => { privada.livro[0].texto = ['Capítulo diferente']; }, /Capítulos/],
    [({ privada }) => { privada.pessoas[0].nome = 'Ficha diferente'; }, /privado diverge/],
    [({ privada }) => { privada.documentos[0].lido = 'Outra leitura'; }, /privado diverge/],
    [({ familiar }) => { familiar.capa.notaOculta = 'Campo imprevisto'; }, /circulação/],
    [({ familiar }) => { familiar.pessoas[1].nome = 'Iara Fictícia'; }, /circulação/],
    [({ perfil }) => { perfil.grupos[0].items.push(['livro', 'Outro', 'Outro']); }, /referência/],
    [({ perfil }) => { perfil.grupos[0].chap = '2'; }, /capítulos incompatíveis/],
    [({ perfil }) => { perfil.links.livro = 'javascript:alert(1)'; }, /HTTPS/],
    [({ perfil }) => { perfil.bandeiras.br = 'data:image/svg+xml;base64,AA=='; }, /Bandeira/],
    [({ perfil }) => { perfil.pares.iara = 'Pessoa omitida na edição'; }, /Nome paralelo/],
  ];
  for (const [mudar, erro] of casos) {
    const { arquivos, chave } = exemplo(1, mudar);
    await assert.rejects(abrir(arquivos, chave), erro);
  }
  const marcado = exemplo(1, ({ perfil, manifesto }) => {
    manifesto.perfil_revisado = '0'.repeat(64);
    perfil.revisado = true;
  });
  await assert.rejects(abrir(marcado.arquivos), { code: 'PERFIL_REVISAO' });
  assert.equal(globalThis.rodou, undefined);
});

executar('salvar com perfil preserva originais e reabre revisões com autorização da sessão', async () => {
  const { arquivos, chave } = exemplo();
  const original = await abrir(arquivos, chave);
  const mudanca = new Map([['nota.md', new TextEncoder().encode('Revisão de teste')]]);
  const zip = await Projeto.salvar(original, original.dados, mudanca);
  const reabrir = k => Projeto.abrir([new File([zip], 'perfil-ficticio.zip')], k);
  await assert.rejects(reabrir(undefined), { code: 'PERFIL_REVISAO' });
  const nova = await reabrir(chave);
  assert.equal(nova.base, original.base);
  assert.deepEqual(nova.perfil, original.perfil);
  for (const nome of Object.keys(arquivos).filter(n => n !== 'genealogia.json')) {
    assert.deepEqual(nova.arquivos.get(nome), arquivos[nome]);
  }
  assert.deepEqual((await Projeto.anterior(nova)).arquivos, original.arquivos);
  await assert.rejects(Projeto.salvar(original, { ...original.dados, titulo: 'Outra matriz' }), /perfil editorial revisado/);
});

module.exports = { exemplo };
