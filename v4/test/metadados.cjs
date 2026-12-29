'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../src/metadados.js');require('../src/livro.js');
const texto=s=>Buffer.from(s,'latin1');
const valor=texto('ENSAIO_PRIVADO');
function conferir(bytes,tipo){
 const orig=Buffer.from(bytes);
 const copia=Buffer.from(Metadados.limpar(bytes,tipo));
 assert.deepEqual(bytes,orig);assert(!copia.includes(valor));assert(copia.length>0);return copia;
}
test('comentários e dados auxiliares em PNG, JPEG, WebP e GIF não seguem para circulação',()=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==','base64');
 const nota=Buffer.concat([Buffer.from([0,0,0,valor.length]),texto('tEXt'),valor,Buffer.alloc(4)]);
 assert.deepEqual(conferir(Buffer.concat([png.subarray(0,-12),nota,png.subarray(-12),valor]),'png'),png);
 const jpg=Buffer.concat([Buffer.from([255,216,255,225,0,valor.length+2]),valor,Buffer.from([255,218,0,2,0,255,0,255,217]),valor]);
 conferir(jpg,'jpeg');
 const gif=Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64');
 assert.deepEqual(conferir(Buffer.concat([gif.subarray(0,-1),Buffer.from([33,254,valor.length]),valor,Buffer.from([0,59])]),'gif'),gif);
 const web=Buffer.concat([texto('RIFF'),Buffer.alloc(4),texto('WEBPEXIF'),Buffer.from([valor.length,0,0,0]),valor,texto('VP8 '),Buffer.alloc(4)]);
 web.writeUInt32LE(web.length-8,4);
 const out=conferir(web,'webp');assert.equal(out.readUInt32LE(4),out.length-8);
 const d={edicao:'Familiar',foto:'data:image/jpeg;base64,'+jpg.toString('base64')};
 const privado={...d,edicao:'Privada'};
 Livro.midia(d,{});Livro.midia(privado,{});
 assert.deepEqual(Buffer.from(privado.foto.split(',')[1],'base64'),jpg);
 assert(!Buffer.from(d.foto.split(',')[1],'base64').includes(valor));
});
test('imagens truncadas não são liberadas como anexos',()=>{
 for(const tipo of ['jpeg','gif','webp','png'])assert.throws(()=>Metadados.limpar(new Uint8Array(5),tipo));
});
