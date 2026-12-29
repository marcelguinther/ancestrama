// node v4/test/verificar.cjs [--referencia]
// --referencia exige o ambiente de desenvolvimento Python e Chrome da 3.5.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
require('../src/verificar.js');
const { par } = globalThis.Verificar;
const raiz = path.resolve(__dirname, '../..');
const segredo = 'MARCADOR-PRIVADO-FICTICIO';

function trocarDados(html, dados) {
  return html.replace(/(<script type="application\/json" id="dados">)[^<]*/,
    (_, inicio) => inicio + JSON.stringify(dados).replaceAll('<', '\\u003c'));
}

function conferir(esperado, html, pdf) {
  assert.deepEqual(par(esperado, html, pdf), []);
  const casos = [
    ['pessoas[1].nasc.ano', d => d.pessoas[1].nasc.ano = 1902],
    ['documentos[0].lido', d => d.documentos[0].lido = segredo],
    ['pessoas[1].nome', d => d.pessoas[1].nome = segredo],
    ['pessoas[1].nasc.ano', d => d.pessoas[1].nasc.ano = '1910'],
    ['pessoas[1].ligacao_pai.nivel', d => d.pessoas[1].ligacao_pai.nivel = 'pista'],
    ['documentos[0].onde', d => delete d.documentos[0].onde],
    ['pessoas[3].nome_paralelo.nome', d => d.pessoas[3].nome_paralelo.nome = segredo],
    ['livro[0].ramo', d => d.livro[0].ramo = segredo],
    ['livro[0].fontes[0]', d => d.livro[0].fontes[0] = segredo],
    ['livro[0].texto', d => d.livro[0].texto.reverse()],
    ['lugares[0].lat', d => d.lugares[0].lat = null],
    ['documentos', d => d.documentos.pop()],
    ['edicao', d => d.edicao = d.edicao === 'Familiar' ? 'Privada' : 'Familiar'],
    ['*', d => d[segredo] = { valor: segredo }],
  ];
  for (const [campo, modificar] of casos) {
    const alterado = structuredClone(esperado);
    modificar(alterado);
    const erros = par(esperado, trocarDados(html, alterado), pdf);
    assert.ok(erros.some(e => e.startsWith('dados.' + campo)), campo);
    assert.ok(!erros.join().includes(segredo));
  }
  const outro = Uint8Array.from(pdf);
  outro[outro.length - 1] ^= 1;
  assert.ok(par(esperado, html, outro).length);
  assert.ok(par(esperado, html, pdf.subarray(1)).length);
  assert.ok(par(esperado, html, null).length);
}

const base = JSON.parse(fs.readFileSync(path.join(raiz, 'exemplo/familia.json')));
base.edicao = 'Privada';
base.pessoas[0].foto = 'data:image/gif;base64,R0lGOA==';
base.titulo = '</script><script>globalThis.executou = true</script>';
const dados = '<script type="application/json" id="dados"></script>';
const leitura = '<script id="leitura">globalThis.executou = true</script>';
const avulso = trocarDados(dados + leitura, base);
const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(60000), Buffer.from('%%EOF')]);
const anexo = '<script id="pdf-integral" type="application/octet-stream">' +
  pdf.toString('base64') + '</script>';
const html = avulso.replace(leitura, anexo + leitura);
conferir(base, html, pdf);
assert.deepEqual(par(base, avulso, null), []);
assert.ok(par(base, avulso, pdf).length);
assert.deepEqual(par(base, trocarDados(avulso, Object.fromEntries(Object.entries(base).reverse())), null), []);
assert.ok(par(base, avulso.replace('R0lGOA==', 'R0lGOQ=='), null).length);
for (const alterado of [
  '', dados + html, html + anexo, html + '<SCRIPT id=dados></SCRIPT>',
  html.replace('JVBER', '!!!!!'), html.replace('application/json', 'text/javascript'),
  html.replace('{"titulo"', '{"titulo":"' + segredo + '","titulo"'),
  html.replace('{"titulo"', '{' + segredo), html.replace('</script>', ''),
]) {
  const erros = par(base, alterado, pdf);
  assert.ok(erros.length);
  assert.ok(!erros.join().includes(segredo));
}
assert.equal(globalThis.executou, undefined);
console.log('Verificação de dados, controles A1 e anexo passou.');

if (process.argv.includes('--referencia')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ancestrama-ref-'));
  try {
    const programa = `
import json, sys
from pathlib import Path
sys.path.insert(0, 'ferramentas')
import entregar, montar
entrada = Path('exemplo/familia.json')
for privado in [False, True]:
    publico = 'Privada' if privado else 'Familiar'
    pasta = Path(sys.argv[1]) / publico
    entregar.gerar(entrada, pasta, privado)
    d = json.loads(entrada.read_text(encoding='utf8'))
    montar.proteger(d, not privado, privado)
    montar.embutir(d, entrada.parent)
    d['edicao'] = publico
    (pasta / 'esperado.json').write_text(json.dumps(montar.preparar(d)), encoding='utf8')
`;
    execFileSync('python3', ['-B', '-c', programa, tmp], { cwd: raiz, stdio: 'inherit' });
    const pares = ['Familiar', 'Privada'].map(publico => {
      const dir = path.join(tmp, publico);
      const nome = path.join(dir, publico === 'Familiar' ? 'Familia' : 'Familia-privado');
      const esperado = JSON.parse(fs.readFileSync(path.join(dir, 'esperado.json')));
      const html = fs.readFileSync(nome + '.html', 'utf8');
      const pdf = fs.readFileSync(nome + '.pdf');
      assert.equal(html.includes('Iara do Vale'), publico === 'Privada');
      conferir(esperado, html, pdf);
      return { esperado, html, pdf };
    });
    for (const [a, b] of [pares, pares.slice().reverse()]) {
      assert.ok(par(a.esperado, b.html, b.pdf).length);
      assert.ok(par(a.esperado, a.html, b.pdf).length);
    }
    console.log('Referências 3.5 familiar e privada e trocas entre públicos passaram.');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

{
 const b=Buffer.from('%PDF-1.4\nEXEMPLO'),s=b.toString('base64');
 const tag='<script type="application/octet-stream" id="pdf-integral">'+s+'</script>';
 assert.deepEqual(Buffer.from(Verificar.incorporado(tag)),b);
 assert.equal(Verificar.incorporado('<html></html>'),null);
 assert.deepEqual(Buffer.from(Verificar.incorporado('const pdf="'+s+'"',true)),b);
 for(const x of [tag+tag,tag.replace(s,'abcd'),tag.replace(s,'!'),s+' '+s])assert.throws(()=>Verificar.incorporado(x,true));
}
