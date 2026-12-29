'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');

function bancada(){
 const document=new EventTarget(),window=new EventTarget(),fila=new Map();
 let agora=0,seq=0;
 const ambiente={document,window,performance:{now:()=>agora},
  setTimeout(fn,ms){fila.set(++seq,{fn,quando:agora+ms});return seq},
  clearTimeout(id){fila.delete(id)}};
 runInNewContext(readFileSync(resolve(__dirname,'../src/extrair.js'),'utf8'),ambiente);
 return {
  vigiar:ambiente.Extrair.prazoVisivel,
  evento(nome){window.dispatchEvent(new Event(nome))},
  ocultar(v){document.hidden=v;document.dispatchEvent(new Event('visibilitychange'))},
  avancar(ms){
   agora+=ms;
   for(const [id,{fn,quando}] of fila)if(quando<=agora){fila.delete(id);fn()}
  },
  ativos:()=>fila.size,
 };
}
test('os 90 segundos acumulam somente o tempo ativo, inclusive após várias trocas',()=>{
 const b=bancada();let avisos=0;
 b.vigiar(()=>avisos++);
 b.avancar(45000);b.ocultar(true);b.avancar(121000);b.ocultar(false);
 b.avancar(40000);b.ocultar(false);b.evento('pagehide');b.avancar(180000);b.evento('pageshow');
 b.avancar(4999);assert.equal(avisos,0);
 b.avancar(1);assert.equal(avisos,1);
 b.ocultar(true);b.ocultar(false);b.avancar(90000);
 assert.equal(avisos,1);assert.equal(b.ativos(),0);
});
test('iniciar oculto e encerrar não deixa timers ou ouvintes ativos',()=>{
 const b=bancada();
 b.ocultar(true);
 const cancelar=b.vigiar(()=>assert.fail('expiração indevida'));
 b.avancar(120000);assert.equal(b.ativos(),0);
 b.ocultar(false);assert.equal(b.ativos(),1);
 b.ocultar(true);cancelar();cancelar();
 b.ocultar(false);b.evento('pageshow');assert.equal(b.ativos(),0);
});
