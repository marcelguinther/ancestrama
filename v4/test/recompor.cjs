'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
globalThis.fflate=require('../vendor/fflate.js');
require('../src/recompor.js');
const bytes=s=>Buffer.from(s,'ascii');
function fluxo(s){
 const b=fflate.zlibSync(bytes(s));
 return Buffer.concat([bytes('<<\n/Filter /FlateDecode\n/Length '+b.length+'\n>>\nstream\n'),b,bytes('\nendstream')]);
}
// Fragmento sintético com largura padrão, intervalo e largura avulsa.
function montar(){
 const texto='BT\n/F2 17.1 Tf\n1 0 0 -1 26 222 Tm\n<0001> Tj\n9.2 0 Td <00020003> Tj\nET\n';
 const objs=['<<\n/Type /Page\n/Font << /F2 2 0 R >>\n/Contents 5 0 R\n>>',
 '<< /BaseFont /DEMO+ArialMT /Encoding /Identity-H /DescendantFonts [ 3 0 R ] /ToUnicode 4 0 R >>',
 '<< /W [ 1 2 600 4 [ 278 ] ] /DW 500 >>',fluxo('<0001> <0003> <0041>\n<0004> <0020>\n'),fluxo(texto),'<< /Marker /Teste >>'];
 let s=bytes('%PDF-1.4\n'),xref='xref\n0 7\n0000000000 65535 f \n';
 for(const [i,obj] of objs.entries()){
  xref+=String(s.length).padStart(10,'0')+' 00000 n \n';
  s=Buffer.concat([s,bytes(i+1+' 0 obj\n'),typeof obj==='string'?bytes(obj):obj,bytes('\nendobj\n')]);
 }
 return Buffer.concat([s,bytes(xref+'trailer\n<< /Size 7 >>\nstartxref\n'+s.length+'\n%%EOF\n')]);
}
test('prova · atualiza xref e mantém objetos vizinhos e o original',()=>{
 const original=montar(),nova=Recompor.corrigir(original,1,'ABC','C BA');
 const s=Buffer.from(nova).toString('latin1');
 assert.equal(s.indexOf('xref\n'),Number(s.match(/startxref\n(\d+)/)[1]));
 let id=0;
 for(const [,pos] of s.matchAll(/(\d{10}) 00000 n /g))assert(s.slice(+pos).startsWith(++id+' 0 obj\n'));
 assert.equal(id,6);assert(s.includes('/Marker /Teste'));
 assert.equal(Recompor.corrigir(nova,1,'C BA','ABC').length>0,true);
 assert.deepEqual(original,montar());
});
test('prova · recusa página estranha, texto ausente, glifo e estouro',()=>{
 const pdf=montar();
 assert.throws(()=>Recompor.corrigir(pdf,2,'ABC','C'));
 assert.throws(()=>Recompor.corrigir(pdf,1,'ABD','C'),/correspondência/);
 assert.throws(()=>Recompor.corrigir(pdf,1,'ABC','Ç'),/caracteres/);
 assert.throws(()=>Recompor.corrigir(pdf,1,'ABC','A '.repeat(50)),/espaço/);
});
