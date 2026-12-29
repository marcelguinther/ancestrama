// Numeração física dos encartes e do caderno final. Os números de capítulo
// impressos no sumário e no rodapé do miolo são identificadores lógicos.
'use strict';
globalThis.Acabamento=(()=>{
 const exigir=(ok,msg='Formato de página incompatível com o acabamento.')=>{if(!ok)throw Error(msg)};
 function ascii85(bytes){
  const s=new TextDecoder('ascii').decode(bytes).replace(/\s/g,'');
  exigir(s.endsWith('~>')&&s.length<=4e6);
  const out=new Uint8Array(4*1024*1024);let pos=0,n=0,v=0;
  function emitir(){
   exigir(v<=0xffffffff&&pos+4<=out.length);
   for(let j=0;j<n-1;j++)out[pos++]=v>>>(24-j*8);
   n=v=0;
  }
  for(const c of s.slice(0,-2)){
   if(c==='z'){exigir(!n);n=5;emitir();continue}
   const x=c.charCodeAt(0)-33;exigir(x>=0&&x<85);
   v=v*85+x;if(++n===5)emitir();
  }
  exigir(n!==1);
  if(n){for(let i=n;i<5;i++)v=v*85+84;emitir()}
  return out.subarray(0,pos);
 }
 function rodape(s,antes,depois){
  const exp=/BT 1 0 0 1 (3\d\d(?:\.\d+)?) (?:19\.92|26\.91998) Tm \/F\d+\+0 (?:10|11) Tf [\d.]+ TL \((\d+)\) Tj T\* ET\s*$/;
  const m=s.match(exp);
  exigir(m&&Number(m[2])===antes,'A numeração final do caderno diverge da posição original.');
  const x=(+m[1]-7*(String(depois).length-m[2].length)).toFixed(4);
  return s.slice(0,m.index)+m[0].replace(m[1],x).replace('('+antes+')','('+depois+')');
 }
 // Só renumerar a coluna que aponta para folhas do caderno. Números
 // de capítulos, anos, atos e referências nas demais colunas são conteúdo.
 function indice(s,primeira,paginas){
  let alvo=primeira;
  const novo=s.replace(/BT 1 0 0 1 (3\d\d(?:\.\d+)?) [\d.]+ Tm \/F\d+\+0 15 Tf 18 TL \((\d+)\) Tj T\* ET/g,(bloco,x,n)=>{
   exigir(+n===alvo&&paginas[alvo], 'A coluna de páginas do índice não corresponde ao caderno.');
   const pg=String(paginas[alvo++]);
   return bloco.replace(x,(+x-8*(pg.length-n.length)).toFixed(4)).replace('('+n+')','('+pg+')');
  });
  exigir(alvo===paginas.length,'Não foi possível atualizar o índice completo das fontes.');
  return novo;
 }
 function conferirIndice(antes,depois,i,paginas){
  const partes=s=>s.replace(/\s+/gu,'').split(/(\d+)/u);
  // O extrator pode juntar o último número da coluna ao rodapé.
  const semRodape=(texto,n)=>{
   const t=texto.trimEnd();
   exigir(t.endsWith(String(n)),'Rodapé divergente no índice de fontes.');
   return t.slice(0,-String(n).length);
  };
  const a=partes(semRodape(antes,i)),b=partes(semRodape(depois,paginas[i]));
  exigir(a.length===b.length);
  let alvo=i+1;
  for(let k=0;k<a.length;k++){
   if(a[k]===b[k])continue;
   // A extração pode unir o número de capítulo e o número físico.
   const n=String(alvo);
   exigir(alvo<paginas.length&&a[k].endsWith(n)&&b[k]===a[k].slice(0,-n.length)+paginas[alvo],
    'O texto do índice de fontes mudou fora da coluna de páginas.');
   alvo++;
  }
  exigir(alvo===paginas.length,'Índice de fontes incompleto.');
 }
 function decodificar({valor,dados}){
  const filtro=valor.get('/Filter'),duplo=Array.isArray(filtro)&&filtro.join(' ')==='/ASCII85Decode /FlateDecode';
  exigir(dados instanceof Uint8Array&&dados.length<=4e6&&
   (duplo||filtro==='/FlateDecode'||filtro===undefined)&&!valor.has('/DecodeParms'));
  const max=4*1024*1024;
  const bruto=filtro===undefined?dados:fflate.unzlibSync(duplo?ascii85(dados):dados,{out:new Uint8Array(max)});
  exigir(bruto.length<max&&bruto.every(n=>n<128));
  return new TextDecoder('ascii').decode(bruto);
 }
 function fluxos(doc,alterados){
  function ler(ref){return decodificar(alterados.get(ref.id)??doc.objeto(ref))}
  function gravar(ref,s){
   const dados=fflate.zlibSync(new TextEncoder().encode(s));
   const valor=new Map(doc.objeto(ref).valor);
   valor.set('/Filter','/FlateDecode');valor.set('/Length',String(dados.length));
   alterados.set(ref.id,{valor,dados});
  }
  return {ler,gravar};
 }
 const chamadasSumario=['NOVOS CAPÍTULOS','MAIS CAPÍTULOS'];
 function mapaGlifos(doc,pagina,nome){
  const recursos=doc.resolver(pagina.atributos.get('/Resources'));
  const fontes=doc.resolver(recursos?.get('/Font'));
  const fonte=doc.resolver(fontes?.get(nome));
  exigir(fonte?.get('/Encoding')==='/Identity-H'&&fonte.has('/ToUnicode'),'Fonte incompatível com o cabeçalho do miolo.');
  const tabela=decodificar(doc.objeto(fonte.get('/ToUnicode')));
  const mapa=new Map();
  const procurados=new Set('0123456789'+chamadasSumario.join(''));
  for(const [,tipo,bloco] of tabela.matchAll(/begin(bfchar|bfrange)\b([\s\S]*?)end\1\b/g)){
   for(const linha of bloco.trim().split(/\r?\n/)){
    const ns=[...linha.matchAll(/<([\da-f]{4})>/gi)].map(m=>parseInt(m[1],16));
    if(tipo==='bfchar'&&ns.length===2){
     const c=String.fromCharCode(ns[1]);
     if(procurados.has(c))mapa.set(c,ns[0]);
    }else if(tipo==='bfrange'&&ns.length===3&&!linha.includes('[')){
     const [ini,fim,primeiro]=ns;
     for(const c of procurados){
      const n=c.charCodeAt(0)-primeiro;
      if(n>=0&&ini+n<=fim)mapa.set(c,ini+n);
     }
    }
   }
  }
  return texto=>Array.from(texto,c=>mapa.get(c)?.toString(16).toUpperCase().padStart(4,'0'));
 }
 function cabecalhoMiolo(doc,pagina,s,antigo,novo,capa){
  const texto=[...s.matchAll(/^BT\r?\n[\s\S]*?^ET(?=\s|$)/gm)]
   .find(m=>/^\/F\d+ 13 Tf$/m.test(m[0]));
  exigir(texto,'Cabeçalho do miolo ausente.');
  const [nome]=texto[0].match(/\/F\d+(?= 13 Tf)/);
  const codificar=mapaGlifos(doc,pagina,nome);
  const mostra=[...texto[0].matchAll(/(?:([\d.]+) 0 Td[ \t]+)?<([\da-f]{4})> Tj/gi)];
  const procurado=codificar(capa?String(antigo)+' CAPÍTULOS':' 2');
  const iguais=(i,seq)=>seq.every((g,j)=>g&&mostra[i+j]?.[2].toUpperCase()===g);
  const inicio=capa?mostra.findIndex((_,i)=>iguais(i,procurado)):mostra.length-2;
  exigir(inicio>=0&&iguais(inicio,procurado),capa?'O total anterior de capítulos diverge da capa.':'A numeração anterior diverge do sumário.');
  const indice=capa?inicio:inicio+1;
  const n=capa?String(antigo).length:1;
  const primeiro=mostra[indice],ultimo=mostra[indice+n-1];
  const passo=mostra[indice+1]?.[1];
  const digitos=codificar(capa?String(novo):'3');
  exigir(digitos.every(Boolean)&&(digitos.length<=n||passo),'Faltam algarismos no cabeçalho do miolo.');
  const trocado=digitos.map((g,i)=>i<n?mostra[indice+i][0].replace(/<[\da-f]{4}>/i,'<'+g+'>'):
   passo+' 0 Td <'+g+'> Tj').join('\n');
  const a=texto.index+primeiro.index,b=texto.index+ultimo.index+ultimo[0].length;
  const atualizado=s.slice(0,a)+trocado+s.slice(b);
  if(capa)return atualizado;
  const titulo=chamadasSumario.map(codificar).find(gs=>gs.every(Boolean));
  exigir(titulo,'Faltam letras para a chamada do sumário.');
  // O fluxo do Chrome começa com uma transformação fora do primeiro q.
  // Restaure a matriz da página antes de desenhar em pontos PDF.
  return 'q\n'+atualizado+'\nQ\nq\n0 0.424 0.38 rg\nBT\n'+nome+' 10 Tf\n1 0 0 1 19 43 Tm\n<'+titulo.join('')+'> Tj\nET\nQ\n';
 }
 function contagem(pdf,antigo,novo,indice,poster=false){
  if(novo===antigo)return pdf;
  exigir(Number.isSafeInteger(antigo)&&antigo>0&&Number.isSafeInteger(novo)&&novo>0&&
   Number.isSafeInteger(indice)&&indice>(poster?0:3),'Total ou posição do índice inválidos.');
  const doc=Enxerto.abrir(pdf),alterados=new Map(),{ler,gravar}=fluxos(doc,alterados);
  function atualizar(i,transformar){
   const pagina=doc.paginas[i-1],ref=pagina?.pg.get('/Contents');
   exigir(ref?.id&&doc.paginas.filter(p=>p.pg.get('/Contents')?.id===ref.id).length===1,
    'Fluxo de conteúdo ausente ou compartilhado no cabeçalho.');
   gravar(ref,transformar(ler(ref),pagina));
  }
  if(!poster)for(const i of [1,2,3])atualizar(i,(s,pagina)=>cabecalhoMiolo(doc,pagina,s,antigo,novo,i===1));
  atualizar(indice,s=>{
   const titulos=[...s.matchAll(/\(CADERNO DE FONTES {4}\/ {4}(\d+) CAP\\[0-7]{1,3}TULOS\) Tj/g)];
   exigir(titulos.length===1&&Number(titulos[0][1])===antigo,'O total anterior de capítulos diverge do caderno de fontes.');
   return s.replace(titulos[0][0],titulo=>titulo.replace(String(antigo)+' CAP',String(novo)+' CAP'));
  });
  return Enxerto.gravar(doc,doc.versao,alterados,new Set());
 }
 async function aplicar(pdf,paginas,fotos,inicioCaderno){
  const numeradas=new Set();
  if(!fotos.length&&paginas[inicioCaderno]===inicioCaderno)return {pdf,numeradas};
  const doc=Enxerto.abrir(pdf),alterados=new Map(),{ler,gravar}=fluxos(doc,alterados);
  if(paginas[inicioCaderno]!==inicioCaderno){
   for(let i=inicioCaderno-2;i<=paginas.length-1;i++){
    if(i===inicioCaderno)continue;
    const n=paginas[i],pg=doc.paginas[n-1];
    exigir(pg&&i>3);
    const ref=pg.pg.get('/Contents');
    const s=rodape(ler(ref),i,n);
    gravar(ref,i===inicioCaderno+1?indice(s,i+1,paginas):s);numeradas.add(i);
   }
  }
  if(fotos.length)await Fotos.substituir(doc,fotos,paginas,alterados,ler,gravar);
  return {pdf:Enxerto.gravar(doc,doc.versao,alterados,new Set()),numeradas};
 }
 return {aplicar,contagem,rodape,ascii85,indice,conferirIndice};
})();
