'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/campanhas.js');
const tarefa = (ramo, canal='local', id='ler', mais={}) => ({
 id, ramo, canal, pergunta:'Quem declarou em '+ramo+'?', acao:'Ler '+id, teste:'Confrontar os pais', impacto:4, ...mais
});
function campanha(tarefas, registros=[]) {
 return {fila:{objetivo:'Conferir filiação', tarefas},registros};
}
function rodada(...todas) {
 const mapa = new Map(todas.map((c,i)=>[String(i),c]));
 const antes = structuredClone(mapa);
 const plano = Campanhas.paralelas(mapa);
 assert.deepEqual(mapa,antes);
 return plano;
}
test('IDs locais podem coincidir e leituras locais independentes cabem no mesmo lote',()=>{
 const a = campanha([tarefa('Rio')]), b = campanha([tarefa('Serra')]);
 const plano = rodada(a,b);
 assert.deepEqual(plano.lote.map(t=>t.nome),['0','1']);
 assert.equal(rodada(a,a).lote.length,1);
 assert.equal(rodada(a,a).repetidas.length,1);
 assert.equal(rodada(...Array.from({length:7},(_,i)=>campanha([tarefa('R'+i)]))).lote.length,4);
});
test('a segunda via libera o canal externo para o ramo sem alternativa',()=>{
 const a = campanha([tarefa('Vale','Arquivo'),tarefa('Vale','paróquia','outra')]);
 const b = campanha([tarefa('Rio',' ARQUIVO ')]);
 const resultado = rodada(a,b);
 assert.deepEqual(resultado.lote.map(t=>t.tarefa.canal).sort(),['arquivo','paróquia']);
 assert.equal(rodada(campanha([a.fila.tarefas[0]]),b).lote.length,1);
});
test('um mesmo ramo recebe uma tarefa e as dependências atravessam ramos',()=>{
 const a=campanha([tarefa('Vale'),tarefa('Vale','arquivo','b'),tarefa('Rio','livro','c',{depende:'ler'})]);
 assert.equal(rodada(a).lote.length,1);
 a.registros.push({id:'ler',resultado:'inspecionar'});
 assert.deepEqual(rodada(a).lote.map(x=>x.tarefa.id),['b']);
 a.registros.push({id:'ler',resultado:'confirmado'});
 assert.equal(rodada(a).lote.length,2);
});
test('não renova a mesma consulta encerrada ou bloqueada e propõe alternativas',()=>{
 const a=campanha([tarefa('Vale','arquivo')],[{id:'ler',resultado:'bloqueado'}]);
 const b=campanha([tarefa('Vale',' ARQUIVO ')]);
 const plano=rodada(a,b);
 assert.equal(plano.lote.length,0);
 assert.equal(plano.repetidas[0].registrada,true);
 assert.ok(plano.alternativas[0].rotas.some(x=>x.id==='custodia'));
 a.registros.push({id:'ler',resultado:'reabrir'});
 assert.equal(rodada(a,b).lote.length,1);
});
test('suspensão num ramo vale para outras campanhas e canais normalizados',()=>{
 const a=campanha([tarefa('Vale','cartório')],[{id:'ler',resultado:'suspenso'}]);
 const b=campanha([tarefa('Rio',' CARTÓRIO '.normalize('NFD'))]);
 assert.equal(rodada(a,b).lote.length,0);
 assert.throws(()=>Campanhas.paralelas(new Map(),0),/limite/);
});
