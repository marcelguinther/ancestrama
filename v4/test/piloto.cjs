// Após a construção local, execute node v4/test/piloto.cjs.
// Exercita os exemplos do pacote. Não instala a skill, invoca assistentes ou avalia pessoas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { unzipSync, zipSync } = require('../vendor/fflate.js');
const { empacotar } = require('../skill.cjs');
const { exemplo } = require('./perfil.cjs');

function blocos(texto, formato) {
  return [...texto.matchAll(/^```(\w+)\r?\n([\s\S]*?)^```\s*$/gm)]
    .filter(([, tipo]) => tipo === formato).map(([, , corpo]) => corpo);
}

// Executada no processo com acesso apenas à cópia extraída. demonstrar() vem do guia.
async function exercitar() {
  const assert = require('node:assert/strict');
  const ler = nome => require('node:fs').readFileSync(nome, 'utf8');
  const { Projeto, Agente, Campanhas, Nucleo, Memoria } = require('./scripts/adaptador.cjs');
  const json = guia => blocos(ler('referencias/' + guia + '.md'), 'json').map(s => JSON.parse(s));
  assert.equal(process.permission.has('fs.write'), false);
  assert.equal(process.permission.has('child'), false);
  assert.equal(process.permission.has('fs.read', '..'), false);

  const [minima] = json('dados');
  assert.deepEqual(Nucleo.conferir(minima).erros, []);
  const [fila] = json('11-operacao');
  const canais = Campanhas.suspensoes([{ fila, registros: [] }]);
  const plano = Campanhas.decidir(fila, [], 3, null, canais);
  assert.deepEqual(plano.lote.map(t => t.id), ['ato']);
  const teste = { id: 'ato', nota: 'Sem resposta', fonte: 'Livro fictício, f. 8' };
  for (const resultado of ['negativo', 'confirmado']) {
    assert.throws(() => Campanhas.registrar(fila, [], { ...teste, resultado }, canais));
  }
  const pista = Campanhas.registrar(fila, [], { ...teste, resultado: 'pista' }, canais);
  assert.deepEqual(Campanhas.decidir(fila, [pista]).lote.map(t => t.id), ['bat']);

  const { projeto, fichas, relatorio, contexto, comprovante } = await demonstrar();
  assert.deepEqual(relatorio.erros, []);
  assert.equal(fichas[0].id, 'joao');
  const { dados } = projeto;
  const fonte = dados.documentos.find(d => d.id === 'livro-1907');
  assert.deepEqual(contexto.campos, { onde: fonte.onde, lido: fonte.lido });
  assert.ok(!JSON.stringify(contexto).includes('Iara'));
  assert.equal(dados.pessoas.find(p => p.id === 'eva').ligacao_mae.nivel, 'pista');
  for (const privado of [false, true]) {
    const edicao = Nucleo.preparar(dados, privado).dados;
    assert.equal(JSON.stringify(edicao).includes('Iara do Vale'), privado);
    assert.ok(edicao.livro.some(c => c.fontes.includes(fonte.id)));
  }

  // Vínculo dos IDs ilustrativos à nova demonstração, apenas neste teste de contrato.
  const [modelo] = json('assistente');
  assert.throws(() => Agente.revisar(projeto, modelo, comprovante), /outro projeto/);
  const proposta = { ...modelo, projeto: contexto.projeto, revisao: contexto.revisao, recorte: contexto.recorte };
  for (const detalhe of ['1907', 'Joannes do Vale', 'João do Vale', 'rodapé', 'outra mão', 'natural do Porto', 'Beatriz Luz', 'moradora de Porto Alegre']) {
    assert.ok(proposta.campos.lido.includes(detalhe), detalhe);
  }
  const antes = structuredClone(dados);
  const revisao = Agente.revisar(projeto, proposta, comprovante);
  assert.deepEqual(dados, antes);
  assert.deepEqual(revisao.diferencas, [{
    colecao: 'documentos', id: fonte.id, campo: 'lido', antes: fonte.lido, depois: proposta.campos.lido,
  }]);
  const nota = 'Qual das duas Luzias era mãe de Eva?';
  const notas = new Map([['RETOMADA.md', new TextEncoder().encode(nota)]]);
  const bytes = await Projeto.salvar(projeto, revisao.dados, notas, p => Memoria.atualizar(p));
  const reaberto = await Projeto.abrir([new File([bytes], 'Projeto.zip')]);
  assert.ok(Memoria.retomar(reaberto).includes(nota));
  assert.deepEqual(reaberto.dados, revisao.dados);
  assert.deepEqual((await Projeto.anterior(reaberto)).dados, antes);
  assert.throws(() => Agente.revisar(reaberto, proposta, comprovante), /revisão/);

  // Um perfil fictício revisado não admite alterar a matriz pelo adaptador.
  const { pacote, chave } = JSON.parse(ler(0));
  const arquivos = [new File([Buffer.from(pacote, 'base64')], 'perfil.zip')];
  await assert.rejects(Projeto.abrir(arquivos), { code: 'PERFIL_REVISAO' });
  const protegido = await Projeto.abrir(arquivos, chave);
  const { contexto: contextoProtegido, comprovante: local } = Agente.contexto(protegido, {
    colecao: 'documentos', id: 'livro', pergunta: 'Qual a cota?', campos: ['onde'], permitidos: ['onde'],
  });
  const { pergunta, permitidos, ...origem } = contextoProtegido;
  assert.throws(() => Agente.revisar(protegido, {
    ...origem, campos: { onde: 'Outra cota.' }, justificativa: 'Correção fictícia.',
  }, local), /perfil/);
}

test('piloto local · guias e adaptador da distribuição', async t => {
  const caminho = path.resolve(__dirname, '../dist/ancestrama-skill-4.4.0.zip');
  const zip = fs.readFileSync(caminho);
  // Nunca execute o conteúdo de um pacote fornecido por terceiros.
  assert.ok(zip.equals(empacotar()), 'A distribuição precisa ser recomposta a partir das fontes locais.');
  const arquivos = unzipSync(zip);
  const ler = nome => Buffer.from(arquivos['ancestrama/' + nome]).toString('utf8');

  await t.test('os dois roteiros abrem o mesmo HTML, com amostra e avisos da distribuição', () => {
    const html = ler('Ancestrama.html');
    const inicio = '<script>window.RECURSOS=';
    const i = html.indexOf(inicio);
    assert.ok(i >= 0);
    const recursos = JSON.parse(html.slice(i + inicio.length, html.indexOf('</script>', i)));
    assert.deepEqual(recursos.exemplo, JSON.parse(ler('exemplo/familia.json')));
    const avisos = ['LICENSE', 'AVISOS.md', 'modelo/OFL.txt',
      ...['Arimo', 'fflate', 'pdfkit', 'pdfjs', 'svg', 'componentes'].map(n => 'licencas/' + n + '.LICENSE')];
    for (const nome of avisos) {
      const original = ler(nome).trim();
      assert.ok(original && recursos.licencas.includes(original), nome);
      if (['AVISOS.md', 'modelo/OFL.txt'].includes(nome)) {
        assert.ok(recursos.modelo.includes(original.replaceAll('&', '&amp;').replaceAll('<', '&lt;')), nome);
      }
    }
    for (const marca of ['HarfBuzz', 'SASLprep', 'Copyright International Color Consortium, 2015']) {
      assert.ok(ler('licencas/componentes.LICENSE').includes(marca), marca);
    }
    for (const guia of ['README.md', 'README.en.md']) {
      const rotas = [...ler(guia).matchAll(/\]\(([^)#]+)\)/g)].map(m => m[1]);
      for (const nome of ['SKILL.md', 'Ancestrama.html', 'exemplo/familia.json', ...avisos]) {
        assert.ok(rotas.includes(nome), guia + ' → ' + nome);
      }
    }
  });

  await t.test('exemplos executáveis em pasta limpa · evidência, proposta, retomada e perfil', () => {
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'Piloto Ancestrama · '));
    try {
      const cwd = path.join(pasta, 'ancestrama');
      for (const [nome, bytes] of Object.entries(arquivos)) {
        const destino = path.resolve(pasta, nome);
        assert.ok(destino.startsWith(cwd + path.sep));
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        fs.writeFileSync(destino, bytes, { flag: 'wx' });
      }
      const js = blocos(ler('referencias/assistente.md'), 'js');
      assert.equal(js.length, 1);
      const perfil = exemplo(2);
      const pacote = Buffer.from(zipSync(perfil.arquivos)).toString('base64');
      const codigo = [js[0], blocos.toString(),
        '(' + exercitar.toString() + ')().then(() => process.stdout.write("OK"));'].join('\n');
      const saida = execFileSync(process.execPath, ['--no-global-search-paths', '--permission',
        '--allow-fs-read=' + fs.realpathSync(cwd), '--input-type=commonjs', '-e', codigo], {
        cwd, env: { HOME: pasta }, timeout: 15000,
        input: JSON.stringify({ pacote, chave: perfil.chave }),
      });
      assert.equal(saida.toString(), 'OK', 'O exemplo precisa terminar com todas as verificações.');
      assert.deepEqual(fs.readdirSync(pasta), ['ancestrama']);
    } finally {
      fs.rmSync(pasta, { recursive: true, force: true });
    }
  });
});
