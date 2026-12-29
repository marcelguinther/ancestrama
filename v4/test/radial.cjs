'use strict';
// Prova visual independente, só com pessoas fictícias. Uso: node v4/test/radial.cjs /tmp/arvore.pdf [privada]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const destino = process.argv[2];
if (!destino) throw Error('Informe o caminho de saída do PDF sintético.');
globalThis.PDFDocument = require('../vendor/pdfkit.js');
globalThis.FONTES = Object.fromEntries(['Arimo400', 'Arimo700'].map(nome => [nome,
  fs.readFileSync(path.join(__dirname, '../vendor', nome + '.ttf')).toString('base64')]));
const Radial = require('../src/radial.js');
const pessoas = [
  {id:'p0', nome:'Aurora Exemplo', pai:'p1', mae:'p2', nasc:{ano:1980}, ligacao_pai:{nivel:'provado'}, ligacao_mae:{nivel:'familia', porque:'Relato fictício.'}},
  {id:'p1', nome:'Bento da Serra', pai:'p3', mae:'p4', nasc:{ano:1950}, morte:{ano:2020}, ligacao_pai:{nivel:'pista', porque:'Hipótese fictícia.'}, ligacao_mae:{nivel:'provado'}},
  {id:'p2', nome:'Clara do Bosque', pai:'p5', mae:'p6', nasc:{ano:1952}, ligacao_pai:{nivel:'provado'}, ligacao_mae:{nivel:'provavel'}},
  {id:'p3', nome:'Dário das Fontes', pai:'p7', mae:'p8', nasc:{ano:1922}, morte:{ano:1990}, nome_paralelo:{nome:'Darius das Fontes',tipo:'documentado',docs:['doc-ficticio']}, ligacao_pai:{nivel:'provado'}, ligacao_mae:{nivel:'pista',porque:'Nome semelhante em índice fictício.'}},
  {id:'p4', nome:'Estela das Águas', pai:'p9', mae:'p10', nasc:{ano:1925}, ligacao_pai:{nivel:'provado'}, ligacao_mae:{nivel:'provado'}},
  {id:'p5', nome:'Fábio da Colina', pai:'p11', mae:'p12', nasc:{ano:1920}, ligacao_pai:{nivel:'familia'}, ligacao_mae:{nivel:'provado'}},
  {id:'p6', nome:'Gaia do Campo', pai:'p13', mae:'p14', nasc:{ano:1928}, ligacao_pai:{nivel:'provado'}, ligacao_mae:{nivel:'provado'}},
  {id:'p7', nome:'Helena de Albuquerque Montenegro e Silva de Oliveira do Nascimento', nasc:{ano:1890}},
  {id:'p8', nome:'Íris da Ponte', nasc:{ano:1893}},
  {id:'p9', nome:'João do Rio', nasc:{ano:1891}},
  {id:'p10', nome:'Kátia da Mata', nasc:{ano:1895}},
  {id:'p11', nome:'Luís do Prado', nasc:{ano:1889}},
  {id:'p12', nome:'Mélia da Ilha', nasc:{ano:1894}},
  {id:'p13', nome:'Nuno das Pedras', nasc:{ano:1897}},
  {id:'p14', nome:'Olívia da Lagoa', nasc:{ano:1901}}
];
const dados = {raiz:'p0', capa:{titulo:'Árvore de pessoas fictícias', privada:process.argv[3] === 'privada'}, pessoas};
const estilo = {cores:Object.fromEntries(pessoas.map((p,i)=>[p.id,['#006C61','#B44F34','#315E93','#806D33'][Math.floor((i-1)/4+4)%4]])),
  pares:{p3:['Documentado','Darius das Fontes'], p7:['Em estudo','Helena de Montenegro']},
  bandeiras:{}, data:'2026-12-28'};
(async () => {
  const pdf = await Radial.emitir(dados, estilo, [345.12,326.4], [4273.92,4042.08]);
  assert.ok(pdf instanceof Uint8Array && pdf.length > 100, 'PDF deve ser Uint8Array não vazio');
  fs.writeFileSync(destino, pdf);
  console.log(`Prova fictícia: ${destino} (${pdf.length} bytes)`);
})().catch(erro => { console.error(erro); process.exitCode = 1; });
