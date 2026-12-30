// Empacotamento de bancada. Nenhum arquivo de usuário é descoberto por varredura.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ler = nome => fs.readFileSync(path.join(__dirname, nome));
const fonte = nome => ler('src/' + nome + '.js').toString();
const somas = JSON.parse(ler('vendor/sha256.json'));
function vendor(nome) {
  const bytes = ler('vendor/' + nome);
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== somas[nome]) throw Error('Dependência divergente ' + nome);
  return bytes;
}
const fflateJS = vendor('fflate.js');
const { zipSync, unzipSync } = require('./vendor/fflate.js');

// O mesmo JS do navegador com escopo próprio, sem instalar globais no processo do agente.
function adaptador() {
  const modulos = ['Verificar', 'Nucleo', 'Perfil', 'Projeto', 'Busca', 'Nomes', 'Memoria', 'Campanhas', 'Reconciliar', 'Agente', 'Gedcom', 'Investigacao'];
  return [
    "'use strict';",
    "const fflate = require('./fflate.cjs');",
    'const ferramentas = { crypto: globalThis.crypto };',
    '(function (globalThis) {',
    ...modulos.map(m => fonte(m.toLowerCase())),
    '})(ferramentas);',
    'const { ' + modulos.join(', ') + ' } = ferramentas;',
    'module.exports = Object.freeze({ ' + modulos.join(', ') + ' });',
  ].join('\n');
}

// Na fonte, a oficina e o adaptador são gerados pela bancada.
// No ZIP os links apontam diretamente para os arquivos prontos.
function guiaInstalado(nome) {
  const texto = ler('skill/' + nome).toString();
  const ajustado = nome.startsWith('referencias/') ? texto
    .replaceAll('](../../../referencias/', '](')
    .replaceAll('](../../../exemplo/', '](../exemplo/')
    .replaceAll('](../../../DESIGN.md)', '](../DESIGN.md)')
    .replaceAll('](../../README.md#começar-sem-terminal)', '](../Ancestrama.html)')
    .replaceAll('](../../skill.cjs)', '](../scripts/adaptador.cjs)') : texto
    .replaceAll('](../../', '](')
    .replaceAll('](../vendor/', '](licencas/')
    .replaceAll('](../README.md#começar-sem-terminal)', '](Ancestrama.html)');
  return Buffer.from(ajustado);
}

function empacotar() {
  const files = {};
  const incluir = (destino, bytes) => { files['ancestrama/' + destino] = Buffer.from(bytes) };
  for (const nome of ['LICENSE', 'AVISOS.md', 'assets/monograma.png', 'modelo/OFL.txt',
    'modelo/terra.svg', 'exemplo/familia.json', 'referencias/fontes-brasil.md', 'referencias/imigracao.md']) incluir(nome, ler('../' + nome));
  incluir('DESIGN.md', ler('../DESIGN.md').toString().replaceAll('](v4/skill/', ']('));
  for (const nome of ['Arimo', 'fflate', 'svg', 'pdfkit', 'pdfjs','componentes']) incluir('licencas/' + nome + '.LICENSE', vendor(nome + '.LICENSE'));
  incluir('agents/openai.yaml', ler('../agents/openai.yaml'));
  // A entrada única da raiz usa caminhos do repositório. A cópia instalada funciona offline.
  incluir('SKILL.md', Buffer.from(ler('../SKILL.md').toString().replaceAll('](v4/skill/', '](')));
  for (const nome of ['README.md', 'README.en.md']) incluir(nome, guiaInstalado(nome));
  for (const guia of ['11-operacao', '12-investigacao', '13-reconciliacao', '14-projeto', '15-entrega', 'busca', 'dados', 'assistente', 'gedcom']) {
    const nome = 'referencias/' + guia + '.md';
    incluir(nome, guiaInstalado(nome));
  }
  incluir('scripts/adaptador.cjs', adaptador());
  incluir('scripts/entregar.cjs', ler('entregar.cjs'));
  incluir('scripts/fflate.cjs', fflateJS);
  const html = ler('dist/Ancestrama.html');
  if (!html.includes(fonte('agente')) || !html.includes('id="assistente"')) throw Error('Reconstrua a oficina com o painel Assistente.');
  incluir('Ancestrama.html', html);
  const zip = zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) });
  const copia = unzipSync(zip);
  for (const [nome, bytes] of Object.entries(files)) {
    if (!bytes.equals(copia[nome])) throw Error('O conteúdo do ZIP divergiu em ' + nome);
    if (!nome.endsWith('.md')) continue;
    for (const [, alvo] of bytes.toString().matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (/^https?:\/\//i.test(alvo)) continue;
      const destino = path.posix.join(path.posix.dirname(nome), alvo);
      if (!Object.hasOwn(files, destino)) throw Error('Referência ausente em ' + nome + ' para ' + alvo);
    }
  }
  return zip;
}
module.exports = { adaptador, empacotar, guiaInstalado };
if (require.main === module) {
  const zip = empacotar();
  const destino = 'dist/ancestrama-skill-4.4.2.zip';
  fs.writeFileSync(path.join(__dirname, destino), zip);
  console.log(destino + ' · ' + zip.length + ' bytes');
}
