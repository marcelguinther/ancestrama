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
const { Agente, Projeto, Busca, Memoria } = carregar(adaptador());
const exemplo = () => Projeto.novo(structuredClone(require('../../exemplo/familia.json')));
const alvo = { colecao: 'documentos', id: 'livro-1907', pergunta: 'Qual a assinatura?' };
function proposta(p) {
  return { versao: 1, projeto: p.indice.projeto, revisao: p.indice.revisao, operacao: 'editar',
    colecao: alvo.colecao, id: alvo.id, campos: { lido: 'Assinou João.' }, justificativa: 'Livro B, folha 17.' };
}

test('consulta pontual e campos selecionados sem a matriz ou anexos', async () => {
  const p = await exemplo();
  assert.equal(Busca.quem(p.dados.pessoas, 'Joannes')[0].id, 'joao');
  assert.equal(p.dados.pessoas.find(x => x.id === 'eva').ligacao_mae.nivel, 'pista');
  const c = Agente.contexto(p, { ...alvo, campos: ['onde'], cobertura: '1907', teste: 'Ler margem' });
  assert.deepEqual(c.campos, { onde: p.dados.documentos[0].onde });
  assert.equal(c.cobertura, '1907');
  assert.equal(c.teste, 'Ler margem');
  assert.doesNotMatch(JSON.stringify(c), /Joannes|Iara|privado|informantes|\.json/);
  for (const campo of ['informantes', 'pessoas', 'id', 'privado', '__proto__']) {
    assert.throws(() => Agente.contexto(p, { ...alvo, campos: [campo] }));
  }
});

test('leitura cega omite até o ID original, cobertura e resposta esperada', async () => {
  const p = await exemplo();
  const c = Agente.contexto(p, { ...alvo, cego: true, campos: ['lido'], teste: 'João', cobertura: 'Joannes' });
  assert.doesNotMatch(JSON.stringify(c), /João|Joannes|livro-1907|margem|folha|campos/);
  const copia = proposta(p);
  Object.assign(copia, { operacao: c.operacao, id: c.id });
  const { dados, diferencas } = Agente.revisar(p, copia);
  assert.equal(diferencas[0].id, alvo.id);
  assert.equal(dados.documentos[0].id, alvo.id);
  assert.throws(() => Agente.revisar(p, { ...copia, campos: { titulo: 'Renomear' } }));
});

test('prévia de diferenças isolada, IDs estáveis e rejeição após salvar e retomar', async () => {
  const p = await exemplo(), outro = await exemplo(), entrada = proposta(p);
  const { dados, diferencas } = Agente.revisar(p, entrada);
  assert.equal(diferencas[0].antes, p.dados.documentos[0].lido);
  assert.equal(diferencas[0].depois, dados.documentos[0].lido);
  assert.notEqual(diferencas[0].antes, diferencas[0].depois);
  assert.throws(() => Agente.revisar(outro, entrada), /outro projeto/);
  const bytes = await Projeto.salvar(p, dados, new Map(), q => Memoria.atualizar(q, q.dados));
  const salvo = await Projeto.abrir([new File([bytes], 'copia.zip')]);
  assert.equal(salvo.indice.projeto, p.indice.projeto);
  assert.throws(() => Agente.revisar(salvo, entrada), /revisão/);
  assert.deepEqual((await Projeto.anterior(salvo)).dados, p.dados);
  assert.equal(salvo.dados.documentos[0].id, alvo.id);
  assert.equal(salvo.dados.documentos[0].lido, entrada.campos.lido);
});

test('campos alheios, consentimento, operação, referências inválidas e alteração parcial são recusados', async () => {
  const p = await exemplo(), inicial = structuredClone(p.dados), entrada = proposta(p);
  for (const extra of [
    { versao: 2 }, { operacao: 'executar' }, { justificativa: '' }, { aceito: true }, { id: 'ausente' },
    { campos: { id: 'outro' } }, { campos: { lido: 'Novo', privado: 'não' } },
    { campos: { revisado_circulacao: true } }, { campos: { lido: [] } }, { campos: { lido: ' ' } },
    { campos: { constructor: 'texto' } }, { campos: JSON.parse('{"__proto__":"x"}') }, { campos: {} },
  ]) assert.throws(() => Agente.revisar(p, { ...entrada, ...extra }));
  assert.deepEqual(p.dados, inicial);
  const pessoa = { ...entrada, colecao: 'pessoas', id: 'iara', campos: { resumo: 'Nota.' } };
  assert.equal(Agente.revisar(p, pessoa).dados.pessoas[0].vivo, true);
  assert.throws(() => Agente.revisar({ ...p, perfil: {} }, entrada), /perfil/);
  p.dados.pessoas[0].pai = 'ausente';
  assert.throws(() => Agente.revisar(p, entrada));
});

test('pacote em memória inclui o aplicativo pronto, adaptador executável, guias e licenças', {
  skip: !process.argv.includes('--pacote'),
}, async () => {
  const files = fflate.unzipSync(empacotar());
  const ler = nome => Buffer.from(files['ancestrama/' + nome]);
  assert.deepEqual(ler('Ancestrama.html'), readFileSync(resolve(__dirname, '../dist/Ancestrama.html')));
  const sdk = carregar(ler('scripts/adaptador.cjs').toString());
  assert.deepEqual(sdk.Nucleo.conferir(JSON.parse(ler('exemplo/familia.json'))).erros, []);
  assert.equal(Object.keys(files).filter(k => k.includes('/referencias/')).length, 9);
  assert.equal(Object.keys(files).filter(k => k.endsWith('.LICENSE')).length, 6);
  assert.equal(Object.keys(files).some(k => /\.py$|node_modules|\.git|\.env|\.zip$/i.test(k)), false);
  for (const [k, bytes] of Object.entries(files)) if (k.endsWith('.md')) {
    assert.doesNotMatch(Buffer.from(bytes).toString(), /npm install|python3|pip install|\/Users\//);
  }
});
