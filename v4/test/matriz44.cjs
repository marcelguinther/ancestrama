// Matriz sintética de cronologia. Cada par aparece em duas direções.
// Alerta somente quando todo o intervalo do óbito antecede o nascimento.
'use strict';
const pares = [
 ['1890','1920'], ['1899','1900'], ['JAN 1912','DEC 1912'], ['FEB 1904','MAR 1904'],
 ['31 JAN 1900','1 FEB 1900'], ['28 FEB 1904','29 FEB 1904'], ['30 DEC 1899','31 DEC 1899'],
 ['1 JAN 1910','2 JAN 1910'], ['1900','JAN 1901'], ['31 DEC 1899','1900'],
 ['31 DEC 1899','1 JAN 1900'], ['FEB 1901','1 MAR 1901'], ['30 JUN 1910','JUL 1910'],
 ['BET 1900 AND 1903','1904'], ['1905','BET 1906 AND 1908'],
 ['BET JAN 1890 AND MAR 1890','APR 1890'], ['BET 1901 AND 1904','BET 1905 AND 1910'],
 ['BEF 1900','1900'], ['1900','AFT 1900'], ['BEF 1900','AFT 1901'],
 ['BEF MAR 1899','1 MAR 1899'], ['29 FEB 1904','AFT 29 FEB 1904'],
 ['BEF 1 JAN 1900','JAN 1900'], ['JAN 1910','AFT FEB 1910'],
 ['BET 1890 AND 1899','AFT 1899'],
];
const casos = pares.flatMap(([a,b],i) => [false,true].map(inverter => {
 const nasc = inverter ? b : a, morte = inverter ? a : b;
 const ged = ['0 HEAD','1 SOUR FICTICIO','1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED',
  '1 CHAR UTF-8','1 SUBM @S1@','0 @S1@ SUBM','1 NAME Equipe de teste','0 @I1@ INDI',
  '1 NAME Dora /Vale/','1 BIRT','2 DATE '+nasc,'1 DEAT','2 DATE '+morte,'0 TRLR',''].join('\n');
 return {id:2*i+Number(inverter)+1,nasc,morte,alerta:inverter,ged};
}));
if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(casos));
else {
 const {test} = require('node:test'), assert = require('node:assert/strict');
 globalThis.fflate = require('../vendor/fflate.js');
 for (const nome of ['verificar','nucleo','projeto','gedcom','investigacao']) require('../src/'+nome+'.js');
 for (const c of casos) test('GEDCOM · '+c.nasc+' / '+c.morte, async () => {
  const entrada = Gedcom.analisar(Buffer.from(c.ged));
  const projeto = await Gedcom.criar(entrada, entrada.pessoas[0].id);
  const antes = structuredClone(projeto.dados);
  const achados = Investigacao.analisar(projeto.dados).achados;
  assert.equal(achados.some(a=>a.tipo==='cronologia'), c.alerta);
  assert.deepEqual(projeto.dados, antes);
 });
}
