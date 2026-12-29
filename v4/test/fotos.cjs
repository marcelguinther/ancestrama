'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path');
require('../src/fotos.js');require('../src/acabamento.js');
test('centraliza a nova imagem sem esticar ou cortar',()=>{
 const stream='q\n100 0 0 -80 20 110 cm\n/G3 gs\n/X20 Do\nQ\n';
 const foto={largura:80,altura:160};
 assert.match(Fotos.ajustar(stream,'/X20',foto),/40\.00000 0 0 -80\.00000 50\.00000 110\.00000 cm/);
 assert.match(Fotos.ajustar(stream,'/X20',{largura:200,altura:80}),/100\.00000 0 0 -40\.00000 20\.00000 90\.00000 cm/);
 assert.throws(()=>Fotos.ajustar(stream,'/X2',foto),/moldura/);
 assert.throws(()=>Fotos.ajustar(stream.repeat(2),'/X20',foto),/moldura/);
});
test('numeração física só muda no rodapé reconhecido',()=>{
 const s='(99) Tj\nBT 1 0 0 1 309.88 26.91998 Tm /F2+0 11 Tf 13.2 TL (99) Tj T* ET\n';
 const n=Acabamento.rodape(s,99,101);
 assert(n.startsWith('(99) Tj'));assert(n.endsWith('(101) Tj T* ET\n'));assert(n.includes('302.8800'));
 assert.throws(()=>Acabamento.rodape(s,98,100),/numeração/);
 assert.throws(()=>Acabamento.rodape(s+'(99) Tj',99,101),/numeração/);
});
test('ASCII85 recusa final ausente e grupos inválidos',()=>{
 const d=s=>Acabamento.ascii85(Buffer.from(s));
 assert.equal(Buffer.from(d('87cURD_*#TDfTZ)+T~>')).toString(),'Hello, world!');
 assert.deepEqual([...d('z~>')],[0,0,0,0]);
 for(const s of ['!', 'z!~>','!!z~>','uuuuu~>'])assert.throws(()=>d(s));
});
test('arquivo inválido e autorização sem prévia são recusados',()=>{
 assert.throws(()=>Fotos.dimensoes(new Uint8Array(300)),/JPEG/);
 assert.throws(()=>Fotos.aplicar({matriz:{livro:[]}},null,[{i:0,foto:{src:'imagem'},revisada:true,ambas:true}]),/autorização/);
});
test('a oficina confere público, imagem e conflito de texto em memória e sem rede',async t=>{
 const b=await chromium.launch({channel:'chrome'});t.after(()=>b.close());
 const p=await b.newPage({offline:true,viewport:{width:320,height:650}});
 const erros=[];p.on('pageerror',e=>erros.push(e.message));
 await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href);
 const resultado=await p.evaluate(async()=>{
  const falhou=f=>{try{f();return false}catch{return true}};
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=56;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ad6820';ctx.fillRect(0,0,38,42);
  const png=Uint8Array.from(atob(canvas.toDataURL().split(',')[1]),c=>c.charCodeAt(0));
  const arquivo=new File([png,'SOMENTE_PRIVADA'],'nome-reservado.png',{type:'image/png'});
  const foto=await Fotos.preparar(arquivo);
  const src=canvas.toDataURL('image/jpeg');
  const c={titulo:'Um vale',texto:['Primeira leitura.','Outro parágrafo.'],imagem:{src,legenda:'Margem',credito:'Coleção fictícia'}};
  const matriz={livro:[c]},a={matriz,edicoes:{familiar:{d:structuredClone(matriz)},privada:{d:structuredClone(matriz)}}};
  const plano=()=>({edicoes:{familiar:structuredClone(matriz),privada:structuredClone(matriz)}});
  const troca={i:0,foto,ambas:false,revisada:true},priv=plano(),duas=plano();
  Fotos.aplicar(a,priv,[troca]);Fotos.aplicar(a,duas,[{...troca,ambas:true}]);
  const casos=[priv.edicoes.familiar.livro[0].imagem.src===src,priv.edicoes.privada.livro[0].imagem.src===foto.src,
   duas.edicoes.familiar.livro[0].imagem.src===foto.src,duas.edicoes.privada.livro[0].imagem.credito===c.imagem.credito,
   !atob(foto.src.split(',')[1]).includes('SOMENTE_PRIVADA'),foto.largura===48&&foto.altura===56,
   falhou(()=>Fotos.aplicar(a,plano(),[troca,troca])),falhou(()=>Fotos.aplicar(a,plano(),[{...troca,revisada:false}])),
   falhou(()=>Fotos.aplicar(a,plano(),[{...troca,foto:{...foto}}]))];
  a.edicoes.familiar.d.livro[0].imagem.credito='Outro crédito';
  casos.push(falhou(()=>Fotos.aplicar(a,plano(),[{...troca,ambas:true}])));
  a.edicoes.familiar.d=structuredClone(matriz);
  const avulso={titulo:'Estampa',imagem:{src},legenda:'Margem direita'};
  for(const d of [a.matriz,a.edicoes.privada.d,a.edicoes.familiar.d])d.livro.push(structuredClone(avulso));
  a.edicoes.familiar.d.livro[1].legenda='Margem esquerda';
  const outro=Fotos.alvos(a)[1];
  casos.push(!outro.ambas&&outro.legenda===avulso.legenda);
  const div=Oficina.abrir('Ensaio'),det=Oficina.el(div,'details','','atualizacao');det.open=true;
  const ui=RevisaoMiolo.montar(det,a,()=>{});
  const texto=det.querySelector('textarea');texto.value='Nova leitura.';texto.dispatchEvent(new Event('input'));
  casos.push(falhou(()=>ui.preparar(matriz)));
  det.querySelector('.miolo button').click();
  casos.push(ui.preparar(matriz).matriz.livro[0].texto[0]==='Nova leitura.',c.texto[0]==='Primeira leitura.');
  const outra=structuredClone(matriz);outra.livro[0].texto[0]='Terceira proposta.';
  casos.push(falhou(()=>ui.preparar(outra)));
  ui.limpar();casos.push(ui.preparar(matriz).matriz.livro[0].texto[0]===c.texto[0]);
  const velha={capa:{privada:false,imagem:'data:image/png;base64,'+Livro.base64(new Uint8Array(await arquivo.arrayBuffer()))}};
  Livro.midia(velha);casos.push(!atob(velha.capa.imagem.split(',')[1]).includes('SOMENTE_PRIVADA'));
  return casos;
 });
 assert.deepEqual(erros,[]);assert.deepEqual(resultado,Array(17).fill(true));
});
test('o índice desloca páginas sem renumerar capítulos e números de atos',()=>{
 const mapa=[0,1,2,3,4,7,8,9];
 const linha=n=>'BT 1 0 0 1 317.84 459.47 Tm /F3+0 15 Tf 18 TL ('+n+') Tj T* ET';
 const texto=linha(6)+'\n'+linha(7);
 assert.equal(Acabamento.indice(texto,6,mapa),[8,9].map(n=>linha(n).replace('317.84','317.8400')).join('\n'));
 assert.throws(()=>Acabamento.indice(linha(6),6,mapa),/completo/);
 const antes='Ato 6 / cap. 05 6 Outra 7 Fim 5',depois='Ato 6 / cap. 05 8 Outra 9 Fim 7';
 Acabamento.conferirIndice(antes,depois,5,mapa);
 Acabamento.conferirIndice(antes.replace('Fim',''),depois.replace('Fim',''),5,mapa);
 assert.throws(()=>Acabamento.conferirIndice(antes,depois.slice(0,-1)+'8',5,mapa));
 assert.throws(()=>Acabamento.conferirIndice(antes,depois.replace('Ato 6','Ato 8'),5,mapa));
});
