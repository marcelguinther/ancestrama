'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { File } = require('node:buffer');
globalThis.crypto ??= require('node:crypto').webcrypto;
globalThis.fflate = require('../vendor/fflate.js');
require('../src/verificar.js');
require('../src/projeto.js');

const bytes = s => new TextEncoder().encode(s);
const json = valor => bytes(JSON.stringify(valor));
const dados = { raiz: 'p', pessoas: [{ id: 'p', nome: 'Ana Fictícia', foto: 'mídia/Foto.png' }] };
const manifesto = { versao: 1, base: 'dados/ativa.json', diario: 'pesquisa/diário', extra: 'preservar' };
const originais = {
  'genealogia.json': bytes(JSON.stringify(manifesto, null, 4) + '\r\n'),
  'dados/ativa.json': json(dados),
  'dados/zzz.json': json({ pessoas: [{ id: 'p', nome: 'Outra ficha' }] }),
  'dados/mídia/Foto.png': Uint8Array.of(137, 80, 78, 71, 0, 255),
  'pesquisa/diário/decisoes.jsonl': bytes('{"resultado":"pendente"}'),
  'RETOMADA.md': bytes('# Nota\r\nTexto com acento e sem quebra final'),
  'arquivos/outro.bin': Uint8Array.of(255, 0, 193),
};
const abrirZip = zip => Projeto.abrir([new File([zip], 'teste.zip')]);
const empacotar = obj => fflate.zipSync(obj);
const arquivo = (nome, conteudo, relativo = '') => {
  const file = new File([conteudo], nome);
  Object.defineProperty(file, 'webkitRelativePath', { value: relativo });
  return file;
};

test('v1 em pasta e ZIP com uma pasta exterior preservam bytes e o manifesto seleciona a base', async () => {
  const pasta = Object.entries(originais).map(([nome, b]) => arquivo(nome.split('/').pop(), b, 'Árvore/' + nome));
  const zip = empacotar(Object.fromEntries(Object.entries(originais).map(([n, b]) => ['Árvore/' + n, b])));
  for (const p of [await Projeto.abrir(pasta), await abrirZip(zip)]) {
    assert.deepEqual(p.dados, dados);
    assert.equal(p.base, manifesto.base);
    assert.deepEqual(Projeto.midia(p, dados.pessoas[0].foto), originais['dados/mídia/Foto.png']);
    assert.throws(() => Projeto.midia(p, '../RETOMADA.md'), /Caminho/);
    assert.throws(() => Projeto.midia(p, 'arquivo.png'), /ausente/);
    assert.deepEqual(Object.fromEntries(p.arquivos), originais);
  }
});

test('duas revisões e uma ramificação permitem voltar à edição original byte a byte', async () => {
  const original = await abrirZip(empacotar(originais));
  const editada = { ...dados, titulo: 'Nova versão' };
  const zip = await Projeto.salvar(original, editada);
  assert.ok(zip instanceof Uint8Array);
  assert.deepEqual(Object.fromEntries(original.arquivos), originais);
  const primeira = await abrirZip(zip);
  assert.equal(primeira.manifesto.extra, manifesto.extra);
  assert.equal(primeira.manifesto.diario, manifesto.diario);
  assert.match(primeira.base, /^dados\/base-.*\.json$/);
  assert.deepEqual(primeira.dados, editada);
  const filhas = await Promise.all(['A', 'B'].map(async titulo =>
    abrirZip(await Projeto.salvar(primeira, { ...dados, titulo }))));
  assert.notEqual(filhas[0].indice.revisao, filhas[1].indice.revisao);
  for (const filha of filhas) {
    assert.equal(filha.indice.projeto, original.indice.projeto);
    assert.equal(filha.indice.antecessor, primeira.indice.revisao);
    for (const [nome, b] of Object.entries(originais)) {
      if (nome !== 'genealogia.json') assert.deepEqual(filha.arquivos.get(nome), b);
    }
    const anterior = await Projeto.anterior(filha);
    assert.deepEqual(anterior.arquivos, primeira.arquivos);
    const inicio = await Projeto.anterior(anterior);
    assert.deepEqual(inicio.arquivos, original.arquivos);
    assert.deepEqual(inicio.dados, dados);
    await assert.rejects(Projeto.anterior(inicio), /Não há/);
  }
});

test('novo, JSON avulso e seleção explícita com manifesto não compartilham estado', async () => {
  const a = await Projeto.novo({ pessoas: [] });
  const b = await Projeto.abrir([arquivo('arvore.json', json(dados))]);
  const c = await Projeto.abrir([
    arquivo('genealogia.json', json({ ...manifesto, base: 'escolhida.json' })),
    arquivo('escolhida.json', json(dados)), arquivo('tambem.json', json({ pessoas: [] }))
  ]);
  assert.deepEqual(a.dados.pessoas, []);
  assert.equal(b.base, 'arvore.json');
  assert.equal(c.base, 'escolhida.json');
  assert.notEqual(b.indice.projeto, c.indice.projeto);
  assert.deepEqual((await abrirZip(await Projeto.salvar(a))).dados, a.dados);
  await assert.rejects(Projeto.abrir([]), /Nenhum/);
  await assert.rejects(Projeto.abrir([arquivo('1.json', json(dados)), arquivo('2.json', json(dados))]), /única/);
  await assert.rejects(Projeto.abrir([arquivo('1.json', json(dados), 'dir/1.json')]), /genealogia/);
  await assert.rejects(abrirZip(empacotar({ ...originais, 'outro/genealogia.json': json(manifesto) })), /único/);
});

test('manifesto inválido, base ausente e perfis personalizados impedem abertura', async () => {
  for (const alteracao of [{ versao: 2 }, { base: 'ausente.json' }, { diario: '../fora' }]) {
    await assert.rejects(abrirZip(empacotar({ ...originais, 'genealogia.json': json({ ...manifesto, ...alteracao }) })));
  }
  for (const nome of ['dados/ativa.atlantico.json', 'edicao.json']) {
    await assert.rejects(abrirZip(empacotar({ ...originais, [nome]: json({ revisado: true }) })), /Perfil/);
  }
});

test('um manifesto com chaves repetidas não seleciona uma base', async () => {
  const duplicado = bytes('{"versao":1,"diario":"diario","base":"dados/zzz.json","base":"dados/ativa.json"}');
  await assert.rejects(abrirZip(empacotar({ ...originais, 'genealogia.json': duplicado })), /JSON/);
});

test('caminhos externos, ambiguidades, repetição e colisões são rejeitados antes da extração', async () => {
  for (const nome of ['../fora', '/raiz', 'd:/fora', 'a\\fora', 'a//b', './a', 'NUL', 'confuso.', 'DADOS/foto', 'dados', 'dados/mi\u0301dia/Foto.png']) {
    await assert.rejects(abrirZip(empacotar({ ...originais, [nome]: bytes('x') })), /Caminho|Colisão/);
  }
  const f = arquivo('a.json', json(dados));
  await assert.rejects(Projeto.abrir([f, f]), /duplicado/);
  const zip = Buffer.from(empacotar({ 'aaa.txt': bytes('x'), 'bbb.txt': bytes('y') }));
  while (zip.includes('bbb.txt')) zip.write('aaa.txt', zip.indexOf('bbb.txt'));
  await assert.rejects(abrirZip(zip), /duplicado/);
});

test('limites de entrada e expansão, link, truncamento e CRC inválido são detectados', async () => {
  let lido = false;
  const grande = { name: 'a.json', size: Projeto.limites.arquivo + 1, arrayBuffer() { lido = true; } };
  await assert.rejects(Projeto.abrir([grande]), /Limite/);
  await assert.rejects(Projeto.abrir([0, 1, 2].map(i => ({ ...grande, name: i + '.bin', size: Projeto.limites.arquivo }))), /Limite/);
  await assert.rejects(Projeto.abrir(Array.from({ length: Projeto.limites.arquivos + 1 },
    (_, i) => ({ ...grande, name: i + '.bin', size: 0 }))), /Limite/);
  await assert.rejects(Projeto.abrir([{ ...grande, name: 'amostra.zip', size: Projeto.limites.zip + 1 }]), /Limite/);
  assert.equal(lido, false);
  const zip = Buffer.from(empacotar(originais));
  const central = zip.readUInt32LE(zip.length - 6);
  const alterar = (pos, valor) => {
    const copia = Buffer.from(zip);
    copia.writeUInt32LE(valor >>> 0, central + pos);
    return abrirZip(copia);
  };
  await assert.rejects(alterar(24, Projeto.limites.arquivo + 1), /Limite/);
  await assert.rejects(alterar(24, 1), /integridade|inválido/);
  await assert.rejects(alterar(38, 0xa1ff0000), /link/);
  await assert.rejects(alterar(16, 1234), /integridade/);
  await assert.rejects(abrirZip(zip.subarray(0, -5)), /ZIP/);
});

test('ZIP sem compressão e com entradas de diretórios aceita pasta única com manifesto v1', async () => {
  const zip = fflate.zipSync({ 'projeto/': new Uint8Array(), 'projeto/dados/': new Uint8Array(),
    'projeto/genealogia.json': json(manifesto), 'projeto/dados/ativa.json': json(dados) }, { level: 0 });
  const original = await abrirZip(zip);
  assert.equal(original.base, manifesto.base);
  assert.deepEqual(original.dados, dados);
});

test('recompactar com CRC válido não oculta adulteração de nota ou remoção de índice', async () => {
  const projeto = await abrirZip(empacotar(originais));
  const arquivos = fflate.unzipSync(await Projeto.salvar(projeto));
  const alterado = { ...arquivos, 'RETOMADA.md': bytes('alterada') };
  await assert.rejects(abrirZip(empacotar(alterado)), /integridade/);
  delete arquivos['ancestrama.projeto.json'];
  await assert.rejects(abrirZip(empacotar(arquivos)), /índice/);
});

test('alterações em diário, índice e notas são reversíveis por caminho para cada revisão', async () => {
  const antes = { ...originais, 'indices/PESSOAS.md': bytes('índice anterior') };
  const p = await abrirZip(empacotar(antes));
  const diario = 'pesquisa/diário/decisoes.jsonl', nova = 'pesquisa/diário/campanhas/novo/fila.json';
  const mudancas = new Map([
    [diario, bytes('{"resultado":"pendente"}\n{"resultado":"consultado"}')],
    [nova, json({ tarefas: [] })],
    ['RETOMADA.md', bytes('Texto novo')],
  ]);
  const editada = { ...dados, titulo: 'Edição B' };
  const zip = await Projeto.salvar(p, editada, mudancas, async parcial => {
    assert.notEqual(parcial.base, p.base);
    assert.equal(parcial.manifesto.base, parcial.base);
    assert.equal(parcial.indice.base, parcial.base);
    assert.equal(parcial.indice.antecessor, p.indice.revisao);
    assert.deepEqual(parcial.dados, editada);
    assert.deepEqual(parcial.arquivos.get(nova), mudancas.get(nova));
    const hash = require('node:crypto').createHash('sha256').update(parcial.arquivos.get(parcial.base)).digest('hex');
    assert.equal(parcial.indice.arquivos.find(a => a.nome === parcial.base).sha256, hash);
    return new Map([['indices/PESSOAS.md', bytes('Novo índice ' + hash)], ['DECISOES.md', bytes('Nota nova')]]);
  });
  const b = await abrirZip(zip);
  for (const [nome, conteudo] of mudancas) assert.deepEqual(b.arquivos.get(nome), conteudo);
  assert.deepEqual(b.arquivos.get('DECISOES.md'), bytes('Nota nova'));
  assert.ok(new TextDecoder().decode(b.arquivos.get('indices/PESSOAS.md')).startsWith('Novo índice '));
  const c = await abrirZip(await Projeto.salvar(b, dados, new Map([[diario, bytes('terceira revisão')]])));
  const b2 = await Projeto.anterior(c);
  assert.deepEqual(b2.arquivos, b.arquivos);
  assert.deepEqual((await Projeto.anterior(b2)).arquivos, p.arquivos);
  assert.deepEqual(Object.fromEntries(p.arquivos), antes);
});

test('alterações diretas e geradas rejeitam saídas da raiz, colisões, base e arquivos protegidos', async () => {
  const p = await abrirZip(empacotar(originais));
  for (const nome of ['../fora.md', 'genealogia.json', 'ancestrama.projeto.json', p.base,
    'dados/mídia/Foto.png', 'historico/nota.md', 'retomada.md', 'pesquisa/diário/genealogia.json']) {
    const mudancas = new Map([[nome, bytes('ignorar')]]);
    await assert.rejects(Projeto.salvar(p, dados, mudancas), /protegido|Caminho|Colisão/);
    await assert.rejects(Projeto.salvar(p, dados, new Map(), () => mudancas), /protegido|Caminho|Colisão/);
  }
  await assert.rejects(Projeto.salvar(p, dados, new Map([['nota.md', 'texto']])), /bytes/);
  assert.deepEqual(Object.fromEntries(p.arquivos), originais);
});

test('manifesto v1 sem base preserva acervo e volta ao estado inicial após criar a primeira base', async () => {
  const arquivos = { ...originais, 'genealogia.json': json({ ...manifesto, base: null }) };
  const p = await abrirZip(empacotar(arquivos));
  assert.equal(p.base, null);
  assert.deepEqual(p.dados.pessoas, []);
  await assert.rejects(Projeto.salvar(p), /pessoa inicial/);
  const q = await abrirZip(await Projeto.salvar(p, dados));
  assert.match(q.base, /^base-.*\.json$/);
  assert.deepEqual(q.dados, dados);
  assert.deepEqual(q.arquivos.get(manifesto.base), arquivos[manifesto.base]);
  assert.deepEqual((await Projeto.anterior(q)).arquivos, p.arquivos);
});

test('imagens têm ID opaco, permanecem na pasta da base e nunca sobrescrevem arquivos', async () => {
  const p = await abrirZip(empacotar(originais));
  const png = new Uint8Array(Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==', 'base64',
  ));
  const media = Projeto.novaImagem(p, png);
  assert.match(media.nome, /^midia\/[a-f0-9]{32}\.png$/);
  assert.equal(media.local, 'dados/' + media.nome);
  assert.throws(() => Projeto.novaImagem(p, bytes('<svg/>')), /incompatível/);
  const base = { ...p.dados, pessoas: [{ ...p.dados.pessoas[0], foto: { src: media.nome, revisado_circulacao: false } }] };
  const novas = new Map([[media.local, media.bytes]]);
  const q = await abrirZip(await Projeto.salvar(p, base, novas));
  assert.deepEqual(Projeto.midia(q, media.nome), png);
  assert.deepEqual(q.arquivos.get('dados/mídia/Foto.png'), originais['dados/mídia/Foto.png']);
  assert.equal((await Projeto.anterior(q)).arquivos.has(media.local), false);
  await assert.rejects(Projeto.salvar(q, base, novas), /arquivo existente/);
  await assert.rejects(Projeto.salvar(p, base, new Map([[media.local, bytes('texto')]])), /imagem é inválida/);
  const r = await abrirZip(await Projeto.salvar(q, p.dados));
  assert.deepEqual(Projeto.midia(await Projeto.anterior(r), media.nome), png);
});
