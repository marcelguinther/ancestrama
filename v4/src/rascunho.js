// Rascunho privado da oficina. O arquivo contém a sessão de trabalho e a
// referência ao acervo, com uma soma de verificação contra alterações acidentais.
'use strict';
globalThis.Rascunho=(()=>{
 const formato='ancestrama.rascunho/1',MiB=1024*1024;
 const limite=104*MiB,limiteFotos=32*MiB,utf8=new TextEncoder();
 const erroFormato='Formato ou versão de rascunho privado incompatível.';
 const erroSelo='Abra o mesmo pacote editorial e comprovante usados para criar o rascunho.';
 const tipos=['familiar','privada'],digest=s=>typeof s==='string'&&/^[a-f\d]{64}$/.test(s);
 const exigir=(ok,msg=erroFormato)=>{if(!ok)throw Error(msg)};
 const objeto=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function campos(x,obrigatorios,opcionais=[],msg=erroFormato){
  exigir(objeto(x)&&obrigatorios.every(k=>Object.hasOwn(x,k))&&
   Object.keys(x).every(k=>obrigatorios.includes(k)||opcionais.includes(k)),msg);
 }
 function seloCompleto(s){
  campos(s,['formato','matriz','zip',...tipos],['perfil'],erroSelo);
  exigir(s.formato==='ancestrama.edicoes/1'&&digest(s.matriz)&&digest(s.zip)&&
   (!Object.hasOwn(s,'perfil')||digest(s.perfil)),erroSelo);
  const selo={formato:s.formato,matriz:s.matriz,zip:s.zip};
  if(s.perfil)selo.perfil=s.perfil;
  for(const t of tipos){
   const p=s[t];
   campos(p,['html','pdf'],['poster'],erroSelo);
   exigir(digest(p.html)&&digest(p.pdf)&&(!Object.hasOwn(p,'poster')||digest(p.poster)),erroSelo);
   selo[t]={html:p.html,pdf:p.pdf};
   if(p.poster)selo[t].poster=p.poster;
  }
  return selo;
 }
 function json(x){
  try{
   return JSON.stringify(x,(_,v)=>{
    if(typeof v==='number'&&!Number.isFinite(v))throw Error();
    return v;
   });
  }catch{throw Error(erroFormato)}
 }
 const camposPropostas={
  adicionar:['i','foto','legenda','credito'],remover:['i','campo'],legenda:['i','campo','legenda','credito'],
  capitulo:['titulo','texto','referencia']
 };
 function estrutura(d,a,salvando){
  campos(d,['matriz','fotos','propostas']);
  const {matriz,fotos,propostas}=d;
  const maxAlvos=a.matriz.livro.length*2;
  exigir(objeto(matriz)&&Array.isArray(matriz.pessoas)&&Array.isArray(matriz.livro)&&
   Array.isArray(fotos)&&fotos.length<=maxAlvos&&Array.isArray(propostas)&&propostas.length<=maxAlvos+32);
  exigir(utf8.encode(json(matriz)).length<=Projeto.limites.arquivo,'Use uma matriz de até 64 MiB no rascunho.');
  let total=0;
  function foto(x){
   campos(x,['src','largura','altura']);
   exigir(typeof x.src==='string'&&x.src.startsWith('data:image/jpeg;base64,')&&
    [x.largura,x.altura].every(n=>Number.isInteger(n)&&n>=1&&n<=3000));
   exigir(!salvando||Fotos.preparada(x),'Prepare a prévia da foto na oficina antes de salvar.');
   total+=x.src.length;
   exigir(total<=limiteFotos,'As fotos preparadas ultrapassam 32 MiB. Escolha cópias menores.');
   return x;
  }
  const trocas=fotos.map(q=>{
   campos(q,['i','foto','ambas',...(salvando?[]:['campo'])],salvando?['campo','revisada']:[]);
   const {i,campo='imagem',ambas}=q;
   exigir(Number.isInteger(i)&&i>=0&&['imagem','comparar'].includes(campo)&&typeof ambas==='boolean');
   return {i,campo,ambas,foto:foto(q.foto)};
  });
  const itens=propostas.map(q=>{
   exigir(objeto(q)&&typeof q.tipo==='string'&&Object.hasOwn(camposPropostas,q.tipo));
   const requeridos=['tipo','ambas',...camposPropostas[q.tipo]];
   const opcionais=q.tipo==='capitulo'?['periodo','foto','legenda','credito']:[];
   campos(q,requeridos,[...opcionais,...(salvando?['revisada']:[])]);
   exigir(typeof q.ambas==='boolean');
   const item={};
   for(const k of [...requeridos,...opcionais]){
    if(!Object.hasOwn(q,k)||salvando&&opcionais.includes(k)&&(q[k]===undefined||k==='foto'&&q[k]===null))continue;
    item[k]=k==='foto'?foto(q[k]):q[k];
   }
   return item;
  });
  return {matriz,fotos:trocas,propostas:itens};
 }
 function conferirAlteracoes(a,{matriz,fotos,propostas}){
  // O planejador exige aceite. Use cópias internas para só validar a proposta.
  // A retomada devolve os itens sem aceite para revisão humana na interface.
  const revisada=q=>({...q,revisada:true});
  const plano=Atualizar.planejar(a,matriz);
  plano.fotos=Fotos.aplicar(a,plano,fotos.map(revisada));
  Inclusoes.planejar(a,plano,propostas.map(revisada),matriz);
 }
 async function salvar(a,trabalho){
  const selo=seloCompleto(a?.selo),dados=estrutura(trabalho,a,true);
  conferirAlteracoes(a,dados);
  const bytes=utf8.encode(json({formato,selo,dados}));
  const chave=',"sha256":"',fim='"}\n';
  exigir(bytes.length-1+chave.length+64+fim.length<=limite,'O rascunho privado ultrapassa 104 MiB.');
  const sha256=await Acervo.sha(bytes);
  return new Blob([bytes.subarray(0,-1),chave+sha256+fim],{type:'application/json'});
 }
 async function abrir(a,file){
  const atual=seloCompleto(a?.selo);
  exigir(Number.isSafeInteger(file?.size)&&file.size>0&&file.size<=limite,'Escolha um rascunho privado de até 104 MiB.');
  let doc;
  try{
   const bytes=new Uint8Array(await file.arrayBuffer());
   exigir(bytes.length===file.size);
   doc=Verificar.lerDados(Acervo.texto(bytes));
  }catch{throw Error('O JSON do rascunho está inválido ou contém chaves repetidas.')}
  campos(doc,['formato','selo','dados','sha256']);
  exigir(doc.formato===formato&&digest(doc.sha256));
  const selo=seloCompleto(doc.selo);
  exigir(json(selo)===json(atual),erroSelo);
  exigir(doc.sha256===await Acervo.sha(utf8.encode(json({formato,selo,dados:doc.dados}))),
   'A soma de verificação do rascunho diverge. Confira o arquivo salvo.');
  const dados=estrutura(doc.dados,a,false);
  for(const item of [...dados.fotos,...dados.propostas]){
   if(item.foto)item.foto=await Fotos.restaurar(item.foto);
  }
  conferirAlteracoes(a,dados);
  return dados;
 }
 return Object.freeze({salvar,abrir});
})();
