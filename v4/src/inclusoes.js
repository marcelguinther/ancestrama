// Propostas editoriais avulsas. Cada recorte recebe somente os campos
// necessários à apresentação. Não importar JSON arbitrário como uma aprovação.
'use strict';
globalThis.Inclusoes=(()=>{
 const exigir=(ok,msg)=>{if(!ok)throw Error(msg)};
 const publico=x=>x&&!x.privada&&!x.privado&&!x.reservado&&x.revisado_circulacao!==false;
 function texto(s,max,obrigatorio=true){
  exigir(typeof s==='string'&&s.length<=max&&!/[<>\x00-\x1f\u202a-\u202e\u2066-\u2069]/u.test(s)&&
    !/(?:[a-z]+:\/\/|(?:mailto|javascript|data|file|tel):|www\.|[\w.]+@[\w.-]+|(?:^|[\s("\'])(?:\.\.\/|\/(?:Users|home|tmp|private|var)\/|[a-z]:[\\/])|\/\/|\\\\|\(?\d{2}\)?\s*\d{4,5}[- ]\d{4}\b)/i.test(s),
    'Revise o tamanho e retire links, contatos, caminhos ou marcações do texto editorial.');
  const valor=s.normalize('NFC').trim().replace(/\s+/gu,' ');
  exigir(!obrigatorio||valor,'Preencha os campos da proposta antes de confirmar.');
  return valor;
 }
 function conferir(q){
  exigir(q?.revisada===true&&typeof q.ambas==='boolean','Confirme a proposta e o público da alteração.');
  const item={tipo:q.tipo,ambas:q.ambas};
  if(q.tipo==='capitulo'){
   item.titulo=texto(q.titulo,95);
   item.periodo=texto(q.periodo||'',65,false);
   item.referencia=texto(q.referencia,600);
   exigir(Array.isArray(q.texto)&&q.texto.length>0&&q.texto.length<=40,'Use de um a 40 parágrafos por capítulo.');
   item.texto=q.texto.map(s=>texto(s,4000));
  }else{
   exigir(Number.isInteger(q.i)&&q.i>=0&&['adicionar','remover','legenda'].includes(q.tipo),'Selecione um capítulo e uma operação.');
   item.i=q.i;
   if(q.tipo!=='adicionar'){
    exigir(['imagem','comparar'].includes(q.campo),'Escolha a imagem original.');
    item.campo=q.campo;
   }
  }
  if(q.tipo==='adicionar'||q.tipo==='capitulo'&&q.foto){
   exigir(Fotos.preparada(q.foto),'Prepare e confira uma nova foto.');
   item.imagem={src:q.foto.src,legenda: texto(q.legenda,220),credito:texto(q.credito,160)};
  }else if(q.tipo==='legenda'){
   item.legenda=texto(q.legenda,220,false);item.credito=texto(q.credito,160,false);
  }else exigir(!q.foto&&!q.legenda&&!q.credito,'Há dados de foto pendentes. Revise a operação.');
  return item;
 }
 function planejar(a,plano,propostas,nova){
  const resultado={},familia=plano.edicoes.familiar,visiveis=new Map(familia.pessoas.map(p=>[p.id,p.nome]));
  const sigilo=[...a.matriz.pessoas,...nova.pessoas].filter(p=>
    (Nucleo.reservado(p)||p.reservado||visiveis.get(p.id)!==p.nome)).map(p=>({...p,vivo:true}));
  const itens=propostas.map(conferir);
  exigir(itens.filter(q=>q.tipo==='capitulo').length<=8,'Inclua até oito capítulos por prova.');
  exigir(itens.filter(q=>q.tipo==='adicionar').length<=24,'Inclua até 24 fotos adicionais por prova.');
  const total=itens.reduce((n,x)=>n+(x.imagem?.src.length||0),0)+plano.fotos.privada.reduce((n,x)=>n+x.foto.src.length,0);
  exigir(total<=32*1024*1024,'As fotos preparadas ultrapassam 32 MiB. Escolha cópias menores.');
  const alvos=Fotos.alvos(a);
  for(const q of itens)if(q.ambas){
   const foto=q.imagem||q;
   const visivel=[foto.legenda,foto.credito,q.periodo,q.titulo,...(q.texto||[]),q.referencia].filter(Boolean);
   Nucleo.conferirNomes([visivel.join(' '),visivel],sigilo,[
    ...(a.matriz.grafias_reservadas_anteriores??[]),...(nova.grafias_reservadas_anteriores??[])
   ]);
  }
  for(const t of ['familiar','privada']){
   const original=a.edicoes[t].d.livro,livro=plano.edicoes[t].livro;
   const ed=resultado[t]={alterados:new Set(),adicionais:[],novos:[],acoes:[],originais:original.length};
   const usados=new Set(),retiradas=[];
   for(const q of itens){
    if(t==='familiar'&&!q.ambas)continue;
    if(q.tipo==='capitulo'){
     exigir(!livro.some(c=>c.titulo.trim().toLocaleLowerCase('pt-BR')===q.titulo.toLocaleLowerCase('pt-BR')),'Escolha um título de capítulo que ainda não exista.');
     const {titulo,periodo,referencia}=q;
     const c={titulo,periodo,referencia,texto:[...q.texto],fontes:[],pessoas:[],paises:[]};
     if(q.imagem)c.imagem={...q.imagem};
     ed.novos.push(livro.length);livro.push(c);
    }else{
     const {i,campo}=q,c=livro[i],m=a.matriz.livro[i];
     exigir(m&&original[i]?.titulo===m.titulo&&(t==='privada'||publico(m)&&publico(original[i])),'Capítulo fora do recorte autorizado.');
     if(q.tipo==='adicionar'){
      (c.fotosAdicionais??=[]).push({...q.imagem});
      ed.adicionais.push({i,imagem:q.imagem});
     }else{
      exigir(!c.diagrama,"Preserve o diagrama deste capítulo. Use uma foto adicional em página própria.");
      const alvo=alvos.find(x=>x.i===i&&x.campo===campo);
      exigir(alvo&&(t==='privada'||alvo.ambas)&&!usados.has(i+campo),'Imagem ausente, repetida ou com restrição de circulação.');
      exigir(!plano.fotos[t].some(x=>x.i===i&&x.campo===campo&&q.tipo==='remover'),'Retire a substituição antes de remover a mesma foto.');
      usados.add(i+campo);ed.alterados.add(i);
      if(q.tipo==='remover')retiradas.push([i,campo]);
      else{
       exigir(q.legenda!==(alvo.legenda||'')||q.credito!==(alvo.im.credito||''),'A legenda e o crédito continuam iguais.');
       c[campo]={...c[campo],legenda:q.legenda,credito:q.credito};
      }
      if(!c.diagrama&&campo==='imagem')delete c.legenda;
     }
    }
    ed.acoes.push(q);
   }
   for(const [i,campo] of retiradas)delete livro[i][campo];
   for(const i of ed.alterados){
    const c=livro[i];
    if(c.imagem&&c.legenda){
     c.imagem.legenda??=c.legenda;
     delete c.legenda;
    }
    if(!c.imagem&&c.comparar){c.imagem=c.comparar;delete c.comparar}
   }
  }
  return resultado;
 }
 return {conferir,planejar};
})();
