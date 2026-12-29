'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { resolveObjectURL } = require('node:buffer');
const { Worker: Thread } = require('node:worker_threads');
require('../src/busca.js');
require('../src/nomes.js');

// Executa o código do Blob do aplicativo, inclusive interrupção real do motor.
class WorkerLocal {
  constructor(url) {
    const inicio = "const {parentPort}=require('node:worker_threads'); const self={postMessage:m=>parentPort.postMessage(m)}; parentPort.on('message',data=>self.onmessage({data}));\n";
    resolveObjectURL(url).text().then(js => {
      if (this.fim) return;
      this.thread = new Thread(inicio + js, { eval: true });
      this.thread.on('message', data => this.onmessage({ data }));
      this.thread.on('error', e => this.onerror(e));
      this.thread.postMessage(this.dados);
    });
  }
  postMessage(dados) { this.dados = dados }
  terminate() { this.fim = true; this.thread?.terminate() }
}
const workerOriginal = globalThis.Worker;
test.before(() => { globalThis.Worker = WorkerLocal });
test.after(() => {
  if (workerOriginal === undefined) delete globalThis.Worker;
  else globalThis.Worker = workerOriginal;
});

const arquivos = [
  { arquivo: 'Folha.txt', texto: '\ufeffCabeçalho\r\nÉva\rÉva_\vpréÉva\u0085Éva-Amor\u2028Éva2\u2029e\u0301va\f\fMül- \r\nler\nStraße\nx\u001fy\n\n' },
  { arquivo: 'Livro.txt', texto: 'İ\nı\ni\nſ\nK\nΣ\nς\nß\nẞ\nИванъ\nŁÓDŹ\n森_²\n森\n٢٣\nDes-\n𐐀\n𐐨\n[É]-\n.a\n\nfim\n' },
];

function referencia(casos) {
  const pasta = mkdtempSync(join(tmpdir(), 'ancestrama-regex-'));
  try {
    const caminhos = arquivos.map(({ arquivo, texto }) => {
      const caminho = join(pasta, arquivo);
      writeFileSync(caminho, texto);
      return caminho;
    });
    const script = `
import json, sys
from itertools import islice
from buscar_texto import localizar
casos = json.load(sys.stdin)
dados = []
for caso in casos:
    linhas = islice(localizar(sys.argv[1:], caso.get("termos", []), caso["regex"]), caso.get("limite", 100))
    dados.append([dict(arquivo=f.name, pagina=p, linha=n, trecho=t) for f,p,n,t in linhas])
json.dump(dados, sys.stdout)
`;
    const r = spawnSync(process.env.PYTHON || 'python3', ['-B', '-c', script, ...caminhos], {
      cwd: resolve(__dirname, '../../ferramentas'), input: JSON.stringify(casos), encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr || String(r.error));
    return JSON.parse(r.stdout);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

const casos = [
  { regex: String.raw`\b(?P<nome>éva)\b` },
  { regex: String.raw`^\bÉva\B` },
  { regex: String.raw`\b森_²\b` },
  { regex: String.raw`\b𐐀\b` },
  { regex: String.raw`^.{1}$` },
  { regex: String.raw`^\d+$` },
  { regex: String.raw`^\w+$` },
  { regex: String.raw`^\W$` },
  { regex: String.raw`^\D$` },
  { regex: String.raw`^x\s+y$` },
  { regex: String.raw`\S\s\S` },
  { regex: '^i$' },
  { regex: '^[a-z]$' },
  { regex: '^[^a-z]$' },
  { regex: '^[σıß𐐀]$' },
  { regex: '^[À-ÖА-Я𐐀-𐐧]+$' },
  { regex: String.raw`^[^\W\d]+$` },
  { regex: String.raw`^[\W\d]+$` },
  { regex: String.raw`^[a\-\[\]]` },
  { regex: String.raw`^\uFEFFcabeçalho$` },
  { regex: String.raw`\A(?=Mü)(?:M.ller|Straße)\Z` },
  { regex: String.raw`^\b(?!森)\w{1,2}?\b$` },
  { regex: String.raw`^(?P<pessoa>иванъ|łódź|müller)$` },
  { regex: String.raw`(?i)^\x69$` },
  { regex: String.raw`^\U00010400$` },
  { regex: String.raw`\bLodz\b` },
  { regex: String.raw`\bLodz\b`, termos: ['lodz', 'muller', 'strasse'] },
  { regex: 'Müller|Иванъ|fim', termos: ['muller', 'Éva', 'Straße'], limite: 5 },
  { regex: ' ' },
];

test('modo Python compara linha, página, trecho e ordem com buscar_texto.py da edição 3.5', async () => {
  const esperados = referencia(casos);
  for (const [i, opcoes] of casos.entries()) {
    const { trechos, avisos } = await Nomes.localizar(arquivos, { ...opcoes, motorRegex: 'python' });
    assert.deepEqual(trechos, esperados[i], opcoes.regex);
    assert.deepEqual(avisos, []);
  }
});

test('Unicode suplementar só aceita posições entre pontos de código e o limite negativo cobre uma linha vazia', async () => {
  const entradas = [{ arquivo: 'Unicode.txt', texto: '𐐀\nÉva\n🪶\n\nfim' }];
  const { trechos } = await Nomes.localizar(entradas, { regex: String.raw`\B`, motorRegex: 'python' });
  assert.deepEqual(trechos.map(x => x.trecho), ['Éva', '🪶', '', 'fim']);
  const fim = await Nomes.localizar(entradas, { regex: String.raw`Éva\z`, motorRegex: 'python' });
  assert.deepEqual(fim.trechos.map(x => x.trecho), ['Éva']);
});

test('modos Python e JavaScript mantêm semânticas distintas e JavaScript continua o padrão da API', async () => {
  const regex = String.raw`\béva\b`;
  assert.equal((await Nomes.localizar(arquivos, { regex, motorRegex: 'python' })).trechos.length, 2);
  const js = await Nomes.localizar(arquivos, { regex });
  assert.deepEqual(js, await Nomes.localizar(arquivos, { regex, motorRegex: 'javascript' }));
  assert.deepEqual(js.trechos, []);
  assert.match(js.avisos[0], /limites de palavra do JavaScript/);
  await assert.rejects(Nomes.localizar(arquivos, { regex: '(?P<nome>abc)', motorRegex: 'javascript' }), /incompatível com JavaScript/);
  const nativo = await Nomes.localizar(arquivos, { regex: '^(?<nome>Éva)$', motorRegex: 'javascript' });
  assert.equal(nativo.trechos.length, 1);
});

test('sintaxe inválida ou fora do subconjunto deixa a busca pendente, inclusive com termos válidos', async () => {
  for (const regex of [String.raw`(?<=é)va`, String.raw`(?P<n>éva)\1`, '(?P<n>Éva)(?P=n)',
    '(?P<n>Éva)(?P<n>Amor)', '(?<nome>Éva)', '(?i:Éva)', '(?x)^Éva$', String.raw`^\p{L}+$`,
    String.raw`\uD800`, String.raw`\x6`, '(Éva', '[Éva', '[ö-a]', String.raw`[a-\w]`, 'a?+', '^*', 'a{4,2}', 'a{4294967295}']) {
    await assert.rejects(Nomes.localizar(arquivos, { termos: ['Éva'], regex, motorRegex: 'python' }),
      /incompatível com o modo Python na posição \d+.*Busca pendente/, regex);
  }
});

test('motores isolados preservam prazo e cancelamento', async () => {
  for (const motorRegex of ['python', 'javascript']) {
    const cancelar = new AbortController();
    const rodada = Nomes.localizar(arquivos, { regex: 'abc', motorRegex, sinal: cancelar.signal });
    cancelar.abort();
    await assert.rejects(rodada, /cancelada/);
    await assert.rejects(Nomes.localizar([{ arquivo: 'a', texto: 'a'.repeat(5000) + '!' }],
      { regex: '^(a+)+$', motorRegex, prazo: 125 }), /esgotado/);
  }
});
