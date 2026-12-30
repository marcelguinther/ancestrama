'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['nucleo','fotos','inclusoes'])require('../src/'+f+'.js');
const base={tipo:'capitulo',titulo:'Um barco à vela',referencia:'Inventário, fólio 6',texto:['A viagem foi registrada.'],ambas:true,revisada:true};
function amostra(){
 const m={raiz:'f1',pessoas:[{id:'f1',nome:'Eva da Costa',vivo:false},{id:'f2',nome:'Lia do Vale',outros_nomes:['Lia Dourada']}],livro:[
  {titulo:'O Vale',texto:['Primeiro trecho.'],imagem:{src:'data:image/jpeg;base64,AA==',legenda:'Primeira',credito:'Exemplo'},
   comparar:{src:'data:image/jpeg;base64,BB==',legenda:'Segunda',credito:'Exemplo'}}]};
 const a={matriz:m,edicoes:{privada:{d:structuredClone(m)},familiar:{d:structuredClone(m)}}};a.edicoes.familiar.d.pessoas.pop();
 const aplicar=(itens,nova=m)=>{
  const plano={edicoes:{privada:structuredClone(a.edicoes.privada.d),familiar:structuredClone(a.edicoes.familiar.d)},fotos:{privada:[],familiar:[]}};
  const resultado=Inclusoes.planejar(a,plano,itens,nova);
  return {resultado,...plano.edicoes};
 };
 return {m,a,aplicar};
}
test('edição isolada preserva o original, a outra foto e a ordem dos capítulos',()=>{
 const {m,aplicar}=amostra(),antes=structuredClone(m);
 const retirar={tipo:'remover',campo:'imagem',i:0,ambas:false,revisada:true};
 const {privada,familiar}=aplicar([retirar,{...base,ambas:false,titulo:'Nota privada'},base]);
 assert.deepEqual(privada.livro[0].imagem,m.livro[0].comparar);
 assert(!privada.livro[0].comparar);assert.deepEqual(familiar.livro[0],m.livro[0]);
 assert.deepEqual(privada.livro.map(c=>c.titulo),['O Vale','Nota privada',base.titulo]);
 assert.deepEqual(familiar.livro.map(c=>c.titulo),['O Vale',base.titulo]);
 assert.deepEqual(m,antes);
});
test('limpa a legenda e conserva o crédito da segunda foto',()=>{
 const {aplicar}=amostra();
 const {privada,familiar}=aplicar([{tipo:'legenda',i:0,campo:'comparar',ambas:true,revisada:true,legenda:'',credito:'Exemplo'}]);
 for(const d of [privada,familiar]){
  assert.equal(d.livro[0].comparar.legenda,'');assert.equal(d.livro[0].comparar.credito,'Exemplo');assert.equal(d.livro[0].imagem.legenda,'Primeira');
 }
});
test('recusa texto não revisado, contatos, caminhos, marcação e título repetido',()=>{
 const {aplicar}=amostra();
 for(const campo of [{revisada:false},{titulo:'O Vale'},{referencia:'  '},{titulo:'<script>'},{texto:['mailto:teste']},{periodo:'file:///tmp/r'},{texto:['A'.repeat(4001)]},{foto:{src:'data:image/jpeg;base64,AA=='}}])
  assert.throws(()=>aplicar([{...base,...campo}]));
 assert.throws(()=>aplicar([base,base]),/título/);
});
test('impede exposição de nomes anteriores, novos e grafias de pessoa protegida sem datas',()=>{
 const {m,aplicar}=amostra(),nova=structuredClone(m);nova.pessoas[1].nome='Rita da Praia';
 for(const nome of ['Rita da Praia','Lia do Vale','Lia%2520Dourada']){
  for(const q of [{...base,referencia:nome},{tipo:'legenda',i:0,campo:'imagem',ambas:true,revisada:true,legenda:'Vista',credito:nome}]){
   assert.throws(()=>aplicar([q],nova),/reservado/);
   assert.doesNotThrow(()=>aplicar([{...q,ambas:false}],nova));
  }
 }
});
test('o destino familiar exige autorização na reprodução original e no recorte',()=>{
 const {aplicar,a}=amostra();a.edicoes.familiar.d.livro[0].imagem.revisado_circulacao=false;
 assert.throws(()=>aplicar([{tipo:'remover',i:0,campo:'imagem',ambas:true,revisada:true}]),/restrição/);
});
test('reconhece nomes entre campos, raiz protegida e contatos em referências',()=>{
 const {a,aplicar}=amostra();
 a.edicoes.familiar.d.pessoas[0].nome='Pessoa reservada';
 for(const q of [{...base, titulo:'Eva da Costa'},{...base,titulo:'Lia',texto:['do Vale']},
  {tipo:'legenda',i:0,campo:'imagem',ambas:true,revisada:true,legenda:'Lia',credito:'Dourada'}])
  assert.throws(()=>aplicar([q]),/reservado/);
 for(const referencia of ['Ver (/Users/teste/foto.jpeg)','//exemplo.invalid/item','(55) 90000-1111'])
  assert.throws(()=>aplicar([{...base,referencia}]),/contatos/);
});
test('ao remover a segunda imagem mantém a legenda do capítulo na primeira',()=>{
 const {a,m,aplicar}=amostra();
 for(const d of [m,a.edicoes.privada.d,a.edicoes.familiar.d]){
  delete d.livro[0].imagem.legenda;d.livro[0].legenda='A vista do porto';
 }
 const retirar={tipo:'remover',i:0,campo:'comparar',ambas:true,revisada:true};
 assert.equal(aplicar([retirar]).familiar.livro[0].imagem.legenda,'A vista do porto');
 a.edicoes.privada.d.livro[0].diagrama='original';
 assert.throws(()=>aplicar([retirar]),/diagrama/);
});

test('grafia reservada anterior continua protegida em novo capítulo',()=>{
 const {m,aplicar}=amostra();
 m.grafias_reservadas_anteriores=['Nome Reservado Antigo'];
 const q={...base,texto:['Com agradecimentos a Nome Reservado Antigo.']};
 assert.throws(()=>aplicar([q]),/reservado/);
 const {privada,familiar}=aplicar([{...q,ambas:false}]);
 assert.match(JSON.stringify(privada),/Nome Reservado Antigo/);
 assert.doesNotMatch(JSON.stringify(familiar),/Nome Reservado Antigo/);
});
