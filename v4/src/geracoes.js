// Leitor interativo. A composição do livro e do pôster usa o diagrama de impressão.
'use strict';
let sairDaArvore=()=>{};
const nomesPaises=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames('pt-BR',{type:'region',fallback:'none'}):null;
const origensExibidas=new WeakMap();
function paisesDaFicha(p){
 if(origensExibidas.has(p))return origensExibidas.get(p);
 const o=p.origem;
 if(!flag(o)||!o.nota||!o.docs.some(id=>indice.has(id)))return [];
 const codigo=o.codigo.toUpperCase();
 const nome=nomesPaises?.of(codigo)||codigo;
 const paises=[{codigo,nome}];
 // Uma alternativa só aparece quando a própria nota de origem começa
 // com os dois países, por exemplo "Portugal ou Brasil?". Não inferir
 // a partir de uma viagem, de um sobrenome ou do país do acervo.
 const par=o.nota.match(/^(?:origem(?: em dúvida)?\s*[:·]\s*)?([\p{L} -]+?) ou ([\p{L} -]+?)(?:[?.;,:]|$)/iu);
 if(par&&nomesPaises){
  const opcoes=par.slice(1).map(s=>key(s.trim()));
  if(opcoes.includes(key(nome))){
   const outro=opcoes.find(s=>s!==key(nome));
   for(let i=0;outro&&i<676;i++){
    const c=String.fromCharCode(65+Math.floor(i/26),65+i%26),t=nomesPaises.of(c);
    if(t&&key(t)===outro){paises.push({codigo:c,nome:t});break}
   }
  }
 }
 origensExibidas.set(p,paises);
 return paises;
}
function origemEmTexto(p){
 const paises=paisesDaFicha(p);
 return paises.length?(paises.length>1?'Origem em dúvida · ':'Origem indicada · ')+paises.map(x=>x.nome).join(' ou '):'';
}
function sinalOrigem(p){
 const paises=paisesDaFicha(p);
 if(!paises.length)return '';
 const imgs=paises.map(({codigo})=>{
  const src=db.editorial?.bandeiras?.[codigo.toLowerCase()];
  return src?'<img alt="" src="'+e(src)+'">':e(pais(codigo).trim());
 });
 return '<span class="sinal-origem" aria-hidden="true">'+imgs.join('')+(imgs.length>1?'?':'')+'</span>';
}
function abrirArvore(){
 const arvore=rede(raiz),base=arvore.rede[0],todos=[];
 // Posicionar o ramo mais longo junto à borda libera espaço entre
 // gerações próximas. A ordem original é mantida nos empates.
 function ordenar(v){
  todos.push(v);
  const lado=v.via.startsWith('0')?-1:1;
  const pais=v.g&&arvore.rede.length>30?[...v.filhos].sort((a,b)=>lado*(a.peso-b.peso)):v.filhos;
  pais.forEach(ordenar);
 }
 ordenar(base);
 const colunas=['Início','Pais','Avós','Bisavós','Trisavós','Tetravós'];
 const titulo=g=>colunas[g]||((g+1)+'ª geração');
 const tons={
  '':['#0d3446','#dce8eb','#0d3446'],'0':['#265875','#e3eff4','#4387ae'],'1':['#763f65','#f0e1ea','#a96e95'],
  '00':['#175891','#e1effa','#528fc6'],'01':['#006d61','#d8f2e9','#258c76'],
  '10':['#94401e','#fbe8da','#c46b38'],'11':['#674398','#ede6f8','#9163bd']
 };
 const tracos={rever:'2 4',provavel:'5 3',pista:'1 4',familia:'2 4',certo:'9 3 1 3'};
 const graus={...labels,rever:'A conferir',certo:'Confirmado pela família'};
 const ids=new Map(todos.map(v=>[v.via,v]));
 for(const v of todos)if(v.g&&!Object.hasOwn(graus,v.nivel))v.nivel='rever';
 const ramos=todos.filter(v=>v.g===2||v.g===1&&!v.filhos.length);
 const nome=v=>v.p.nome.trim().split(/\s+/);
 const sobrenome=v=>nome(v).at(-1);
 const nomeRamo=v=>{
  const unicos=nome(v).slice(1).filter(t=>t.length>2&&ramos.every(r=>r===v||!nome(r).includes(t)));
  if(unicos.length)return unicos.at(-1);
  return ramos.filter(r=>sobrenome(r)===sobrenome(v)).length===1?sobrenome(v):nome(v)[0]+' '+sobrenome(v);
 };
 const cor=v=>tons[v.via.slice(0,2)];
 const opcoes=['Todos os vínculos','Ocultar pistas','Só documentos e confirmações da família'];
 const tracejado=nivel=>Object.hasOwn(tracos,nivel)?' stroke-dasharray="'+tracos[nivel]+'"':'';
 const guia=nivel=>'<svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true"><path d="M1 5H25" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"'+tracejado(nivel)+'/></svg>';
 const numero=(n,s,p)=>n+' '+(n===1?s:p);
 const datas=p=>p.vivo||(!p.nasc?.ano&&!p.morte?.ano)?'':[p.nasc,p.morte].map(f=>f?.ano?(f.aprox?'c. ':'')+f.ano:'').join(' – ').replace(/^ – /,'† ').replace(/ – $/,'');
 const inicial=base.p.nome.length>32||db.edicao==='Familiar'?'Árvore da família':'Árvore de '+nome(base)[0];
 let filtro=0,ramo='',limite=Infinity,zoom=1,anos=false,visiveis=[],arraste;
 const atualizacao=new AbortController(),evento={signal:atualizacao.signal};
 const caixa=document.createElement('canvas').getContext('2d');
 const icones={
  tree:'M12 21v-7M4 9v4q0 3 3 3h10q3 0 3-3V9M12 14V6M2 5h4v4H2zM18 5h4v4h-4zM10 2h4v4h-4z',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  down:'m6 9 6 6 6-6',
  filter:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  calendar:'M4 5h16v16H4zM8 3v4M16 3v4M4 11h16',
  minus:'M5 12h14',
  plus:'M5 12h14M12 5v14',
  fit:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M9 9h6v6H9z',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  right:'m9 6 6 6-6 6',
  back:'M20 12H4m7-7-7 7 7 7',
 };
 const icone=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icones[k]+'"/></svg>';
 const botao=(id,k,t,mostrar=false)=>'<button type="button" class="acao" id="'+id+'" aria-label="'+t+'" title="'+t+'">'+icone(k)+(mostrar?'<span>'+t+'</span>':'')+'</button>';
 const selecionar=(id,k,t)=>'<label class="acao">'+icone(k)+'<span></span>'+icone('down')+'<select aria-label="'+t+'" id="'+id+'"></select></label>';
 const voltar=raiz!==db.raiz?'<button class="acao" data-raiz="'+e(db.raiz)+'" aria-label="Pessoa inicial" title="Pessoa inicial">'+icone('back')+'</button>':'';
 const legenda=['provado','certo','familia','provavel','pista','rever'].filter(n=>todos.some(v=>v.nivel===n));
 document.body.classList.add('na-arvore');
 const marca=$('#marca').lastChild,original=marca.textContent;
 marca.textContent='Ancestrama';
 const publico=document.createElement('span');
 publico.className='publico-arv';publico.textContent=edicao;
 $('header').append(publico);
 main.className='geracoes';
 main.innerHTML='<div class="guia"><div class="resumo"><h1>'+e(inicial)+'</h1><span role="status"></span></div><div class="opcoes">'+voltar+
   selecionar('quantidade','layers','Gerações visíveis')+botao('datasArvore','calendar','Datas',true)+botao('filtroArvore','filter','Filtros',true)+botao('expandir','expand','Concentrar na árvore')+'</div></div>'+
   '<div class="viewport" tabindex="0" role="region" aria-label="Árvore de antepassados"><div class="quadro"><div class="cabecalhos"></div><div class="desenho"></div></div></div>'+
   '<div class="miniatura" hidden><div class="visao" role="slider" tabindex="0" aria-label="Navegar pelas gerações" aria-valuemin="1"></div>'+botao('antesArv','back','Gerações anteriores')+'<span class="intervalo"></span>'+botao('depoisArv','right','Gerações seguintes')+'</div>'+
   '<div class="base-arvore"><div class="ramos"></div>'+selecionar('ramoArv','tree','Escolher ramo')+
   '<button class="chave" aria-label="Legenda dos vínculos">'+legenda.map(n=>'<span>'+guia(n)+e(n==='certo'?'Família':graus[n])+'</span>').join('')+'</button>'+
   '<div class="escala">'+botao('menosArv','minus','Reduzir')+'<button id="percentual" aria-label="Restaurar escala"></button>'+botao('maisArv','plus','Ampliar')+botao('tudoArv','fit','Enquadrar')+'</div></div>';
 const area=main.querySelector('.viewport'),quadro=main.querySelector('.quadro'),topo=main.querySelector('.cabecalhos'),grafico=main.querySelector('.desenho');
 const mini=main.querySelector('.miniatura'),visao=mini.querySelector('.visao'),seletor=$('#quantidade'),escolha=$('#ramoArv');
 const alternativas=[['','Todos os ramos'],...ramos.map(v=>[v.via,nomeRamo(v)])];
 escolha.innerHTML=alternativas.map(([k,t])=>'<option value="'+k+'">'+e(t)+'</option>').join('');
 const legendaRamos=main.querySelector('.ramos');
 legendaRamos.innerHTML=ramos.length?alternativas.map(([k,t])=>'<button data-ramo="'+k+'" title="'+e(t)+'">'+(k?'<i style="background:'+tons[k][2]+'"></i>':'')+'<span>'+e(k?t:'Todos')+'</span></button>').join(''):'';
 escolha.parentElement.hidden=!ramos.length;
 main.querySelector('.chave').hidden=!legenda.length;
 const configurar=(el,valor,texto)=>{
  el.value=valor;el.parentElement.querySelector('span').textContent=texto;
 };
 function ajustar(v,w,f){
  const palavras=nome(v),nomeCompleto=palavras.join(' ');
  const ultimo=palavras.at(-1);
  const sufixo=v.g===0&&palavras.length>3?palavras[1]:ultimo;
  const abreviado=palavras.length>2?palavras[0]+' '+sufixo:nomeCompleto;
  const sinal=sinalOrigem(v.p),quantos=paisesDaFicha(v.p).length;
  for(let tam=f;tam>=9;tam-=.5){
   caixa.font='610 '+tam+'px "DM Arvore",sans-serif';
   const cabe=(t,i)=>caixa.measureText(t).width+(i===0&&quantos?(quantos>1?3.7:1.65)*tam:0)<=w-10;
   for(const texto of new Set([nomeCompleto,abreviado])){
    if(cabe(texto,0))return [sinal+e(texto),tam];
    const partes=texto.split(' ');
    const pares=partes.slice(1).map((_,i)=>[partes.slice(0,i+1).join(' '),partes.slice(i+1).join(' ')])
     .filter(par=>par.every(cabe)).sort((a,b)=>Math.abs(a[0].length-a[1].length)-Math.abs(b[0].length-b[1].length));
    if(pares.length)return [sinal+pares[0].map(e).join('<br>'),tam];
   }
  }
  return [sinal+e(abreviado),Math.max(10,f-1)];
 }
 function selecionarRamo(k){
  ramo=k;limite=Infinity;restaurar();
 }
 function restaurar(){zoom=1;desenhar();area.scrollTo(0,0)}
 function filtrar(){
  const aceitos=new Set();
  const incluir=v=>!v.g||aceitos.has(v.anterior)&&
   (!ramo||v.via.startsWith(ramo)||ramo.startsWith(v.via))&&
   (!filtro||firme(v.nivel)||filtro===1&&v.nivel==='provavel');
  for(const v of todos)if(incluir(v))aceitos.add(v);
  return [...aceitos];
 }
 function desenhar(){
  if(!area.isConnected)return;
  const lista=filtrar(),max=Math.max(...lista.map(v=>v.g))+1;
  const qtd=Math.min(max,limite);
  visiveis=lista.filter(v=>v.g<qtd);
  const colunas=Array.from({length:qtd},()=>[]);
  for(const v of visiveis)colunas[v.g].push(v);
  const total=new Set(visiveis.map(v=>v.p.id)).size;
  const qtdTexto=n=>numero(n,'geração','gerações');
  main.querySelector('.resumo span').textContent=numero(total,'pessoa','pessoas')+' · '+qtdTexto(qtd)+(arvore.pendente?' · Parcial':'');
  seletor.innerHTML=Array.from({length:max},(_,i)=>'<option value="'+(i+1)+'">'+qtdTexto(i+1)+'</option>').join('');
  configurar(seletor,qtd,qtdTexto(qtd));seletor.disabled=max===1;
  configurar(escolha,ramo,escolha.selectedOptions[0].textContent);
  for(const b of legendaRamos.children)b.setAttribute('aria-pressed',b.dataset.ramo===ramo);
  $('#percentual').textContent=Math.round(zoom*100)+'%';
  $('#menosArv').disabled=zoom<=1;$('#maisArv').disabled=zoom>=3;
  $('#datasArvore').setAttribute('aria-pressed',anos);
  $('#filtroArvore').classList.toggle('aplicado',!!filtro);
  const estreito=area.clientWidth<760;
  const W=Math.max(area.clientWidth,qtd*(estreito?Math.max(106,area.clientWidth/3):112))*zoom;
  mini.hidden=W<=area.clientWidth+1;
  const linhas=Math.max(...colunas.map(c=>c.length)),passo=W/qtd;
  const altura=area.clientHeight-topo.offsetHeight;
  const H=Math.max(altura,linhas*(anos?52:estreito?44:26)+16)*zoom;
  const espaco=(H-16)/linhas,fonte=Math.min(16,passo/10.6,(espaco-5)/(anos?3.45:2.19));
  quadro.style.width=W+'px';grafico.style.height=H+'px';
  topo.innerHTML=colunas.map((_,g)=>'<span>'+titulo(g)+'</span>').join('');
  // A ordem da visita mantém irmãos de ramo contíguos mesmo quando o
  // mesmo ascendente reaparece. Cada posição é identificada pelo caminho.
  const pos=new Map();
  colunas.forEach((col,g)=>{
   const w=Math.min(passo-Math.min(76,Math.max(19,passo*.21)),210*zoom);
   const f=Math.max(10,Math.min(21,fonte+(g<3?2:g===3?1:0)));
   const h=Math.min((H-16)/col.length-3,(anos?4:2.8)*f+(g<3?15:0));
   const alturaUtil=estreito&&g<4?Math.min(H,Math.max(altura*zoom,(h+6)*col.length)):H;
   const d=Math.min((alturaUtil-16)/col.length,Math.max(espaco,h+5));
   const ys=col.map((v,j)=>{
    const regular=alturaUtil*(j+.5)/col.length;
    return g<4?regular:regular*.45+pos.get(v.anterior).y*.55;
   });
   for(let j=0;j<col.length;j++)ys[j]=Math.max(ys[j],j?ys[j-1]+d:8+d/2);
   for(let j=col.length-1;j>=0;j--)ys[j]=Math.min(ys[j],j<col.length-1?ys[j+1]-d:alturaUtil-8-d/2);
   col.forEach((v,j)=>pos.set(v,{x:(g+.5)*passo-w/2,y:ys[j],w,h,f}));
  });
  let caminhos='',pessoas='',mapa='';
  for(const v of visiveis){
   const {x,y,w,h,f}=pos.get(v),[forte,claro,linha]=cor(v),p=v.p;
   if(v.anterior){
    const a=pos.get(v.anterior),esq=a.x+a.w-1,dir=x+1,meio=(dir+esq)/2;
    caminhos+='<path class="elo" data-via="'+v.via+'" data-de="'+e(v.anterior.p.id)+'" data-para="'+e(p.id)+'" data-nivel="'+e(v.nivel)+'" d="M'+esq+' '+a.y+' C'+meio+' '+a.y+' '+meio+' '+y+' '+dir+' '+y+'" stroke="'+linha+'" stroke-width="'+(v.g<3?2.65:1.8)+'"'+tracejado(v.nivel)+'/>';
   }
   const data=anos?datas(p):'',rotulo=[p.nome,alias(p),titulo(v.g),datas(p),graus[v.nivel],origemEmTexto(p)].filter(Boolean).join(' · ');
   const [texto,tam]=ajustar(v,w,Math.min(f,(h-1.2)/(data?3.32:2.16)));
   pessoas+='<button class="no'+(v.g<3?' proximo':'')+'" data-pessoa="'+e(p.id)+'" data-via="'+v.via+'" aria-label="'+e(rotulo)+'" title="'+e(rotulo)+'" style="--forte:'+forte+';--claro:'+claro+';left:'+x+'px;top:'+(y-h/2)+'px;width:'+w+'px;height:'+h+'px;font-size:'+tam+'px"><span>'+texto+'</span>'+(data?'<small>'+e(data)+'</small>':'')+'</button>';
   if(!mini.hidden)mapa+='<rect x="'+x+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="5" fill="'+linha+'"/>';
  }
  grafico.classList.remove('seguindo');
  grafico.innerHTML='<svg class="ligacoes" width="'+W+'" height="'+H+'" fill="none" stroke-linecap="round" aria-hidden="true">'+caminhos+'</svg>'+pessoas;
  if(!mini.hidden){
   visao.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+mapa+'</svg><div class="janela"></div>';
   visao.setAttribute('aria-valuemax',qtd);situar();
  }
  // A chamada do livro só ocupa espaço realmente livre nas últimas colunas.
  const cap=chapters.findIndex(c=>c.imagem?.src&&c.titulo);
  if(qtd>=8&&cap>=0&&!estreito&&!ramo&&!filtro&&zoom===1&&!anos&&!main.classList.contains('ampla')){
   const esquerda=W-3*passo+14;
   const vazio=Math.min(...[...pos.values()].filter(p=>p.x+p.w>esquerda).map(p=>p.y-p.h/2));
   if(vazio>=172&&passo>=110){
    const c=chapters[cap];
    grafico.insertAdjacentHTML('beforeend','<button class="chamada-livro" data-pag="'+cap+'" style="left:'+esquerda+'px;width:'+(3*passo-30)+'px;height:'+Math.min(vazio-50,180)+'px"><img alt="" src="'+e(c.imagem.src)+'"><span><strong>'+e(c.titulo)+'</strong><small>'+icone('book')+' Ler história '+icone('right')+'</small></span></button>');
   }
  }
 }
 function situar(){
  if(mini.hidden)return;
  const janela=visao.querySelector('.janela');
  const c=topo.children.length,largura=area.scrollWidth,altura=area.scrollHeight-topo.offsetHeight;
  const inicio=area.scrollLeft/largura,fim=inicio+area.clientWidth/largura;
  const primeira=Math.floor(inicio*c+.05)+1,ultima=Math.min(c,Math.ceil(fim*c-.05));
  Object.assign(janela.style,{left:inicio*100+'%',width:area.clientWidth/largura*100+'%',
   top:area.scrollTop/altura*100+'%',height:(area.clientHeight-topo.offsetHeight)/altura*100+'%'});
  visao.setAttribute('aria-valuenow',primeira);
  mini.querySelector('.intervalo').textContent=primeira+'–'+ultima+' / '+c;
  $('#antesArv').disabled=area.scrollLeft<2;$('#depoisArv').disabled=largura-area.scrollLeft-area.clientWidth<2;
 }
 function mover(delta){
  const unidade=area.scrollWidth/topo.children.length;
  area.scrollLeft=Math.round(area.scrollLeft/unidade+delta)*unidade;
 }
 function localizar(ev){
  const r=visao.getBoundingClientRect();
  area.scrollLeft=area.scrollWidth*(ev.clientX-r.left)/r.width-area.clientWidth/2;
  area.scrollTop=grafico.clientHeight*(ev.clientY-r.top)/r.height-(area.clientHeight-topo.offsetHeight)/2;
 }
 function ampliar(delta){
  const x=(area.scrollLeft+area.clientWidth/2)/area.scrollWidth,y=(area.scrollTop+area.clientHeight/2)/area.scrollHeight;
  zoom=delta?Math.min(3,Math.max(1,zoom+delta)):1;
  desenhar();area.scrollTo(x*area.scrollWidth-area.clientWidth/2,y*area.scrollHeight-area.clientHeight/2);
 }
 function destacar(no){
  grafico.classList.toggle('seguindo',!!no);
  for(const el of grafico.querySelectorAll('.caminho'))el.classList.remove('caminho');
  for(let v=no&&ids.get(no.dataset.via);v;v=v.anterior){
   for(const el of grafico.querySelectorAll('[data-via="'+v.via+'"]'))el.classList.add('caminho');
  }
 }
 function caminho(v){
  const lista=[];
  for(let n=v;n;n=n.anterior)lista.push(n);
  const elo=v.anterior.p['ligacao_'+(v.via.endsWith('0')?'pai':'mae')]||{};
  const info=[elo.porque,elo.contra,elo.falta].filter(Boolean).map(t=>'<p>'+e(t)+'</p>').join('');
  return '<div class="percurso"><strong>'+e(graus[v.nivel]||'A conferir')+'</strong> · '+(v.via.endsWith('0')?'Pai':'Mãe')+' de '+who(v.anterior.p.id)+
   info+cites(elo.docs)+'</div><h3>Caminho até '+e(nome(base)[0])+'</h3><div class="trilha">'+lista.map(n=>'<button data-id="'+e(n.p.id)+'" title="'+e(n.p.nome)+'">'+e(lista.some(r=>r!==n&&nome(r)[0]===nome(n)[0])?n.p.nome:nome(n)[0])+'</button>').join(icone('right'))+'</div>';
 }
 function filtros(){
  painel('<h2>Filtros da árvore</h2><p>O filtro vale para o caminho inteiro a partir da pessoa inicial.</p>'+
   opcoes.map((t,i)=>'<button class="opcao" data-filtro="'+i+'" aria-pressed="'+(filtro===i)+'">'+t+'</button>').join('')+
   '<h3>Como ler as linhas</h3>'+legenda.map(n=>'<p class="amostra">'+guia(n)+e(graus[n])+'</p>').join('')+
   '<p>As cores distinguem os ramos. As bandeiras indicam a origem citada nas fontes. Duas bandeiras com “?” indicam alternativas.</p><button class="opcao" id="datasFiltro">'+(anos?'Ocultar':'Mostrar')+' datas</button>');
  $('#datasFiltro').onclick=()=>{modal.close();$('#datasArvore').click()};
  for(const b of modal.querySelectorAll('[data-filtro]'))b.onclick=()=>{filtro=Number(b.dataset.filtro);limite=Infinity;modal.close();restaurar()};
 }
 function tela(){
  const ampla=main.classList.toggle('ampla');
  document.body.classList.toggle('so-arvore',ampla);
  const b=$('#expandir');
  b.innerHTML=icone(ampla?'shrink':'expand');b.title=ampla?'Voltar à tela completa':'Concentrar na árvore';b.setAttribute('aria-label',b.title);
  desenhar();
 }
 escolha.onchange=()=>selecionarRamo(escolha.value);
 legendaRamos.onclick=ev=>{const b=ev.target.closest('[data-ramo]');if(b)selecionarRamo(b.dataset.ramo)};
 seletor.onchange=()=>{limite=Number(seletor.value);restaurar()};
 $('#datasArvore').onclick=()=>{anos=!anos;restaurar()};
 $('#expandir').onclick=tela;
 $('#filtroArvore').onclick=main.querySelector('.chave').onclick=filtros;
 $('#menosArv').onclick=()=>ampliar(-.25);$('#maisArv').onclick=()=>ampliar(.25);
 $('#percentual').onclick=()=>ampliar(0);
 $('#tudoArv').onclick=()=>{ramo='';limite=Infinity;filtro=0;anos=false;restaurar()};
 $('#antesArv').onclick=()=>mover(-1);$('#depoisArv').onclick=()=>mover(1);
 visao.onpointerdown=ev=>{visao.setPointerCapture(ev.pointerId);localizar(ev)};
 visao.onpointermove=ev=>{if(visao.hasPointerCapture(ev.pointerId))localizar(ev)};
 visao.onkeydown=ev=>{
  if(['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)){
   ev.preventDefault();mover(({ArrowLeft:-1,ArrowRight:1,Home:-100,End:100})[ev.key]);
  }
 };
 area.onscroll=situar;
 area.onpointerdown=ev=>{
  if(ev.pointerType!=='mouse'||ev.button||ev.target.closest('button'))return;
  area.setPointerCapture(ev.pointerId);arraste=[ev.clientX+area.scrollLeft,ev.clientY+area.scrollTop];
 };
 area.onpointermove=ev=>{if(arraste)area.scrollTo(arraste[0]-ev.clientX,arraste[1]-ev.clientY)};
 area.onlostpointercapture=()=>arraste=null;
 grafico.onpointerover=ev=>{if(ev.pointerType==='mouse'&&!modal.open)destacar(ev.target.closest('.no'))};
 grafico.onpointerleave=grafico.onfocusout=()=>{if(!modal.open)destacar(null)};
 grafico.onfocusin=ev=>destacar(ev.target.closest('.no'));
 grafico.onkeydown=ev=>{
  const via=ev.target.dataset.via;
  if(via===undefined||!ev.key.startsWith('Arrow'))return;
  const col=visiveis.filter(v=>v.g===via.length),i=col.indexOf(ids.get(via));
  const prox=ev.key==='ArrowRight'?visiveis.find(v=>v.anterior===col[i]):
    ev.key==='ArrowLeft'?col[i].anterior:col[i+(ev.key==='ArrowUp'?-1:1)];
  if(prox){ev.preventDefault();grafico.querySelector('button[data-via="'+prox.via+'"]').focus()}
 };
 document.addEventListener('keydown',ev=>{
  if(!modal.open&&main.classList.contains('ampla')&&ev.key==='Escape')tela();
 },evento);
 modal.addEventListener('close',()=>destacar(null),evento);
 // Mantém a ocorrência selecionada quando duas rotas chegam à mesma ficha.
 let selecionado;
 grafico.onclick=ev=>{selecionado=ev.target.closest('.no')};
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-id],button[data-pessoa]');
  if(!b||!modal.open||!$('#painel .registro'))return;
  const id=b.dataset.id||b.dataset.pessoa;
  if(selecionado?.dataset.pessoa!==id)selecionado=[...grafico.querySelectorAll('.no')].find(no=>no.dataset.pessoa===id);
  if(!selecionado)return;
  const v=ids.get(selecionado.dataset.via);
  destacar(selecionado);
  const cabecalho=$('#painel .registro h3');
  const origem=sinalOrigem(v.p);
  const nota=origem&&cabecalho.parentElement.querySelector(':scope > p:not(.destaque)');
  cabecalho.textContent=v.p.nome;
  cabecalho.insertAdjacentHTML('afterend','<small>'+e([titulo(v.g),datas(v.p)].filter(Boolean).join(' · '))+'</small>'+
   (origem?'<strong class="origem">'+origem+e(origemEmTexto(v.p))+'</strong>':'')+(v.g?caminho(v):''));
  if(nota)$('#painel .origem').after(nota);
 },evento);
 const observador=new ResizeObserver(()=>{
  const via=grafico.contains(document.activeElement)?document.activeElement.dataset.via:undefined;
  desenhar();
  if(via!==undefined)grafico.querySelector('button[data-via="'+via+'"]')?.focus({preventScroll:true});
 });
 observador.observe(main);
 sairDaArvore=()=>{
  atualizacao.abort();observador.disconnect();marca.textContent=original;publico.remove();
  document.body.classList.remove('na-arvore','so-arvore');
  sairDaArvore=()=>{};
 };
 desenhar();
 document.fonts.ready.then(()=>{if(area.isConnected&&!grafico.contains(document.activeElement))desenhar()});
}
