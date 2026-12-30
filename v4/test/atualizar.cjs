// node --test v4/test/atualizar.cjs
// O planejador trabalha sobre os JSON já abertos. Os pares e comprovantes são testados em acervo.cjs.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
for (const nome of ['nucleo', 'verificar', 'acervo', 'atualizar']) require('../src/' + nome + '.js');

const ficha = (d, id) => d.pessoas.find(p => p.id === id);
const copia = structuredClone;
const imagem = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==';
const sigilo = /SOMENTE_PRIVADA|Lia Sigilosa|Lya Protegida|oculto-7|doc-interno/;

function exemplo() {
  const matriz = {
    titulo: 'Viagens fictícias', raiz: 'inicio', capa: { titulo: 'O vale' },
    pessoas: [
      { id: 'inicio', nome: 'Bento das Pedras', vivo: false, pai: 'p1',
        ligacao_pai: { nivel: 'provavel', docs: ['indice'] } },
      { id: 'p1', nome: 'Caio das Pedras', vivo: false, nasc: { ano: 1832, lugar: 'vale' } },
      { id: 'p01', nome: 'Caio das Pedras', vivo: false, nasc: { ano: 1837, lugar: 'vale' } },
      { id: 'oculto-7', nome: 'Lia Sigilosa', vivo: true, outros_nomes: ['Lya Protegida'],
        foto: { src: imagem, legenda: 'SOMENTE_PRIVADA fotografia' },
        nasc: { docs: ['doc-interno'] } },
    ],
    lugares: [{ id: 'vale', nome: 'Vale da Amostra' }],
    documentos: [
      { id: 'indice', titulo: 'Índice', pessoas: ['inicio', 'p1'] },
      { id: 'termo', titulo: 'Termo integral', pessoas: ['inicio', 'p01'], onde: 'Livro 2',
        link: 'https://exemplo.invalid/termo', revisado_circulacao: true },
      { id: 'doc-interno', titulo: 'SOMENTE_PRIVADA fonte', privado: true, pessoas: ['oculto-7'],
        link: 'https://exemplo.invalid/SOMENTE_PRIVADA' },
    ],
    livro: [
      { titulo: 'O termo', ramo: 'Vale', texto: ['O índice traz uma data.', 'Confira a folha.'],
        pessoas: ['inicio'], fontes: ['indice', 'termo'] },
      { titulo: 'Outra leitura', ramo: 'Vale', texto: ['SOMENTE_PRIVADA apontamento.'], fontes: ['termo'] },
    ],
  };
  const privada = copia(matriz);
  privada.capa.privada = true;
  privada.assinatura = 'SOMENTE_PRIVADA autoria';
  const familiar = Nucleo.preparar(matriz).dados;
  delete familiar.edicao;
  familiar.capa.privada = false;
  familiar.assinatura = 'SOMENTE_FAMILIAR autoria';
  familiar.livro[1].titulo = 'Síntese da família';
  familiar.livro[1].texto = ['SOMENTE_FAMILIAR síntese.'];
  // O recorte aprovado omitiu a ficha reservada e ordenou as demais de outra forma.
  familiar.pessoas = familiar.pessoas.filter(p => p.nome !== 'Pessoa reservada').reverse();
  const acervo = { matriz, edicoes: { familiar: { d: familiar }, privada: { d: privada } } };
  return { acervo, nova: copia(matriz), familiar, privada };
}

function planejar({ acervo, nova }) {
  const antes = copia({ acervo, nova });
  try {
    return Atualizar.planejar(acervo, nova).edicoes;
  } finally {
    assert.deepEqual({ acervo, nova }, antes, 'Não modifique a matriz nem os recortes aprovados.');
  }
}

function recusar(caso) {
  assert.throws(() => planejar(caso), erro => {
    assert.equal(erro.name, 'Error', 'A recusa deve ser deliberada.');
    assert.ok(erro.message.trim());
    assert.doesNotMatch(erro.message, sigilo);
    return true;
  });
}

function conferirPar({ familiar, privada }) {
  for (const d of [familiar, privada]) assert.deepEqual(Nucleo.conferir(d).erros, []);
  const familia = JSON.stringify(familiar), integral = JSON.stringify(privada);
  assert.doesNotMatch(familia, sigilo);
  assert.ok(!familia.includes(imagem));
  assert.match(familia, /SOMENTE_FAMILIAR/);
  assert.doesNotMatch(integral, /SOMENTE_FAMILIAR/);
  assert.equal(ficha(privada, 'oculto-7').foto.src, imagem);
  assert.equal(privada.documentos.find(d => d.id === 'doc-interno').link, 'https://exemplo.invalid/SOMENTE_PRIVADA');
}

test('matriz intacta conserva cada JSON aprovado, inclusive títulos, assinaturas, mídia e recortes', () => {
  const caso = exemplo();
  const par = planejar(caso);
  conferirPar(par);
  assert.deepEqual(par.familiar, caso.familiar);
  assert.deepEqual(par.privada, caso.privada);
  par.familiar.livro[0].texto[0] = 'Edição avulsa';
  assert.equal(caso.familiar.livro[0].texto[0], 'O índice traz uma data.');
  assert.equal(par.privada.livro[0].texto[0], 'O índice traz uma data.');
});

test('atualiza nome e vínculo por ID entre homônimos e preserva os demais campos de cada recorte', () => {
  const caso = exemplo();
  const alteracoes = { nome: 'Bento da Serra', pai: 'p01', ligacao_pai: { nivel: 'provado', docs: ['termo'] } };
  Object.assign(ficha(caso.nova, 'inicio'), copia(alteracoes));
  caso.nova.livro[0].texto[1] = 'Confira o termo completo.';
  const par = planejar(caso);
  conferirPar(par);
  for (const tipo of ['familiar', 'privada']) {
    const esperado = copia(caso[tipo]);
    Object.assign(ficha(esperado, 'inicio'), copia(alteracoes));
    esperado.livro[0].texto[1] = 'Confira o termo completo.';
    assert.deepEqual(par[tipo], esperado);
  }
});

test('reordenar as fichas da matriz mantém identidades, anos e pais por ID', () => {
  const caso = exemplo();
  caso.nova.pessoas.reverse();
  const par = planejar(caso);
  conferirPar(par);
  for (const tipo of ['familiar', 'privada']) {
    assert.equal(par[tipo].pessoas.length, caso[tipo].pessoas.length);
    for (const p of caso[tipo].pessoas) assert.deepEqual(ficha(par[tipo], p.id), p);
  }
});

test('o mesmo termo pode documentar a correção do ascendente sem mudar a citação', () => {
  const caso = exemplo();
  const prova = { nivel: 'provado', docs: ['termo'] };
  for (const d of [caso.acervo.matriz, caso.nova, caso.familiar, caso.privada]) {
    d.documentos.find(x => x.id === 'termo').pessoas.push('p1');
    ficha(d, 'inicio').ligacao_pai = copia(prova);
  }
  ficha(caso.nova, 'inicio').pai = 'p01';
  const par = planejar(caso);
  conferirPar(par);
  for (const d of [par.familiar, par.privada]) {
    assert.equal(ficha(d, 'inicio').pai, 'p01');
    assert.deepEqual(ficha(d, 'inicio').ligacao_pai, prova);
  }
});

test('reconhece cada público por edicao e inclui uma nova ficha histórica documentada', () => {
  const caso = exemplo();
  for (const [d, rotulo] of [[caso.familiar, 'Familiar'], [caso.privada, 'Privada']]) {
    delete d.capa.privada;
    d.edicao = rotulo;
  }
  const nova = { id: 'avo', nome: 'Rita da Serra', vivo: false,
    nasc: { ano: 1804, nivel: 'provado', lugar: 'vale', docs: ['termo'] } };
  caso.nova.pessoas.push(nova);
  const par = planejar(caso);
  conferirPar(par);
  assert.deepEqual(ficha(par.privada, 'avo'), nova);
  assert.equal(ficha(par.familiar, 'avo').nome, nova.nome);
  assert.deepEqual(ficha(par.familiar, 'avo').nasc, nova.nasc);
});

test('reserva uma nova ficha viva e conserva suas grafias na privada', () => {
  const caso = exemplo();
  const nova = { id: 'sigilo-9', nome: 'Nina Oculta', vivo: true, outros_nomes: ['Nyna Confidencial'] };
  caso.nova.pessoas.push(nova);
  const par = planejar(caso);
  conferirPar(par);
  assert.deepEqual(ficha(par.privada, nova.id), nova);
  assert.doesNotMatch(JSON.stringify(par.familiar), /Nina Oculta|Nyna Confidencial|sigilo-9/);
});

test('recompõe a correção reservada no formato antigo e com o histórico gerado pela oficina', () => {
  for (const comHistorico of [false, true]) {
    const caso = exemplo();
    const { acervo, nova } = caso;
    ficha(nova, 'oculto-7').nome = 'Lia Corrigida';
    ficha(nova, 'oculto-7').outros_nomes = ['Lya Corrigida'];
    if (comHistorico) {
      acervo.matriz.grafias_reservadas_anteriores = ['Lia Anterior'];
      caso.nova = Nucleo.preservarNomesReservados(acervo.matriz, nova);
      assert.deepEqual(caso.nova.grafias_reservadas_anteriores, ['Lia Anterior', 'Lia Sigilosa', 'Lya Protegida']);
    }
    const par = planejar(caso);
    conferirPar(par);
    assert.deepEqual(ficha(par.privada, 'oculto-7'), ficha(nova, 'oculto-7'));
    assert.deepEqual(par.familiar, caso.familiar);
    assert.doesNotMatch(JSON.stringify(par), /grafias_reservadas_anteriores|Lia Anterior/);
  }
});

test('recusa retirar, substituir, inventar, duplicar ou omitir a nova grafia do histórico', () => {
  for (const historico of [undefined, [], ['Outra Pessoa', 'Lia Sigilosa'], ['Lia Anterior', 'Lia Sigilosa', 'Outra Pessoa'],
    ['Lia Anterior', 'Lia Sigilosa', 'Lia Sigilosa'], ['Lia Anterior']]) {
    const caso = exemplo();
    caso.acervo.matriz.grafias_reservadas_anteriores = ['Lia Anterior'];
    ficha(caso.nova, 'oculto-7').nome = 'Lia Corrigida';
    if (historico !== undefined) caso.nova.grafias_reservadas_anteriores = historico;
    assert.throws(() => planejar(caso), /histórico de grafias reservadas/);
  }
});

test('recusa expor os nomes reservados anteriores com o histórico autêntico da correção', () => {
  for (const expor of [
    ({ nova }) => { nova.livro[0].texto[0] = 'O termo fala de Lia Anterior.'; },
    ({ familiar }) => { familiar.documentos[1].link = 'https://exemplo.invalid/Lya%20Protegida'; },
    ({ acervo }) => { acervo.perfil = { quadros: [{ texto: ['O termo cita Lia Anterior.'] }] }; },
  ]) {
    const caso = exemplo();
    const { acervo, nova } = caso;
    acervo.matriz.grafias_reservadas_anteriores = ['Lia Anterior'];
    ficha(nova, 'oculto-7').outros_nomes = ['Lya Corrigida'];
    caso.nova = Nucleo.preservarNomesReservados(acervo.matriz, nova);
    expor(caso);
    assert.throws(() => planejar(caso), /Nome reservado em texto livre/);
  }
});

for (const [nome, mudar] of [
  ['raiz diferente', ({ nova }) => { nova.raiz = 'p1'; }],
  ['ID removido mesmo sem referências pendentes', ({ acervo, privada }) => {
    const p = { id: 'outra', nome: 'Outra Fictícia', vivo: false };
    acervo.matriz.pessoas.push(p);
    privada.pessoas.push(copia(p));
  }],
  ['ID duplicado na nova matriz', ({ nova }) => nova.pessoas.push(copia(nova.pessoas[1]))],
  ['ID duplicado na familiar', ({ familiar }) => familiar.pessoas.push(copia(familiar.pessoas[0]))],
  ['ID duplicado na privada', ({ privada }) => privada.pessoas.push(copia(privada.pessoas[0]))],
  ['ID sintético sem correspondência na matriz do perfil', ({ familiar }) => {
    familiar.pessoas.push({ id: 'reservado-1', nome: 'Pessoa reservada' });
  }],
  ['edições trocadas', ({ acervo }) => {
    const e = acervo.edicoes;
    [e.familiar, e.privada] = [e.privada, e.familiar];
  }],
  ['públicos contraditórios na mesma edição', ({ familiar }) => { familiar.edicao = 'Privada'; }],
  ['ciclo na ascendência', ({ nova }) => { ficha(nova, 'p1').pai = 'inicio'; }],
  ['vínculo provado sem documento', ({ nova }) => {
    ficha(nova, 'inicio').ligacao_pai = { nivel: 'provado', docs: [] };
  }],
  ['vínculo com referência ausente', ({ nova }) => {
    ficha(nova, 'inicio').ligacao_pai = { nivel: 'provado', docs: ['ausente'] };
  }],
  ['troca de pai com objeto vazio em lugar da evidência', ({ nova }) => {
    Object.assign(ficha(nova, 'inicio'), { pai: 'p01', ligacao_pai: {} });
  }],
  ['nova evidência disponível só na privada', ({ nova }) => {
    ficha(nova, 'inicio').ligacao_pai = { nivel: 'provado', docs: ['doc-interno'] };
  }],
  ['prova que o recorte atribuiria ao homônimo errado', ({ nova, familiar }) => {
    ficha(familiar, 'inicio').pai = 'p01';
    ficha(nova, 'inicio').ligacao_pai.nivel = 'provado';
  }],
  ['referência inválida sem repetir nomes ou IDs reservados no erro', ({ nova }) => {
    ficha(nova, 'oculto-7').pai = 'Lia Sigilosa';
  }],
  ['alteração da leitura de um documento', ({ nova }) => { nova.documentos[0].lido = 'Outra leitura'; }],
  ['substituição de link revisado', ({ nova }) => { nova.documentos[1].link = 'https://exemplo.invalid/outro'; }],
  ['inclusão de documento', ({ nova }) => nova.documentos.push({ id: 'novo', titulo: 'Papel avulso' })],
  ['alteração de lugar', ({ nova }) => { nova.lugares[0].nome = 'Outro vale'; }],
  ['troca de fonte do capítulo', ({ nova }) => { nova.livro[0].fontes = ['termo']; }],
  ['alteração de título', ({ nova }) => { nova.livro[0].titulo = 'Outro título'; }],
  ['foto nova sem revisão', ({ nova }) => { ficha(nova, 'p1').foto = { src: imagem }; }],
  ['nome numérico', ({ nova }) => { ficha(nova, 'inicio').nome = 31; }],
  ['alteração do texto que a família já recebeu em recorte próprio', ({ nova }) => {
    nova.livro[1].texto[0] = 'Outra redação da matriz.';
  }],
  ['edição concorrente de um nome no recorte', ({ nova, familiar }) => {
    ficha(familiar, 'inicio').nome = 'Bento da Edição';
    ficha(nova, 'inicio').nome = 'Bento da Serra';
  }],
  ['nome antigo ainda citado em prosa', ({ acervo, nova, privada, familiar }) => {
    for (const d of [acervo.matriz, nova, privada, familiar]) d.livro[0].texto[0] = 'Bento das Pedras leu a folha.';
    ficha(nova, 'inicio').nome = 'Bento da Serra';
  }],
  ['nome antigo em caixa alta apenas na prosa do recorte familiar', ({ nova, familiar }) => {
    familiar.livro[1].texto[0] = 'O índice cita BENTO DAS PEDRAS.';
    ficha(nova, 'inicio').nome = 'Bento da Serra';
  }],
  ['nome anterior no resumo da própria ficha', ({ acervo, nova, privada, familiar }) => {
    for (const d of [acervo.matriz, nova, privada, familiar]) ficha(d, 'inicio').resumo = 'Bento das Pedras viveu no vale.';
    ficha(nova, 'inicio').nome = 'Bento da Serra';
  }],
  ['nome anterior em fato de outra pessoa', ({ acervo, nova, privada, familiar }) => {
    for (const d of [acervo.matriz, nova, privada, familiar]) {
      ficha(d, 'p1').fatos = [{ texto: 'Viajava com Bento das Pedras.' }];
    }
    ficha(nova, 'inicio').nome = 'Bento da Serra';
  }],
  ['nome anterior citado apenas em quadro do perfil', ({ acervo, nova }) => {
    acervo.perfil = { quadros: [{ texto: ['Bento das Pedras consta na folha.'] }] };
    ficha(nova, 'inicio').nome = 'Bento da Serra';
  }],
  ['novo nascimento em ficha anonimizada no recorte familiar', ({ nova, familiar }) => {
    ficha(familiar, 'inicio').nome = 'Pessoa reservada';
    ficha(nova, 'inicio').nasc = { ano: 1862, texto: 'SOMENTE_PRIVADA local de nascimento' };
  }],
  ['pessoa visível passa a ser reservada', ({ nova }) => { ficha(nova, 'inicio').vivo = true; }],
  ['pessoa antes reservada passa a ser visível', ({ nova }) => { ficha(nova, 'oculto-7').vivo = false; }],
  ['grafia anterior da matriz privada em novo parágrafo', ({ acervo, nova }) => {
    acervo.matriz.grafias_reservadas_anteriores = ['Lia Anterior'];
    nova.grafias_reservadas_anteriores = ['Lia Anterior'];
    nova.livro[0].texto[0] = 'Conforme Lia Anterior.';
  }],
  ['nome vivo em texto livre', ({ nova }) => { nova.livro[0].texto[0] = 'Segundo Lia Sigilosa.'; }],
  ['nome anterior da reservada após corrigir sua ficha', ({ nova }) => {
    ficha(nova, 'oculto-7').nome = 'Lia Corrigida';
    nova.livro[0].texto[0] = 'Segundo Lia Sigilosa.';
  }],
  ['variante reservada dentro de URL codificada', ({ nova }) => {
    nova.livro[0].texto[0] = 'Consulte https://exemplo.invalid/Lya%2520Protegida.';
  }],
  ['novo nome reservado já exposto em link do recorte familiar', ({ nova, familiar }) => {
    familiar.documentos[1].link = 'https://exemplo.invalid/Nina%20Oculta';
    nova.pessoas.push({ id: 'sigilo-9', nome: 'Nina Oculta', vivo: true });
  }],
  ['novo nome reservado já exposto em quadro do perfil', ({ acervo, nova }) => {
    acervo.perfil = { quadros: [{ texto: ['Nina Oculta trouxe a cópia.'] }] };
    nova.pessoas.push({ id: 'sigilo-9', nome: 'Nina Oculta', vivo: true });
  }],
]) {
  test('recusa ' + nome, () => {
    const caso = exemplo();
    mudar(caso);
    recusar(caso);
  });
}
