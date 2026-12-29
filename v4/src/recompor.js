// Prova de uma correção localizada em um miolo de geometria conhecida.
// Preserva fontes, coordenadas e objetos restantes. Não produz nova aprovação.
'use strict';
globalThis.Recompor=(()=>{
 const enc=new TextEncoder(),ascii=new TextDecoder('ascii'),norm=s=>s.normalize('NFC').replace(/\s+/gu,'').replaceAll('\u00ad','');
 const exigir=(ok,msg='Este PDF não tem o formato de miolo compatível com a prova de texto.')=>{if(!ok)throw Error(msg)};
 const ler=(s,re)=>{const m=s.match(re);exigir(m);return m[1]};
 const hex=s=>parseInt(s,16);
 function juntar(partes){
  const b=new Uint8Array(partes.reduce((s,p)=>s+p.length,0));
  let pos=0;for(const p of partes){b.set(p,pos);pos+=p.length}return b;
 }
 function estrutura(pdf){
  const final=ascii.decode(pdf.slice(-160));
  const x=+ler(final,/startxref\n(\d+)\n%%EOF\n?$/);
  exigir(x>0&&x<pdf.length&&pdf.length-x<4e6);
  const tabela=ascii.decode(pdf.subarray(x)),n=+ler(tabela,/^xref\n0 (\d+)\n0000000000 65535 f \n/);
  const offsets=[0,...Array.from(tabela.matchAll(/^(\d{10}) 00000 n $/gm),m=>+m[1]),x];
  exigir(offsets.length===n+1&&offsets.slice(1).every((v,i)=>v>offsets[i]));
  function obj(id){
   exigir(id>0&&id<n);
   const b=pdf.subarray(offsets[id],offsets[id+1]);
   exigir(ascii.decode(b.subarray(0,30)).startsWith(id+' 0 obj\n'));
   return b;
  }
  function fluxo(id){
   const bytes=obj(id),cab=ler(ascii.decode(bytes.subarray(0,125)),/^(\d+ 0 obj\n<<\n\/Filter \/FlateDecode\n\/Length \d+\n>>\nstream\n)/);
   const fim=cab.length+Number(ler(cab,/Length (\d+)/));
   exigir(fim<=bytes.length&&fim<2e6&&/^\n?endstream\nendobj\n$/.test(ascii.decode(bytes.subarray(fim))));
   const bruto=fflate.unzlibSync(bytes.subarray(cab.length,fim),{out:new Uint8Array(4*1024*1024)});
   exigir(bruto.length<4*1024*1024&&bruto.every(c=>c<128));
   return {texto:ascii.decode(bruto),gravar(s){
    const novo=fflate.zlibSync(enc.encode(s));
    const bloco=juntar([enc.encode(cab.replace(/Length \d+/,'Length '+novo.length)),novo,bytes.subarray(fim)]);
    const delta=bloco.length-bytes.length;
    let indice=0;
    const atualizado=tabela.replace(/^(\d{10}) 00000 n $/gm,(_,pos)=>String(+pos+(++indice>id?delta:0)).padStart(10,'0')+' 00000 n ')
     .replace(/startxref\n\d+/, 'startxref\n'+(x+delta));
    return juntar([pdf.subarray(0,offsets[id]),bloco,pdf.subarray(offsets[id+1],x),enc.encode(atualizado)]);
   }};
  }
  return {obj:id=>ascii.decode(obj(id)),fluxo};
 }
 function fonte(doc,pagina,nome){
  const f=doc.obj(+ler(pagina,new RegExp('/'+nome+' (\\d+) 0 R')));
  exigir(f.includes('/Identity-H')&&f.includes('+ArialMT'));
  const mapa=doc.fluxo(+ler(f,/\/ToUnicode (\d+) 0 R/)).texto;
  const glifos=new Map(),letras=new Map(),larguras=new Map();
  for(const m of mapa.matchAll(/^<([A-Fa-f0-9]{4})> <([A-Fa-f0-9]{4})>(?: <([A-Fa-f0-9]{4})>)?$/gm)){
   const inicio=hex(m[1]),fim=m[3]?hex(m[2]):inicio;
   if(!inicio)continue;
   exigir(fim>=inicio&&fim-inicio<4096);
   for(let i=inicio;i<=fim;i++){
    const c=String.fromCharCode(hex(m[3]||m[2])+i-inicio);
    letras.set(i,c);glifos.set(c,i);
   }
  }
  const desc=doc.obj(+ler(f,/\/DescendantFonts \[ (\d+) 0 R/));
  const w=ler(desc,/\/W\s*(\[(?:[^\[\]]|\[[^\]]*\])*\])/).match(/\[|\]|[\d.]+/g);
  let i=1;
  while(i<w.length-1){
   let primeiro=+w[i++];
   if(w[i]==='['){
    i++;while(i<w.length&&w[i]!==']')larguras.set(primeiro++,+w[i++]);i++;
   }else{
    const fim=+w[i++],l=+w[i++];exigir(fim>=primeiro&&fim-primeiro<4096);
    while(primeiro<=fim)larguras.set(primeiro++,l);
   }
  }
  const padrao=+(desc.match(/\/DW (\d+(?:\.\d+)?)/)?.[1]??1000);
  for(const id of letras.keys())if(!larguras.has(id))larguras.set(id,padrao);
  const codigo=c=>{const id=glifos.get(c);exigir(id&&larguras.get(id)>0,'Há caracteres ausentes na fonte incorporada. Revise a correção.');return id};
  return {
   decodificar(s){return [...s.matchAll(/<([0-9a-fA-F]+)> Tj/g)].map(m=>m[1].match(/.{4}/g).map(g=>letras.get(hex(g))??'�').join('')).join('')},
   linha(s){return '<'+Array.from(s,c=>codigo(c).toString(16).padStart(4,'0')).join('')+'> Tj\n'},
   medir(s){return Array.from(s,c=>larguras.get(codigo(c))).reduce((s,w)=>s+w,0)*.0171}
  };
 }
 function corrigir(pdf,id,antes,depois){
  const doc=estrutura(pdf),folha=doc.obj(id);
  exigir(/\/Type \/Page\b/.test(folha));
  const fluxo=doc.fluxo(+ler(folha,/\/Contents (\d+) 0 R/)),s=fluxo.texto;
  const blocos=[...s.matchAll(/BT\s*\/(F\d+) 17\.1 Tf\s*1 0 0 -1 26 ([\d.]+) Tm\n([\s\S]*?)ET/g)];
  exigir(blocos.length&&blocos.length<100);
  const tipo=fonte(doc,folha,blocos[0][1]);
  const linhas=blocos.map(m=>norm(tipo.decodificar(m[3]))),alvo=norm(antes),trechos=[];
  for(let i=0;i<linhas.length;i++){
   let atual='';
   for(let j=i;j<linhas.length;j++){
    atual+=linhas[j];
    if(linhas[i]&&linhas[j]&&atual===alvo)trechos.push(blocos.slice(i,j+1));
    if(!alvo.startsWith(atual))break;
   }
  }
  exigir(trechos.length===1,'O parágrafo não tem correspondência única no miolo. Preserve o original.');
  const faixa=trechos[0],novas=[];
  let linha='';
  for(const palavra of depois.split(' ')){
   const prox=linha?linha+' '+palavra:palavra;
   if(tipo.medir(prox)<=407)linha=prox;
   else{novas.push(linha);linha=palavra;exigir(tipo.medir(palavra)<=407,'Palavra longa demais para a coluna.')}
  }
  novas.push(linha);
  exigir(novas.length<=faixa.length,'O texto ultrapassa o espaço aprovado. Encurte a proposta.');
  let resultado=s;
  for(let i=faixa.length-1;i>=0;i--){
   const m=faixa[i];exigir(m[1]===blocos[0][1]&&/^(?:[\d. -]+ 0 Td |<[\da-fA-F]+> Tj\s*)+$/.test(m[3]));
   const pos=m.index+m[0].indexOf(m[3]);
   resultado=resultado.slice(0,pos)+(novas[i]?tipo.linha(novas[i]):'')+resultado.slice(pos+m[3].length);
  }
  return fluxo.gravar(resultado);
 }
 function repaginar(pdf,capitulos,{paginasCapitulos}={}){
  const grupos=new Map();
  for(const c of capitulos){
   const pagina=paginasCapitulos?.[c.i];
   exigir(Number.isSafeInteger(c.i)&&c.i>=0&&Number.isSafeInteger(pagina)&&pagina>0,'Informe a página original de cada capítulo editado.');
   if(!grupos.has(pagina))grupos.set(pagina,{i:c.i,correcoes:[]});
   exigir(grupos.get(pagina).i===c.i,'A repaginação exige uma página original distinta por capítulo.');
   grupos.get(pagina).correcoes.push(c);
  }
  const base=Enxerto.abrir(pdf),planos=new Map();
  for(const [p,{correcoes}] of grupos){
   exigir(base.paginas[p-1],'A página do capítulo está ausente no PDF.');
   planos.set(p,Paginacao.folhas(base,base.paginas[p-1],correcoes));
  }
  const paginas=[],alteradas=new Set(),paginasExtras=(paginasCapitulos??[]).map(()=>[]),trechos=[];
  let numero=0;
  for(let p=1;p<=base.paginas.length;p++){
   paginas[p]=++numero;
   const plano=planos.get(p);
   if(!plano)continue;
   for(const [j,parte] of plano.partes.entries()){
    if(j)paginasExtras[grupos.get(p).i].push(++numero);
    alteradas.add(numero);
    trechos.push(...parte.trechos.map(texto=>({pagina:numero,texto})));
   }
  }
  exigir(numero<=1500,'Quantidade de páginas fora do limite da oficina.');
  return {pdf:planos.size?Enxerto.reorganizar(base,planos):pdf,paginas,alteradas,paginasExtras,trechos};
 }
 async function revisar(a,t,capitulo,paragrafo,proposta){
  const p=a.edicoes[t],antes=p.d.livro[capitulo].texto[paragrafo],depois=proposta.normalize('NFC').trim().replace(/\s+/gu,' ');
  exigir(depois.length>1&&depois.length<=4000&&antes!==depois&&!/[<>\u0000-\u001f]/.test(depois),'Revise o novo texto do parágrafo.');
  if(t==='familiar')Acervo.proteger(a.matriz,depois);
  const pagina=capitulo+4,task=await Extrair.abrir(p.pdf);
  let pdf,total;
  try{
   const original=await task.promise;total=original.numPages;
   const pg=await original.getPage(pagina);
   pdf=corrigir(p.pdf,pg.ref.num,antes,depois);
  }finally{await task.destroy()}
  const textos=await Extrair.paginas(pdf,null,true);
  exigir(textos.length===total&&norm(textos[pagina-1]).includes(norm(depois)),'O PDF gerado não confirmou o novo texto.');
  const d=structuredClone(p.d);d.livro[capitulo].texto[paragrafo]=depois;
  if(t==='familiar'){Acervo.proteger(a.matriz,d);Acervo.proteger(a.matriz,textos)}
  const token=s=>JSON.stringify(s).replaceAll('<','\\u003c');
  exigir(p.dados.split(token(antes)).length===2,'Parágrafo duplicado no leitor.');
  const novo={...p,d,dados:p.dados.replace(token(antes),()=>token(depois)),pdf,prova:true};
  const html=Acervo.compor(novo);
  exigir(JSON.stringify(Nomes.ler(html))===JSON.stringify(d)&&await Acervo.sha(Verificar.incorporado(html))===await Acervo.sha(pdf),'Dados ou PDF incorporado divergentes.');
  return {novo,pagina};
 }
 function painel(box,a,t,p,carregar){
  const {el,campo,botao}=Oficina;
  if(p.prova){botao(box,'Descartar prova e voltar ao original',()=>carregar(a.edicoes[t]));return}
  if(p.d.capa?.privada===undefined||!p.d.livro.length||p.d.livro.some(c=>!Array.isArray(c.texto)||!c.texto.length))return;
  const det=el(box,'details');el(det,'summary','Prova de texto');
  el(det,'p','Teste uma correção por vez no miolo compatível. O espaço e os caracteres dependem da fonte do livro. A prova fica separada. Trocar de edição descarta a proposta.');
  const caps=p.d.livro;
  const cap=campo(det,'Capítulo','0','select',caps.map((c,i)=>[String(i),String(i+1)+' · '+c.titulo]));
  const par=campo(det,'Parágrafo','0','select'),conteudo=campo(det,'Texto proposto','','textarea');
  const atualizar=()=>{conteudo.value=caps[+cap.value].texto[+par.value]};
  cap.onchange=()=>{
   par.replaceChildren();caps[+cap.value].texto.forEach((_,i)=>par.add(new Option(String(i+1),String(i))));atualizar();
  };
  par.onchange=atualizar;cap.onchange();
  const criar=botao(det,'Compor prova',async()=>{
   const grade=box.closest('.gradeLivro');
   grade.inert=true;
   try{
    const r=await revisar(a,t,+cap.value,+par.value,conteudo.value);
    if(box.isConnected)await carregar(r.novo,r.pagina,true);
   }finally{grade.inert=false}
  });
 }
 return {revisar,corrigir,repaginar,painel};
})();
