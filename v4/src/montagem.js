'use strict';
// O leitor aprovado nunca é executado pela oficina. Lemos apenas formas literais
// conhecidas da composição antiga e mantemos o código original fora da prévia.
globalThis.Montagem=(()=>{
 const exigir=(ok,msg)=>{if(!ok)throw Error(msg)};
 const norm=s=>s.normalize('NFC').replace(/[\s\u00ad]+/gu,'').toLowerCase();
 function estilo(a,p){
  const {pares,bandeiras,data}=a.perfil;
  const texto=p.inicio+p.meio+p.fim;
  const tabela=texto.match(/\bconst raios=(\{[^;\n]{0,500000}\});/);
  exigir(tabela&&texto.includes('svg.palco')&&texto.includes('capArv'),'A arte da árvore exige um conversor compatível. Preserve as edições originais.');
  const cores=Verificar.lerDados(tabela[1]);
  exigir(cores&&Object.values(cores).every(x=>typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x)),'Confira as cores de cada ramo.');
  const extras=Object.create(null);
  // Algumas edições antigas têm legendas avulsas junto à segunda grafia.
  // Só aceitamos texto plano. Nunca avaliar expressões do leitor.
  const datas=texto.match(/const anos=p=>\{([^\n]{1,1600})/)?.[1]||'';
  const nomes=texto.match(/function segundas\([^)]*\)\{([\s\S]{1,3000}?)\n\}/)?.[1]||'';
  for(const [,id,anos] of datas.matchAll(/if\(p\.id==='([\w.-]+)'\)return '([^'<>]{1,90})'/g))(extras[id]??={}).anos=anos;
  for(const [,id,linhas] of nomes.matchAll(/p\.id==='([\w.-]+)'\?\[('[^'<>]{1,90}'(?:,'[^'<>]{1,90}'){0,3})\]/g))
   (extras[id]??={}).formas=linhas.slice(1,-1).split("','");
  for(const [,id,nota] of nomes.matchAll(/if\(p\.id==='([\w.-]+)'\)\{h\+='<text [^>\n]{1,350}>([^<>']{1,90})<\/text>/g))(extras[id]??={}).nota=nota;
  const padrao=texto.match(/raios\[n\.p\.id\]\|\|'(#[a-f0-9]{6})'/i)?.[1];
  return {cores,pares,bandeiras,data,extras,padrao};
 }
 function cena(d,e){
  const {todos}=Radial.distribuir(d,e);
  return JSON.stringify(todos.map(({p,nivel})=>[p.id,p.pai,p.mae,p.nome,p.nasc,p.morte,p.origem,p.vivo,nivel]));
 }
 // Somente o recorte desta edição alimenta a descrição, nunca a matriz.
 function alternativa(d,e){
  const nome=p=>e.pares?.[p.id]?.[2]||p.nome;
  const graus={provado:'documentado',certo:'confirmado',provavel:'provável',pista:'pista',familia:'relato familiar'};
  let texto='Árvore radial.';
  for(const {p,pai,nivel} of Radial.distribuir(d,e).todos){
   const lado=pai?.p.pai===p.id?'Pai':'Mãe';
   const trecho=pai?' '+lado+' de '+nome(pai.p)+', '+nome(p)+' ('+(graus[nivel]||'a conferir')+').':
    ' Pessoa inicial, '+nome(p)+'.';
   if(texto.length+trecho.length>6000)return texto+' Consulte as demais fichas no livro HTML.';
   texto+=trecho;
  }
  return texto;
 }
 function estruturar(bytes,arvore,descricao,titulos){
  const descricoes=new Map();
  for(const {pg,indice} of Enxerto.abrir(bytes).paginas){
   if(pg.has('/StructParents'))continue;
   const n=indice+1;
   descricoes.set(n,n===arvore?{titulo:'Árvore radial',alternativa:descricao}:
    {titulo:titulos.get(n)||'Página '+n});
  }
  if(!descricoes.size)return {bytes,pendente:false};
  const novo=Enxerto.estruturar(bytes,descricoes);
  return {bytes:novo,pendente:novo===bytes};
 }
 async function geometria(bytes,n){
  const task=await Extrair.abrir(bytes);
  try{
   const doc=await task.promise;
   const pg=await doc.getPage(n);
   const [x,y,w,h]=pg.view;
   exigir(!x&&!y&&!pg.rotate&&!((await pg.getAnnotations()).length),'A página da árvore contém links ou rotação incompatíveis.');
   return [w,h];
  }finally{await task.destroy()}
 }
 // O leitor legado conta capítulos. A rolagem mantém o texto integral em
 // tela. No WebKit o campo de busca nem sempre envia change ao perder o foco.
 function teclado(s){
  const antigo="if(e.key==='Enter')e.currentTarget.blur()";
  // Uma captura global antiga interceptava a tecla antes de chegar ao campo.
  s=s.replace("if(e.target.matches('input,select,textarea'))e.stopPropagation()", "if(e.target.id!=='busca'&&e.target.matches('input,select,textarea'))e.stopPropagation()");
  return s.replace(antigo,"if(e.key==='Enter'&&!e.isComposing){e.preventDefault();const f=e.currentTarget;let abriu=false;const mudou=()=>{abriu=true};f.addEventListener('change',mudou);f.blur();f.removeEventListener('change',mudou);if(!abriu)f.dispatchEvent(new Event('change'))}");
 }
 async function conferirMiolo(livro,pdf,mapa,plano,d,arvore,numeradas){
  const textos=await Extrair.paginas(pdf,null,true);
  const {paginas,paginasExtras,trechos}=mapa;
  exigir(textos.length===paginas[livro.length]&&paginas[1]===1,'Número de páginas inesperado na prova.');
  const {ed}=mapa;
  const capitulos=new Set(plano.capitulos.map(c=>c.i+4));
  const inseridas=new Set((mapa.revisoes||[]).map(r=>r.pagina));
  Capitulos.conferir(textos,mapa);
  for(let i=1;i<=livro.length;i++){
   const n=paginas[i],extras=paginasExtras[i-4]||[];
   exigir(n===i||n>i,'Posição de página inválida.');
   if(i<livro.length){
    exigir(paginas[i+1]>n,'A ordem das páginas mudou.');
    for(let j=n+1;j<paginas[i+1];j++)exigir(inseridas.has(j)||extras.includes(j),'Folha sem identificação na prova.');
   }
   if(i===arvore||capitulos.has(i)||ed.alterados.has(i-4))continue;
   let antes=norm(livro[i-1]);const depois=norm(textos[n-1]);
   if(ed.novos.length){
    if(i===1||i===mapa.indice){
     const total=ed.originais+'capítulos';
     exigir(antes.includes(total),'Total de capítulos não reconhecido.');
     antes=antes.replace(total,d.livro.length+'capítulos');
    }
    if(i===2||i===3){
     exigir(depois.startsWith(antes.replace((i-1)+'de2',(i-1)+'de3'))&&depois.includes('capítulos'),'Confira a chamada da nova folha do sumário.');
     continue;
    }
   }
   if(numeradas.has(i)&&i===mapa.indice)Acabamento.conferirIndice(antes,depois,i,paginas);
   else if(numeradas.has(i))exigir(antes.endsWith(String(i))&&depois===antes.slice(0,-String(i).length)+n,'Numeração ou conteúdo divergente no caderno.');
   else exigir(antes===depois,'O conteúdo de uma página fora da revisão mudou.');
  }
  for(const {pagina,texto} of trechos)exigir(norm(textos[pagina-1]).includes(norm(texto)),'Um trecho não foi confirmado na página '+pagina+'.');
  for(const i of capitulos){
   if(ed.alterados.has(i-4))continue;
   const n=paginas[i],partes=[n,...paginasExtras[i-4]||[]];
   const impresso=partes.map(k=>norm(textos[k-1])).join('');
   // Os títulos e rodapés repetidos separam os blocos nas continuações.
   let pos=0;
   for(const par of d.livro[i-4].texto){
    for(const palavra of par.split(/\s+/u)){
     const w=norm(palavra),k=impresso.indexOf(w,pos);
     exigir(k!==-1,'Conteúdo ausente ou fora de ordem no capítulo '+(i-3)+'.');pos=k+w.length;
    }
   }
  }
  return textos;
 }
 async function verificar(original,novo,liberadas){
  const textos=await Extrair.paginas(novo,null,true);
  exigir(original.length===textos.length&&textos.every((s,i)=>liberadas.has(i+1)||s===original[i]),'O conteúdo de uma página fora da revisão mudou.');
  return textos;
 }
 async function compor(a,t,plano,nova){
  const p=a.edicoes[t],d=plano.edicoes[t],e=estilo(a,p);
  const livro=await Extrair.paginas(p.pdf,null,true),poster=await Extrair.paginas(p.poster,null,true);
  const original=livro.length-poster.length+1;
  exigir(original>p.d.livro.length&&poster.length&&norm(poster[0]).length>60&&
   norm(poster[0])===norm(livro[original-1]),'Não foi possível localizar o pôster e seu caderno no livro aprovado.');
  const ed=plano.inclusoes[t],correcoes=plano.capitulos.filter(x=>!ed.alterados.has(x.i));
  const mapa=correcoes.length?await Recompor.repaginar(p.pdf,correcoes,{paginasCapitulos:p.d.livro.map((_,i)=>i+4)}):
    {pdf:p.pdf,paginas:Array.from({length:livro.length+1},(_,i)=>i),paginasExtras:[],trechos:[]};
  mapa.ed=ed;
  await Capitulos.editar(a,t,d,ed,mapa);
  const {paginas,paginasExtras}=mapa,pagina=paginas[original],fotos=plano.fotos[t];
  mapa.indice=original+1;
  const acabamento=await Acabamento.aplicar(mapa.pdf,paginas,fotos.filter(f=>!ed.alterados.has(f.i)),original);
  let arvore=p.poster,pdf=acabamento.pdf;
  const mudou=cena(d,e)!==cena(p.d,e);
  if(mudou){
   const tamanhos=[await geometria(p.pdf,original),await geometria(p.poster,1)];
   const doador=await Radial.emitir(d,e,...tamanhos);
   pdf=await Enxerto.substituir(pdf,doador,[[pagina,1]]);
   arvore=await Enxerto.substituir(p.poster,doador,[[1,2]]);

  }
  if(ed.novos.length){
   pdf=Acabamento.contagem(pdf,ed.originais,d.livro.length,pagina+1);
   arvore=Acabamento.contagem(arvore,ed.originais,d.livro.length,2,true);
   poster[1]=poster[1].replace(new RegExp('\\b'+ed.originais+'(?=\\s+CAPÍTULOS)','i'),String(d.livro.length));
  }
  // A ordem e os destinos só estão definidos depois de todas as trocas.
  // Reedições sem mudança e o público não afetado mantêm os bytes originais.
  let estruturaPendente=false;
  if(pdf!==p.pdf||arvore!==p.poster){
   const descricao=alternativa(d,e);
   if(pdf!==p.pdf){
    const titulos=new Map((mapa.revisoes||[]).map(r=>[r.pagina,r.label]));
    for(let i=0;i<p.d.livro.length;i++){
     const n=paginas[i+4];
     if(!titulos.has(n))titulos.set(n,'Capítulo '+(i+1));
     for(const extra of paginasExtras[i]||[])titulos.set(extra,'Continuação do capítulo '+(i+1));
    }
    const marcado=estruturar(pdf,pagina,descricao,titulos);
    pdf=marcado.bytes;
    estruturaPendente=marcado.pendente;
   }
   if(arvore!==p.poster){
    const marcado=estruturar(arvore,1,descricao,new Map());
    arvore=marcado.bytes;
    estruturaPendente ||= marcado.pendente;
   }
  }
  const textos=pdf===p.pdf?livro:await conferirMiolo(livro,pdf,mapa,plano,d,mudou?original:0,acabamento.numeradas);
  const folhas=arvore===p.poster?poster:await verificar(poster,arvore,new Set([1]));
  exigir(norm(folhas[0])===norm(textos[pagina-1]),'A árvore do livro não coincide com o pôster.');

  if(mudou){
   const visivel=norm(folhas[0]);
   for(const {p:f} of Radial.distribuir(d,e).todos){
    const exibido=e.pares?.[f.id]?.[2]||f.nome;
    exigir(visivel.includes(norm(exibido)),'Há nomes sem confirmação no texto do pôster. Confira a fonte e a largura.');
   }
  }
  const dados=JSON.stringify(d).replaceAll('<','\\u003c');
  const conferir=new Map();
  for(const {i} of [...plano.capitulos,...fotos]){
   conferir.set(paginas[i+4],'Capítulo '+(i+1));
   for(const extra of paginasExtras[i]||[])conferir.set(extra,'Continuação do capítulo '+(i+1));
  }
  for(const r of mapa.revisoes||[])conferir.set(r.pagina,r.label);
  if(mudou||pagina!==original)conferir.set(pagina,'Árvore');
  const revisar=[...conferir].sort(([a],[b])=>a-b);
  const foco=mudou?pagina:revisar[0]?.[0]||pagina;
  const par={...p,inicio:teclado(p.inicio),meio:teclado(p.meio),fim:teclado(p.fim),
   poster:arvore,pdf,dados,d,estruturaPendente,prova:true,atualizada:true,pagina,mudou,correcoes:plano.capitulos.length,
   fotos:fotos.length+ed.acoes.filter(q=>q.tipo!=='capitulo'||q.imagem).length,extras:textos.length-livro.length,revisar,foco};
  if(!ed.acoes.length&&!plano.mudancas.length&&!plano.capitulos.length&&!fotos.length){
   // Uma proposta exclusiva do outro público não deve mudar nem o leitor aprovado.
   Object.assign(par,{inicio:p.inicio,meio:p.meio,fim:p.fim,dados:p.dados});
  }
  LeitorMiolo.aplicar(par,ed);
  const html=Acervo.compor(par);
  exigir(JSON.stringify(Nomes.ler(html))===JSON.stringify(d)&&await Acervo.sha(Verificar.incorporado(html))===await Acervo.sha(pdf),'Dados ou PDF incorporado divergentes.');
  if(t==='familiar'){
   const partes=Acervo.fragmentos(par.inicio+par.meio+par.fim);
   const conteudo=[d,textos,textos.extras,folhas,folhas.extras,partes];
   Acervo.proteger(nova,conteudo);
   // Uma pessoa sem datas pode estar protegida mesmo sem vivo=true. Compare
   // também grafias acrescentadas sem invalidar a exposição inicial aprovada.
   const anteriores=new Map(a.matriz.pessoas.map(f=>[f.id,f]));
   const formas=x=>[x?.nome,...(x?.formas||[]),...(x?.variantes_busca||[]),...(x?.outros_nomes||[]),x?.nome_paralelo?.nome,...(x?.grafias||[]).map(g=>g.nome)];
   const restritas=[];
   for(const x of nova.pessoas)if(Nucleo.reservado(x)){
    const antes=new Set(formas(anteriores.get(x.id)));
    for(const nome of formas(x))if(nome&&!antes.has(nome))restritas.push({vivo:true,nome});
   }
   if(restritas.length)Nucleo.conferirNomes(conteudo,restritas);
  }
  return par;
 }
 async function recompor(a,nova,progresso=()=>{},fotos=[],propostas=[]){
  exigir(a.perfil&&a.selo?.perfil&&a.edicoes.familiar.poster&&a.edicoes.privada.poster,'São necessários perfil conferido e pôsteres dos dois públicos.');
  progresso('Conferindo as diferenças da matriz…');
  const plano=Atualizar.planejar(a,nova);
  plano.fotos=Fotos.aplicar(a,plano,fotos);
  plano.inclusoes=Inclusoes.planejar(a,plano,propostas,nova);
  exigir(plano.mudancas.length||plano.capitulos.length||fotos.length||propostas.length,'A matriz não tem alterações. Use a reedição dos originais.');
  const resultado={};
  for(const t of ['familiar','privada']){
   progresso('Compondo e conferindo a prova '+t+'…');
   resultado[t]=await compor(a,t,plano,nova);
  }
  return resultado;
 }
 return {recompor,estilo};
})();
