// Transformação de trechos literais do leitor conhecido. A oficina não carrega
// scripts importados e nunca injeta texto editorial dentro de código.
'use strict';
globalThis.LeitorMiolo=(()=>{
 function midiaEditorial(c){
  const i=book.indexOf(c);
  function quadro(im,chave){
   const alt=im.legenda||'Foto do capítulo '+(i+1);
   return '<figure><button class="fotozoom" data-foto-local="'+i+'-'+chave+'"><img class="original" alt="'+esc(alt)+'" src="'+im.src+'"></button>'+
    (im.legenda||im.credito?'<figcaption>'+esc([im.legenda,im.credito].filter(Boolean).join(' · '))+'</figcaption>':'')+'</figure>';
  }
  if(!revisados.includes(i)&&i<quantidadeOriginal)return arteAprovada(c);
  if(!c.imagem)return '';
  return quadro(c.imagem,'imagem')+(c.comparar?quadro(c.comparar,'comparar'):'');
 }
 function anexos(c){
  const i=book.indexOf(c);
  return (c.fotosAdicionais||[]).map((im,j)=>'<figure><button class="fotozoom" data-foto-local="'+i+'-'+j+'"><img class="original" src="'+im.src+'" alt="'+esc(im.legenda)+'"></button><figcaption>'+esc([im.legenda,im.credito].filter(Boolean).join(' · '))+'</figcaption></figure>').join('');
 }
 function ampliarLocal(e){
  const botao=e.target.closest('[data-foto-local]');if(!botao)return;
  const [i,k]=botao.dataset.fotoLocal.split('-'),c=D.livro[+i];
  const im=/^\d+$/.test(k)?c.fotosAdicionais[+k]:c[k];
  const g=document.querySelector('dialog'),fechar=document.createElement('button'),p=document.createElement('p'),img=new Image();
  fechar.className='fecha';fechar.textContent='×';fechar.setAttribute('aria-label','Fechar');
  fechar.onclick=()=>g.close();p.textContent=[im.legenda,im.credito].filter(Boolean).join(' · ');
  img.src=im.src;img.alt=im.legenda||'Foto do capítulo '+(+i+1);
  g.classList.add('zoomdoc');g.replaceChildren(fechar,p,img);g.showModal();
 }
 function completarSumario(){
  // A terceira folha ocupa a posição 3. Todos os capítulos originais, as
  // notas e o anexo exclusivo passam a ter um índice novo.
  const mover=i=>i<3?i:i<quantidadeOriginal+3?i+1:i+1+book.length-quantidadeOriginal;
  for(let i=0;i<parts.length;i++){
   parts[i]=parts[i].replace(/href="#pag(\d+)" data-fol="\1"/g,(_,k)=>{
    const alvo=mover(+k);return 'href="#pag'+alvo+'" data-fol="'+alvo+'"';
   });
   if(i===1||i===2)parts[i]=parts[i].replace(' de 2</div>',' de 3</div>').replace('</article>',
    '<div class="indexnav">'+contents(3,'Novos capítulos →')+'</div></article>');
   if(i>=quantidadeOriginal+3&&i<book.length+3)parts[i]=parts[i].replace(/<footer>.*?<\/a>/,'<footer>'+contents(3,'Sumário'));
  }
  const itens=book.slice(quantidadeOriginal).map((c,j)=>{
   const n=quantidadeOriginal+j+1;
   return contents(n+3,'<b>'+seq(n)+'</b><span>'+esc(c.titulo)+'</span>');
  }).join('');
  for(let i=quantidadeOriginal+3;i<book.length+3;i++){
   parts[i]=parts[i].replace(/<details class="docsweb">[\s\S]*?<\/details>/,'');
  }
  parts.splice(3,0,start('#006c72','bindex')+'<div class="btag">Sumário &nbsp; / &nbsp; 3 de 3</div><h2>Novos capítulos</h2><div class="brows">'+itens+'</div><div class="indexnav">'+contents(2,'← Voltar ao sumário')+contents(book.length+4,'Fontes e créditos')+'</div></article>');
 }
 function aplicar(par,ed){
  if(!ed.acoes.length)return par;
  const chaves=['inicio','meio','fim'],erro=()=>{throw Error('A navegação deste leitor exige outra revisão editorial.')};
  const trocar=(alvo,trecho)=>{
   const partes=chaves.filter(k=>par[k].includes(alvo));if(partes.length!==1)erro();
   const k=partes[0];if(par[k].split(alvo).length!==2)erro();
   par[k]=par[k].replace(alvo,()=>trecho);
  };
  const n=ed.originais;
  trocar('const media=c=>','const quantidadeOriginal='+n+',revisados='+JSON.stringify([...ed.alterados])+';\nconst arteAprovada=c=>');
  trocar('const bot=(n,desc)=>',midiaEditorial.toString()+'\n'+anexos.toString()+'\nconst bot=(n,desc)=>');
  trocar('+media(a)+','+midiaEditorial(a)+');
  trocar(".join('')+'<div class=\"ref\"><b>Fontes", ".join('')+anexos(a)+'<div class=\"ref\"><b>Fontes");
  trocar('function mostraLivro(){',"document.querySelector('#v-livro').addEventListener('click',"+ampliarLocal.toString()+");\nfunction mostraLivro(){");
  if(ed.novos.length){
   trocar(n+' capítulos</div>',par.d.livro.length+' capítulos</div>');
   trocar('const n=j+1,[label,co]=bookGroup(n);',"const n=j+1,[label,co]=n>quantidadeOriginal?['Memórias','#006c72']:bookGroup(n);");
   trocar('PAG=parts;return parts','('+completarSumario.toString()+')();PAG=parts;return parts');
   trocar('irPagina(folha?folha+1:3)','irPagina(folha?folha+1:4)');
   trocar('irPagina(folha>18?2:1)','irPagina(folha>='+String(n+4)+'?3:folha>19?2:1)');
  }
  return par;
 }
 return {aplicar};
})();
