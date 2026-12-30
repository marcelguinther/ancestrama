'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const raiz = resolve(__dirname, '../..');
const fonte = readFileSync(resolve(raiz, 'v4/src/nucleo.js'), 'utf8');
const exemplo = () => JSON.parse(readFileSync(resolve(raiz, 'exemplo/familia.json'), 'utf8'));
require('../src/nucleo.js');
const { conferir, preparar } = globalThis.Nucleo;

function pessoa(base, id) {
  return base.pessoas.find(item => item.id === id);
}

function documento(base, id) {
  return base.documentos.find(item => item.id === id);
}

function comRecortes() {
  const base = exemplo();
  const raiz = pessoa(base, 'iara');
  const joao = pessoa(base, 'joao');
  const raul = pessoa(base, 'raul');
  const fontePublica = documento(base, 'livro-1907');
  base.anotacao = 'MARCADOR nota privada';
  delete base.assinatura_publica;
  base.assinatura = 'MARCADOR autoria privada';
  base.capa = { imagem: 'MARCADOR capa.jpg', legenda: 'MARCADOR legenda', titulo: 'Capa' };
  base.livro[0].imagem = { src: 'MARCADOR capitulo.jpg', revisado_circulacao: false };
  base.livro[0].comparar = { src: 'comparacao.jpg', extra: 'MARCADOR metadado' };
  base.livro[0].legenda = 'MARCADOR legenda da imagem';
  base.livro[1].privado = true;
  base.livro[1].texto = ['MARCADOR capítulo privado'];
  delete base.livro[0].ramo;
  base.livro[0].pessoas.unshift('iara');
  base.livro[0].fontes.push('bat');

  raiz.nasc = { lugar: 'oculto', docs: ['sujeito-indireto'], texto: 'MARCADOR nascimento' };
  joao.fatos.push({ privada: true, lugar: 'oculto', docs: ['fato-oculto'] });
  delete joao.nome_paralelo;
  joao.grafias = [
    { nome: 'Busca', tipo: 'busca', doc: 'livro-1907' },
    { nome: 'Joannes', tipo: 'ASSINATURA', doc: 'livro-1907', extra: 'MARCADOR grafia' },
  ];
  joao.foto = { src: 'retrato.jpg', legenda: 'Retrato', revisado_circulacao: true, extra: 'MARCADOR foto' };
  joao.conjuges = ['iara'];
  joao.morte = { nivel: 'certo', docs: ['bat'], texto: 'Registro retirado' };
  raul.mae = 'iara';
  raiz.pai = 'joao';
  raul.ligacao_mae = { nivel: 'provado', docs: ['bat'] };
  raul.nasc.docs = ['bat'];
  raul.nasc.nivel = 'provado';

  base.lugares.push({ id: 'oculto', nome: 'MARCADOR lugar' });
  base.documentos.push(
    { id: 'sujeito-indireto', titulo: 'MARCADOR fonte citada' },
    { id: 'fato-oculto', titulo: 'MARCADOR fonte privada de fato' },
    { id: 'sujeito-direto', titulo: 'MARCADOR fonte com ficha', pessoas: ['iara'] },
    {
      id: 'sujeito-informante', titulo: 'MARCADOR fonte com declaração',
      informantes: [{ sobre: { pessoa: 'iara', campo: 'nasc' }, informante: 'raul' }],
    },
  );
  fontePublica.informantes = [{ sobre: { pessoa: 'joao', campo: 'nasc' }, informante: 'iara' }];
  fontePublica.link = 'https://acervo.invalid/MARCADOR';
  fontePublica.detalhe = 'MARCADOR campo desconhecido';
  base.grupos = [
    { pais: 'Brasil', lista: ['livro-1907', 'bat'], revisado_circulacao: true, extra: 'MARCADOR grupo' },
    { pais: 'MARCADOR grupo sem revisão', lista: ['livro-1907'] },
  ];
  return base;
}

function comInformantes() {
  const base = exemplo();
  const joao = pessoa(base, 'joao');
  joao.nasc.docs = ['livro-1907', 'bat', 'livro-1907'];
  for (const [i, doc] of base.documentos.entries()) {
    const sobre = { pessoa: 'joao', campo: 'nasc' };
    doc.informantes = [
      { sobre, informante_nome: i ? '  Afonso   Straße ' : 'afonso STRASSE' },
      { sobre, informante: 'desconhecido' },
    ];
  }
  return base;
}

function referenciaPython(casos) {
  const comando = spawnSync('python3', ['-B', '-c', `
import copy, json, sys
sys.path.insert(0, "ferramentas")
import montar
respostas = []
for original in json.load(sys.stdin):
    erros, avisos = montar.conferir(original)
    resposta = {"conferencia": {"erros": erros, "avisos": avisos}, "edicoes": []}
    if not erros:
        for privada in (False, True):
            base = copy.deepcopy(original)
            avisos_edicao = avisos + montar.proteger(base, not privada, privada)
            base["edicao"] = "Privada" if privada else "Familiar"
            resposta["edicoes"].append({"dados": montar.preparar(base), "avisos": avisos_edicao})
    respostas.append(resposta)
print(json.dumps(respostas, ensure_ascii=False))
`], { cwd: raiz, input: JSON.stringify(casos), encoding: 'utf8' });
  assert.ifError(comando.error);
  assert.equal(comando.status, 0, comando.stderr);
  return JSON.parse(comando.stdout);
}

test('executa como script clássico síncrono em um contexto sem Node', () => {
  const navegador = vm.createContext({});
  vm.runInContext(fonte, navegador);
  const resultado = navegador.Nucleo.preparar(exemplo());
  assert.equal(resultado.dados.edicao, 'Familiar');
  assert.equal(resultado.then, undefined);
  assert.equal(typeof navegador.require, 'undefined');
});

test('conferência e as duas edições coincidem com Python antes de resolver mídia', () => {
  const minimo = { raiz: 'a', pessoas: [{ id: 'a', nome: 'Pessoa de exemplo' }] };
  const idEspecial = {
    raiz: '__proto__',
    pessoas: [
      { id: '__proto__', nome: 'Nome protegido', pai: 'reservado-1', vivo: true },
      { id: 'reservado-1', nome: 'Nome histórico', vivo: false },
    ],
  };
  const invalidos = exemplo();
  pessoa(invalidos, 'eva').ligacao_mae = { nivel: 'certo', docs: [42], porque: '   ' };
  pessoa(invalidos, 'joao').fatos[0].nivel = 'talvez';
  const bases = [exemplo(), comRecortes(), comInformantes(), minimo, idEspecial, invalidos];
  const referencias = referenciaPython(bases);
  for (const [i, base] of bases.entries()) {
    const original = JSON.stringify(base);
    const { conferencia, edicoes } = referencias[i];
    assert.deepEqual(conferir(base), conferencia, `conferência ${i}`);
    if (edicoes.length) {
      assert.deepEqual(preparar(base), edicoes[0], `familiar ${i}`);
      assert.deepEqual(preparar(base, true), edicoes[1], `privada ${i}`);
    }
    assert.equal(JSON.stringify(base), original, `entrada ${i}`);
  }
});

test('aplica sigilo indireto, mídia revisada e perda de fontes sem alterar a matriz', () => {
  const base = comRecortes();
  const { dados } = preparar(base);
  assert.doesNotMatch(JSON.stringify(dados), /MARCADOR|Iara do Vale|\biara\b/);
  assert.equal(dados.raiz, 'reservado-1');
  assert.deepEqual(pessoa(dados, 'reservado-1'), {
    id: 'reservado-1', nome: 'Pessoa reservada', pai: 'joao', mae: 'eva',
  });
  assert.equal(pessoa(dados, 'raul').mae, 'reservado-1');
  assert.deepEqual(pessoa(dados, 'joao').conjuges, ['reservado-1']);
  assert.deepEqual(pessoa(dados, 'raul').ligacao_mae, { nivel: 'pista', docs: [] });
  assert.deepEqual(pessoa(dados, 'raul').nasc, { ano: 1910, lugar: 'sul', docs: [], nivel: 'pista' });
  assert.equal(pessoa(dados, 'joao').morte.nivel, 'pista');
  assert.deepEqual(pessoa(dados, 'joao').foto, { src: 'retrato.jpg', legenda: 'Retrato' });
  assert.deepEqual(dados.documentos.map(doc => doc.id), ['livro-1907']);
  assert.deepEqual(dados.lugares.map(local => local.id), ['sul', 'norte']);
  assert.deepEqual(dados.livro[0].fontes, ['livro-1907']);
  assert.equal(dados.livro[0].ramo, 'João do Vale');
  assert.equal(pessoa(dados, 'joao').nome_paralelo.rotulo, 'Assinatura');
  assert.equal(dados.livro[0].comparar.src, 'comparacao.jpg');
  assert.equal(documento(dados, 'livro-1907').informantes, undefined);

  const privada = preparar(base, true).dados;
  assert.equal(privada.raiz, 'iara');
  assert.match(JSON.stringify(privada), /MARCADOR/);
  assert.equal(documento(privada, 'livro-1907').informantes[0].informante, 'iara');
  assert.deepEqual(preparar(base).dados, dados);
});

test('recusa vínculos certos sem evidência, eventos provados sem fonte e informantes incompletos', () => {
  const base = exemplo();
  pessoa(base, 'eva').ligacao_mae = { nivel: 'certo', porque: ' \t' };
  pessoa(base, 'raul').nasc.nivel = 'provado';
  base.documentos[0].informantes = [{ sobre: { pessoa: 'joao', campo: 'nasc' } }];
  const { erros } = conferir(base);
  assert.equal(erros.length, 3);
  assert.match(erros.join('\n'), /raul nasc marcado como provado exige uma fonte/);
  assert.match(erros.join('\n'), /eva vínculo mae marcado como certo sem evidência/);
  assert.match(erros.join('\n'), /livro-1907.*exatamente um dos campos informante/);
  for (const privado of [false, true]) assert.throws(() => preparar(base, privado), Error);
});

test('avisa sobre informantes com origem comum sem revelar nome ou alterar convicção', () => {
  const base = comInformantes();
  const { erros, avisos } = conferir(base);
  assert.deepEqual(erros, []);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /joao nasc · livro-1907, bat · possível mesmo informante/);
  assert.doesNotMatch(avisos[0], /afonso|straße/i);
  for (const doc of base.documentos) doc.informantes[0] = {
    sobre: { pessoa: 'joao', campo: 'nasc' }, informante: 'raul',
  };
  assert.match(conferir(base).avisos[0], /· mesmo informante/);
});

test('recusa nome reservado e grafias em texto livre com pontuação, caixa e acentos variantes', () => {
  const base = exemplo();
  const iara = pessoa(base, 'iara');
  iara.outros_nomes = ['Açucena da Silva'];
  iara.grafias = [{ nome: 'Violetta Straße', tipo: 'registro', doc: 'bat' }];
  for (const nome of ['IARA—DO VALÉ', 'acucena/DA SILVA', 'VIOLETTA STRASSE']) {
    base.livro[0].texto.push(nome);
    assert.throws(() => preparar(base), /Nome reservado em texto livre/);
    assert.equal(preparar(base, true).dados.livro[0].texto.at(-1), nome);
    base.livro[0].texto.pop();
  }
});

test('protege nomes reservados com hifenização e omissão de partícula', async t => {
  for (const [caso, nome, reservado] of [
    ['quebra de linha com hífen', 'Iara do Va-\nle', true],
    ['partícula omitida', 'Iara Vale', true],
    ['sobrenome distinto', 'Iara Valeiro', false],
  ]) await t.test(caso, () => {
    const transcricao = 'Consta no termo fictício: ' + nome + '.';
    const base = {
      raiz: 'r',
      pessoas: [{ id: 'r', nome: 'Iara do Vale', vivo: true }],
      documentos: [{ id: 'termo', titulo: 'Registro fictício', transcricao }],
    };
    const antes = structuredClone(base);
    assert.equal(documento(preparar(base, true).dados, 'termo').transcricao, transcricao);
    if (reservado) {
      assert.throws(() => preparar(base), erro => {
        assert.match(erro.message, /Nome reservado em texto livre/);
        assert.doesNotMatch(erro.message, /Iara|Vale/iu);
        return true;
      });
    } else {
      assert.equal(documento(preparar(base).dados, 'termo').transcricao, transcricao);
    }
    assert.deepEqual(base, antes);
  });
});

test('omite partículas internas de forma independente e localiza o capítulo', () => {
  for (const texto of ['Iara Serra do Vale', 'Iara da Serra Vale', 'Iara Ser-\r\nra Vale']) {
    const base = exemplo();
    pessoa(base, 'iara').nome = 'Iara da Serra do Vale';
    base.livro[0].texto.push(texto);
    assert.throws(() => preparar(base), /Nome reservado.*livro · item 1 · texto/);
    assert.equal(preparar(base, true).dados.livro[0].texto.at(-1), texto);
  }
});

test('preserva fichas homônimas por ID na investigação da edição privada', () => {
  require('../src/investigacao.js');
  const base = {
    raiz: 'r',
    pessoas: [
      { id: 'r', nome: 'Iara do Vale', vivo: true },
      { id: 's', nome: 'Iara do Vale', vivo: true },
    ],
  };
  const antes = structuredClone(base);
  const { dados } = preparar(base, true);
  const { achados } = Investigacao.analisar(dados);
  const homonimos = achados.filter(achado => achado.tipo === 'homonimos');
  assert.deepEqual(homonimos.map(achado => achado.pessoas), [['r', 's']]);
  assert.deepEqual(dados.pessoas, antes.pessoas);
  assert.deepEqual(base, antes);
});

test('protege nomes reservados com espaços invisíveis e variantes em texto e links', async t => {
  const reservada = {
    id: 'r', nome: 'Márcia do Morro', vivo: true,
    formas: ['Amada do Morro'], variantes_busca: ['Marcy do Morro'],
  };
  for (const [caso, nome] of [
    ['dentro de uma palavra', 'Márc\u200bia do Morro'],
    ['entre palavras', 'Márcia\u200bdo Morro'],
    ['em posições mistas', 'Már\u200bcia\u200bdo Morro'],
    ['forma do índice', 'Amada do Morro'],
    ['variante de busca', 'Marcy do Morro'],
  ]) {
    for (const link of [false, true]) await t.test(caso + (link ? ' no endereço' : ' no texto'), () => {
      const doc = { id: 'd', titulo: 'Registro de ensaio', revisado_circulacao: true };
      if (link) doc.link = 'https://acervo.invalid/?q=' + encodeURIComponent(nome);
      else doc.transcricao = 'Quem declarou foi ' + nome + '.';
      const base = { raiz: 'r', pessoas: [reservada], documentos: [doc] };
      const antes = structuredClone(base);
      assert.throws(() => preparar(base), /nome reservado/i);
      const privada = preparar(base, true).dados;
      assert.deepEqual(privada.pessoas, antes.pessoas);
      assert.deepEqual(privada.documentos, antes.documentos);
      assert.deepEqual(base, antes);
    });
  }
});

test('mídia familiar não leva caminhos nem metadados quando src vem em uma lista', async t => {
  require('../src/metadados.js');
  require('../src/livro.js');
  const { crc32 } = require('node:zlib');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==', 'base64');
  const bloco = Buffer.from('tEXtAuthor\0AUTORIA_RESERVADA');
  const tamanho = Buffer.alloc(4), crc = Buffer.alloc(4);
  tamanho.writeUInt32BE(bloco.length - 4);
  crc.writeUInt32BE(crc32(bloco));
  const uri = b => 'data:image/png;base64,' + b.toString('base64');
  const original = uri(Buffer.concat([png.subarray(0, -12), tamanho, bloco, crc, png.subarray(-12)]));
  const baseComFoto = src => ({
    raiz: 'p', pessoas: [{ id: 'p', nome: 'Sol da Serra', vivo: false, foto: { src, revisado_circulacao: true } }],
  });
  const base = baseComFoto(original);
  for (const privada of [false, true]) {
    const { dados } = preparar(base, privada);
    Livro.midia(dados, {});
    assert.equal(dados.pessoas[0].foto.src, privada ? original : uri(png));
  }
  for (const [caso, src] of [['caminho local', '/tmp/FICHA_RESERVADA.png'], ['PNG com autoria', original]]) {
    await t.test(caso, () => {
      const matriz = baseComFoto([src]);
      const antes = structuredClone(matriz);
      let dados;
      try {
        dados = preparar(matriz).dados;
        Livro.midia(dados, {});
      } catch (erro) {
        assert.match(erro.message, /imagem|mídia|src|foto/i);
        assert.ok(!erro.message.includes(src));
        dados = null;
      }
      if (dados) assert.ok(!JSON.stringify(dados).includes(src), 'A mídia sem tratamento entrou na circulação.');
      assert.deepEqual(preparar(matriz, true).dados.pessoas, antes.pessoas);
      assert.deepEqual(matriz, antes);
    });
  }
});

test('reserva hipóteses de idade ou morte e protege IDs alternativos já existentes', () => {
  const base = {
    raiz: 's',
    pessoas: [
      { id: 's', nome: 'Nome protegido', nasc: { ano: 1800, nivel: 'provavel' }, morte: { nivel: 'familia' } },
      { id: 'reservado-1', nome: 'Pessoa histórica', vivo: false, conjuges: ['s'] },
      { id: 'legado', nome: 'Histórico antigo', nasc: { ano: 1800 } },
    ],
  };
  const { dados } = preparar(base);
  assert.equal(dados.raiz, 'reservado-1x');
  assert.deepEqual(pessoa(dados, 'reservado-1').conjuges, ['reservado-1x']);
  assert.equal(pessoa(dados, 'legado').nome, 'Histórico antigo');
});

test('mantém nome e fontes na edição privada quando a ficha não tem fundamento para circular', () => {
  const casos = [
    { morte: {} },
    { morte: { privado: true } },
    { morte: { docs: [] } },
    { morte: { texto: ' \t\u00a0' } },
    { morte: { ano: null } },
    { morte: { ano: true } },
    { morte: { ano: new Date().getFullYear() + 1 } },
    { morte: { lugar: '' } },
    { morte: { lido: true } },
    { evidencia_historica: ' \t' },
    { evidencia_historica: { texto: '' } },
    ...['provavel', 'pista', 'familia'].map(nivel => ({ morte: { ano: 1980, nivel } })),
    { reservado: true, vivo: false, morte: { ano: 1980 } },
    { privado: true, vivo: false },
    { privada: true, vivo: false },
    { vivo: true, evidencia_historica: 'Morte anotada no diário fictício' },
    { vivo: null, morte: { ano: 1980 } },
  ];
  for (const campos of casos) {
    const ficha = { id: 'neblina', nome: 'Aline Fictícia', ...campos };
    const fonte = { id: 'registro', titulo: 'Registro da família', pessoas: [ficha.id] };
    const base = { raiz: ficha.id, pessoas: [ficha], documentos: [fonte] };
    const caso = JSON.stringify(campos);
    const familiar = preparar(base).dados;
    const privada = preparar(base, true).dados;
    assert.equal(familiar.raiz, 'reservado-1', caso);
    assert.deepEqual(familiar.pessoas, [{ id: 'reservado-1', nome: 'Pessoa reservada' }], caso);
    assert.deepEqual(familiar.documentos, [], caso);
    assert.equal(privada.raiz, ficha.id, caso);
    assert.deepEqual(privada.pessoas, [ficha], caso);
    assert.deepEqual(privada.documentos, [fonte], caso);
  }
});

test('aceita fundamento de óbito ou histórico e preserva o sigilo do evento', () => {
  const casos = [
    { morte: { ano: 1980 } },
    { morte: { lugar: 'vale' } },
    { morte: { texto: 'Data anotada em registro contemporâneo', nivel: 'certo' } },
    { morte: { docs: ['registro'], nivel: 'provado' } },
    { morte: { ano: 1980, privado: true } },
    { evidencia_historica: 'Óbito confirmado no diário fictício' },
    { nasc: { ano: 1800 }, morte: { docs: [] } },
    { vivo: false, reservado: false, morte: { docs: [] } },
  ];
  for (const campos of casos) {
    const ficha = { id: 'neblina', nome: 'Aline Fictícia', ...campos };
    const base = {
      raiz: ficha.id, pessoas: [ficha], lugares: [{ id: 'vale', nome: 'Vale de Exemplo' }],
      documentos: [{ id: 'registro', titulo: 'Registro da família' }],
    };
    const caso = JSON.stringify(campos);
    const familiar = preparar(base).dados;
    assert.equal(familiar.raiz, ficha.id, caso);
    assert.equal(pessoa(familiar, ficha.id).nome, ficha.nome, caso);
    assert.deepEqual(pessoa(familiar, ficha.id).morte, campos.morte?.privado ? undefined : campos.morte, caso);
    assert.deepEqual(preparar(base, true).dados.pessoas, [ficha], caso);
  }
});

test('bloqueia estruturas desconhecidas em texto público e descarta mídia fora do modelo', () => {
  const base = exemplo();
  base.capa.revisado_circulacao = true;
  base.capa.imagem = [{ src: 'MARCADOR arquivo desconhecido', privada: true }];
  assert.equal(preparar(base).dados.capa.imagem, undefined);
  base.livro[0].texto.push({ observacao: 'MARCADOR objeto fora do modelo', privado: true });
  assert.throws(() => preparar(base), /Campo texto contém uma estrutura fora do modelo familiar/);
  assert.match(JSON.stringify(preparar(base, true).dados), /MARCADOR objeto fora do modelo/);
});

test('dados inválidos retornam diagnósticos e ciclos são recusados', () => {
  assert.deepEqual(conferir([]).erros, ['Esperava um objeto JSON.']);
  assert.throws(() => preparar({ raiz: 'a', pessoas: null }), /pessoas exige uma lista/);
  const base = exemplo();
  pessoa(base, 'joao').pai = 'iara';
  assert.match(conferir(base).erros.join('\n'), /Ciclo de parentesco em iara/);
  assert.throws(() => preparar(base), /Ciclo de parentesco/);
});

test('quebras invisíveis no nome da matriz têm interpretação independente', () => {
  const base = { raiz:'r', pessoas:[{id:'r', nome:'Ia\u200bra\u200bdo Vale', vivo:true}],
    documentos:[{id:'d', titulo:'Iara do Vale'}] };
  for (const texto of ['Iara do Vale','I\u200bara d\u200bo Vale','Iara\u200bdo Vale']) {
    base.documentos[0].titulo = texto;
    assert.throws(() => preparar(base), /nome reservado/i);
    assert.equal(preparar(base,true).dados.documentos[0].titulo, texto);
  }
  base.documentos[0].titulo = 'Iara do Valente';
  assert.doesNotThrow(() => preparar(base));
});

test('óbito apenas em texto sem nível não libera a ficha recente nem grafias antigas', () => {
  const ano = new Date().getFullYear();
  const ficha = {
    id: 'recente', nome: 'Lívia da Névoa', nasc: { ano: ano - 29 },
    morte: { texto: 'Talvez tenha falecido. Há uma homônima no índice.' },
    grafias: [{ nome: 'Olívia do Orvalho', tipo: 'documentado', doc: 'registro' }],
  };
  const base = {
    raiz: ficha.id, pessoas: [ficha],
    documentos: [{ id: 'registro', titulo: 'Folha particular' }],
  };
  const antes = structuredClone(base);
  const familiar = preparar(base).dados;
  assert.deepEqual(familiar.pessoas, [{ id: 'reservado-1', nome: 'Pessoa reservada' }]);
  assert.deepEqual(familiar.documentos, []);
  assert.deepEqual(pessoa(preparar(base, true).dados, ficha.id).morte, ficha.morte);
  assert.deepEqual(base, antes);

  const depois = structuredClone(base);
  depois.pessoas[0].grafias = [];
  const atualizada = Nucleo.preservarNomesReservados(base, depois);
  assert.deepEqual(atualizada.grafias_reservadas_anteriores, ['Olívia do Orvalho']);
  atualizada.titulo = 'Histórias de Olivia do Orvalho';
  assert.throws(() => preparar(atualizada), /nome reservado/i);
});

test('distingue texto sem nível de óbito confirmado e fundamento histórico independente', () => {
  const ano = new Date().getFullYear();
  const recente = { ano: ano - 30 };
  const incerto = { texto: 'Anotação sem confirmação.' };
  for (const [nasc, morte, protege] of [
    [recente, incerto, true],
    [recente, { texto: 'A folha registra o óbito.' }, true],
    [recente, { texto: 'A folha registra o óbito.', nivel: 'certo' }, false],
    [recente, { docs: ['d'], nivel: 'provado' }, false],
    [recente, { ano: ano - 1 }, false],
    [recente, { docs: ['d'] }, false],
    [{ ano: ano - 109 }, incerto, true],
    [{ ano: ano - 110 }, incerto, false],
    [{ ano: ano - 110, nivel: 'provavel' }, incerto, true],
  ]) {
    const ficha = { id: 'prova', nome: 'Lua da Serra', nasc, morte };
    const base = { raiz: ficha.id, pessoas: [ficha], documentos: [{ id: 'd', titulo: 'Termo fictício' }] };
    assert.equal(preparar(base).dados.raiz, protege ? 'reservado-1' : ficha.id, JSON.stringify(ficha));
    assert.deepEqual(preparar(base, true).dados.pessoas, [ficha]);
  }
});

test('trata o nome e a grafia de pessoa com óbito incerto como reservados em texto e link', () => {
  const pessoa = {
    id: 's', nome: 'Sol da Névoa', nasc: { ano: 2001 }, morte: { texto: 'Óbito não confirmado.' },
    grafias: [{ nome: 'Soledade da Serra', doc: 'a', tipo: 'registro' }],
  };
  for (const termo of ['Sol da Névoa', 'Soledade da Serra']) {
    for (const campo of ['transcricao', 'link']) {
      const valor = campo === 'link' ? 'https://example.invalid/?q=' + encodeURIComponent(termo) : termo;
      const fonte = { id: 'b', titulo: 'Folha de circulação', revisado_circulacao: true, [campo]: valor };
      const base = { raiz: pessoa.id, pessoas: [pessoa], documentos: [{ id: 'a', titulo: 'Índice' }, fonte] };
      assert.throws(() => preparar(base), /nome reservado/i, campo);
      assert.equal(documento(preparar(base, true).dados, 'b')[campo], valor);
    }
  }
});

test('localiza o campo de circulação sem reproduzir nome, ID ou o texto', () => {
  const dados={raiz:'pk',pessoas:[{id:'pk',nome:'Ada do Vale',vivo:false},
    {id:'id-sigiloso',nome:'Rosa Reservada',vivo:true}],
    livro:[{titulo:'Exemplo',texto:['Amostra de Rosa Reservada em texto.']}]};
  assert.throws(()=>Nucleo.preparar(dados,false), erro=>{
    assert.match(erro.message,/livro · item 1 · texto/);
    assert.doesNotMatch(erro.message,/Rosa|id-sigiloso|Amostra/);
    return true;
  });
});
