// Exercícios de compatibilidade em diretórios novos. --referencia executa também
// os mesmos comandos com os scripts Python 3.5, cada um em sua própria pasta.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
require('../src/verificar.js');
require('../src/nomes.js');
require('../src/nucleo.js');

const raiz = resolve(__dirname, '../..');
const cli = join(raiz, 'v4/cli.cjs');
const escopo = 'A conferência verifica se os documentos citados existem, não se o conteúdo deles comprova o parentesco.';
const exemplo = () => structuredClone(require('../../exemplo/familia.json'));
const pagina = ['diario', 'pagina', 'B', '8', 'Fictício'];
const busca = ['diario', 'busca', 'São João', 'Batismo', '1900–1910', '--leu', 'Tudo',
  '--quem', 'Ana', '--achou', 'Nada'];
const japonesa = () => ({
  raiz: 'p1', pessoas: [{ id: 'p1', nome: '森 花', nasc: { ano: 1821 },
    nome_paralelo: { nome: 'Hana Mori', tipo: 'possivel', docs: ['d1'] } }],
  documentos: [{ id: 'd1', titulo: 'Registro fictício', pessoas: ['p1'] }],
});
function preparar(t, python) {
  const tmp = fs.mkdtempSync(join(tmpdir(), 'ancestrama-cli-'));
  t.after(() => fs.rmSync(tmp, { force: true, recursive: true }));
  const cwd = join(tmp, 'Arquivo de 京都');
  fs.mkdirSync(cwd);
  const caminho = n => join(cwd, n);
  const gravar = (n, conteudo) => fs.writeFileSync(caminho(n),
    typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo));
  const ler = n => fs.readFileSync(caminho(n), 'utf8');
  const env = { ...process.env };
  delete env.ANCESTRAMA_DIARIO;
  delete env.GENEALOGIA_DIARIO;
  delete env.NODE_TEST_CONTEXT;
  const executar = (acao, ...args) => {
    const programa = python ? 'python3' : process.execPath;
    const inicio = python ? ['-B', '-X', 'utf8', join(raiz, 'ferramentas', acao + '.py')] : [cli, acao];
    const r = spawnSync(programa, [...inicio, ...args], { cwd, env, encoding: 'utf8', timeout: 30000 });
    assert.ifError(r.error);
    assert.equal(r.signal, null);
    assert.doesNotMatch(r.stderr, /MODULE_NOT_FOUND|ModuleNotFoundError|SyntaxError/);
    return r;
  };
  const ok = (...args) => {
    const r = executar(...args);
    assert.equal(r.status, 0, r.stderr);
    return r;
  };
  const falha = (...args) => {
    const r = executar(...args);
    assert.notEqual(r.status, 0, args.join(' '));
    return r;
  };
  return { tmp, cwd, caminho, gravar, ler, env, ok, falha };
}

function caso(nome, fn) {
  test(nome, t => fn(preparar(t, false)));
  if (process.argv.includes('--referencia')) test('Python ' + nome, t => fn(preparar(t, true)));
}
function link(alvo, caminho, tipo = 'file') {
  fs.symlinkSync(alvo, caminho, tipo);
  assert.ok(fs.lstatSync(caminho).isSymbolicLink());
}
function escopoUnico(saida) {
  assert.equal(saida.split(/\r?\n/).filter(l => l === escopo).length, 1, saida);
}

caso('portabilidade.test_diario_antes_e_depois_da_migracao', ({ caminho, env, ler, ok }) => {
  env.GENEALOGIA_DIARIO = caminho('legado');
  ok(...pagina);
  const inicial = ler('legado/paginas.jsonl');
  assert.equal(JSON.parse(inicial).texto, 'Fictício');
  env.ANCESTRAMA_DIARIO = caminho('atual');
  ok(...pagina.slice(0, -1), 'Segundo registro');
  assert.equal(JSON.parse(ler('atual/paginas.jsonl')).texto, 'Segundo registro');
  assert.equal(ler('legado/paginas.jsonl'), inicial);
  assert.equal(ok('diario', 'ja', 'Fictício').stdout.trim(), '');
  assert.equal(JSON.parse(ok('diario', 'ja', 'Segundo').stdout).texto, 'Segundo registro');
});
caso('portabilidade.test_diario_sem_destino', ({ cwd, gravar, falha }) => {
  gravar('base.json', japonesa());
  falha(...pagina);
  assert.deepEqual(fs.readdirSync(cwd), ['base.json']);
});
caso('portabilidade.test_projeto_e_diario_personalizado', ({ gravar, ler, ok }) => {
  gravar('base.json', japonesa());
  ok('projeto', 'iniciar', '.', '--base', 'base.json', '--diario', 'notas/consultas');
  ok(...pagina);
  assert.equal(JSON.parse(ler('notas/consultas/paginas.jsonl')).texto, 'Fictício');
  assert.match(ok('projeto', 'buscar', '.', '--termo', 'Hana Mori').stdout, /p1/);
  assert.match(ok('projeto', 'buscar', '.', '--termo', '森').stdout, /森 花/);
});
caso('portabilidade.test_html_versoes', ({ gravar, ler, ok, falha }) => {
  const d = japonesa();
  d.pessoas[0].vivo = true;
  gravar('base.json', d);
  for (const [privado, flag] of [[false, '--compartilhar'], [true, '--privado-integral']]) {
    const arquivo = (privado ? 'Privado' : 'Familiar') + '.html';
    const args = ['montar', 'base.json', arquivo, flag];
    ok(...args);
    const html = ler(arquivo);
    const dados = Nomes.ler(html);
    assert.equal(dados.edicao, privado ? 'Privada' : 'Familiar');
    assert.equal(JSON.stringify(dados).includes('森'), privado);
    assert.deepEqual(Verificar.par(Nucleo.preparar(d, privado).dados, html, null), []);
    falha(...args);
    assert.equal(ler(arquivo), html);
  }
});
caso('diario.test_recusa_consultar_e_anotar_em_link', ({ env, cwd, tmp, caminho, falha }) => {
  env.ANCESTRAMA_DIARIO = cwd;
  const externo = join(tmp, 'externo.jsonl'), antes = '{"texto":"Externo"}\n';
  fs.writeFileSync(externo, antes);
  for (const [nome, args] of [['paginas.jsonl', pagina], ['buscas.jsonl', busca]]) {
    link(externo, caminho(nome));
    for (const comando of [['diario', 'ja', 'Externo'], args]) {
      const r = falha(...comando);
      assert.match(r.stderr, /simbólico/i);
      assert.doesNotMatch(r.stdout, /Externo/);
      assert.equal(fs.readFileSync(externo, 'utf8'), antes);
    }
    fs.unlinkSync(caminho(nome));
  }
});
caso('diario.test_recusa_link_sem_destino', ({ env, cwd, tmp, caminho, falha }) => {
  env.ANCESTRAMA_DIARIO = cwd;
  const externo = join(tmp, 'nao-existe.jsonl');
  link(externo, caminho('paginas.jsonl'));
  assert.match(falha(...pagina).stderr, /simbólico/i);
  assert.ok(!fs.existsSync(externo));
});
caso('diario.test_recusa_consultar_e_registrar_decisoes_em_link', ({ tmp, caminho, gravar, falha }) => {
  const externo = join(tmp, 'externo.jsonl');
  gravar('fila.json', { objetivo: 'Conferir a assinatura', tarefas: [{ id: 'ato', ramo: 'Vale',
    canal: 'local', impacto: 5, pergunta: 'Qual grafia?', acao: 'Ler a folha', teste: 'Ver o rodapé' }] });
  fs.writeFileSync(externo, '');
  link(externo, caminho('decisoes.jsonl'));
  for (const args of [[], ['--id', 'ato', '--resultado', 'pista', '--nota', 'Privado', '--fonte', 'Livro B']]) {
    assert.match(falha('orquestrar', '.', ...args).stderr, /simbólico/i);
    assert.equal(fs.statSync(externo).size, 0);
  }
});
caso('projeto.test_reativar', ({ gravar, ler, ok, falha }) => {
  const d = { pessoas: [{ id: 'p01', nome: 'Exemplo', grafias: [{ tipo: 'Busca', nome: 'Łúcia', doc: null }] }],
    documentos: [{ id: 'A1', titulo: 'Índice | livro', imagem: 'data:image/jpeg;base64,SIGILOSO' }] };
  gravar('base.json', d);
  gravar('outra.json', d);
  ok('projeto', 'iniciar', '.', '--base', 'base.json');
  gravar('RETOMADA.md', 'Decisão manual');
  ok('projeto', 'iniciar', '.');
  assert.equal(ler('RETOMADA.md'), 'Decisão manual');
  falha('projeto', 'iniciar', '.', '--base', 'outra.json');
  assert.equal(JSON.parse(ler('genealogia.json')).base, 'base.json');
  assert.match(ok('projeto', 'buscar', '.', '--termo', 'lucia').stdout, /p01/);
  assert.doesNotMatch(ler('indices/FONTES.md'), /SIGILOSO/);
  d.pessoas[0].nome = 'Novo';
  gravar('base.json', d);
  falha('projeto', 'verificar', '.');
  ok('projeto', 'atualizar', '.');
  ok('projeto', 'verificar', '.');
  assert.match(ler('indices/PESSOAS.md'), /Novo/);
  assert.match(ok('projeto', 'retomar', '.').stdout, /Decisão manual/);
});
caso('projeto.test_fora', ({ tmp, caminho, gravar, falha }) => {
  gravar('base.json', japonesa());
  fs.writeFileSync(join(tmp, 'base.json'), JSON.stringify(japonesa()));
  falha('projeto', 'iniciar', '.', '--base', '../base.json');
  assert.ok(!fs.existsSync(caminho('genealogia.json')));
  link(tmp, caminho('indices'), 'dir');
  falha('projeto', 'iniciar', '.', '--base', 'base.json');
  assert.ok(!fs.existsSync(join(tmp, 'PESSOAS.md')));
});
caso('pacote.test_pai_inexistente', ({ gravar, falha }) => {
  const d = exemplo();
  d.pessoas[0].pai = 'inexistente';
  gravar('base.json', d);
  assert.match(falha('montar', 'base.json', '--so-conferir').stderr, /inexistente/);
});
caso('sessao.test_privado', ({ gravar, ler, caminho, ok, falha }) => {
  const d = exemplo();
  const foto = 'data:image/png;base64,' + fs.readFileSync(join(raiz, 'assets/monograma.png')).toString('base64');
  d.pessoas[0].foto = foto;
  gravar('base.json', d);
  ok('montar', 'base.json', 'privada.html', '--privado-integral');
  assert.equal(Nomes.ler(ler('privada.html')).pessoas[0].foto, foto);
  for (const modo of ['montar', 'entregar']) {
    const saida = modo === 'montar' ? 'duplo.html' : 'dupla';
    falha(modo, 'base.json', saida, '--privado-integral', '--compartilhar');
    assert.ok(!fs.existsSync(caminho(saida)));
  }
});
caso('vinculos.test_certo_vazio_impede_geracao', ({ gravar, caminho, falha }) => {
  const d = exemplo();
  d.pessoas.find(p => p.id === 'eva').ligacao_mae = { nivel: 'certo', docs: [], porque: ' \t\n' };
  gravar('base.json', d);
  for (const [modo, saida] of [['montar', 'livro.html'], ['entregar', 'edicao']]) {
    const resposta = falha(modo, 'base.json', saida, '--compartilhar');
    assert.match(resposta.stderr, /eva.*mae.*documento.*justificativa.*nível/);
    escopoUnico(modo === 'montar' ? resposta.stdout : resposta.stderr);
    assert.ok(!fs.existsSync(caminho(saida)));
  }
});
caso('vinculos.test_documento_relacionado_sem_prova_da_filiacao', ({ gravar, ler, ok }) => {
  const d = exemplo();
  d.pessoas.find(p => p.id === 'raul').ligacao_pai.docs = ['livro-1907'];
  gravar('base.json', d);
  escopoUnico(ok('montar', 'base.json', '--so-conferir').stdout);
  escopoUnico(ok('montar', 'base.json', 'saida.html', '--compartilhar').stdout);
  assert.equal(Nomes.ler(ler('saida.html')).edicao, 'Familiar');
});
