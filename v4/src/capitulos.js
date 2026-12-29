// Composição suplementar do perfil de livro por páginas. Originais não
// editados continuam no PDF de origem, com seus próprios objetos e destinos.
'use strict';
globalThis.Capitulos=(()=>{
 const W=345.12,H=667.92,M=19.5,L=W-2*M,fim=619;
 const tinta='#102f44',cinza='#446171',verde='#006c72',fio='#b7d0d0';
 const exigir=(ok,msg)=>{if(!ok)throw Error(msg)};
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 const seq=n=>String(n).padStart(2,'0');
 const norm=s=>s.normalize('NFC').replace(/[\s\u00ad]+/gu,'').toLowerCase();
 function criar(){
  const pdf=new PDFDocument({autoFirstPage:false,margin:0,info:{Title:'Prova editorial'},lang:'pt-BR'});
  const partes=[];
  const pronto=new Promise((resolve,reject)=>{
   pdf.on('data',b=>partes.push(b));pdf.on('error',reject);
   pdf.on('end',async()=>resolve(new Uint8Array(await new Blob(partes).arrayBuffer())));
  });
  for(const f of ['Arimo400','Arimo700','Barlow'])pdf.registerFont(f,bytes(FONTES[f]));
  return {pdf,pronto};
 }
 function desenhar(a,t,d,ed,mapa){
  const {pdf,pronto}=criar(),blocos=[],links=[],revisoes=[],destinos=new Map();
  const origem=ed.originais,corBase=i=>a.perfil.ramos?.[i]||['Memórias',verde];
  const cap=i=>mapa.paginas[i+4];
  let id=0,y=0,bloco,cor,atual;
  const fonte=(f,z)=>pdf.font(f).fontSize(z);
  function escrever(s,x,topo,z,f='Arimo400',c=tinta,dir=false){
   if(!s)return;
   fonte(f,z);
   const largura=pdf.widthOfString(s);
   exigir(largura<=L+.5&&topo>=0&&topo+z<H,'Texto fora da área de composição. Revise o tamanho da linha.');
   pdf.fillColor(c).text(s,dir?x-largura:x,topo,{lineBreak:false});
  }
  function linhas(s,z,f='Arimo400',largura=L){
   if(!s)return [];
   fonte(f,z);const partes=[];let l='';
   for(const p of s.trim().split(/\s+/u)){
    const nova=l?l+' '+p:p;
    if(pdf.widthOfString(nova)>largura){
     exigir(l&&pdf.widthOfString(p)<=largura,'Uma palavra não cabe na coluna. Revise a grafia.');
     partes.push(l);l=p;
    }else l=nova;
   }
   if(l)partes.push(l);
   return partes;
  }
  function texto(s,z,passo,f='Arimo400',c=tinta){
   for(const l of linhas(s,z,f)){escrever(l,M,y,z,f,c);y+=passo}
  }
  function local(x,topo,w,h,destino){
   links.push({folha:id,rect:[x,H-topo-h,x+w,H-topo],destino});
  }
  function iniciar(pagina,substituir,titulo){
   bloco={pagina,substituir,folhas:[],titulo};blocos.push(bloco);
  }
  function folha(label,c){
   id++;bloco.folhas.push(id);atual={id,label,esperados:[]};revisoes.push(atual);
   pdf.addPage({size:[W,H],margin:0});
   pdf.rect(M,18.75,L,3.75).fill(c);y=29;
  }
  function pagina(i,descricao,continuacao=false){
   const [ramo,hex]=corBase(i);
   exigir(typeof ramo==='string'&&/^#[0-9a-f]{6}$/i.test(hex),'Ramo ou cor incompatível no perfil.');
   cor=hex;
   folha(descricao,cor);
   const c=d.livro[i],n=i+1,paises=c.paises||[];
   const cab=seq(n)+'   /   '+ramo.toLocaleUpperCase('pt-BR')+(continuacao?'   /   CONTINUAÇÃO':'');
   const tam=Math.min(9.75,9.75*(L-26*paises.length)/fonte('Arimo700',9.75).widthOfString(cab));
   exigir(tam>=7,'Nome do ramo extenso demais para o cabeçalho.');
   escrever(cab,M,y,tam,'Arimo700',cor);
   paises.forEach((k,j)=>{
    const src=a.perfil.bandeiras[k];
    exigir(/^data:image\/(?:png|jpeg);base64,/.test(src),'Faltou a bandeira do capítulo.');
    pdf.image(bytes(src.split(',')[1]),W-M-22-25*(paises.length-j-1),y-1,{fit:[22,15],align:'right',valign:'center'});
   });
   const alvo=i>=origem?{folha:1}:{pagina:n<=16?2:3};
   escrever('Sumário',M,642,9.75,'Arimo700',cor);
   local(M,638,54,19,alvo);
   const rotulo=t==='privada'?'Edição privada':'Edição da família';
   escrever(rotulo,(W-fonte('Arimo400',9.75).widthOfString(rotulo))/2,642,9.75,'Arimo400',cinza);
   escrever(seq(n),W-M,642,9.75,'Arimo700',cinza,true);
   y=54;
  }
  function foto(im,altura){
   exigir(/^data:image\/jpeg;base64,/.test(im.src),'Confira o formato JPEG da reprodução incorporada.');
   const b=bytes(im.src.split(',')[1]),[w,h]=Fotos.dimensoes(new Uint8Array(b));
   const alto=Math.min(altura,L*h/w);
   exigir(alto>=12,'A proporção da foto exige revisão editorial.');
   pdf.rect(M,y,L,alto).fill('#e5ecec');
   pdf.image(b,M,y,{fit:[L,alto],align:'center',valign:'center'});
   y+=alto+4;
   for(const [s,f] of [[im.legenda,'Arimo400'],[im.credito,'Arimo700']])if(s){
    texto(s,9.8,12.5,f,cinza);atual.esperados.push(s);y+=2;
   }
   y+=9;
  }
  function titulo(c){
   if(c.periodo){texto(c.periodo,10.25,13,'Arimo700',cor);y+=5}
   const tam=linhas(c.titulo,25,'Barlow').length<=3?25:21;
   texto(c.titulo,tam,tam*1.09,'Barlow');atual.esperados.push(c.titulo);y+=10;
  }
  function capitulo(i,nova){
   const c=d.livro[i],label='Capítulo '+(i+1);
   iniciar(nova?cap(origem):cap(i),!nova,nova?seq(i+1)+' · '+c.titulo:undefined);
   pagina(i,label);destinos.set(i,id);
   if(c.imagem)foto(c.imagem,c.comparar?97:153);
   if(c.comparar)foto(c.comparar,97);
   if(y+linhas(c.titulo,25,'Barlow').length*28+95>fim)pagina(i,label+' · Texto',true);
   titulo(c);
   const proxima=()=>pagina(i,'Continuação do capítulo '+(i+1),true);
   const ref=c.referencia?'Fontes   '+c.referencia:'';
   const espaco=linhas(ref,10).length*13+19+(c.fonteURL?20:0);
   exigir(espaco<fim-130,'A referência exige uma revisão do espaço.');
   const z=12.82,passo=17.45;
   for(const [j,s] of c.texto.entries()){
    const ls=linhas(s,z);
    while(ls.length){
     let n=Math.min(ls.length,Math.floor((fim-y)/passo));
     if(n<Math.min(2,ls.length)||n<ls.length&&ls.length<=4){proxima();continue}
     if(n===ls.length-1)n--;
     if(j===c.texto.length-1&&n===ls.length&&y+passo*n+espaco>fim){
      if(n<=4){proxima();continue}
      n-=3;
     }
     const parte=ls.splice(0,n);
     for(const l of parte){escrever(l,M,y,z);y+=passo}
     atual.esperados.push(parte.join(' '));
     if(ls.length)proxima();
    }
    y+=8;
   }
   if(!ref&&!c.fonteURL)return;
   if(y+espaco>fim+8)proxima();
   pdf.rect(M,y,L,.7).fill(fio);y+=8;
   if(ref){texto(ref,10,13,'Arimo400',cinza);atual.esperados.push(c.referencia)}
   if(c.fonteURL){
    exigir(/^https?:\/\//i.test(c.fonteURL),'O link da fonte não é compatível.');
    escrever('Abrir fonte',M,y+2,10,'Arimo700',cor);
    links.push({folha:id,rect:[M,H-y-16,M+64,H-y],url:c.fonteURL});
   }
  }
  const sumario=[];
  if(ed.novos.length){
   iniciar(cap(0),false,'Sumário · Novos capítulos');
   folha('Sumário · Novos capítulos',verde);
   escrever('SUMÁRIO   /   3 DE 3',M,y,9.75,'Arimo700',verde);
   escrever('Novos capítulos',M,55,26,'Barlow');y=96;
   for(const i of ed.novos){
    const c=d.livro[i],ls=linhas(c.titulo,11.7,'Arimo700',L-29);
    const top=y;escrever(seq(i+1),M,y,12,'Arimo700',verde);
    for(const l of ls){escrever(l,M+27,y,11.7,'Arimo700');y+=15}
    y+=8;pdf.rect(M,y,L,.6).fill(fio);y+=10;
    exigir(y<615,'Encurte os títulos para caber no sumário.');
    atual.esperados.push(c.titulo);sumario.push({i,top,h:y-top});
   }
   escrever('Voltar ao sumário',M,636,10,'Arimo700',verde);local(M,630,110,22,{pagina:2});
   escrever('Fontes e créditos',W-M,636,10,'Arimo700',verde,true);local(W-M-110,630,110,22,{pagina:cap(origem)});
   for(const pagina of [2,3])links.push({pagina,rect:[19,32,160,62],destino:{folha:1}});
  }
  for(let i=0;i<origem;i++){
   if(ed.alterados.has(i))capitulo(i,false);
   for(const q of ed.adicionais.filter(x=>x.i===i)){
    iniciar(cap(i+1),false);pagina(i,'Foto do capítulo '+(i+1));
    const titulo=d.livro[i].titulo;
    texto(titulo,21,23,'Barlow');atual.esperados.push(titulo);y+=12;
    const legenda=linhas(q.imagem.legenda,9.8).length+linhas(q.imagem.credito,9.8,'Arimo700').length;
    foto(q.imagem,fim-y-legenda*12.5-36);
    escrever('Voltar ao capítulo',M,604,10,'Arimo700',cor);
    local(M,600,100,18,{pagina:cap(i)});
   }
  }
  for(const i of ed.novos)capitulo(i,true);
  for(const {i,top,h} of sumario)links.push({folha:1,rect:[M,H-top-h,W-M,H-top+3],destino:{folha:destinos.get(i)}});
  pdf.end();
  return {pronto,links,blocos,revisoes};
 }
 async function editar(a,t,d,ed,mapa){
  if(!ed.acoes.length)return;
  const {pronto,links,blocos,revisoes}=desenhar(a,t,d,ed,mapa);
  const anterior=mapa.pdf,novo=await pronto;
  const montado=await Enxerto.editar(anterior,novo,blocos,links);
  const antes=Enxerto.abrir(anterior),depois=Enxerto.abrir(montado);
  const ordem=[],folhas=[],remapeadas=[];
  for(const p of antes.paginas){
   const n=p.indice+1;
   for(const b of blocos)if(b.pagina===n&&!b.substituir)ordem.push(...b.folhas);
   remapeadas[n]=ordem.length+1;
   const troca=blocos.find(b=>b.pagina===n&&b.substituir);
   ordem.push(...(troca?.folhas||[0]));
   exigir(depois.paginas[remapeadas[n]-1]?.r.id===p.r.id,'Um destino mudou na montagem editorial.');
  }
  exigir(ordem.length===depois.paginas.length&&ordem.length<=1500,'Paginação final inconsistente.');
  ordem.forEach((n,i)=>{if(n)folhas[n]=i+1});
  mapa.paginas=mapa.paginas.map(n=>remapeadas[n]);
  mapa.paginasExtras=mapa.paginasExtras.map(v=>v.map(n=>remapeadas[n]));
  mapa.trechos=mapa.trechos.map(v=>({...v,pagina:remapeadas[v.pagina]}));
  mapa.revisoes=revisoes.map(r=>({...r,pagina:folhas[r.id]}));
  mapa.pdf=montado;
 }
 function conferir(textos,mapa){
  for(const {pagina,esperados} of mapa.revisoes||[]){
   const impresso=norm(textos[pagina-1]);
   for(const s of esperados)exigir(impresso.includes(norm(s)),'Texto ou legenda não confirmado na página '+pagina+'. Revise os caracteres e a fonte.');
  }
 }
 return {editar,conferir};
})();
