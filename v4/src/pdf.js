// Roda exclusivamente no documento de impressão, com origem opaca e sem rede.
(async()=>{
 'use strict';
 const avisos=new Set();
 const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
 const px=.75, largura=345.12, altura=667.92, util=altura-52;
 const rgb=s=>(s.match(/\d+/g)||[]).slice(0,3).map(Number);
 const pdf=new PDFDocument({autoFirstPage:false,margin:0,pdfVersion:'1.7',lang:'pt-BR',tagged:true,displayTitle:true,
  info:{Title:document.title,Subject:edicao,Creator:'Ancestrama 4.4.1'}});
 const livro={tipo:'Document',tag:pdf.struct('Document')};
 pdf.addStructure(livro.tag);
 function estrutura(pai,tipo,opcoes){
  if(!pai)return null;
  const tag=pdf.struct(tipo,opcoes);
  pai.tag.add(tag);
  return {tipo,tag};
 }
 function artefato(desenhar,tipo='Layout'){
  return (...args)=>{
   pdf.markContent('Artifact',{type:tipo});
   desenhar(...args);
   pdf.endMarkedContent();
  };
 }
 function marcado(no,desenhar){
  return no?(...args)=>no.tag.add(()=>desenhar(...args)):artefato(desenhar);
 }
 const chunks=[];
 const pronto=new Promise((resolve,reject)=>{
  pdf.on('error',reject);pdf.on('data',x=>chunks.push(x));
  pdf.on('end',()=>resolve(new Blob(chunks).arrayBuffer()));
 });
 for(const [name,b] of Object.entries(FONTES))pdf.registerFont(name,bytes(b));
 const style=document.createElement('style');
 // A mesma folha do leitor define a geometria de impressão.
 for(const sheet of [...document.styleSheets])for(const r of [...sheet.cssRules]){
  if(r instanceof CSSMediaRule) {
   if(r.conditionText==='print')r.media.mediaText='all';
   else r.media.mediaText='not all';
  }
 }
 style.textContent=[400,700].map(w=>'@font-face{font-family:Arimo;src:url(data:font/ttf;base64,'+FONTES['Arimo'+w]+');font-weight:'+w+'}').join('')+
  'body{font-family:Arimo,sans-serif}#impressao> *{width:305.12pt;display:flow-root}#impressao>.capa{width:345.12pt;display:flex}#impressao>.ramo-pdf{width:1250pt}#impressao{width:1250pt}';
 document.head.append(style);
 imprimir();
 const root=document.getElementById('impressao');
 await Promise.all([...root.querySelectorAll('img')].map(img=>img.decode()));
 for(const retrato of root.querySelectorAll('svg image')){
  const src=retrato.getAttribute('href')||'';
  if(!/^data:image\/(gif|webp);base64,/.test(src))continue;
  const img=new Image();img.src=src;await img.decode();
  const tela=document.createElement('canvas');tela.width=img.naturalWidth;tela.height=img.naturalHeight;
  tela.getContext('2d').drawImage(img,0,0);
  retrato.setAttribute('href',tela.toDataURL('image/png'));
 }
 root.getBoundingClientRect();
 await document.fonts.ready;
 if(!root.querySelector('.ramo-pdf svg')||!root.querySelector('.leituras'))throw Error('A árvore ou as fontes estão ausentes.');
 const bounds=el=>el.getBoundingClientRect();
 const fonte=s=>s.fontFamily.includes('Barlow')?'Barlow':Number(s.fontWeight)>=600?'Arimo700':'Arimo400';
 const painter=document.createElement('canvas').getContext('2d');
 const flags=/[\u{1F1E6}-\u{1F1FF}]{2}/gu;
 const sigla=x=>Array.from(x,c=>String.fromCharCode(c.codePointAt(0)-127397)).join('');
 const soBandeiras=s=>/^(?:[\u{1F1E6}-\u{1F1FF}]+\s*)+$/u.test(s);
 const frase=s=>(s||'').replace(/\s+/g,' ').trim();
 function descreverSvg(el){
  const rotulo=frase(el.getAttribute('aria-label'));
  if(el.closest('.ramo-pdf')){
   const {rede:pessoas}=rede(db.raiz);
   const ficha=({p})=>[p.nome,alias(p),p.nasc?.ano&&'nascimento em '+p.nasc.ano,
    p.morte?.ano&&'falecimento em '+p.morte.ano].filter(Boolean).join(', ');
   let descricao=rotulo+'. Pessoa inicial: '+ficha(pessoas[0])+'.';
   for(let i=1;i<pessoas.length;i++){
    const v=pessoas[i],lado=v.via.endsWith('0')?'Pai':'Mãe';
    const linha=' '+lado+' de '+v.anterior.p.nome+': '+ficha(v)+' ('+(labels[v.nivel]||'Vínculo a conferir')+').';
    if(descricao.length+linha.length>6000)return descricao+' Consulte as fichas no HTML para os demais vínculos.';
    descricao+=linha;
   }
   return descricao;
  }
  const locais=[...new Set([...el.querySelectorAll('[data-lugar]')].map(n=>frase(n.querySelector('text')?.textContent?.replace(flags,sigla))).filter(Boolean))];
  let descricao=rotulo||'Ilustração vetorial';
  if(locais.length){
   descricao+='.';
   for(const [i,local] of locais.entries()){
    const trecho=(i?', ':' Lugares indicados: ')+local;
    if(descricao.length+trecho.length>6000)return descricao+' e outros lugares. Consulte o mapa no HTML.';
    descricao+=trecho;
   }
   descricao+='.';
  }
  return descricao;
 }
 function papelLeitura(el){
  if(/^H[1-6]$/.test(el.tagName))return el.tagName;
  if(el.matches('section,article,.registro'))return 'Sect';
  if(el.matches('p,figcaption,aside,.selo,.regua,.periodo,.fim,.atalhos,.notas'))return 'P';
  if(el.matches('figure,.esquema>div,.par,.ref'))return 'Div';
 }
 function desenho(el,x,y,w,h){
  const svg=el.cloneNode(true);
  svg.setAttribute('width',w);svg.setAttribute('height',h);
  // O emissor SVG ignora paint-order. Evitar que o contorno cubra o preenchimento.
  for(const [index,t] of [...svg.querySelectorAll('text')].entries()){
   if(t.getAttribute('stroke')==='white'){
    const original=el.querySelectorAll('text')[index],b=original.getBBox();
    if(el.closest('.ramo-pdf') && t.textContent.trim() && !t.textContent.match(flags)){
     const halo=document.createElementNS('http://www.w3.org/2000/svg','rect');
     for(const [key,val] of Object.entries({x:b.x-2,y:b.y,width:b.width+4,height:b.height,rx:3,fill:'#f6fafb','fill-opacity':.92}))
      halo.setAttribute(key,String(val));
     t.before(halo);
    }
   }
   t.removeAttribute('stroke');t.removeAttribute('stroke-width');
   const flag=t.textContent.match(flags)?.[0];
   if(!flag)continue;
   const size=parseFloat(t.getAttribute('font-size'));
   const canvas=document.createElement('canvas');canvas.width=112;canvas.height=96;
   const ctx=canvas.getContext('2d');ctx.font='76px sans-serif';ctx.textBaseline='middle';
   ctx.fillText(flag,0,47,110);
   const rest=t.textContent.replace(flags,'').trim();
   const pos=Number(t.getAttribute('x')),y0=Number(t.getAttribute('y'));
   const img=document.createElementNS('http://www.w3.org/2000/svg','image');
   const set=(key,value)=>img.setAttribute(key,String(value));
   set('x',pos-size*.63-(rest?Math.min(90,rest.length*size*.27):0));set('y',y0-size*.87);
   set('width',size*1.16);set('height',size);set('href',canvas.toDataURL());
   t.before(img);
   if(rest){t.setAttribute('x',pos+size*.76);t.textContent=rest}else t.remove();
  }
  for(const img of svg.querySelectorAll('image')){
   if(!/^data:image\/(png|jpeg);base64,/.test(img.getAttribute('href')||''))throw Error('O retrato da árvore precisa estar em PNG ou JPEG.');
  }
  pdf.save();
  SVGtoPDF(pdf,new XMLSerializer().serializeToString(svg),x,y,{
   width:w,height:h,assumePt:true,
   fontCallback:(family,bold)=>bold?'Arimo700':'Arimo400',
   warningCallback:()=>avisos.add('Revise a reprodução dos elementos vetoriais.'),
   imageCallback:s=>{if(!/^data:image\/(png|jpeg);base64,/.test(s))throw Error('Imagem vetorial não incorporada.');return s}
  });
  pdf.restore();
 }
 function imprimirImagem(el,x,y,w,h,s){
  let src=el.src;
  if(!/^data:image\/(jpeg|png);/.test(src)){
   const c=document.createElement('canvas');c.width=el.naturalWidth;c.height=el.naturalHeight;
   c.getContext('2d').drawImage(el,0,0);src=c.toDataURL();
  }
  pdf.save().rect(x,y,w,h).clip();
  pdf.image(src,x,y,{[s.objectFit==='cover'?'cover':'fit']:[w,h],align:'center',valign:'center'});
  pdf.restore();
 }
 // Medir cada linha no DOM evita transformar o texto e a folha inteira em imagem.
 function linhas(node,emit){
  const s=getComputedStyle(node.parentElement),range=new Range(),str=node.data;
  if(!str.trim())return;
  let start=0,last=null;
  const flush=end=>{
   if(last===null)return;
   range.setStart(node,start);range.setEnd(node,end);
   const r=range.getBoundingClientRect();
   let text=str.slice(start,end).replace(/[\n\t\r]/g,' ');
   if(s.textTransform==='uppercase')text=text.toUpperCase();
   if(r.width&&text.trim())emit(text,r,s);
  };
  let index=0;
  for(const char of str){
   range.setStart(node,index);range.setEnd(node,index+char.length);
   const top=range.getBoundingClientRect().top;
   if(last!==null&&Math.abs(last-top)>1){flush(index);start=index}
   last=top;index+=char.length;
  }
  flush(index);
 }
 function texto(str,s,x,y,w,h){
  const size=parseFloat(s.fontSize)*px,f=fonte(s);
  if(soBandeiras(str)){
   const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*4);canvas.height=Math.ceil(h*4);
   const ctx=canvas.getContext('2d');ctx.font=size*4+'px sans-serif';ctx.textBaseline='middle';
   ctx.fillText(str,0,h*2,w*4);pdf.image(canvas.toDataURL(),x,y,{width:w,height:h});return;
  }
  const text=str.replace(flags,sigla).replaceAll('↗','→').replace(/[\r\n\t]/g,' ').replace(/\u3000/g,'  ').replace(/\u00a0/g,' ');
  pdf.font(f).fontSize(size);
  const cabe=()=>Array.from(text).every(c=>pdf._font.font.hasGlyphForCodePoint(c.codePointAt(0)));
  if(!cabe()){
   pdf.font('Arimo700');
   if(!cabe())throw Error('Há caracteres que as fontes disponíveis não conseguem reproduzir no PDF. O HTML e o projeto continuam disponíveis.');
   avisos.add('A fonte de parte do texto mudou para preservar caracteres. Confira o PDF.');
  }
  const natural=pdf.widthOfString(text);
  if(!(natural>0))throw Error('Texto sem glifos disponíveis.');
  painter.font=(s.fontWeight||'400')+' '+size+'px '+s.fontFamily;
  const metrics=painter.measureText(text);
  const baseline=(h+(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent||size*.7))/2;
  pdf.save().translate(x,y+baseline).scale(w/natural,1).fillColor(rgb(s.color));
  pdf.text(text,0,0,{lineBreak:false,baseline:'alphabetic'});
  pdf.restore();
 }
 let numero=0;
 const destinos=new Map();
 for(const section of root.children){
  // As referências já foram paginadas quando o quadro final é medido.
  if(section.id==='perguntas')for(const a of section.querySelectorAll('[data-folha]')){
   const pagina=destinos.get(a.dataset.folha);
   if(pagina)a.textContent+=' · pág. '+pagina;
  }
  const cover=section.classList.contains('capa'),poster=section.classList.contains('ramo-pdf');
  const W=poster?1249.92:largura,H=poster?1180.08:altura,inset=cover||poster?0:20;
  const box=bounds(section),paints=[],avoid=[];
  const alturaPagina=inset?util:H;
  const secao=estrutura(livro,'Sect'),titulo=section.querySelector('h1,h2');
  const sumario=section.id==='indice'||section.matches('section.papel')&&section.querySelector(':scope > a.entrada[href^="#cap-"]');
  const tituloLeitura=sumario?section.firstElementChild:titulo;
  // O título identifica a seção antes da leitura da imagem, da faixa e das referências.
  const cabecalho=tituloLeitura?.textContent.trim()?estrutura(secao,sumario?'H2':titulo.tagName):null;
  function item(rect,draw,solid=true){
   const x=(rect.left-box.left)*px+inset,y=(rect.top-box.top)*px,w=rect.width*px,h=rect.height*px;
   if(w<0||h<0)return;
   if(solid&&h>0)avoid.push([y,y+h]);
   paints.push({x,y,w,h,draw,solid});
  }
  function scan(el,pai){
   const r=bounds(el),s=getComputedStyle(el);
   if(s.display==='none'||s.visibility==='hidden')return;
   if(el.id)item(r,(x,y)=>{if(!destinos.has(el.id)){pdf.addNamedDestination(el.id,'XYZ',x,y,null);destinos.set(el.id,numero)}},false);
   if(el.getAttribute('aria-hidden')==='true')pai=null;
   const href=el.matches('a[href]')?el.getAttribute('href'):'';
   const interno=href.startsWith('#'),externo=/^https?:\/\//i.test(href);
   const papel=interno||externo?'Link':sumario&&el===titulo?'P':papelLeitura(el);
   const lang=el.getAttribute('lang')||undefined;
   let no=pai;
   if(pai&&el!==section){
    if(el===tituloLeitura)no=cabecalho;
    else if(papel&&(papel==='Link'||el.textContent.trim()||el.querySelector('img,svg')))no=estrutura(pai,papel,{lang});
    else if(lang)no=estrutura(pai,'Span',{lang});
   }
   if(interno||externo){
    const rotulo=frase(el.getAttribute('aria-label'))||frase(el.textContent)||frase(el.querySelector('img')?.alt);
    const opcoes=no?{structParent:no.tag,Contents:new String(rotulo)}:undefined;
    for(const R of el.getClientRects())item(R,(x,y,w,h)=>{
     if(interno)pdf.goTo(x,y,w,h,href.slice(1),opcoes);
     else pdf.link(x,y,w,h,href,opcoes);
    });
   }
   if(s.backgroundColor!=='rgba(0, 0, 0, 0)'||parseFloat(s.borderTopWidth)||parseFloat(s.borderBottomWidth)){
    item(r,artefato((x,y,w,h)=>{
     const radius=(parseFloat(s.borderRadius)||0)*px;
     if(s.backgroundColor!=='rgba(0, 0, 0, 0)')pdf.roundedRect(x,y,w,h,radius).fill(rgb(s.backgroundColor));
     if(radius&&parseFloat(s.borderLeftWidth))pdf.roundedRect(x,y,w,h,radius).lineWidth(1).stroke(rgb(s.borderLeftColor));
     else for(const side of ['Top','Bottom']){
      const z=parseFloat(s['border'+side+'Width'])*px;
      if(z)pdf.rect(x,side==='Top'?y:y+h-z,w,z).fill(rgb(s['border'+side+'Color']));
     }
    }),false);
   }
   if(el.matches('.esquema span,.fio'))item(r,artefato((x,y,w,h)=>{
    const start=el.matches('.esquema>div:first-child span')?y+h/2:y;
    const end=el.matches('.esquema>div:last-child span')?y+h/2:y+h;
    pdf.lineWidth(1.5).moveTo(x,start).lineTo(x,end).stroke(el.matches('.fio')?rgb(getComputedStyle(el).borderLeftColor):'#ffcf69');
    if(!el.matches('.fio'))pdf.circle(x,y+h/2,3).fill('#ffcf69');
   }));
   if(el.matches('img,svg')){
    const alt=el.matches('img')?frase(el.alt):no?descreverSvg(el):'';
    const figura=alt?estrutura(no,'Figure',{alt,placement:el.matches('.regua img,.entrada img')?'Inline':'Block'}):null;
    const desenhar=el.matches('img')?(...args)=>imprimirImagem(el,...args,s):(...args)=>desenho(el,...args);
    item(r,marcado(figura,desenhar));return;
   }
   if(el.matches('p,h2,figure,.registro,.ref,.par,.fim,.entrada')&&r.height*px<alturaPagina*.96)avoid.push([(r.top-box.top)*px,(r.bottom-box.top)*px]);
   for(const child of el.childNodes){
    if(child.nodeType===1)scan(child,no);
    else if(child.nodeType===3){
     let trecho;
     linhas(child,(str,rect,style)=>{
      if(trecho===undefined)trecho=estrutura(no,/^(P|Span|Link|H[1-6])$/.test(no?.tipo)?'Span':'P');
      const bandeiras=str.match(flags);
      const leitura=bandeiras&&soBandeiras(str)?estrutura(trecho,'Figure',{alt:'Localização: '+bandeiras.map(sigla).join(', '),placement:'Inline'}):trecho;
      item(rect,marcado(leitura,(...args)=>texto(str,style,...args)));
     });
    }
   }
  }
  scan(section,secao);
  const full=paints.reduce((n,c)=>Math.max(n,c.y+c.h),box.height*px);
  if((cover||poster)&&full>H+1)throw Error('Conteúdo excede a capa ou o pôster. Revise o título e o tamanho dos textos.');
  let top=0;
  do{
   let end=top+alturaPagina;
   if(full>end+.5){
    for(;;){
     const hit=avoid.find(([a,b])=>a<end-.05&&b>end+.05);
     if(!hit)break;
     end=hit[0];
     if(end-top<1)throw Error('Um elemento não cabe na página. Revise o conteúdo antes de exportar.');
    }
   }
   pdf.addPage({size:[W,H],margin:0});numero++;
   if(top===0)pdf.outline.addItem(titulo?.textContent||'Página '+numero);
   pdf.save().rect(0,inset,W,end-top+.05).clip();
   for(const p of paints){
    if(p.y>=end-.01||p.y+p.h<top+.01&&p.h>0||p.y<top-.05&&p.solid)continue;
    p.draw(p.x,p.y-top+inset,p.w,p.h);
   }
   pdf.restore();
   if(inset)artefato(()=>pdf.font('Arimo400').fontSize(9).fillColor('#486272').text(String(numero),0,H-20,{width:W,align:'center',lineBreak:false}),'Pagination')();
   top=end;
  }while(top<full-.5);
 }
 pdf.end();
 const result=await pronto;
 parent.postMessage({tipo:'livro-pdf',pdf:result,paginas:numero,avisos:[...avisos]},'*',[result]);
})().catch(err=>{
 console.error(err);
 parent.postMessage({tipo:'livro-pdf',erro:err.message||'Não foi possível compor o livro.'},'*');
});
