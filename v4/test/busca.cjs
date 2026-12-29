'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/busca.js');

test('seis idiomas, tradução reversa, flexões e formas originais distintas', () => {
  const entrada = ['João', 'Müller'];
  const v = Busca.variantes(...entrada, ['pt', 'cs', 'de', 'la', 'pl', 'ru'], ['Иванъ']);
  assert.deepEqual(v.entrada, entrada);
  assert.deepEqual(v.prenomes_para_busca, {
    pt: ['João'], cs: ['Jan'], de: ['Johann', 'Johannes'], la: ['Joannes', 'Johannes', 'Ioannes'],
    pl: ['Jan'], ru: ['Ян', 'Янъ', 'Иван', 'Иванъ', 'Иоанн', 'Іоаннъ'],
  });
  assert.deepEqual(v.sobrenomes_para_busca, ['Müller', 'Mueller', 'muller', 'mueller']);
  assert.deepEqual(v.formas_informadas, ['Иванъ']);
  assert.deepEqual(Busca.variantes('Jan', 'Kowalska', ['pt', 'pl']).prenomes_para_busca.pt, ['João']);
  assert.deepEqual(Busca.variantes('Jan', 'Kowalska', ['pl']).sobrenomes_para_busca,
    ['Kowalska', 'Kowalski', 'kowalska', 'kowalski']);
  assert.deepEqual(Busca.variantes('Józef', 'Nowicki', ['pl']).sobrenomes_para_busca,
    ['Nowicki', 'Nowicka', 'nowicki', 'nowicka']);
  assert.deepEqual(Busca.variantes('Иванъ', 'ÄÖÜß', ['pt']).sobrenomes_para_busca, ['ÄÖÜß', 'aouss']);
  assert.throws(() => Busca.variantes('Teste', 'A', ['xx']), /idiomas/);
});

test('prenomes compostos e termos desconhecidos permanecem na ordem de leitura', () => {
  const v = Busca.variantes('Carlos Henrique X', 'Teste', ['de', 'cs']);
  assert.deepEqual(v.prenomes_para_busca, {});
  assert.deepEqual(v.por_termo, [
    { literal: 'Carlos', buscar: { de: ['Karl', 'Carl'], cs: ['Karel'] } },
    { literal: 'Henrique', buscar: { de: ['Heinrich'], cs: ['Jindřich'] } },
    { literal: 'X', buscar: {} },
  ]);
});

test('ordem de grafias coincide com a fila de uma e duas substituições da versão 3.5', () => {
  assert.deepEqual(Busca.grafias('Müller', false, 10),
    ['Müller', 'Mueller', 'muller', 'mueller', 'Rnüller', 'Müler', 'Mülller', 'Müllerz', 'Müiler', 'Mülier']);
  assert.deepEqual(Busca.grafias('rn'), ['rn', 'm', 'ru', 'rzn', 'rnn', 'rri']);
  assert.deepEqual(Busca.grafias('rn', true, 12),
    ['rn', 'm', 'ru', 'rzn', 'rnn', 'rri', 'rzu', 'rsn', 'rssn', 'rzzn', 'rznn', 'rzri']);
  assert.deepEqual(Busca.grafias('João', false, 0), []);
  assert.deepEqual(Busca.grafias('João', false, 1), ['João']);
  assert.deepEqual(Busca.grafias('Rih', false, 6), ['Rih', 'rih', 'Rjh', 'Ryh', 'Ri', 'Rzih']);
  assert.equal(Busca.grafias('Müller', true).length, 40);
});

test('acentos, caracteres compostos, Ł e ß são comparados por palavras inteiras', () => {
  assert.equal(Busca.limpar('Łódź Straße'), Busca.limpar('lodz strasse'));
  assert.equal(Busca.limpar('Ło\u0301dz\u0301 STRAẞE'), 'lodz strasse');
  assert.deepEqual(Busca.texto('Łódź, Straße!\nŁódź, Strassen\nŁódź Straße_1', ['lodz strasse']),
    [{ pagina: 1, linha: 1, trecho: 'Łódź, Straße!' }]);
  assert.deepEqual(Busca.texto('Иванъ\nЯнъ\n森 花', ['иванъ', '森 花']), [
    { pagina: 1, linha: 1, trecho: 'Иванъ' }, { pagina: 1, linha: 3, trecho: '森 花' },
  ]);
});

test('homônimos conservam IDs e ano inclusivo tanto na base quanto no índice legado', () => {
  const pessoas = [
    { id: 'a', nome: 'Ana do Vale', nasc: { ano: 1884 }, morte: { ano: 1910 } },
    { id: 'b', nome: 'Ana do Vale', nasceu: 1910, morreu: 1990 },
    { id: 'c', nome: 'Anabela do Vale' },
  ];
  const ids = ano => Busca.quem(pessoas, 'Ana', ano).map(p => p.id);
  assert.deepEqual(ids(1883), []);
  assert.deepEqual(ids(1884), ['a']);
  assert.deepEqual(ids(1910), ['a', 'b']);
  assert.deepEqual(ids(1911), ['b']);
  assert.deepEqual(ids(1991), []);
  assert.deepEqual(ids(), ['a', 'b']);
  assert.deepEqual(Busca.quem(pessoas, 'Ana', null, true), []);
  assert.deepEqual(Busca.quem(pessoas, 'A. Vale', 1900), [
    { id: 'a', nome: 'Ana do Vale', forma: 'A. Vale' },
    { id: 'c', nome: 'Anabela do Vale', forma: 'A. Vale' },
  ]);
});

test('outras formas, nome paralelo, grafia na fonte e substituição no sobrenome', () => {
  const pessoas = [
    { id: 'u', nome: '森 花', outros_nomes: ['Hana Mori'] },
    { id: 'v', nome: 'João do Vale', grafias: [{ nome: 'Joannes do Vale' }] },
    { id: 'w', nome: 'Ana Müller', formas: ['Anita'], nome_paralelo: { nome: 'Anna' } },
  ];
  const antes = JSON.stringify(pessoas);
  assert.deepEqual(Busca.quem(pessoas, 'Hana Mori'), [{ id: 'u', nome: '森 花', forma: 'Hana Mori' }]);
  assert.deepEqual(Busca.quem(pessoas, 'Aqui se leu Joannes do Vale.', 1907, true),
    [{ id: 'v', nome: 'João do Vale', forma: 'Joannes do Vale' }]);
  for (const forma of ['Ana Mueller', 'Anita', 'Anna']) {
    assert.deepEqual(Busca.quem(pessoas, forma), [{ id: 'w', nome: 'Ana Müller', forma }]);
  }
  assert.equal(JSON.stringify(pessoas), antes);
});

test('transcrições separam páginas, unem hífens internos e limitam resultados sem duplicar linhas', () => {
  const conteudo = 'Volume 1\fFreguesia de São João\r\nMül-\r\nler\r\nMüller de novo\fMül-\fler';
  const a = { pagina: 2, linha: 2, trecho: 'Müller' };
  const b = { pagina: 2, linha: 3, trecho: 'Müller de novo' };
  assert.deepEqual(Busca.texto(conteudo, ['Müller', 'Muller', 'de novo']), [a, b]);
  assert.deepEqual(Busca.texto(conteudo, 'Muller', 1), [a]);
  assert.deepEqual(Busca.texto(conteudo, 'Muller', 0), []);
  assert.deepEqual(Busca.texto(conteudo, ['...', '']), []);
  assert.deepEqual(Busca.texto('A\n'.repeat(120), 'A').length, 100);
  assert.throws(() => Busca.texto(conteudo, /M.ller/i), /Expressões/);
});
