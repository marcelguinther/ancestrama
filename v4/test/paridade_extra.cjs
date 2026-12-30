// Casos fictícios portados da suíte 3.5. Nunca reconstrói ou grava a distribuição.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');
const { File } = require('node:buffer');
globalThis.fflate = require('../vendor/fflate.js');
for (const nome of ['projeto', 'nucleo', 'livro', 'busca', 'memoria', 'campanhas', 'verificar', 'reconciliar', 'nomes', 'projecao']) {
  require('../src/' + nome + '.js');
}
const raiz = resolve(__dirname, '../..');
const ler = nome => readFileSync(resolve(raiz, nome));
const aplicativo = 'v4/dist/Ancestrama.html';
const pacote = 'v4/dist/ancestrama-skill-4.4.1.zip';
const existe = nome => existsSync(resolve(raiz, nome));
const base = () => structuredClone(require('../../exemplo/familia.json'));
const pessoa = (d, id) => d.pessoas.find(p => p.id === id);
const validar = d => assert.deepEqual(Nucleo.conferir(d), { erros: [], avisos: [] });
const editar = (d, privada = false) => Nucleo.preparar(d, privada).dados;
const erro = (d, re) => assert.match(Nucleo.conferir(d).erros.join('\n'), re);
const bytes = s => new TextEncoder().encode(s);
const json = d => bytes(JSON.stringify(d));
const dec = b => new TextDecoder().decode(b);
const abrir = zip => Projeto.abrir([new File([zip], 'amostra.zip')]);
const aplicar = (p, mudancas) => ({ ...p, arquivos: new Map([...p.arquivos, ...mudancas]) });
function html(d, pdf = null) {
  // Lê o modelo efetivamente incorporado. Não executa o aplicativo.
  if (!globalThis.RECURSOS) {
    const fonte = ler(aplicativo).toString();
    const marca = '<script>window.RECURSOS=';
    const i = fonte.indexOf(marca);
    assert.ok(i >= 0);
    const recursos = JSON.parse(fonte.slice(i + marca.length, fonte.indexOf('</script>', i)));
    globalThis.RECURSOS = { modelo: recursos.modelo };
  }
  const leitor = Livro.leitor(d, pdf);
  assert.deepEqual(Verificar.par(d, leitor, pdf), []);
  return leitor;
}
const comLeitor = { skip: existe(aplicativo) ? false : 'Falta o HTML de distribuição' };

test('atlantico.test_modelo_unico', comLeitor, () => {
  for (const privada of [false, true]) {
    const livro = html(editar(base(), privada));
    for (const termo of ['data-modelo="atlantico"', 'data:image/jpeg;base64,', 'class="ramo-pdf"']) {
      assert.ok(livro.includes(termo), termo);
    }
    assert.ok(!livro.includes('@@'));
    assert.equal(livro.includes('Iara do Vale'), privada);
  }
});
test('atlantico.test_reserva', () => {
  const d = base(), c = d.livro[0];
  delete d.assinatura_publica;
  delete c.revisado_circulacao;
  Object.assign(c, { diagrama: [['A', 'MARCADOR']], legenda: 'MARCADOR', comparar: { src: 'MARCADOR.jpg' } });
  const familiar = editar(d);
  assert.ok(!Object.hasOwn(familiar, 'assinatura'));
  assert.doesNotMatch(JSON.stringify(familiar), /MARCADOR/);
});
test('atlantico.test_linha_e_bandeira', () => {
  const d = base();
  Object.assign(d.livro[0], { diagrama: [['A']], paises: ['Brasil'] });
  erro(d, /pares de textos/);
  erro(d, /códigos de duas letras/);
});
test('atlantico.test_familia_sem_livro', comLeitor, () => {
  const livro = html(editar({ raiz: 'p', pessoas: [{ id: 'p', nome: 'Pessoa fictícia', vivo: true }] }));
  assert.ok(livro.includes('id="oceano"'));
  assert.ok(!livro.includes('Pessoa fictícia'));
});

function comGrafias() {
  const d = base(), joao = pessoa(d, 'joao');
  delete d.livro[0].ramo;
  delete joao.nome_paralelo;
  joao.grafias = [{ nome: 'Descartada', tipo: 'busca', doc: 'bat' },
    { nome: 'Joannes', tipo: 'registro', doc: 'livro-1907' }];
  return d;
}
test('composicao.test_publico', () => {
  const d = comGrafias();
  d.grupos = [{ pais: 'Brasil', tema: 'Vale', lista: ['livro-1907', 'bat'], revisado_circulacao: true },
    { pais: 'Oculto', lista: ['bat'] }];
  d.documentos[1].privado = true;
  const f = editar(d);
  assert.deepEqual(f.grupos, [{ pais: 'Brasil', tema: 'Vale', lista: ['livro-1907'] }]);
  assert.equal(pessoa(f, 'joao').nome_paralelo.nome, 'Joannes');
  assert.equal(f.livro[0].ramo, 'João do Vale');
  assert.equal(pessoa(d, 'joao').nome_paralelo, undefined);
});
test('composicao.test_sem_evidencia', () => {
  const d = comGrafias();
  d.documentos[0].privado = true;
  assert.equal(pessoa(editar(d), 'joao').nome_paralelo, undefined);
});

function comParalelo() {
  return { raiz: 'a', pessoas: [{ id: 'a', nome: 'Folha Reservada', vivo: true },
    { id: 'b', nome: 'Tomás Ribeiro', nasc: { ano: 1800 },
      nome_paralelo: { nome: 'Thomas Ribeiro', tipo: 'possivel', docs: ['q'] },
      origem: { codigo: 'pt', nota: 'Lugar citado', docs: ['q'] } }],
    documentos: [{ id: 'q', titulo: 'Lista doméstica', pessoas: ['a', 'b'] }] };
}
test('edicao.test_reserva_tambem_apaga_grafia_e_bandeira_sem_prova', () => {
  const d = editar(comParalelo());
  assert.equal(d.pessoas[1].nome_paralelo, undefined);
  assert.deepEqual(d.pessoas[1].origem.docs, []);
  assert.deepEqual(d.documentos, []);
  assert.doesNotMatch(JSON.stringify(d), /Folha Reservada/);
});
test('edicao.test_mantem_grafia_documentada_na_edicao_publica', () => {
  const d = comParalelo();
  d.documentos[0].pessoas = ['b'];
  d.pessoas[1].nome_paralelo.tipo = 'documentado';
  assert.deepEqual(editar(d).pessoas[1].nome_paralelo.docs, ['q']);
});
test('edicao.test_grafia_sem_fonte_valida_nao_passa', () => {
  const d = comParalelo();
  d.pessoas[1].nome_paralelo.docs = ['inexistente'];
  erro(d, /inexistente/);
});

function batismo() {
  const d = base();
  Object.assign(pessoa(d, 'raul').nasc, { nivel: 'provado', docs: ['bat'] });
  return d;
}
test('eventos.test_sem_nivel', () => {
  const d = base();
  validar(d);
  for (const p of editar(d).pessoas) {
    for (const e of [p.nasc, p.morte, ...(p.fatos || [])]) assert.equal(e?.nivel, undefined);
  }
});
test('eventos.test_nascimento_documentado', () => {
  const d = batismo();
  validar(d);
  assert.equal(pessoa(editar(d), 'raul').nasc.nivel, 'provado');
});
test('eventos.test_sem_fonte', () => {
  const d = base();
  pessoa(d, 'eva').nasc.nivel = 'provado';
  erro(d, /eva.*nasc.*docs/);
});
test('eventos.test_certo', () => {
  const d = base(), evento = pessoa(d, 'eva').nasc;
  evento.nivel = 'certo';
  for (const texto of [null, '   ', 4]) {
    evento.texto = texto;
    erro(d, /eva.*nasc.*texto/);
  }
  evento.texto = 'Duas cartas descrevem o nascimento.';
  validar(d);
  assert.equal(pessoa(editar(d), 'eva').nasc.nivel, 'certo');
});
test('eventos.test_fato_invalido', () => {
  const d = base();
  for (const nivel of ['talvez', null, [], {}]) {
    pessoa(d, 'joao').fatos[0].nivel = nivel;
    erro(d, /joao.*fatos\[0\].*nível/);
  }
});
test('eventos.test_perda_das_fontes', () => {
  const d = batismo(), j = pessoa(d, 'joao');
  d.documentos[1].privado = true;
  j.morte = { nivel: 'certo', texto: 'Relato', docs: ['bat'] };
  Object.assign(j.fatos[0], { nivel: 'provado', docs: ['bat', 'livro-1907'] });
  validar(d);
  const f = editar(d);
  for (const evento of [pessoa(f, 'raul').nasc, pessoa(f, 'joao').morte]) {
    assert.deepEqual(evento.docs, []);
    assert.equal(evento.nivel, 'pista');
  }
  // Desde a 4.2 uma referência restante pode ser justamente a contrária.
  assert.equal(pessoa(f, 'joao').fatos[0].nivel, 'pista');
  assert.equal(pessoa(editar(d, true), 'joao').fatos[0].nivel, 'provado');
  assert.deepEqual(pessoa(f, 'joao').fatos[0].docs, ['livro-1907']);
});
function integral(d) {
  const copia = structuredClone(d);
  const { edicao, ...resto } = editar(d, true);
  assert.equal(edicao, 'Privada');
  assert.deepEqual(d, copia);
  assert.deepEqual(resto, copia);
}
test('eventos.test_integral', () => {
  const d = batismo();
  d.documentos[1].privado = true;
  integral(d);
});
test('eventos.test_viva', () => {
  const d = base(), antes = editar(d);
  pessoa(d, 'iara').nasc = { nivel: 'familia', texto: 'EXCLUSIVO' };
  assert.deepEqual(editar(d), antes);
});
test('eventos.test_niveis_nao_documentais', () => {
  const d = base();
  pessoa(d, 'eva').morte = { nivel: 'provavel' };
  pessoa(d, 'joao').fatos.push({ nivel: 'familia', texto: 'Relato' });
  pessoa(d, 'raul').origemMapa = { nivel: 'certo', lugar: 'sul' };
  validar(d);
  const f = editar(d);
  assert.equal(pessoa(f, 'eva').morte.nivel, 'provavel');
  assert.equal(pessoa(f, 'joao').fatos[1].nivel, 'familia');
  assert.equal(pessoa(f, 'raul').origemMapa.nivel, undefined);
});

function fontes() {
  const d = base(), joao = pessoa(d, 'joao');
  const obito = { id: 'obito-joao', titulo: 'Óbito fictício', pessoas: ['joao'] };
  const hab = { id: 'habilitacao-raul', titulo: 'Habilitação fictícia', pessoas: ['joao'] };
  d.documentos.push(obito, hab);
  joao.morte = { ano: 1950, docs: [obito.id] };
  joao.nasc.docs = [obito.id, hab.id];
  return { d, obito, hab };
}
const item = (informante, campo = 'nasc', pessoa = 'joao') => ({ sobre: { pessoa, campo }, informante });
const nome = informante_nome => ({ sobre: { pessoa: 'joao', campo: 'nasc' }, informante_nome });
const dois = () => [{ ...item('raul', 'morte'), conhecimento: 'direto' },
  { ...item('raul'), conhecimento: 'indireto' }];
function aviso(d, re) {
  const antes = structuredClone(d);
  const { erros, avisos } = Nucleo.conferir(d);
  assert.deepEqual(d, antes);
  assert.deepEqual(erros, []);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], re);
  return avisos[0];
}
test('informantes.test_base_sem_informantes', () => validar(base()));
test('informantes.test_um_documento_com_duas_afirmacoes', () => {
  const { d, obito } = fontes();
  obito.informantes = dois();
  validar(d);
  assert.deepEqual(obito.informantes, dois());
});
test('informantes.test_mesmo_informante_em_dois_documentos', () => {
  const { d, obito, hab } = fontes();
  obito.informantes = dois();
  hab.informantes = [item('raul')];
  aviso(d, /joao.*nasc.*obito-joao.*habilitacao-raul.*mesmo informante, não conte como provas independentes/);
});
test('informantes.test_informantes_diferentes', () => {
  const { d, obito, hab } = fontes();
  obito.informantes = dois();
  hab.informantes = [item('beatriz')];
  validar(d);
});
test('informantes.test_informantes_desconhecidos', () => {
  const { d, obito, hab } = fontes();
  for (const doc of [obito, hab]) doc.informantes = [item('desconhecido')];
  validar(d);
});
test('informantes.test_nomes_sem_ficha', () => {
  const { d, obito, hab } = fontes();
  obito.informantes = [nome('Alma Fictícia')];
  hab.informantes = [nome('  alma  fictícia ')];
  assert.doesNotMatch(aviso(d, /joao.*nasc.*obito-joao.*habilitacao-raul.*possível mesmo informante/), /alma/i);
});
test('informantes.test_dados_invalidos', () => {
  const { d, obito } = fontes();
  const casos = [
    [[item('ausente')], 'ID de pessoa'], [[item('raul', 'profissao')], 'sobre.campo'],
    [[{ ...item('raul'), conhecimento: 'talvez' }], 'conhecimento'],
    [[{ sobre: item('raul').sobre }], 'exatamente um'], ['informantes', 'lista'],
    [{ conjuges: 3 }, 'lista'], [[[]], 'objeto'], [[{ sobre: [] }], 'sobre'],
    [[item('raul', 'nasc', 'ausente')], 'sobre.pessoa'], [[item('raul', 'nasc', {})], 'sobre.pessoa'],
    [[item('raul', [])], 'sobre.campo'], [[{ ...item('raul'), conhecimento: {} }], 'conhecimento'],
    [[item([])], 'ID de pessoa'], [[nome({ doc: ['x'] })], 'nome em texto'],
    [[nome(' \t')], 'nome em texto'], [[{ ...item('raul'), ...nome('Alma Fictícia') }], 'exatamente um'],
  ];
  for (const [informantes, orientacao] of casos) {
    obito.informantes = informantes;
    const { erros, avisos } = Nucleo.conferir(d);
    assert.deepEqual(avisos, []);
    assert.equal(erros.length, 1);
    assert.match(erros[0], /obito-joao/);
    assert.ok(erros[0].includes(orientacao), erros[0]);
  }
});
test('informantes.test_informantes_saem_na_edicao_familiar', comLeitor, () => {
  const { d, obito } = fontes();
  obito.informantes = [item('iara'), item('raul'), nome('Alma Fictícia')];
  validar(d);
  const f = editar(d);
  assert.deepEqual(f.documentos.find(doc => doc.id === obito.id).pessoas, ['joao']);
  for (const bruto of [JSON.stringify(f), html(f)]) assert.doesNotMatch(bruto, /informantes|Iara do Vale|Alma Fictícia/);
});
test('informantes.test_informantes_permanecem_na_edicao_privada', comLeitor, () => {
  const { d, obito } = fontes();
  obito.informantes = [item('iara'), nome('Alma Fictícia')];
  integral(d);
  assert.ok(html(editar(d, true)).includes('"informantes":'));
});
test('informantes.test_compara_so_fontes_citadas_na_ligacao', () => {
  const { d, obito, hab } = fontes();
  for (const doc of [obito, hab]) doc.informantes = [item('beatriz', 'ligacao_pai', 'raul')];
  validar(d);
  const docs = pessoa(d, 'raul').ligacao_pai.docs;
  docs.push(obito.id, obito.id);
  validar(d);
  docs.push(hab.id);
  aviso(d, /raul.*ligacao_pai.*obito-joao.*habilitacao-raul/);
});
test('informantes.test_compara_apenas_uma_identidade_conhecida_por_documento', () => {
  const { d, obito, hab } = fontes();
  obito.informantes = [item('raul'), item('raul'), item('desconhecido')];
  hab.informantes = [item('raul')];
  aviso(d, /mesmo informante/);
  obito.informantes.push(item('beatriz'));
  validar(d);
  obito.informantes = [item('raul')];
  hab.informantes = [nome('Raul')];
  validar(d);
});

test('modelo.test_html_conserva_licenca_da_interface', comLeitor, () => {
  const h = html(editar(base()));
  assert.ok(h.split('<html')[0].includes(ler('LICENSE').toString().trim()));
  assert.ok(!h.includes('@@LICENCA@@'));
});
test('modelo.test_evento_impossivel', () => {
  const d = base();
  d.pessoas[1].morte = { ano: 1901 };
  erro(d, /morte anterior/);
});
test('modelo.test_lacos', () => {
  const d = base();
  d.pessoas[3].mae = d.raiz;
  erro(d, /Ciclo/);
});
test('modelo.test_marcacao', comLeitor, () => {
  const d = editar(base(), true);
  d.titulo = '</script><img src=x>';
  assert.ok(!html(d).includes(d.titulo));
});
test('modelo.test_original_reservado', () => {
  const d = base();
  d.documentos[0].pessoas.push('iara');
  assert.doesNotMatch(JSON.stringify(editar(d)), /"iara"|livro-1907/);
});
test('modelo.test_imagem_fora', async () => {
  const projeto = await Projeto.novo(base());
  for (const imagem of ['../../foto.jpg', 'https://example.com/foto.jpg', 'data:text/html;base64,eA==']) {
    assert.throws(() => Livro.midia({ imagem }, projeto), /Imagem inválida|Caminho inválido/);
  }
});
test('modelo.test_busca', () => {
  assert.equal(Busca.texto('Volume 1\fFreguesia de São João\nMül-\nler', ['Muller'])[0].pagina, 2);
  assert.ok(Busca.grafias('Müller').includes('Mueller'));
});
test('modelo.test_busca_grafia', () => {
  assert.equal(Busca.quem(base().pessoas, 'Aqui se leu Joannes do Vale.', 1907, true)[0].id, 'joao');
});
test('modelo.test_diario', async () => {
  const p = await Projeto.novo(base());
  const nome = p.manifesto.diario + '/buscas.jsonl';
  const q = aplicar(p, [[nome, Memoria.adicionar(p, nome, { lugar: 'São José', anos: '1885-1889' })]]);
  assert.equal(Memoria.consultar(q, 'sao jose', 1887).length, 1);
  assert.deepEqual(Memoria.consultar(q, 'sao jose', 1890), []);
});
test('modelo.test_validade', () => {
  const d = base();
  validar(d);
  assert.deepEqual(Nucleo.conferir(editar(d)).erros, []);
});

const manifesto = { versao: 1, base: 'base.json', diario: 'notas/consultas' };
const arquivo = (extra = {}) => ({
  'genealogia.json': json(manifesto),
  'base.json': json({ raiz: 'p1', pessoas: [{ id: 'p1', nome: '森 花', nasc: { ano: 1821 },
    nome_paralelo: { nome: 'Hana Mori', tipo: 'possivel', docs: ['d1'] } }],
    documentos: [{ id: 'd1', titulo: 'Registro fictício', pessoas: ['p1'] }] }),
  ...extra,
});
const portatil = extra => abrir(fflate.zipSync({ 'Arquivo de 京都': arquivo(extra) }));
const pagina = { livro: 'B', numero: '8', texto: 'Fictício' };
test('portabilidade.test_diario_sem_destino', async () => {
  const semPasta = { versao: 1, base: 'base.json' };
  await assert.rejects(portatil({ 'genealogia.json': json(semPasta) }), /Caminho/);
  const p = await portatil(), antes = structuredClone(p.arquivos);
  assert.throws(() => Memoria.registrar({ ...p, manifesto: semPasta }, 'pagina', pagina), /Caminho/);
  assert.deepEqual(p.arquivos, antes);
});
test('portabilidade.test_projeto_e_diario_personalizado', async () => {
  const p = await portatil();
  const q = await abrir(await Projeto.salvar(p, p.dados, Memoria.registrar(p, 'pagina', pagina), Memoria.atualizar));
  assert.ok(q.arquivos.has('notas/consultas/paginas.jsonl'));
  assert.equal(Memoria.consultar(q, 'ficticio')[0].numero, '8');
  assert.ok(Memoria.buscar(q, 'Hana Mori').some(r => r.linha.includes('p1')));
  assert.ok(Memoria.buscar(q, '森').some(r => r.linha.includes('森 花')));
});
test('portabilidade.test_indice_independente', async () => {
  const { dados } = await portatil();
  assert.equal(Busca.quem(dados.pessoas, 'Hana Mori')[0].nome, '森 花');
  const indice = Nomes.validar(Nomes.ler(JSON.stringify(Nomes.montar(dados))));
  assert.equal(indice[0].nasceu, 1821);
  assert.deepEqual(indice[0].outros_nomes, ['Hana Mori']);
  assert.equal(Busca.quem(indice, 'Hana Mori')[0].nome, '森 花');
});
test('portabilidade.test_privacidade_de_campos_e_lugares', async () => {
  const { dados: d } = await portatil();
  d.email = 'oculto';
  d.lugares = [{ id: 'c', nome: 'oculto', privado: true }];
  Object.assign(d.pessoas[0], { contato: 'oculto', nasc: { ano: 1821, lugar: 'c', nota: 'oculto' },
    fatos: [{ texto: 'oculto', privado: true }] });
  Object.assign(d.documentos[0], { anotacoes: 'oculto', imagem: 'oculto', credito: 'oculto' });
  const f = editar(d);
  assert.doesNotMatch(JSON.stringify(f), /oculto/);
  assert.deepEqual(Nucleo.conferir(f).erros, []);
});
test('portabilidade.test_reserva_explicita', async () => {
  const { dados: d } = await portatil();
  d.pessoas[0].privado = true;
  const f = editar(d);
  assert.doesNotMatch(JSON.stringify(f), /森|Hana Mori/);
  assert.deepEqual(f.documentos, []);
});
test('portabilidade.test_html_versoes', comLeitor, async () => {
  const { dados: d } = await portatil();
  d.pessoas[0].vivo = true;
  const original = structuredClone(d);
  for (const privada of [false, true, false]) {
    const f = editar(d, privada);
    assert.equal(f.edicao, privada ? 'Privada' : 'Familiar');
    assert.equal(html(f).includes('森'), privada);
    assert.deepEqual(d, original);
  }
});

test('diario.test_decisao_importada_sem_quebra', async () => {
  const nome = 'notas/consultas/campanhas/amostra/decisoes.jsonl';
  const antigo = '{"id":"ato","resultado":"inspecionar"}';
  const p = await portatil({ [nome]: bytes(antigo) });
  const fila = filaManual();
  const linha = Campanhas.registrar(fila, Memoria.ler(p, nome),
    { id: 'ato', resultado: 'confirmado', nota: 'Lido', fonte: 'Livro B', revisao: 'Conferida a imagem' });
  const atualizado = Memoria.adicionar(p, nome, linha);
  assert.ok(dec(atualizado).startsWith(antigo + '\n'));
  const q = await abrir(await Projeto.salvar(p, p.dados, new Map([[nome, atualizado]])));
  assert.equal(Campanhas.decidir(fila, Memoria.ler(q, nome)).concluidas.ato, 'confirmado');
});
async function rejeitarLink(nome, destino) {
  // A seleção do navegador não fornece lstat. O ZIP tem o tipo Unix no diretório central.
  const zip = Buffer.from(fflate.zipSync({ [nome]: bytes(destino), ...arquivo() }));
  const central = zip.readUInt32LE(zip.length - 6);
  assert.equal(zip.toString('utf8', central + 46, central + 46 + zip.readUInt16LE(central + 28)), nome);
  zip.writeUInt32LE(0xa1ff0000, central + 38);
  await assert.rejects(abrir(zip), /link/);
}
test('diario.test_recusa_consultar_e_anotar_em_link', async () => {
  for (const nome of ['paginas', 'buscas']) await rejeitarLink('notas/consultas/' + nome + '.jsonl', '../externo.jsonl');
});
test('diario.test_recusa_link_sem_destino', () => rejeitarLink('notas/consultas/paginas.jsonl', 'ausente'));
test('diario.test_recusa_consultar_e_registrar_decisoes_em_link', () =>
  rejeitarLink('notas/consultas/campanhas/ramo/decisoes.jsonl', '../externo.jsonl'));

test('projeto.test_caminhos', async () => {
  for (const k of ['base', 'diario']) {
    await assert.rejects(portatil({ 'genealogia.json': json({ ...manifesto, [k]: '/externo' }) }), /Caminho/);
  }
});
test('projeto.test_fora', async () => {
  await assert.rejects(portatil({ 'genealogia.json': json({ ...manifesto, base: '../base.json' }) }), /Caminho/);
  await rejeitarLink('indices', '..');
});
test('projeto.test_colisao', async () => {
  const p = await portatil({ 'indices/FONTES.md': bytes('Manual') });
  assert.throws(() => Memoria.atualizar(p), /manual/);
  assert.equal(dec(p.arquivos.get('indices/FONTES.md')), 'Manual');
});
test('projeto.test_migracao_dos_dois_cabecalhos', async () => {
  const p = await portatil({ 'RETOMADA.md': bytes('Nota da família') });
  const q = aplicar(p, Memoria.atualizar(p));
  const nome = 'indices/PESSOAS.md', atual = q.arquivos.get(nome);
  for (const prefixo of ['genealogia-autonoma', 'genealogia-com-fontes']) {
    const antigo = dec(atual).replace('ancestrama:', prefixo + ':');
    assert.notEqual(antigo, dec(atual));
    const r = aplicar(q, [[nome, bytes(antigo)]]);
    assert.match(Memoria.retomar(r), /Nota da família/);
    assert.equal(dec(r.arquivos.get(nome)), antigo);
    const divergente = aplicar(r, [[nome, bytes(antigo + 'divergência')]]);
    assert.throws(() => Memoria.retomar(divergente), /desatualizados/);
    assert.deepEqual(Memoria.atualizar(divergente).get(nome), atual);
    assert.equal(dec(r.arquivos.get('RETOMADA.md')), 'Nota da família');
  }
});
test('projeto.test_edicao', async () => {
  const p = await portatil({ 'RETOMADA.md': bytes('Anterior base.json') });
  const originais = Object.fromEntries(aplicar(p, Memoria.atualizar(p)).arquivos);
  const q = await portatil({ ...originais, 'nova.json': originais['base.json'],
    'genealogia.json': json({ ...manifesto, base: 'nova.json' }) });
  assert.throws(() => Memoria.retomar(q), /desatualizados/);
  assert.match(Memoria.retomar(aplicar(q, Memoria.atualizar(q))), /nova\.json[\s\S]+base\.json/);
});

function filaManual() {
  return JSON.parse(ler('referencias/11-operacao.md').toString().split('```json')[1].split('```')[0]);
}
function campanha() {
  const fila = filaManual(), tarefas = fila.tarefas, log = [];
  const decidir = (limite, ramo) => Campanhas.decidir(fila, log, limite, ramo);
  const ids = ramo => decidir(3, ramo).lote.map(t => t.id);
  const anotar = (resultado, id = 'ato', campos = {}) =>
    log.push(Campanhas.registrar(fila, log, { id, resultado, nota: 'Leitura', fonte: 'Livro 1', ...campos }));
  const provar = id => {
    anotar('inspecionar', id);
    anotar('confirmado', id, { revisao: 'Cotejo com registro independente' });
  };
  return { tarefas, log, decidir, ids, anotar, provar };
}
test('fila.test_alternativa', () => {
  const { ids, anotar, decidir } = campanha();
  assert.deepEqual(ids(), ['ato']);
  anotar('bloqueado');
  assert.deepEqual(ids(), ['bat']);
  anotar('inconclusivo', 'bat');
  assert.equal(decidir().decisao, 'avaliar_rotas');
  assert.ok(decidir().rotas_a_conferir.bat.includes('folhear'));
  assert.equal(Object.keys(decidir().pendencias).length, 2);
});
test('fila.test_negativo', () => {
  const { ids, anotar } = campanha();
  assert.throws(() => anotar('negativo'));
  anotar('negativo', 'ato', { controle: 'Ato 7 da mesma série' });
  assert.deepEqual(ids(), ['bat']);
});
test('fila.test_revisao', () => {
  const { ids, anotar, decidir } = campanha();
  assert.throws(() => anotar('confirmado', 'ato', { revisao: 'Sem original' }));
  anotar('inspecionar');
  assert.equal(decidir().decisao, 'revisar');
  assert.throws(() => anotar('confirmado'));
  anotar('conflito');
  assert.deepEqual(ids(), ['bat']);
});
test('fila.test_retomada', async () => {
  const { provar, log, ids, anotar, decidir } = campanha();
  provar('ato');
  assert.deepEqual(ids(), ['origem']);
  provar('origem');
  assert.deepEqual(decidir().pendencias, {});
  anotar('reabrir');
  assert.deepEqual(decidir().concluidas, {});
  provar('ato');
  assert.deepEqual(ids(), ['origem']);
  const p = await portatil(), nome = 'notas/consultas/campanhas/fila/decisoes.jsonl';
  let q = p;
  for (const registro of log) q = aplicar(q, [[nome, Memoria.adicionar(q, nome, registro)]]);
  assert.equal(Memoria.ler(q, nome).length, 7);
});
test('fila.test_suspensao', () => {
  const { tarefas, ids, anotar, decidir } = campanha();
  tarefas.push({ ...tarefas[0], id: 'outro', pergunta: 'Irmão?', canal: 'FamilySearch ', impacto: 2 },
    { ...tarefas[0], id: 'jornal', canal: 'imprensa', impacto: 1 });
  assert.deepEqual(ids(), ['ato', 'jornal']);
  anotar('suspenso');
  assert.deepEqual(ids(), ['bat', 'jornal']);
  assert.equal(decidir().condicionais.outro, 'canal suspenso');
});
test('fila.test_nao_repetir', () => {
  const { tarefas, anotar, decidir } = campanha();
  anotar('pista');
  assert.throws(() => anotar('pista'));
  tarefas.push({ ...tarefas[0], id: 'duplicado' });
  assert.throws(() => decidir());
});
test('fila.test_ciclo', () => {
  const { tarefas, decidir } = campanha();
  tarefas[0].apos = 'origem';
  assert.throws(() => decidir());
});
test('fila.test_lote_ja_distribuido', () => {
  const { tarefas, ids, anotar, decidir } = campanha();
  tarefas.push({ ...tarefas[0], id: 'ato2', canal: 'arquivo', impacto: 3 },
    { ...tarefas[0], id: 'nova', canal: 'arquivo', impacto: 5, apos: 'ato', pergunta: 'Outro?' });
  assert.deepEqual(ids(), ['ato', 'ato2']);
  assert.throws(() => anotar('pista', 'nova'));
  anotar('pista');
  assert.deepEqual(ids(), ['nova', 'bat']);
  anotar('pista', 'ato2');
  assert.ok(Object.hasOwn(decidir().pendencias, 'ato2'));
});
test('fila.test_foco', () => {
  const { tarefas, ids } = campanha();
  tarefas[2].ramo = 'externo';
  tarefas.push({ ...tarefas[0], id: 'jornal', canal: 'imprensa', impacto: 1 });
  assert.deepEqual(ids('Externo'), ['ato']);
  assert.throws(() => ids('ausente'));
});
test('fila.test_prioridade', () => {
  const { tarefas, ids, decidir } = campanha();
  tarefas.push({ ...tarefas[0], id: 'livro', canal: 'local', impacto: 1 });
  tarefas.reverse();
  assert.deepEqual(ids(), ['ato', 'livro']);
  assert.equal(decidir(1).aguardam_outro_lote, 1);
});

function reservada() {
  return {
    raiz: 'a', pessoas: [
      { id: 'a', nome: 'Pessoa Fictícia', vivo: true, nasc: { lugar: 'exclusivo', docs: ['cert'] },
        grafias: [{ nome: 'Grafia Fictícia', tipo: 'registro', doc: 'g' }], fatos: [{ lugar: 'cidade' }] },
      { id: 'b', nome: 'Outra Pessoa', vivo: false, nasc: { lugar: 'cidade' } },
    ],
    documentos: [{ id: 'cert', titulo: 'MARCADOR certidão' }, { id: 'g', titulo: 'MARCADOR grafia' },
      { id: 'publico', titulo: 'Fonte de circulação' }],
    lugares: [{ id: 'exclusivo', nome: 'MARCADOR local' }, { id: 'cidade', nome: 'Cidade compartilhada' }],
  };
}
test('reserva.test_citacao_inversa', comLeitor, () => {
  const d = reservada();
  validar(d);
  const f = editar(d);
  assert.deepEqual(f.documentos.map(x => x.id), ['publico']);
  assert.deepEqual(f.lugares.map(x => x.id), ['cidade']);
  assert.ok(!html(f).includes('MARCADOR'));
  assert.deepEqual(Nucleo.conferir(f).erros, []);
});
test('reserva.test_ponte_com_ficha_publica', () => {
  const d = reservada();
  Object.assign(d.pessoas[1], { mae: 'a', ligacao_mae: { nivel: 'provado', docs: ['m'] } });
  d.documentos.push({ id: 'm', titulo: 'MARCADOR parentesco' });
  d.livro = [{ titulo: 'Lembranças', fontes: ['m', 'publico'] }];
  const f = editar(d);
  assert.doesNotMatch(JSON.stringify(f), /MARCADOR/);
  assert.equal(f.pessoas[1].ligacao_mae.nivel, 'pista');
  assert.deepEqual(f.livro[0].fontes, ['publico']);
});
test('reserva.test_integral', () => {
  const d = reservada(), copia = structuredClone(d);
  const { edicao, ...f } = editar(d, true);
  assert.deepEqual(d, copia);
  assert.equal(edicao, 'Privada');
  // Na 4.0 o preparo privado já inclui os rótulos derivados da grafia.
  copia.pessoas[0].nome_paralelo = { nome: 'Grafia Fictícia', rotulo: 'Registro', tipo: 'registro', docs: ['g'] };
  assert.deepEqual(f, copia);
});
test('reserva.test_sujeito_e_informante_sao_papeis_diferentes', () => {
  const d = reservada();
  d.documentos.at(-1).informantes = [item('b', 'nasc', 'a')];
  validar(d);
  assert.deepEqual(editar(d).documentos, []);
});
test('reserva.test_hipotese_de_morte_ou_idade_nao_libera_ficha', () => {
  for (const nivel of ['pista', 'familia', 'provavel']) {
    for (const campo of ['nasc', 'morte']) {
      const evento = campo === 'nasc' ? { nivel, ano: 1800 } : { nivel };
      const d = { raiz: 's', pessoas: [{ id: 's', nome: 'Nome Protegido', [campo]: evento }] };
      validar(d);
      assert.equal(editar(d).pessoas[0].nome, 'Pessoa reservada');
    }
  }
});

test('vinculos.test_familia_original', () => validar(base()));
test('vinculos.test_certo_vazio_impede_geracao', () => {
  for (const campos of [{}, { docs: [], porque: ' \t\n' }]) {
    const d = base();
    pessoa(d, 'eva').ligacao_mae = { nivel: 'certo', ...campos };
    const { erros, avisos } = Nucleo.conferir(d);
    assert.deepEqual(avisos, []);
    assert.equal(erros.length, 1);
    assert.match(erros[0], /eva.*mae.*documento.*justificativa.*nível/);
    for (const privada of [false, true]) assert.throws(() => editar(d, privada), /eva.*mae/);
  }
});
test('vinculos.test_certo_com_justificativa_indireta', () => {
  const d = base(), ligacao = { nivel: 'certo', porque: 'Duas cartas independentes tratam Eva como filha.' };
  pessoa(d, 'eva').ligacao_mae = { ...ligacao };
  validar(d);
  assert.deepEqual(pessoa(editar(d), 'eva').ligacao_mae, ligacao);
});
test('vinculos.test_documento_alheio_ao_par', () => {
  const d = base(), alheio = { id: 'doc-alheio', titulo: 'Outro registro', pessoas: ['luz'] };
  d.documentos.push(alheio);
  pessoa(d, 'raul').ligacao_pai.docs = [alheio.id];
  aviso(d, /raul.*pai.*doc-alheio/);
  delete alheio.pessoas;
  validar(d);
  alheio.pessoas = [];
  validar(d);
});
test('vinculos.test_documento_relacionado_sem_prova_da_filiacao', comLeitor, () => {
  const d = base();
  pessoa(d, 'raul').ligacao_pai.docs = ['livro-1907'];
  validar(d);
  html(editar(d));
});
function vinculoPrivado() {
  const d = base();
  pessoa(d, 'raul').ligacao_pai = { nivel: 'certo', docs: ['bat'], porque: 'O batismo cita o pai.' };
  d.documentos[1].privado = true;
  return d;
}
test('vinculos.test_certo_perde_documento_na_edicao_familiar', () => {
  const f = editar(vinculoPrivado());
  assert.deepEqual(pessoa(f, 'raul').ligacao_pai, { nivel: 'pista', docs: [] });
  assert.deepEqual(Nucleo.conferir(f).erros, []);
});
test('vinculos.test_certo_conserva_documento_na_edicao_privada', () => integral(vinculoPrivado()));
test('vinculos.test_certo_com_documento_remanescente', () => {
  const d = vinculoPrivado(), ligacao = pessoa(d, 'raul').ligacao_pai;
  ligacao.docs.push('livro-1907');
  delete ligacao.porque;
  validar(d);
  assert.deepEqual(pessoa(editar(d), 'raul').ligacao_pai, { nivel: 'pista', docs: ['livro-1907'] });
  assert.deepEqual(pessoa(editar(d,true), 'raul').ligacao_pai, ligacao);
});
test('vinculos.test_certo_exige_documento_valido_ou_justificativa_textual', () => {
  const d = base();
  d.documentos.push({ id: 'x', titulo: 'Registro' });
  for (const docs of [['desconhecido'], [{}], 'x', 42]) {
    pessoa(d, 'eva').ligacao_mae = { nivel: 'certo', docs, porque: true };
    erro(d, /eva vínculo mae marcado como certo/);
    assert.deepEqual(Nucleo.conferir(d).avisos, []);
  }
});

test('sessao.test_sem_datas', () => {
  const d = base();
  d.pessoas.push({ id: 'nome_raro', nome: 'Nome Raro', foto: 'sensivel.jpg' });
  d.documentos.push({ id: 'novo', titulo: 'Cópia', imagem: 'sigilo.jpg', link: 'https://example.org' });
  d.capa.imagem = { src: 'sigilo.jpg' };
  assert.doesNotMatch(JSON.stringify(editar(d)), /nome_raro|Nome Raro|sigilo.jpg|sensivel.jpg|example.org/);
});
test('sessao.test_privado', () => {
  const d = base();
  d.pessoas[0].foto = 'privada.jpg';
  assert.equal(editar(d, true).pessoas[0].foto, 'privada.jpg');
  assert.ok(!JSON.stringify(editar(d)).includes('privada.jpg'));
});
test('sessao.test_origem', () => {
  const d = base();
  d.pessoas[0].origem = { codigo: 'br', nota: 'Cidade brasileira', docs: ['incerta'] };
  erro(d, /incerta/);
});
test('sessao.test_fonte_ausente', () => {
  const d = base();
  d.livro[0].fontes = ['inexistente'];
  erro(d, /inexistente/);
});
test('sessao.test_documento_afeta_livro', () => {
  const d = base();
  d.documentos[0].titulo = 'Releitura';
  const r = Reconciliar.comparar(base(), d);
  assert.ok(r.caminhos_a_rever.includes('iara'));
  assert.ok(r.capitulos_a_reler.some(c => c.numero === 1));
  assert.equal(r.livro_mudou, false);
});

// O módulo de auditoria registra um botão ao carregar. Aqui só exercitamos
// verificar, com a função de busca do botão substituída por um objeto vazio.
globalThis.Oficina = { $: () => ({}) };
require('../src/auditoria.js');
test('sessao.test_livro_antigo', comLeitor, async () => {
  const d = editar(base(), true), livro = html(d);
  await Auditoria.verificar(d, livro, null, ['livro-1907']);
  await assert.rejects(Auditoria.verificar(d, livro, null, ['ausente']), /Referência/);
  await assert.rejects(Auditoria.verificar(d, livro, null, [], ['Iara do Vale']), /Termo reservado 1/);
  d.livro[0].texto = ['Anexo novo.'];
  await assert.rejects(Auditoria.verificar(d, livro, null), /livro/);
});
test('reconciliacao.test_html_avulso_sem_download', comLeitor, async () => {
  const d = editar(base()), livro = html(d);
  assert.match(await Auditoria.verificar(d, livro, null, [], ['Iara do Vale']), /Nenhum PDF/);
  await assert.rejects(Auditoria.verificar(d, livro, bytes('%PDF-1.7')), /Blocos/);
});
test('reconciliacao.test_dados_desatualizados_com_os_mesmos_ids', comLeitor, async () => {
  const d = editar(base());
  for (const mudar of [x => x.pessoas[0].nome = 'Lina', x => x.pessoas[0].pai = null, x => x.raiz = 'raul',
    x => x.pessoas[1].nasc.ano = 1902, x => x.documentos[0].lido = 'Leitura alterada']) {
    const velho = structuredClone(d);
    mudar(velho);
    await assert.rejects(Auditoria.verificar(d, html(velho), null), /diverge/);
  }
});
test('reconciliacao.test_edicao_privada_mesmo_sem_fichas_reservadas', comLeitor, async () => {
  const d = { raiz: 'a', pessoas: [{ id: 'a', nome: 'Lia', vivo: false }], edicao: 'Familiar' };
  await assert.rejects(Auditoria.verificar(d, html({ ...d, edicao: 'Privada' }), null), /edicao/);
});
test('reconciliacao.test_download_trocado_mesmo_sem_termos_restritos', comLeitor, async () => {
  const d = editar(base());
  await assert.rejects(Auditoria.verificar(d, html(d, bytes('%PDF-A')), bytes('%PDF-B')), /PDF incorporado/);
});
test('reconciliacao.test_download_privado_com_e_sem_pdf_externo', comLeitor, async t => {
  const d = { pessoas: [{ id: 'a', nome: 'Lia' }], edicao: 'Familiar' };
  const sigilo = bytes('%PDF-1.7\nNome Sigilôso'), publico = bytes('%PDF-1.7\nFamiliar');
  const livro = html(d, sigilo), leituras = [];
  t.mock.method(Livro, 'imprimir', async () => ({ pdf: publico }));
  globalThis.Extrair = { paginas: async (arquivo, hashes) => {
    leituras.push(arquivo);
    hashes.push('pagina');
    return [dec(arquivo)];
  } };
  t.after(() => { delete globalThis.Extrair });
  await assert.rejects(Auditoria.verificar(d, livro, null, [], ['Nome Sigiloso']),
    e => /Termo reservado 1/.test(e.message) && !/Sigil[oô]so/i.test(e.message));
  assert.deepEqual(leituras[0], sigilo);
  await assert.rejects(Auditoria.verificar(d, livro, publico, [], ['Nome Sigiloso']),
    e => /PDF incorporado/.test(e.message) && !/Sigil[oô]so/i.test(e.message));
});
test('reconciliacao.test_bloco_corrompido_ou_ambiguo', comLeitor, async () => {
  const d = editar(base()), pdf = bytes('%PDF-Documento'), livro = html(d, pdf);
  const tag = '<script id="pdf-integral" type="application/octet-stream">';
  const semCabecalho = livro.replace(btoa(dec(pdf)), btoa('outro'));
  assert.throws(() => Verificar.incorporado(semCabecalho), /cabeçalho/);
  await assert.rejects(Auditoria.verificar(d, semCabecalho, null), /cabeçalho/);
  for (const novo of [livro.replace(tag, tag + tag), livro.replace(tag, tag + '!'), livro.replace(tag, tag + 'YWJj')]) {
    await assert.rejects(Auditoria.verificar(d, novo, pdf), /Blocos|PDF incorporado/);
  }
});
test('reconciliacao.test_perfil_com_posicao_propria_de_download', comLeitor, async () => {
  const d = editar(base()), pdf = bytes('%PDF-Documento');
  const outro = html(d).replace('</body>', () => '<script>const download="' + btoa(dec(pdf)) + '"</script></body>');
  await assert.rejects(Auditoria.verificar(d, outro, pdf), /Blocos/);
});
test('reconciliacao.test_pdf_identico_lido_uma_vez', comLeitor, async t => {
  const d = editar(base()), pdf = bytes('%PDF-Documento'), regenerado = pdf.slice();
  const livro = html(d, pdf);
  // Mesma fronteira simulada do teste 3.5. A extração real é de integracao.cjs.
  const leituras = [];
  t.mock.method(Livro, 'imprimir', async () => ({ pdf: regenerado }));
  globalThis.Extrair = { paginas: async (arquivo, hashes) => {
    leituras.push(arquivo);
    hashes.push('pagina');
    return [d.livro.flatMap(c => [c.titulo, ...c.texto]).join(' ')];
  } };
  t.after(() => { delete globalThis.Extrair });
  await Auditoria.verificar(d, livro, pdf, [], ['Nome Sigiloso']);
  assert.equal(leituras.length, 2);
  assert.equal(leituras[0], pdf);
  assert.equal(leituras[1], regenerado);
});

test('projeto.test_reativar', async () => {
  const d = { pessoas: [{ id: 'p01', nome: 'Exemplo', grafias: [{ nome: 'Łúcia', tipo: 'Busca' }] }],
    documentos: [{ id: 'A1', titulo: 'Índice | livro', imagem: 'data:image/jpeg;base64,SIGILOSO' }] };
  const p = await portatil({ 'base.json': json(d), 'RETOMADA.md': bytes('Decisão manual') });
  const atual = aplicar(p, Memoria.atualizar(p));
  assert.ok(Memoria.retomar(atual).includes('Decisão manual'));
  assert.ok(Memoria.buscar(atual, 'lucia').some(r => r.linha.includes('p01')));
  assert.doesNotMatch(dec(atual.arquivos.get('indices/FONTES.md')), /SIGILOSO/);
  await assert.rejects(portatil({ 'genealogia.json': json({ ...manifesto, base: 'outra.json' }) }), /Base ausente/);
  d.pessoas[0].nome = 'Novo';
  const alterado = await portatil({ ...Object.fromEntries(atual.arquivos), 'base.json': json(d) });
  assert.throws(() => Memoria.retomar(alterado), /desatualizados/);
  const salvo = aplicar(alterado, Memoria.atualizar(alterado));
  assert.ok(Memoria.retomar(salvo).includes('Decisão manual'));
  assert.match(dec(salvo.arquivos.get('indices/PESSOAS.md')), /Novo/);
});

test('composicao.test_perfil_revisado', comLeitor, async () => {
  const { exemplo } = require('./perfil.cjs');
  const { arquivos, chave } = exemplo(1, ({ perfil }) => { perfil.assinatura = 'A & B'; });
  const carregar = (arquivos, chave) => Projeto.abrir([new File([fflate.zipSync(arquivos)], 'teste.zip')], chave);
  const projeto = await carregar(arquivos, chave);
  const d = Projecao.preparar(projeto, false).dados;
  assert.equal(d.assinatura, 'A & B');
  html(d);
  const alterado = exemplo(1, ({ privada }) => { privada.capa.privada = false; });
  await assert.rejects(carregar(alterado.arquivos, alterado.chave), /Público/);
  await assert.rejects(carregar(arquivos, '0'.repeat(64)), /SHA-256|chave/i);
  arquivos[projeto.base] = json({ pessoas: [] });
  await assert.rejects(carregar(arquivos, chave), /SHA-256|soma/);
});

// O referencial 3.5 verifica a distribuição nos próprios testes. Conferir o ZIP
// local 4.0 em memória sem extrair entradas para o disco nem executar o conteúdo.
const comPacote = { skip: existe(pacote) && existe(aplicativo) ? false : 'Falta a distribuição local' };
const skill = 'ancestrama/SKILL.md';
const entrada = 'ancestrama/Ancestrama.html';
function versao(bytes) {
  const cabecalho = dec(bytes).split(/^---\s*$/m);
  assert.ok(!cabecalho[0] && cabecalho.length >= 3, 'Cabeçalho da skill ausente');
  const valores = [...cabecalho[1].matchAll(/^  version: *["']?(\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?)["']? *$/gm)];
  assert.equal(valores.length, 1, 'Versão ausente ou ambígua');
  return valores[0][1];
}
let origemPacote;
function originais() {
  if (origemPacote) return origemPacote;
  const lista = new Map();
  const incluir = (nome, bytes) => lista.set('ancestrama/' + nome, bytes);
  for (const nome of ['LICENSE', 'AVISOS.md', 'assets/monograma.png',
    'modelo/OFL.txt', 'modelo/terra.svg', 'exemplo/familia.json', 'referencias/fontes-brasil.md', 'referencias/imigracao.md']) incluir(nome, ler(nome));
  incluir('agents/openai.yaml', ler('agents/openai.yaml'));
  // A entrada única da raiz usa caminhos do repositório. A cópia instalada funciona offline.
  incluir('SKILL.md', Buffer.from(ler('SKILL.md').toString().replaceAll('](v4/skill/', '](')));
  for (const nome of ['README.md', 'README.en.md']) incluir(nome, require('../skill.cjs').guiaInstalado(nome));
  for (const guia of ['11-operacao', '12-investigacao', '13-reconciliacao', '14-projeto', '15-entrega', 'busca', 'dados', 'assistente', 'gedcom']) {
    const nome = 'referencias/' + guia + '.md';
    incluir(nome, require('../skill.cjs').guiaInstalado(nome));
  }
  for (const lic of ['Arimo', 'fflate', 'svg', 'pdfkit', 'pdfjs','componentes']) {
    incluir('licencas/' + lic + '.LICENSE', ler('v4/vendor/' + lic + '.LICENSE'));
  }
  incluir('DESIGN.md', Buffer.from(ler('DESIGN.md').toString().replaceAll('](v4/skill/', '](')));
  incluir('scripts/entregar.cjs', ler('v4/entregar.cjs'));
  incluir('scripts/fflate.cjs', ler('v4/vendor/fflate.js'));
  incluir('scripts/adaptador.cjs', Buffer.from(require('../skill.cjs').adaptador()));
  incluir('Ancestrama.html', ler(aplicativo));
  origemPacote = lista;
  return origemPacote;
}
function conferirPacote(zip) {
  const lista = originais(), vistos = new Set();
  const arquivos = fflate.unzipSync(zip, { filter({ name }) {
    if (!lista.has(name) || vistos.has(name)) throw Error('Entrada não permitida ' + name);
    vistos.add(name);
    return true;
  } });
  if (!vistos.has(skill)) throw Error('Ausente ' + skill);
  assert.equal(versao(arquivos[skill]), versao(lista.get(skill)), 'Versão divergente');
  for (const [nome, esperado] of lista) {
    if (!vistos.has(nome) || !esperado.equals(arquivos[nome])) throw Error('Arquivo ausente ou divergente ' + nome);
  }
  return vistos.size;
}
test('pacote.test_distribuicao', comPacote, () => {
  const zip = ler(pacote);
  assert.equal(conferirPacote(zip), 32);
  // A recomposição exige também os mesmos cabeçalhos, CRC, ordem e metadados.
  assert.ok(zip.equals(require('../skill.cjs').empacotar()), 'O ZIP não corresponde ao empacotamento local');
});
test('pacote.test_mesma_versao_com_conteudo_diferente', comPacote, () => {
  const x = Object.fromEntries(originais());
  x[entrada] = Buffer.from(x[entrada]);
  x[entrada][0] ^= 1;
  const outro = fflate.zipSync(x, { level: 0 });
  assert.throws(() => conferirPacote(outro), /divergente ancestrama\/Ancestrama.html/);
});
test('pacote.test_pai_inexistente', () => {
  const d = base();
  d.pessoas[0].pai = 'inexistente';
  erro(d, /inexistente/);
  assert.throws(() => editar(d), /inexistente/);
});
test('pacote.test_caminhos', comPacote, () => {
  for (const nome of ['ancestrama/anotacoes-privadas.txt', '../fora.txt', '/fora.txt',
    'ancestrama/../fora.txt', 'C:/fora.txt', '..\\fora.txt']) {
    const zip = fflate.zipSync({ [nome]: bytes('fictício') });
    assert.throws(() => conferirPacote(zip), e => e.message === 'Entrada não permitida ' + nome);
  }
});
test('pacote.test_sem_skill', comPacote, () => {
  assert.throws(() => conferirPacote(fflate.zipSync({})), /Ausente ancestrama\/SKILL.md/);
});
test('pacote.test_versoes', comPacote, () => {
  const z = fflate.zipSync({ [skill]: bytes('---\nmetadata:\n  version: "0.0.0"\n---\n') });
  assert.throws(() => conferirPacote(z), /Versão divergente/);
});
