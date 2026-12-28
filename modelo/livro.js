'use strict';
const $=s=>document.querySelector(s), db=JSON.parse($('#dados').textContent);
const people=new Map(db.pessoas.map(x=>[x.id,x])), places=new Map((db.lugares||[]).map(x=>[x.id,x])), docs=db.documentos||[], chapters=db.livro||[];
const title=db.titulo||'Nossa família', main=$('main'), modal=$('dialog');
document.title=db.capa?.titulo||title;
const e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('ł','l');
const flag=x=>x?.docs?.length&&/^[a-z]{2}$/i.test(x.codigo)?Array.from(x.codigo.toUpperCase(),a=>String.fromCodePoint(a.charCodeAt(0)+127397)).join('')+' ':'';
const alias=p=>p.nome_paralelo?(p.nome_paralelo.tipo==='possivel'?'Possível · ':p.nome_paralelo.rotulo?p.nome_paralelo.rotulo+' · ':'Registro · ')+p.nome_paralelo.nome:'';
const date=p=>[p.nasc?.ano,p.morte?.ano].filter(Boolean).join(' – ');
const labels={certo:'Confirmado',provado:'Documentado',provavel:'Provável',pista:'Pista',familia:'Relato familiar'};
function img(x,leg=''){
 const u=x?.src||x;
 return /^data:image\/(jpeg|png|gif|webp);base64,/.test(u)?'<figure><img alt="'+e(leg||x.legenda||'Imagem de arquivo')+'" src="'+e(u)+'"><figcaption>'+e(leg||x.legenda)+'</figcaption></figure>':'';
}
function cites(ids=[],print=false){
 return ids.map(i=>print&&!incluidos.has(i)?' ['+e(i)+']':print?' <a href="#'+refId(i)+'">['+e(i)+']</a>':' <button data-ref="'+e(i)+'">['+e(i)+']</button>').join('');
}
function who(i,print=false){
 let p=people.get(i);
 if(!p)return '';
 let nome=e(flag(p.origem)+p.nome);
 return print?nome:'<button class="pessoa" data-id="'+e(i)+'">'+nome+'</button>';
}
function links(p,print=false){
 return ['pai','mae'].map(k=>{
  if(!p[k])return '';
  const r=p['ligacao_'+k]||{};
  return '<p>'+(k==='pai'?'Pai':'Mãe')+' · '+who(p[k],print)+'<small>'+e(labels[r.nivel]||'A conferir')+' '+e([r.porque,r.contra,r.falta].filter(Boolean).join(' '))+cites(r.docs,print)+'</small></p>';
 }).join('')+(p.conjuges||[]).map(i=>'<p>Cônjuge · '+who(i,print)+'</p>').join('');
}
function ficha(p,print=false){
 let a=p.nome_paralelo;
 let facts=[['Nascimento',p.nasc],...(p.fatos||[]).map(f=>['',f]),['Falecimento',p.morte]];
 return '<div class="registro"><h3>'+e(flag(p.origem)+p.nome)+'</h3>'+img(p.foto,p.nome)+
 (a?'<p class="destaque">'+e(alias(p))+cites(a.docs,print)+'</p>':'')+
 (flag(p.origem)?'<p>'+e(p.origem.nota)+cites(p.origem.docs,print)+'</p>':'')+
 (p.resumo?'<p>'+e(p.resumo)+'</p>':'')+links(p,print)+
 facts.filter(([,f])=>f).map(([tipo,f])=>'<p><b>'+e([tipo,f.ano,places.get(f.lugar)?.nome].filter(Boolean).join(' · '))+'</b> '+e(f.texto)+cites(f.docs,print)+
   (Object.hasOwn(labels,f.nivel)?'<small>'+e(labels[f.nivel])+'</small>':'')+'</p>').join('')+
 (p.grafias||[]).map(g=>'<small>'+e(g.tipo)+' · '+e(g.nome)+cites(g.doc?[g.doc]:[],print)+'</small>').join('')+
 (p.duvidas||[]).map(q=>'<aside>Em aberto · '+e(q)+'</aside>').join('')+'</div>';
}
function fonte(f){
 return '<section class="fonte"><em>'+e(f.id)+'</em><h3>'+e(f.titulo)+'</h3><p>'+e(f.onde)+'</p>'+img(f.imagem,f.credito)+[f.lido,f.transcricao,f.explicacao].filter(Boolean).map(t=>'<p>'+e(t)+'</p>').join('')+(/^https?:\/\//i.test(f.link)?'<a target="_blank" rel="noreferrer" href="'+e(f.link)+'">Consultar acervo ↗</a>':'')+'</section>';
}
// A mesma entrada alimenta o leitor e a composição paginada.
const indice=new Map(docs.map((x,i)=>[x.id,i]));
const refId=id=>'fonte-'+indice.get(id);
const cores=['#af334b','#7340ac','#185ca6','#ae2045','#07745e','#a72867','#056b93','#006c72','#193c55'];
const ramo=i=>chapters[i]?.ramo||'História da família';
const tons=[...new Set(chapters.map((c,i)=>ramo(i)))];
const cor=i=>cores[(chapters[i]?.ramo?tons.indexOf(ramo(i)):i)%cores.length]||cores[2];
const n=i=>String(i+1).padStart(2,'0');
const edicao=db.edicao==='Privada'?'Edição privada':'Edição da família';
const capa=db.capa||{};
const pais=c=>flag({docs:[1],codigo:c});
const categorias=new Map();
const mencoes=new Map(docs.map(d=>[d.id,chapters.flatMap((c,i)=>c.fontes?.includes(d.id)?[n(i)]:[])]));
const grupos=db.grupos||[];
const comGrafia=db.pessoas.filter(p=>p.nome_paralelo?.docs?.some(k=>indice.has(k)));
function quadros(print=false){
 const caixa=(p,rel)=>'<div class="par">'+(rel?'<small>'+e(labels[rel.nivel]||'Vínculo em estudo')+'</small>':'')+'<b>'+e(p.nome)+'</b><span>'+e(alias(p))+'</span></div>';
 return comGrafia.map(p=>{
   const pais=[p.pai,p.mae].map(k=>people.get(k)).filter(Boolean);
   const filhos=db.pessoas.filter(f=>f.pai===p.id||f.mae===p.id);
   const i=chapters.findIndex(c=>c.pessoas?.includes(p.id));
   const header=i>=0?ramo(i):'Nomes da família';
   const fontes=p.nome_paralelo.docs.filter(k=>indice.has(k));
   return '<section class="papel grafia" style="--cor:'+cor(Math.max(i,0))+'"><div class="regua">'+e(header)+'</div><h2>'+e(p.nome)+'</h2>'+
     (pais.length?'<div class="parentes">'+pais.map(a=>caixa(a,p[a.id===p.pai?'ligacao_pai':'ligacao_mae']||{})).join('')+'</div><div class="fio"></div>':'')+caixa(p)+
     (filhos.length?'<div class="fio"></div><div class="parentes">'+filhos.map(a=>caixa(a,a[a.pai===p.id?'ligacao_pai':'ligacao_mae']||{})).join('')+'</div>':'')+
     '<p>'+e(fontes.map(k=>docs[indice.get(k)].lido||docs[indice.get(k)].titulo).join(' '))+'</p>'+
     '<div class="notas">Fontes '+cites(fontes,print)+'</div></section>';
 }).join('');
}

// Preserve a íntegra para as fichas. No livro, liste as fontes citadas.
const lidas=docs.filter(f=>mencoes.get(f.id).length);
const citadas=new Set(comGrafia.flatMap(p=>p.nome_paralelo.docs));
const caderno=lidas.length&&db.fichas_pdf!==true?docs.filter(f=>mencoes.get(f.id).length||citadas.has(f.id)):docs;
const incluidos=new Set(caderno.map(f=>f.id));
for(const f of caderno){
 const g=grupos.find(x=>x.lista?.includes(f.id));
 const t=g?[g.pais,g.tema].filter(Boolean).join(' · '):f.pais_nome||f.acervo||'Acervo da família';
 if(!categorias.has(t))categorias.set(t,{itens:[],intro:g?.intro||'',flags:g?.flags||[]});
 categorias.get(t).itens.push(f);
}
const externo=f=>/^https?:\/\//i.test(f.link)?'<a href="'+e(f.link)+'" rel="noreferrer" target="_blank">Abrir fonte ↗</a>':'';
function primeira(print=false){
 const x=capa.imagem,u=x?.src||x;
 const propria=typeof u==='string'&&/^data:image\/(jpeg|png|gif|webp);base64,/.test(u);
 const foto=propria?'<img src="'+e(u)+'" alt="'+e(x.legenda||'Foto da capa')+'">':$('#oceano').innerHTML;
 const legenda=propria?[x.legenda,x.credito].filter(Boolean).map(t=>t.replace(/\.$/,'')).join(' · '):'Atlântico visto do espaço · Ilustração com IA';
 const texto='<div class="dizeres"><div class="selo">'+edicao+'　/　'+(chapters.length?chapters.length+(chapters.length===1?' capítulo':' capítulos'):'Árvore da família')+'</div><h1>'+e(capa.titulo||title)+'</h1>'+(capa.subtitulo?'<p class="sub">'+e(capa.subtitulo)+'</p>':'')+(db.assinatura?'<b>'+e(db.assinatura)+'</b>':'')+'<small>'+e(legenda)+'</small></div>';
 return '<section class="capa">'+foto+texto+(print?'<div class="atalhos"><a href="#indice">Sumário</a><a href="#'+(chapters.length?'cap-0':'arvore')+'">Começar a ler →</a></div>':'')+'</section>';
}
function capitulo(i,print=false){
 const c=chapters[i],fotos=[c.imagem,c.comparar].filter(Boolean);
 const arte=fotos.length?'<div class="'+(fotos.length>1?'duas':'unica')+'">'+fotos.map(x=>img(x,[x.legenda||c.legenda,x.credito].filter(Boolean).join(' · '))).join('')+'</div>':
 c.diagrama?.length?'<figure><div class="esquema">'+c.diagrama.map(([a,b])=>'<div><b>'+e(a)+'</b><span>'+e(b)+'</span></div>').join('')+'</div><figcaption>'+e(c.legenda)+'</figcaption></figure>':'';
 const topo='<div class="regua">'+n(i)+'　/　'+e(ramo(i))+'<span>'+(c.paises||[]).map(pais).join('')+'</span></div>';
 return '<article style="--cor:'+cor(i)+'" '+(print?'id="cap-'+i+'" class="papel"':'')+'>'+topo+arte+'<strong class="periodo">'+e(c.periodo)+'</strong><h2>'+e(c.titulo)+'</h2>'+(c.texto||[]).map(t=>'<p>'+e(t)+'</p>').join('')+
 '<div class="notas"><b>Fontes　</b>'+e(c.referencia)+cites(c.fontes,print)+'</div>'+
 (print?'<div class="fim"><a href="#indice">Sumário</a>'+edicao+'<b>'+n(i)+'</b></div>':(c.pessoas||[]).map(i=>who(i)).join(' · '))+'</article>';
}
function sumario(print=false){
 const entradas=chapters.map((c,i)=>{
  const tag=print?'a':'button';
  return '<'+tag+' style="--cor:'+cor(i)+'" class="entrada" '+(print?'href="#cap-'+i+'"':'data-pag="'+i+'"')+'><b>'+n(i)+'</b>'+e(c.titulo)+'</'+tag+'>';
 });
 const atalhos=print?'<div class="fim"><a href="#arvore">Árvore da família ↗</a>'+ (db.fichas_pdf===true||!chapters.length?'<a href="#fichas">Fichas ↗</a>':'')+(caderno.some(f=>f.imagem)?'<a href="#anexos">Documentos ↗</a>':'')+'<a href="#fontes">Fontes e créditos ↗</a></div>':'<button data-aba="arvore">Árvore da família</button><button data-aba="fontes">Fontes e créditos</button>';
 if(!print)return '<div class="sumario"><h2>Sumário</h2>'+entradas.join('')+atalhos+(comGrafia.length?'<details><summary>Nomes nos registros</summary>'+quadros()+'</details>':'')+'</div>';
 const total=Math.max(1,Math.ceil(entradas.length/16));
 return Array.from({length:total},(_,i)=>'<section class="papel" '+(!i?'id="indice"':'')+'><div class="regua">Sumário　 /　'+(i+1)+' de '+total+'</div><h2>'+e(capa.titulo||title)+'</h2>'+entradas.slice(i*16,i*16+16).join('')+atalhos+'</section>').join('');
}
function acervos(){
 return '<section class="painel"><h2>Fontes da pesquisa</h2><p>'+caderno.length+' referências nesta edição. Alguns acervos exigem login.</p><div class="filtros"><input type="search" placeholder="Buscar nome, assunto ou código" aria-label="Buscar fonte" id="consulta"><select id="grupo" aria-label="Grupo de fontes"><option value="">Todos os grupos</option>'+[...categorias.keys()].map(t=>'<option>'+e(t)+'</option>').join('')+'</select></div><div id="fontes-visiveis"></div></section>';
}
function filtrar(){
 const termo=key($('#consulta').value),grupo=$('#grupo').value;
 let html='';
 for(const [titulo,g] of categorias){
  if(grupo&&grupo!==titulo)continue;
  const itens=g.itens.filter(f=>key([titulo,f.id,f.titulo,f.titulo_curto,f.onde,f.localizador,f.explicacao,...(f.pessoas||[]).map(i=>people.get(i)?.nome)].join(' ')).includes(termo));
  if(itens.length)html+='<section class="grupo"><h3>'+e(titulo)+'</h3>'+itens.map(f=>{
    const caps=mencoes.get(f.id);
    return '<div class="item"><button data-ref="'+e(f.id)+'">'+e(f.titulo_curto||f.titulo)+'</button><p>'+e(f.localizador||f.onde)+'</p><small>'+e(f.id)+(caps.length?' · Cap. '+caps.join(', '):'')+externo(f)+'</small></div>';
  }).join('')+'</section>';
 }
 $('#fontes-visiveis').innerHTML=html||'<p>Nenhuma fonte encontrada.</p>';
}
function bibliografia(){
 let html='<div id="fontes" class="leituras"><h2>Fontes da pesquisa</h2>';
 if(categorias.size>1)html+='<div class="indice-fontes">'+[...categorias].map(([nome,g],j)=>'<a class="entrada" href="#grupo-'+j+'"><b>'+e(g.flags.map(pais).join(''))+'</b>'+e(nome)+' ↗</a>').join('')+'</div>';
 let i=0;
 for(const [titulo,g] of categorias){
  html+='<section id="grupo-'+i+'" class="bloco" style="--cor:'+cores[i++%cores.length]+'"><div class="regua">'+e(titulo)+'<span>'+g.flags.map(pais).join('')+'</span></div>'+(g.intro?'<p>'+e(g.intro)+'</p>':'')+g.itens.map(f=>'<div id="'+refId(f.id)+'" class="ref"><strong>'+e(f.id)+'</strong><div><b>'+e(f.titulo_curto||f.titulo)+'</b> '+externo(f)+'<small>'+e(f.localizador||f.onde)+'</small>'+(f.imagem?'<a href="#doc-'+indice.get(f.id)+'">Ver imagem ↗</a>':'')+'</div></div>').join('')+'<div class="fim"><a href="#indice">‹ Sumário</a>'+edicao+'</div></section>';
 }
 return html+(docs.length?'':'<p>Nenhuma referência cadastrada.</p>')+'</div>';
}
// Ascendência em setores. Uma pessoa pode ocupar dois lugares por colapso de pedigree.
const matizes=['#00746e','#165b96','#a1245a','#7c409b','#b44d1a','#157f99','#394fa7','#66781d'];
const tau=Math.PI*2;
const svg=(w,h,miolo,label)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="group" aria-label="'+e(label)+'">'+miolo+'</svg>';
const xy=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const abreviar=p=>p.nome.split(/\s+/).filter(x=>x.length>2).slice(0,2).map(x=>x[0]).join('').toUpperCase()||p.nome[0];
function rede(id){
 let rede=[],total=0,pendente=false;
 function incluir(k,g,via='',nivel='',anterior=null){
  const p=people.get(k),v={p,g,via,nivel,anterior,filhos:[],peso:1};
  rede.push(v);total++;
  if(g>=22||total>=4096){pendente=true;return v}
  for(const lado of ['pai','mae']){
   if(p[lado])v.filhos.push(incluir(p[lado],g+1,via+(lado==='pai'?'0':'1'),p['ligacao_'+lado]?.nivel,v));
  }
  v.peso=Math.max(1,v.filhos.reduce((s,f)=>s+f.peso,0));
  return v;
 }
 let raiz=incluir(id,0);
 function setor(v,a,b){
  v.inicio=a;v.fim=b;v.angulo=(a+b)/2;
  let t=a;
  for(const c of v.filhos){
   let delta=(b-a)*(.94*c.peso/v.peso+.06/v.filhos.length);
   setor(c,t,t+delta);t+=delta;
  }
  v.cor=v.g?matizes[parseInt(v.via.slice(0,3).padEnd(3,'0'),2)]:'#006b5d';
 }
 setor(raiz,0,tau);
 return {rede,pendente};
}
const firme=t=>['certo','provado'].includes(t);
function texto(x,y,s,tam,cor,peso=600,largura=204){
 let comp=[...String(s)].length*tam*.58;
 return '<text text-anchor="middle" font-family="Arial,sans-serif" font-size="'+tam+'" font-weight="'+peso+'" x="'+x+'" y="'+y+'" fill="'+cor+'" stroke="white" stroke-width="4" paint-order="stroke" stroke-linejoin="round" '+(comp>largura?'textLength="'+largura+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+e(s)+'</text>';
}
function diagrama(id,linha=false){
 const {rede:r,pendente}=rede(id);
 const prof=Math.max(...r.map(v=>v.g)),raios=[0];
 for(let g=1;g<=prof;g++){
  const nivel=r.filter(v=>v.g===g);
  let menor=Math.PI;
  for(let j=1;j<nivel.length;j++)menor=Math.min(menor,nivel[j].angulo-nivel[j-1].angulo);
  menor=Math.min(menor,tau-nivel.at(-1).angulo+nivel[0].angulo);
  raios.push(Math.max(raios.at(-1)+276,141/Math.sin(menor/2)));
 }
 const R=Math.ceil(raios.at(-1)+157);
 let w=R*2,h=w,fundo='',fios='',nomes='';
 if(linha){
  let y=0;
  function definir(v){
   v.x=154+v.g*310;
   v.filhos.forEach(definir);
   v.y=v.filhos.length?v.filhos.reduce((a,b)=>a+b.y,0)/v.filhos.length:94+172*y++;
  }
  definir(r[0]);w=310*(prof+1);h=y*172+75;
  for(let k=0;k<=prof;k++)fundo+='<line x1="'+(154+k*310)+'" x2="'+(154+k*310)+'" y2="'+h+'" stroke="#bbd2d8"/>'+texto(154+k*310,22,['Pessoa inicial','Pais','Avós','Bisavós','Trisavós'][k]||'Geração '+(k+1),13,'#345a70');
 }else{
  for(let v of r){
   const [x,y]=xy(raios[v.g],v.angulo);v.x=R+x;v.y=R+y;
   if((v.g===3||v.g<3&&!v.filhos.length)&&v.fim-v.inicio<tau-.001&&v.g>0){
    fundo+='<path d="M'+R+' '+R+'l'+xy(R,v.inicio).join(' ')+'A'+R+' '+R+' 0 '+Number(v.fim-v.inicio>Math.PI)+' 1 '+[R+R*Math.cos(v.fim),R+R*Math.sin(v.fim)].join(' ')+'Z" fill="'+v.cor+'" fill-opacity=".075" stroke="white" stroke-width="3"/>';
   }
  }
  for(const rr of raios.slice(1))fundo+='<circle cx="'+R+'" cy="'+R+'" r="'+rr+'" fill="none" stroke="#cbdbe1" stroke-width="1.2"/>';
 }
 for(const v of r){
  const {p,x,y,cor,anterior:a}=v;
  if(a){
   const mid=(x+a.x)/2,rad=(raios[v.g-1]+raios[v.g])/2;
   let ctrl=linha?[mid,a.y,mid,y]:[R+rad*Math.cos(a.g?a.angulo:v.angulo),R+rad*Math.sin(a.g?a.angulo:v.angulo),R+rad*Math.cos(v.angulo),R+rad*Math.sin(v.angulo)];
   fios+='<path class="elo" d="M'+a.x+' '+a.y+'C'+ctrl.join(' ')+' '+x+' '+y+'" fill="none" stroke="'+cor+'" stroke-width="3.4" '+(firme(v.nivel)?'':'stroke-dasharray="7 6"')+'/>';
  }
  const nome=p.nome_desenho||p.nome,z=p.nome_paralelo,marca=flag(p.origem);
  const rotulo=z?.tipo==='possivel'?'Possível':z?.rotulo||'Documentado';
  const imagem=typeof p.foto==='string'?p.foto:p.foto?.src;
  const retrato=/^data:image\/(png|jpeg|webp|gif);base64,/.test(imagem)?'<image x="-21" y="-21" width="42" height="42" preserveAspectRatio="xMidYMid slice" style="clip-path:circle(21px at center)" href="'+e(imagem)+'"/>':'<text y="6" font-size="17" text-anchor="middle" font-weight="700" fill="'+(a?cor:'white')+'">'+e(abreviar(p))+'</text>';
  nomes+='<g class="no" tabindex="0" role="button" aria-label="'+e(p.nome)+'" data-pessoa="'+e(p.id)+'" transform="translate('+x+' '+y+')"><circle r="24" fill="'+(a?'white':cor)+'" stroke="'+cor+'" stroke-width="3" '+(!a||firme(v.nivel)?'':'stroke-dasharray="7 5"')+'/>'+retrato+
   (marca?texto(24,24,marca,21,cor):'')+texto(0,46,nome,17,cor,700)+(z?texto(0,65,rotulo,13,'#425f73')+texto(0,84,z.nome,16,cor,700):'')+texto(0,z?103:65,date(p),14,'#35556a')+'</g>';
 }
 return {w,h,cx:r[0].x,cy:r[0].y,pendente,arte:svg(w,h,fundo+fios+nomes,linha?'Linhas de parentesco':'Árvore radial')};
}
function mapa(ano=Infinity){
 const escala=6.1,loc=[...places.values()].filter(l=>Number.isFinite(l.lon)&&Number.isFinite(l.lat));
 if(!loc.length)return null;
 const xs=loc.map(l=>l.lon*escala),ys=loc.map(l=>-l.lat*escala);
 const left=Math.min(...xs)-58,top=Math.min(...ys)-103;
 const w=Math.max(380,Math.max(...xs)-left+58),h=Math.max(420,Math.max(...ys)-top+105);
 const pontos=new Map(loc.map((l,i)=>[l.id,{x:xs[i]-left,y:ys[i]-top,l}]));
 const mundo=$('#mundo').content.firstElementChild.cloneNode(true);
 const costa=mundo.querySelector('path');costa.setAttribute('fill','#e5f1ee');costa.setAttribute('stroke','#365658');costa.setAttribute('stroke-width','.34');
 let base='<rect width="100%" height="100%" fill="#b8dbd5"/><g transform="translate('+(-left)+' '+(-top)+') scale('+escala/2+')">'+costa.outerHTML+'</g>';
 const linhas=new Set(),ativos=new Set(),citados=new Set();
 for(let p of people.values()){
  const eventos=[p.origemMapa,p.nasc,...(p.fatos||[]),p.morte].filter(f=>f&&pontos.has(f.lugar));
  eventos.forEach(f=>citados.add(f.lugar));
  const ordenados=eventos.filter(f=>(f.ano??f.desde??-Infinity)<=ano).sort((a,b)=>(a.ano??a.desde??0)-(b.ano??b.desde??0));
  let anterior;
  for(let ev of ordenados){
   const b=pontos.get(ev.lugar),a=anterior;anterior=b;ativos.add(ev.lugar);
   if(!a||a===b)continue;
   linhas.add('<path fill="none" d="M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2-45)+' '+((a.y+b.y)/2-32)+' '+b.x+' '+b.y+'" stroke="#a04945" stroke-width="2.3" stroke-dasharray="8 6" opacity=".7"/>');
  }
 }
 const caixas=[];
 let textos='';
 for(const {x,y,l} of pontos.values()){
  if(citados.has(l.id)&&!ativos.has(l.id))continue;
  let a=Math.max(98,Math.min(254,32+l.nome.length*9+(l.pais?24:0))),u,v;
  for(let t=0;t<100;t++){
   u=Math.max(a/2+4,Math.min(w-a/2-4,x+(t%2?-1:1)*(x<w/2?1:-1)*(a/2+11)));
   v=Math.max(18,Math.min(h-18,y+Math.floor((t+2)/4)*37*(t%4<2?1:-1)));
   if(!caixas.some(c=>Math.abs(c.v-v)<36&&Math.abs(c.u-u)<(a+c.a)/2+6))break;
  }
  caixas.push({u,v,a});
  textos+='<g tabindex="0" role="button" data-lugar="'+e(l.id)+'"><line stroke="#497773" x1="'+x+'" x2="'+u+'" y1="'+y+'" y2="'+v+'"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="#00675c" stroke="white" stroke-width="2"/><rect x="'+(u-a/2)+'" y="'+(v-15)+'" width="'+a+'" height="30" rx="5" fill="white" opacity=".96"/>'+texto(u,v+5,(l.pais?pais(l.pais):'')+l.nome,14,'#0f3040',700,a-12)+'</g>';
 }
 return {w,h,arte:svg(w,h,base+[...linhas].join('')+textos,'Mapa dos registros')};
}
const legenda='As cores distinguem os ramos. Linhas tracejadas indicam relatos ou vínculos em estudo. As bandeiras situam os lugares citados nas fichas.';
const mapaNota='As linhas unem registros da mesma pessoa. Não indicam o itinerário exato.';
function imprimir(){
 const el=$('#impressao');if(el.childElementCount)return;
 const t=diagrama(db.raiz),m=mapa();
 const anexos=caderno.filter(x=>x.imagem).map((f,i)=>'<section id="doc-'+indice.get(f.id)+'" class="anexo">'+(!i?'<div id="anexos"></div>':'')+'<div class="regua">Documentos　/　'+e(f.id)+'</div><h2>'+e(f.titulo)+'</h2>'+img(f.imagem,f.credito)+'<small>'+e(f.onde)+'</small><div class="fim"><a href="#indice">Sumário</a><a href="#'+refId(f.id)+'">Fonte ↗</a></div></section>').join('');
 const poster='<section class="ramo-pdf" id="arvore"><div class="faixa"><h2>Árvore da família</h2><p>'+legenda+(t.pendente?' Exibição parcial. Consulte as fichas.':'')+'</p><a href="#indice">Sumário</a></div>'+t.arte+'</section>';
 const fichas=(db.fichas_pdf===true||!chapters.length)?'<section class="bloco" id="fichas"><h2>Fichas da família</h2>'+db.pessoas.slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt')).map(p=>ficha(p,true)).join('')+'</section>':'';
 el.innerHTML=primeira(true)+sumario(true)+chapters.map((c,i)=>capitulo(i,true)).join('')+anexos+quadros(true)+poster+(m?'<section class="papel"><h2>Lugares da família</h2><p>'+mapaNota+'</p>'+m.arte+'<small>Base cartográfica · Natural Earth</small></section>':'')+fichas+bibliografia();
}
const abas=[
 ['arvore','Árvore','M12 7v4M5 16v-5h14v5M9 4a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
 ['mapa','Mapa','M2 6l7-4 6 4 7-4v16l-7 4-6-4-7 4zM9 2v16M15 6v16'],
 ['linhas','Linhas','M3 5h18M3 12h18M3 19h18M9 3v4M15 10v4M7 17v4'],
 ['livro','Livro','M12 21q-5-4-10-2V3q5-2 10 2 5-4 10-2v16q-5-2-10 2V5'],
 ['fontes','Fontes',''],
 ['aberto','Em aberto','M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M9 9q0-4 4-3t0 6q-1 0-1 2M12 18v.1'],
 ['distantes','Parentes Distantes','M2 20q0-6 7-6t7 6M6 7a3 3 0 1 1 6 0 3 3 0 1 1-6 0M16 5q6 2 0 5M17 14q5 0 5 6']
];
const extra=['linhas','aberto','distantes'];
const tab=([id,t,p])=>'<button data-aba="'+id+'" class="'+(extra.includes(id)?'secundario':'')+'">'+(p?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>':'')+t+'</button>';
$('nav').innerHTML=abas.map(tab).join('')+'<button id="mais" aria-expanded="false" aria-controls="extras">Mais ▾</button><div id="extras" hidden>'+abas.filter(a=>extra.includes(a[0])).map(tab).join('')+'</div>';
let atual='',pagina=-1,posicao=0,raiz=db.raiz;
function painel(html){
 $('#painel').innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function pessoa(id){
 const p=people.get(id);if(!p)return;

 const filhos=db.pessoas.filter(r=>r.pai===id||r.mae===id);
 painel(ficha(p)+(filhos.length?'<p>Filhos　'+filhos.map(f=>who(f.id)).join(' · ')+'</p>':'')+'<button class="link" data-raiz="'+e(id)+'">Ver ascendência →</button>');
}
function busca(){
 const s=key($('#busca').value.trim()),lista=$('#achados');
 const itens=s?db.pessoas.filter(p=>key([p.nome,alias(p),p.nome_desenho,...(p.outros_nomes||[]),...(p.grafias||[]).map(g=>g.nome)].join(' ')).includes(s)):[];
 lista.hidden=!s;$('#busca').setAttribute('aria-expanded',!!s);
 lista.innerHTML=itens.map(p=>'<button data-id="'+e(p.id)+'">'+e(flag(p.origem)+p.nome)+'<small>'+e([date(p),alias(p),places.get(p.nasc?.lugar)?.nome].filter(Boolean).join(' · '))+'</small></button>').join('')||'<p>Nenhum nome encontrado.</p>';
}
function recolher(){
 $('#extras').hidden=$('#achados').hidden=true;
 for(const el of [$('#mais'),$('#busca')])el.setAttribute('aria-expanded','false');
}
function ler(){
 let fim=pagina>=chapters.length-1;
 const ir=(p,t)=>'<button data-pag="'+p+'">'+t+'</button>';
 let botoes=pagina===-1?(chapters.length?ir(0,'Começar a ler →'):'<button data-aba="arvore">Árvore →</button>')+ir(-2,'Sumário'):
 pagina===-2?ir(-1,'← Capa')+(chapters.length?ir(0,'Ler →'):''):ir(pagina-1,'← Voltar')+ir(-2,'Sumário')+(fim?'<button data-aba="fontes">Fontes →</button>':ir(pagina+1,'Próximo →'));
 main.className='lendo';
 main.innerHTML='<div class="pagina" tabindex="0">'+(pagina===-1?primeira():pagina===-2?sumario():capitulo(pagina))+'</div><div class="rodape">'+botoes+'<button id="baixar">PDF</button></div>';
 $('.pagina').scrollTop=posicao;
 $('#baixar').onclick=baixar;
}
function baixar(){
 const obj=$('#pdf-integral');
 if(!obj)return window.print();
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(obj.textContent),c=>c.charCodeAt(0))],{type:'application/pdf'}));
 a.download=db.edicao==='Privada'?'Familia-privado.pdf':'Familia.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function abrirPagina(i){pagina=i;posicao=0;abrir('livro',false)}
function explorar(view){
 const atlas=view==='mapa';
 let t=atlas?mapa():diagrama(raiz,view==='linhas');
 if(!t){main.innerHTML='<section class="painel"><h2>Mapa</h2><p>Nenhum registro com coordenadas nesta edição.</p></section>';return}
 const anos=atlas?db.pessoas.flatMap(p=>[p.nasc,...(p.fatos||[]),p.morte].filter(x=>Number.isFinite(x?.ano)&&x.lugar).map(x=>x.ano)):[];
 const antes=Math.min(...anos),depois=Math.max(...anos);
 main.className='explorar';
 main.innerHTML='<div class="viewport">'+t.arte+'</div><div class="guia">'+(atlas?mapaNota+' Base · Natural Earth':legenda+(t.pendente?' Exibição parcial.':'')+(raiz===db.raiz?'':' · '+e(people.get(raiz).nome)))+'</div><div class="comandos"><button aria-label="Ampliar">+</button><button aria-label="Reduzir">−</button><button aria-label="Enquadrar">⛶</button>'+(raiz!==db.raiz&&!atlas?'<button aria-label="Pessoa inicial">⌂</button>':'')+'</div>'+(antes<depois?'<div class="ano"><label for="ano">Até '+depois+'</label><input type="range" id="ano" min="'+antes+'" max="'+depois+'" value="'+depois+'"></div>':'');
 const box=$('.viewport');
 const fit=()=>Math.min(box.clientWidth/t.w,box.clientHeight/t.h);
 let z=fit();
 function aplicar(k,x=t.w/2,y=t.h/2){
  z=Math.min(4,Math.max(.005,k));
  const s=box.firstChild;
  s.style.width=t.w*z+'px';s.style.height=t.h*z+'px';
  s.style.margin=Math.max(0,(box.clientHeight-t.h*z)/2)+'px auto 0';
  box.scrollLeft=x*z-box.clientWidth/2;box.scrollTop=y*z-box.clientHeight/2;
 }
 const inicial=atlas?fit():Math.max(fit(),Math.min(1,box.clientHeight/815,box.clientWidth/(view==='linhas'?700:470)));
 aplicar(inicial,t.cx,t.cy);
 [...document.querySelectorAll('.comandos button')].forEach((b,i)=>b.onclick=()=>{
  if(i===3){raiz=db.raiz;return abrir(view)}
  if(i===2)return aplicar(fit());
  aplicar(z*(i===0?1.5:2/3),Math.min(t.w/2+box.scrollLeft/z,(box.scrollLeft+box.clientWidth/2)/z),Math.min(t.h/2+box.scrollTop/z,(box.scrollTop+box.clientHeight/2)/z));
 });
 if($('#ano'))$('#ano').oninput=ev=>{
  const y=Number(ev.target.value);$('.ano label').textContent='Até '+y;
  const s=box.firstChild,novo=mapa(y);s.innerHTML=new DOMParser().parseFromString(novo.arte,'image/svg+xml').documentElement.innerHTML;
 };
 let drag;
 box.onpointerdown=ev=>{if(ev.pointerType==='mouse')drag=[ev.clientX,ev.clientY,box.scrollLeft,box.scrollTop]};
 box.onpointermove=ev=>{if(drag&&ev.buttons===1){box.scrollLeft=drag[2]+drag[0]-ev.clientX;box.scrollTop=drag[3]+drag[1]-ev.clientY}};
 box.onpointerup=box.onpointercancel=()=>drag=null;
}
function lista(view){
 const duvida=view==='aberto',diretos=new Set(rede(db.raiz).rede.map(v=>v.p.id));
 const itens=db.pessoas.map(p=>{
  let notas=[...(p.duvidas||[])];
  for(const lado of ['pai','mae']){
   const r=p['ligacao_'+lado];if(!p[lado]||firme(r?.nivel)||r?.nivel==='familia')continue;
   notas.push([lado==='mae'?'Mãe':'Pai',people.get(p[lado])?.nome,r?.contra,r?.falta||r?.porque].filter(Boolean).join(' · '));
  }
  if(duvida?!notas.length:diretos.has(p.id))return '';
  return '<div>'+who(p.id)+(duvida?notas.map(x=>'<p>'+e(x)+'</p>').join(''):'<small>'+e(date(p))+'</small>')+'</div>';
 }).join('');
 main.innerHTML='<section class="painel lista"><h2>'+(duvida?'Em aberto':'Parentes Distantes')+'</h2><p>'+(duvida?'Perguntas e vínculos que ainda precisam de confirmação.':'Fichas fora da ascendência direta, incluindo familiares e candidatos em pesquisa.')+'</p>'+(itens||'<p>Nenhuma ficha nesta seção.</p>')+'</section>';
}
function abrir(view,guardar=true){
 if(guardar&&atual==='livro'&&$('.pagina'))posicao=$('.pagina').scrollTop;
 modal.close();recolher();atual=view;main.className='';main.scrollTop=0;
 document.querySelectorAll('nav [data-aba]').forEach(b=>b.dataset.aba===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 $('#mais').classList.toggle('ativo',extra.includes(view));
 if(view==='livro')ler();
 else if(view==='fontes'){main.innerHTML=acervos();$('#consulta').oninput=$('#grupo').onchange=filtrar;filtrar()}
 else if(['arvore','mapa','linhas'].includes(view))explorar(view);
 else lista(view);
}
$('#marca').onclick=()=>abrirPagina(-1);
$('#fechar').onclick=()=>modal.close();
$('#busca').oninput=busca;
$('#busca').onfocus=busca;
$('#busca').onkeydown=ev=>{if(['Enter','ArrowDown'].includes(ev.key)&&$('#achados button')){ev.preventDefault();if(ev.key==='Enter')$('#achados button').click();else $('#achados button').focus()}};
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button,[data-pessoa],[data-lugar]');
 if(el?.id==='mais'){
  const antes=$('#extras').hidden;recolher();$('#extras').hidden=!antes;el.setAttribute('aria-expanded',antes);return;
 }
 if(!ev.target.closest('.busca')||el)recolher();
 if(!el)return;
 const a=el.dataset;
 if(a.aba)abrir(a.aba);
 if(a.pag!==undefined)abrirPagina(Number(a.pag));
 if(a.raiz){raiz=a.raiz;abrir('arvore')}
 if(a.pessoa||a.id){
  const id=a.pessoa||a.id;
  if(a.id&&['arvore','linhas'].includes(atual)){
   const no=[...document.querySelectorAll('.no')].find(g=>g.dataset.pessoa===id);
   if(no)no.scrollIntoView({block:'center',inline:'center'});
   else{raiz=id;abrir(atual)}
  }
  pessoa(id);
 }
 if(a.ref&&indice.has(a.ref))painel(fonte(docs[indice.get(a.ref)]));
 if(a.lugar){
  const l=places.get(a.lugar);
  const ps=db.pessoas.filter(p=>[p.nasc,p.morte,p.origemMapa,...(p.fatos||[])].some(x=>x?.lugar===l.id));
  painel('<h2>'+e(l.nome)+'</h2><p>'+e(l.nota)+'</p>'+ps.map(p=>who(p.id)).join(' · '));
 }
});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape')recolher();
 if(ev.target.matches('g[tabindex]')&&['Enter',' '].includes(ev.key)){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
 if(modal.open||atual!=='livro'||ev.target.closest('input,select,button'))return;
 if(ev.key==='ArrowRight'&&pagina<chapters.length-1)abrirPagina(Math.max(0,pagina+1));
 if(ev.key==='ArrowLeft'&&pagina!==-1)abrirPagina(Math.max(-1,pagina-1));
});
if(matchMedia('print').matches||location.hash==='#impressao')imprimir();
else abrir('livro');
addEventListener('beforeprint',imprimir);
addEventListener('afterprint',()=>{if(!atual)abrir('livro')});
