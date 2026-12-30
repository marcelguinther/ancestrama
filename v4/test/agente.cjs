'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { compileFunction } = require('node:vm');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const fflate = require('../vendor/fflate.js');
const { adaptador, empacotar } = require('../skill.cjs');

function carregar(js) {
  const mod = { exports: {} };
  compileFunction(js, ['module', 'require'])(mod, id => {
    assert.equal(id, './fflate.cjs');
    return fflate;
  });
  return mod.exports;
}
const { Agente, Projeto, Busca, Memoria, Nucleo } = carregar(adaptador());
const exemplo = () => Projeto.novo(structuredClone(require('../../exemplo/familia.json')));
const alvo = { colecao: 'documentos', id: 'livro-1907', pergunta: 'Qual a assinatura?' };
function proposta(c, campos = { lido: 'Assinou João.' }) {
  return { versao: c.versao, projeto: c.projeto, revisao: c.revisao, recorte: c.recorte,
    operacao: c.operacao, colecao: c.colecao, id: c.id, campos, justificativa: 'Livro B, folha 17.' };
}
const autorizar = (p, opcoes = {}) => Agente.contexto(p, { ...alvo, campos: ['onde'], permitidos: ['lido'], ...opcoes });
const abrir = bytes => Projeto.abrir([new File([bytes], 'copia.zip')]);

test('consulta pontual e campos selecionados sem a matriz ou anexos', async () => {
  const p = await exemplo();
  assert.equal(Busca.quem(p.dados.pessoas, 'Joannes')[0].id, 'joao');
  assert.equal(p.dados.pessoas.find(x => x.id === 'eva').ligacao_mae.nivel, 'pista');
  const { contexto: c, comprovante } = Agente.contexto(p, { ...alvo, campos: ['onde'], cobertura: '1907', teste: 'Ler margem' });
  assert.deepEqual(c.campos, { onde: p.dados.documentos[0].onde });
  assert.deepEqual(c.permitidos, []);
  assert.throws(() => Agente.revisar(p, proposta(c), comprovante), /não permitido pelo recorte/);
  assert.equal(c.cobertura, '1907');
  assert.equal(c.teste, 'Ler margem');
  assert.doesNotMatch(JSON.stringify(c), /Joannes|Iara|privado|informantes|\.json/);
  for (const campo of ['informantes', 'pessoas', 'id', 'privado', '__proto__']) {
    assert.throws(() => Agente.contexto(p, { ...alvo, campos: [campo] }));
  }
});

test('leitura cega omite até o ID original, cobertura e resposta esperada', async () => {
  const p = await exemplo();
  const retorno = autorizar(p, { cego: true, campos: ['lido'], teste: 'João', cobertura: 'Joannes' });
  const { contexto: c, comprovante } = retorno;
  assert.deepEqual(JSON.parse(JSON.stringify(retorno)), c);
  assert.deepEqual(structuredClone(retorno), c);
  assert.deepEqual({ ...retorno }, c);
  assert.equal(retorno.id, c.id);
  assert.equal(comprovante.alvo, 'livro-1907');
  assert.doesNotMatch(JSON.stringify(c), /João|Joannes|livro-1907|margem|folha|campos/);
  assert.match(c.id, /^fonte-[a-f0-9]{32}$/);
  assert.deepEqual(c.permitidos, ['lido']);
  const copia = proposta(c);
  const { dados, diferencas } = Agente.revisar(p, copia, comprovante);
  assert.equal(diferencas[0].id, alvo.id);
  assert.equal(dados.documentos[0].id, alvo.id);
  assert.throws(() => Agente.revisar(p, { ...copia, campos: { transcricao: 'Outro campo de leitura cega.' } }, comprovante), /não permitido/);
  const outra = autorizar(p, { cego: true, id: 'bat' });
  assert.throws(() => Agente.revisar(p, { ...copia, id: outra.contexto.id }, comprovante), /recorte/);
  assert.throws(() => autorizar(p, { cego: true, permitidos: ['titulo'] }), /campos permitidos/);
});

test('prévia de diferenças isolada, IDs estáveis e rejeição após salvar e retomar', async () => {
  const original = await exemplo(), outro = await exemplo();
  const primeiraCopia = await Projeto.salvar(original);
  const p = await abrir(primeiraCopia);
  const { contexto: c, comprovante } = autorizar(p);
  const entrada = proposta(c);
  const { dados, diferencas, impactos } = Agente.revisar(p, entrada, comprovante);
  assert.equal(diferencas[0].antes, p.dados.documentos[0].lido);
  assert.equal(diferencas[0].depois, dados.documentos[0].lido);
  assert.notEqual(diferencas[0].antes, diferencas[0].depois);
  assert.ok(impactos.caminhos_a_rever.includes('joao'));
  assert.ok(impactos.caminhos_a_rever.includes('iara'));
  assert.ok(impactos.capitulos_a_reler.some(capitulo => capitulo.numero === 1));
  assert.throws(() => Agente.revisar(outro, entrada, comprovante), /outro projeto/);
  const reaberto = await abrir(primeiraCopia);
  assert.throws(() => Agente.revisar(reaberto, entrada), /comprovante local/);
  assert.deepEqual(Agente.revisar(reaberto, entrada, JSON.parse(JSON.stringify(comprovante))).dados, dados);
  const bytes = await Projeto.salvar(p, dados, new Map(), q => Memoria.atualizar(q, q.dados));
  const salvo = await abrir(bytes);
  assert.equal(salvo.indice.projeto, p.indice.projeto);
  assert.throws(() => Agente.revisar(salvo, entrada, comprovante), /revisão/);
  assert.deepEqual((await Projeto.anterior(salvo)).dados, p.dados);
  assert.equal(salvo.dados.documentos[0].id, alvo.id);
  assert.equal(salvo.dados.documentos[0].lido, entrada.campos.lido);
});

test('campos alheios, consentimento, operação, referências inválidas e alteração parcial são recusados', async () => {
  const p = await exemplo(), inicial = structuredClone(p.dados);
  const { contexto: c, comprovante } = autorizar(p);
  const entrada = proposta(c);
  for (const extra of [
    { versao: 1 }, { operacao: 'executar' }, { operacao: 'leitura-cega' }, { justificativa: '' }, { aceito: true },
    { id: 'bat' }, { colecao: 'pessoas', id: 'iara' }, { recorte: autorizar(p).contexto.recorte },
    { campos: { onde: 'Campo conhecido, mas alteração não autorizada.' } },
    { campos: { id: 'outro' } }, { campos: { lido: 'Novo', privado: 'não' } },
    { campos: { revisado_circulacao: true } }, { campos: { lido: [] } }, { campos: { lido: ' ' } },
    { campos: { constructor: 'texto' } }, { campos: JSON.parse('{"__proto__":"x"}') }, { campos: {} },
  ]) assert.throws(() => Agente.revisar(p, { ...entrada, ...extra }, comprovante));
  const outra = autorizar(p, { permitidos: ['onde'] });
  assert.throws(() => Agente.revisar(p, entrada, outra.comprovante), /recorte/);
  assert.throws(() => Agente.revisar(p, entrada, c), /comprovante local/);
  assert.deepEqual(p.dados, inicial);
  const pessoa = autorizar(p, { colecao: 'pessoas', id: 'iara', campos: [], permitidos: ['resumo'] });
  assert.equal(Agente.revisar(p, proposta(pessoa.contexto, { resumo: 'Nota.' }), pessoa.comprovante).dados.pessoas[0].vivo, true);
  assert.throws(() => Agente.revisar({ ...p, perfil: {} }, entrada, comprovante), /perfil/);
  p.dados.pessoas[0].pai = 'ausente';
  assert.throws(() => Agente.revisar(p, entrada, comprovante));
});

test('nome reservado anterior protege o texto após proposta, gravação e reabertura', async () => {
  const original = await exemplo();
  original.dados.livro[0].texto.push('O capítulo menciona IÁRA, do Vale.');
  const p = await abrir(await Projeto.salvar(original));
  assert.throws(() => Nucleo.preparar(p.dados), /Nome reservado/);
  const { contexto: c, comprovante } = autorizar(p, { colecao: 'pessoas', id: 'iara', campos: [], permitidos: ['nome'] });
  const { dados } = Agente.revisar(p, proposta(c, { nome: 'Nome fictício novo' }), comprovante);
  assert.throws(() => Nucleo.preparar(dados), /Nome reservado/);
  const reaberto = await abrir(await Projeto.salvar(p, dados));
  assert.throws(() => Nucleo.preparar(reaberto.dados), /Nome reservado/);
  assert.ok(!Object.hasOwn(Nucleo.preparar(reaberto.dados, true).dados, 'grafias_reservadas_anteriores'));
  const consulta = autorizar(reaberto, { colecao: 'pessoas', id: 'iara', campos: ['nome'], permitidos: [] });
  assert.doesNotMatch(JSON.stringify(consulta.contexto), /Iara do Vale|grafias_reservadas_anteriores/i);
  reaberto.dados.livro[0].texto.pop();
  const familiar = Nucleo.preparar(reaberto.dados).dados;
  assert.doesNotMatch(JSON.stringify(familiar), /Iara|grafias_reservadas_anteriores/i);
});

test('salvar a base editada em memória conserva grafias da cópia privada original', async () => {
  const original = await exemplo();
  original.dados.livro[0].texto.push('O capítulo menciona Iara do Vale.');
  const p = await abrir(await Projeto.salvar(original));
  p.dados.pessoas[0].nome = 'Nome fictício novo';
  const reaberto = await abrir(await Projeto.salvar(p));
  assert.equal(reaberto.dados.pessoas[0].nome, 'Nome fictício novo');
  assert.throws(() => Nucleo.preparar(reaberto.dados), /Nome reservado/);
  assert.equal((await Projeto.anterior(reaberto)).dados.pessoas[0].nome, 'Iara do Vale');
});

test('pacote em memória inclui o aplicativo pronto, adaptador executável, guias e licenças', {
  skip: !process.argv.includes('--pacote'),
}, async () => {
  const files = fflate.unzipSync(empacotar());
  const ler = nome => Buffer.from(files['ancestrama/' + nome]);
  assert.deepEqual(ler('Ancestrama.html'), readFileSync(resolve(__dirname, '../dist/Ancestrama.html')));
  const sdk = carregar(ler('scripts/adaptador.cjs').toString());
  assert.deepEqual(sdk.Nucleo.conferir(JSON.parse(ler('exemplo/familia.json'))).erros, []);
  assert.equal(Object.keys(files).filter(k => k.includes('/referencias/')).length, 11);
  const guia = ler('referencias/imigracao.md').toString();
  for (const pais of ['Alemanha','Itália','Portugal','Polônia']) assert.ok(guia.includes('## ' + pais));
  const demo = JSON.parse(ler('exemplo/familia.json'));
  assert.ok(sdk.Investigacao.analisar(demo).achados.some(a => a.tipo === 'grafias_historicas'));
  assert.deepEqual(sdk.Campanhas.paralelas(new Map()).lote, []);
  assert.equal(Object.keys(files).filter(k => k.endsWith('.LICENSE')).length, 6);
  assert.equal(Object.keys(files).some(k => /\.py$|node_modules|\.git|\.env|\.zip$/i.test(k)), false);
  for (const [k, bytes] of Object.entries(files)) if (k.endsWith('.md')) {
    assert.doesNotMatch(Buffer.from(bytes).toString(), /npm install|python3|pip install|\/Users\//);
  }
});
