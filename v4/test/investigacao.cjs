'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/investigacao.js');
const { analisar } = globalThis.Investigacao;

const pessoa = (campos = {}) => ({ id: 'p', nome: 'Dora Vale', ...campos });
const doc = id => ({ id, titulo: 'Ato fictício ' + id });
const citacao = (doc, papel, origem = doc) => ({
  doc, papel, origem, trecho: 'Trecho fictício', localizador: 'folha 2',
});
const afirmacao = (campo, texto, ...citacoes) => ({
  campo, texto, citacoes, nivel: 'pista', motivo: 'Comparação fictícia.',
});
const cronologia = ficha => analisar({ pessoas: [ficha] }).achados.filter(a => a.tipo === 'cronologia');

test('separa objeções por campo, cita as fontes pertinentes e não muda a matriz', () => {
  const matriz = {
    pessoas: [pessoa({ nasc: { ano: 1901, docs: ['a', 'b', 'c', 'd'], afirmacoes: [
      afirmacao('data', '1901', citacao('a', 'apoio'), citacao('b', 'contraria')),
      afirmacao('local', 'Vale', citacao('c', 'contraria'), citacao('d', 'contexto')),
    ] } })],
    documentos: ['a', 'b', 'c', 'd'].map(doc),
  };
  const antes = structuredClone(matriz);
  function congelar(v) {
    if (v && typeof v === 'object') {
      for (const item of Object.values(v)) congelar(item);
      Object.freeze(v);
    }
  }
  congelar(matriz);
  const resultado = analisar(matriz);
  assert.deepEqual(resultado.achados.map(({ tipo, evento, campo, fontes, pessoas }) =>
    ({ tipo, evento, campo, fontes, pessoas })), [
    { tipo: 'contradicao_documental', evento: 'nasc', campo: 'data', fontes: ['a', 'b'], pessoas: ['p'] },
    { tipo: 'citacao_contraria', evento: 'nasc', campo: 'local', fontes: ['c'], pessoas: ['p'] },
  ]);
  for (const a of resultado.achados) {
    assert.deepEqual(a.proximosTestes[0].fontes, a.fontes);
    assert.match(a.proximosTestes[0].texto, /termos completos/);
  }
  assert.deepEqual(analisar(matriz), resultado);
  assert.deepEqual(matriz, antes);
});

test('cópias da mesma origem, contexto, citações órfãs e datas apenas diferentes', () => {
  const documentos = ['a', 'b', 'c'].map(doc);
  const comparar = (ano, ...afirmacoes) => analisar({
    pessoas: [pessoa({ nasc: { ano, docs: ['a', 'b', 'c'], afirmacoes } })], documentos,
  }).achados;
  const reunidas = comparar(1901, afirmacao('data', '1901',
    citacao('a', 'apoio', 'Ato A'), citacao('b', 'contraria', 'ato a'), citacao('c', 'contexto')));
  assert.deepEqual(reunidas.map(a => a.tipo), ['citacao_contraria']);
  assert.match(reunidas[0].motivo, /mesma origem/);
  assert.deepEqual(comparar(1901, afirmacao('data', '1902',
    citacao('c', 'contexto'), citacao('não-cadastrado', 'contraria'))), []);
  assert.deepEqual(comparar(1901, afirmacao('data', '6 de maio de 1901', citacao('a', 'apoio'))), []);
  assert.equal(comparar(1901, afirmacao('data', '6 de maio de 1902', citacao('a', 'apoio')))[0].tipo,
    'contradicao_documental');
});

test('limites exatos, intervalos sobrepostos, datas aproximadas e dados faltantes', () => {
  const verificar = (nasc, morte) => cronologia(pessoa({ nasc, morte }));
  assert.equal(verificar({ ano: 1912 }, { ano: 1901 }).length, 1);
  assert.equal(verificar({ texto: '1912-05-05' }, { texto: '4 de maio de 1912' }).length, 1);
  assert.equal(verificar({ texto: 'AFT 1912' }, { texto: 'BEF 1912' }).length, 1);
  assert.equal(verificar({ texto: 'FROM 1912 TO 1918' }, { texto: 'BET 1901 AND 1911' }).length, 1);
  assert.deepEqual(verificar({ texto: 'FROM 1912 TO 1918' }, { texto: 'BET 1901 AND 1912' }), []);
  assert.deepEqual(verificar({ texto: 'BEF 1912' }, { ano: 1901 }), []);
  assert.deepEqual(verificar({ texto: 'ABT 1912', ano: 1912 }, { ano: 1901 }), []);
  assert.deepEqual(verificar({ texto: 'Nascimento cerca de 1912', ano: 1912 }, { ano: 1901 }), []);
  assert.deepEqual(verificar({ ano: 1912, afirmacoes: [afirmacao('data', 'cerca de 1912')] }, { ano: 1901 }), []);
  assert.deepEqual(verificar({ texto: '29 FEB 1910' }, { ano: 1901 }), []);
  assert.deepEqual(verificar({ texto: 'Data GEDCOM: @#DJULIAN@ 10 JAN 1912' }, { ano: 1901 }), []);
  assert.deepEqual(verificar({ ano: 1912 }, { ano: 1912 }), []);
  assert.deepEqual(verificar(undefined, { ano: 1912 }), []);
  assert.deepEqual(analisar({ pessoas: [null, { nome: 'Faltou ID' }, pessoa({ nome: '', fatos: [null] })] }),
    { achados: [], total: 0, truncado: false });
});

test('vínculo confirmado usa fontes das fichas e do vínculo; adoção, óbito paterno e hipóteses não geram o mesmo alerta', () => {
  const documentos = ['filho', 'pai', 'vinculo'].map(doc);
  const filho = pessoa({ pai: 'asc', nasc: { ano: 1901, docs: ['filho'] },
    ligacao_pai: { nivel: 'provado', docs: ['vinculo'] } });
  const ascendente = pessoa({ id: 'asc', nome: 'Rui da Serra', nasc: { ano: 1912, docs: ['pai'] } });
  const ler = (filho, ascendente) => analisar({ pessoas: [filho, ascendente], documentos }).achados;
  const [a] = ler(filho, ascendente);
  assert.equal(a.tipo, 'cronologia');
  assert.deepEqual(a.pessoas, ['p', 'asc']);
  assert.deepEqual(a.fontes, ['filho', 'pai', 'vinculo']);
  assert.deepEqual(ler({ ...filho, ligacao_pai: { nivel: 'provado', porque: 'Adoção registrada.' } }, ascendente), []);
  assert.deepEqual(ler({ ...filho, ligacao_pai: { nivel: 'pista' } }, ascendente), []);
  assert.deepEqual(ler(filho, { ...ascendente, nasc: { ano: 1860 }, morte: { ano: 1900 } }), []);
});

test('grafias em quatro idiomas são apenas chaves de busca e não agrupam fichas', () => {
  const resultado = analisar({ pessoas: [
    pessoa({ nome: 'João Müller' }),
    pessoa({ id: 'g', nome: 'Giovanni Müller' }),
    pessoa({ id: 'l', nome: 'Luiz Nowicki' }),
  ] });
  assert.ok(resultado.achados.every(a => a.tipo === 'grafias_historicas' && a.pessoas.length === 1));
  const joao = resultado.achados.find(a => a.pessoas[0] === 'p');
  assert.ok(joao.variantes.some(v => v.nome === 'Giovanni Müller' && v.idioma === 'it'));
  assert.ok(joao.variantes.some(v => v.nome === 'Johann Müller' && v.idioma === 'de'));
  assert.ok(joao.variantes.some(v => v.nome === 'João Mueller' && v.idioma === 'de'));
  assert.ok(joao.variantes.some(v => v.nome === 'Jan Müller' && v.idioma === 'pl'));
  const luiz = resultado.achados.find(a => a.pessoas[0] === 'l');
  assert.ok(luiz.variantes.some(v => v.nome === 'Luís Nowicki' && v.idioma === 'pt'));
  assert.ok(luiz.variantes.some(v => v.nome === 'Luiz Nowicka' && v.idioma === 'pl'));
});

test('reúne os homônimos num grupo mesmo em um GEDCOM grande e prioriza evidências', () => {
  const pessoas = Array.from({ length: 25000 }, (_, i) =>
    pessoa({ id: 'p-' + i, nome: i % 2 ? 'Joâo Vale' : 'João Vale' }));
  pessoas.push(pessoa({ id: 'cronologia', nasc: { ano: 1920 }, morte: { ano: 1900 } }));
  const { achados, total, truncado } = analisar({ pessoas });
  assert.equal(total, 25002);
  assert.equal(truncado, true);
  assert.equal(achados.length, 300);
  assert.equal(achados[0].tipo, 'cronologia');
  const homonimos = achados.filter(a => a.tipo === 'homonimos');
  assert.equal(homonimos.length, 1);
  assert.equal(homonimos[0].pessoas.length, 25000);
  assert.equal(homonimos[0].pessoas.at(-1), 'p-24999');
});

test('a conversão GEDCOM preserva alternativas de nascimento e a data do óbito para revisão', async () => {
  globalThis.fflate = require('../vendor/fflate.js');
  require('../src/verificar.js');
  require('../src/nucleo.js');
  require('../src/projeto.js');
  require('../src/gedcom.js');
  const gedcom = Buffer.from([
    '0 HEAD', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8', '0 @I1@ INDI',
    '1 NAME Dora /Vale/', '1 BIRT', '2 DATE 1912', '1 BIRT', '2 DATE 1914',
    '1 DEAT', '2 DATE BEF 1910', '0 TRLR', '',
  ].join('\n'));
  const previa = Gedcom.analisar(gedcom);
  const projeto = await Gedcom.criar(previa, previa.pessoas[0].id);
  const [a] = analisar(projeto.dados).achados;
  assert.equal(a.tipo, 'cronologia');
  assert.deepEqual(a.pessoas, [previa.pessoas[0].id]);
});
