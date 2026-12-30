// node v4/test/paridade.cjs [--relatorio] [--estrito]
// A tabela identifica comportamentos e provas, nunca resultados presumidos.
'use strict';
const assert = require('node:assert/strict');
const { run, test } = require('node:test');
const { readFileSync, readdirSync } = require('node:fs');
const { resolve, basename } = require('node:path');
const { spawnSync } = require('node:child_process');

const raiz = resolve(__dirname, '../..');
const ler = nome => readFileSync(resolve(raiz, nome), 'utf8');
const matriz = 'v4/paridade.md';
const inventario = () => readdirSync(resolve(raiz, 'testes'))
  .filter(nome => /^teste_\w+\.py$/.test(nome))
  .flatMap(nome => [...ler('testes/' + nome).matchAll(/^\s*def (test_\w+)\(/gm)]
    .map(([, metodo]) => nome.slice(6, -3) + '.' + metodo)).sort();

function casos() {
  const linhas = ler(matriz).split('\n').filter(linha => linha.startsWith('| `'));
  const tabela = linhas.map(linha => {
    const [, id, grau, destino, nota] = linha.split('|').map(s => s.trim().replaceAll('`', ''));
    assert.ok(['direta', 'parcial', 'pendente'].includes(grau) && nota, linha);
    assert.equal(destino === '—', grau === 'pendente', id);
    const provas = destino === '—' ? [] : destino.split(' + ');
    for (const prova of provas) assert.match(prova, /^\w+\.cjs#.+$/, id);
    return { id, grau, provas, nota };
  });
  const legado = inventario();
  assert.equal(legado.length, 114, 'A suíte de referência mudou');
  assert.equal(new Set(legado).size, legado.length, 'Nome de caso ambíguo');
  assert.deepEqual(tabela.map(c => c.id).sort(), legado, 'Matriz incompleta ou duplicada');
  return tabela;
}

async function conferir() {
  const tabela = casos();
  const referencia = spawnSync('python3', ['-B', '-m', 'unittest', 'discover', '-s', 'testes', '-p', 'teste_*.py'],
    { cwd: raiz, encoding: 'utf8' });
  assert.ifError(referencia.error);
  assert.equal(referencia.status, 0, referencia.stderr);
  assert.match(referencia.stderr, /^Ran 114 tests in [^\n]+\s+OK\s*$/m, 'Referência incompleta. Revise testes omitidos.');
  const arquivos = new Set(tabela.flatMap(c => c.provas.map(p => resolve(__dirname, p.split('#')[0]))));
  const resultados = new Map();
  const fluxo = run({ files: [...arquivos], isolation: 'process' });
  for await (const { type, data } of fluxo) {
    if (!['test:pass', 'test:fail'].includes(type)) continue;
    const chave = basename(data.file) + '#' + data.name;
    assert.ok(!resultados.has(chave), 'Nome de prova ambíguo em ' + chave);
    if (type === 'test:fail') {
      console.error(chave, data.details.error);
      process.exitCode = 1;
    }
    resultados.set(chave, type === 'test:fail' ? 'falhou' : data.skip || data.todo ? 'omitida' : 'passou');
  }
  const total = { direta: 0, parcial: 0, pendente: 0, falhou: 0, omitida: 0, ausente: 0 };
  const linhas = [];
  for (const { id, grau, provas, nota } of tabela) {
    const incompleta = provas.find(p => resultados.get(p) !== 'passou');
    const estado = incompleta ? resultados.get(incompleta) || 'ausente' : grau;
    if (incompleta) {
      console.error(id, estado, incompleta);
      process.exitCode = 1;
    }
    total[estado]++;
    linhas.push('| `' + id + '` | ' + estado + ' | `' + (provas.join(' + ') || '—') + '` | ' + nota + ' |');
  }
  if (process.argv.includes('--estrito') && total.direta !== tabela.length) process.exitCode = 1;
  console.log('# Paridade com Ancestrama 3.5\n');
  console.log('Referência Python executada com 114 casos. Cobertura por comportamento após a execução em JS.\n');
  console.log(Object.entries(total).map(([estado, n]) => estado + ' ' + n).join(' · '));
  if (process.argv.includes('--relatorio')) {
    console.log('\n| Caso 3.5 | Resultado | Provas 4.3 | Alcance ou limite |\n| --- | --- | --- | --- |');
    console.log(linhas.join('\n'));
  }
}

// O executor externo de testes já corre as suítes em processos próprios.
// Não atribuir resultados a partir do inventário quando invocado por --test.
if (process.env.NODE_TEST_CONTEXT) test('inventário dos 114 casos, sem executar a matriz', () => { casos() });
else conferir().catch(e => { console.error(e); process.exitCode = 1 });
