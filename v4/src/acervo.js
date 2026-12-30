// As páginas já aprovadas são a referência. O código do leitor é tratado como texto.
'use strict';
globalThis.Acervo=(()=>{
 const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 const utf=s=>enc.encode(s),texto=b=>dec.decode(b);
 const tipos=['familiar','privada'],chaves=['inicio','dados','meio','pdf','fim'];
 const arquivos=['matriz.json',...tipos.flatMap(t=>chaves.map(k=>t+'/'+k))];
 const formato='ancestrama.edicoes/1';
 function exigir(ok,msg){if(!ok)throw Error(msg)}
 async function sha(b){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
 }
 function bloco(html,id){
  const alternativo='<script type="application/json" id="dados">';
  const tag=id==='dados'&&html.includes(alternativo)?alternativo:'<script id="'+id+'" type="'+(id==='dados'?'application/json':'application/octet-stream')+'">';
  const pos=html.indexOf(tag);
  exigir(pos>=0&&html.lastIndexOf(tag)===pos,'Bloco ausente ou repetido no leitor.');
  const inicio=pos+tag.length,fim=html.indexOf('<',inicio);
  exigir(fim>inicio&&html.startsWith('</script>',fim),'Bloco incompleto no leitor.');
  return [inicio,fim];
 }
 // Tratar o leitor como texto, inclusive espaços e entidades em links e títulos.
 function fragmentos(s){
  const bruto=s.replace(/[a-z0-9+/]{512,}/ig,' ');
  const tabela={nbsp:' ',ensp:' ',emsp:' ',thinsp:' ',Tab:' ',NewLine:' ',amp:'&',apos:"'",quot:'"',lt:'<',gt:'>'};
  const plano=bruto.replace(/&(#(?:x[a-f\d]{1,8}|\d{1,9})|[a-z]+);/ig,(m,k)=>{
   if(k[0]!=='#')return Object.hasOwn(tabela,k)?tabela[k]:m;
   const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));
   return n<=0x10ffff?String.fromCodePoint(n):' ';
  });
  return [bruto,plano,plano.replace(/<[^>]*>/g,' ')];
 }
 function proteger(matriz,dados){
  // A pessoa inicial pode aparecer nas edições personalizadas, com revisão expressa.
  const nomes=matriz.pessoas.filter(p=>p.id!==matriz.raiz&&(p.vivo===true||p.reservado===true||p.privado||p.privada))
   .map(p=>({...p,vivo:true}));
  Nucleo.conferirNomes(dados,nomes,matriz.grafias_reservadas_anteriores);
 }
 function separar(matriz,tipo,html,pdf,perfil){
  const d=Nomes.ler(html),priv=tipo==='privada';
  const indicador=d.capa?.privada,rotulo=d.edicao;
  exigir((indicador!==undefined||rotulo!==undefined)&&(indicador===undefined||indicador===priv)&&
    (rotulo===undefined||rotulo===(priv?'Privada':'Familiar')),'Edição trocada ou sem indicação de público.');
  exigir(Array.isArray(d.pessoas)&&d.pessoas.length&&Array.isArray(d.livro),'Confira o livro e as pessoas da edição.');
  if(priv){
   const ids=new Set(d.pessoas.map(p=>p.id));
   exigir(ids.size===d.pessoas.length&&matriz.pessoas.every(p=>ids.has(p.id))&&ids.size===matriz.pessoas.length,'A edição privada diverge das pessoas da matriz.');
   exigir(matriz.livro?.length===d.livro.length&&d.livro.every((c,i)=>c.titulo===matriz.livro[i].titulo),'Confira os capítulos da matriz e do livro privado.');
  }else{
   const titulos=new Set(matriz.livro.map(c=>c.titulo));
   exigir(perfil||((!titulos.size||d.livro.length)&&d.livro.every(c=>titulos.has(c.titulo))),'Confira os capítulos da edição familiar e da matriz.');
   proteger(matriz,d);
  }
  const [a,b]=bloco(html,'dados'),[c,e]=bloco(html,'pdf-integral');
  exigir(c>b&&Verificar.incorporado(html)&&html.slice(c,e)===Livro.base64(pdf),'O PDF incorporado diverge do arquivo escolhido.');
  if(!priv){
   const fixo=html.slice(0,a)+html.slice(b,c)+html.slice(e);
   proteger(matriz,fragmentos(fixo));
  }
  return {inicio:html.slice(0,a),dados:html.slice(a,b),meio:html.slice(b,c),pdf,fim:html.slice(e),d};
 }
 function compor(p){return p.inicio+p.dados+p.meio+Livro.base64(p.pdf)+p.fim}
 async function conferir(selo,tipo,html,pdf){
  exigir(tipos.includes(tipo)&&await sha(pdf)===selo[tipo]?.pdf&&await sha(utf(html))===selo[tipo]?.html,'O par diverge do comprovante externo.');
 }
 function lerMatriz(bytes){
  const m=Verificar.lerDados(texto(bytes));
  exigir(m?.pessoas?.length&&Array.isArray(m.pessoas)&&Array.isArray(m.livro),'Escolha a matriz JSON do livro.');
  return m;
 }
 async function conferirPDF(matriz,p,t){
  const paginas=await Extrair.paginas(p.pdf, null, true);
  const capa=paginas[0].normalize('NFD').replace(/[^a-z]/gi,'').toUpperCase();
  exigir(capa.includes(t==='privada'?'EDICAOPRIVADA':'EDICAODAFAMILIA'),'Confira a capa e o público do PDF '+t+'.');
  if(t==='familiar')proteger(matriz,[paginas,paginas.extras]);
  if(p.poster){
   const poster=await Extrair.paginas(p.poster,null,true);
   if(t==='familiar')proteger(matriz,[poster,poster.extras]);
  }
 }
 async function preparar(base,pares,perfil,chave){
  const m=lerMatriz(base),selo={formato,matriz:await sha(base)},lista={'matriz.json':base};
  if(perfil||chave||tipos.some(t=>pares[t].dados)){
   await LegadoEditorial.validar(base,perfil,chave,pares);
   lista['perfil.json']=perfil;
   selo.perfil=chave;
   for(const t of tipos)lista[t+'/apresentacao.json']=pares[t].dados;
  }
  for(const t of tipos){
   const {html,pdf,poster}=pares[t],p=separar(m,t,html,pdf,perfil);
   selo[t]={html:await sha(utf(html)),pdf:await sha(pdf)};
   if(poster){
    exigir(poster.length<=Projeto.limites.arquivo&&texto(poster.slice(0,5))==='%PDF-'&&/%%EOF\s*$/.test(new TextDecoder().decode(poster.slice(-32))),'Pôster inválido.');
    selo[t].poster=await sha(poster);
    lista[t+'/poster']=poster;
   }
   for(const k of chaves)lista[t+'/'+k]=k==='pdf'?pdf:utf(p[k]);
  }
  exigir(Object.values(lista).reduce((n,b)=>n+b.length,0)<=Projeto.limites.total,'Pacote editorial acima de 128 MiB.');
  const zip=fflate.zipSync(lista,{level:1});
  selo.zip=await sha(zip);
  const recibo=utf(JSON.stringify(selo,null,2)+'\n');
  await abrir(zip,recibo);
  return {zip,recibo};
 }
 async function abrir(zip,recibo){
  exigir(recibo.length<=4096&&zip.length<=Projeto.limites.zip,'Pacote ou comprovante acima do limite.');
  const selo=Verificar.lerDados(texto(recibo));
  exigir(selo?.formato===formato&&selo.zip===await sha(zip),'O pacote diverge do comprovante externo.');
  const lista=Projeto.descompactar(zip);
  const permitidos=[...arquivos,...tipos.filter(t=>selo[t]?.poster).map(t=>t+'/poster')];
  if(selo.perfil)permitidos.push('perfil.json',...tipos.map(t=>t+'/apresentacao.json'));
  exigir(lista.size===permitidos.length&&permitidos.every(k=>lista.has(k)),'Estrutura editorial inválida.');
  const base=lista.get('matriz.json'),matriz=lerMatriz(base);
  exigir(selo.matriz===await sha(base),'Matriz divergente.');
  const edicoes={},pares={};
  for(const tipo of tipos){
   const p={};
   for(const k of chaves){const b=lista.get(tipo+'/'+k);p[k]=k==='pdf'?b:texto(b)}
   const html=compor(p);
   await conferir(selo,tipo,html,p.pdf);
   const par=separar(matriz,tipo,html,p.pdf,selo.perfil);
   exigir(chaves.every(k=>p[k]===par[k]),'Divisão dos blocos divergente.');
   if(selo[tipo].poster){
    par.poster=lista.get(tipo+'/poster');
    exigir(await sha(par.poster)===selo[tipo].poster,'Pôster divergente.');
   }
   await conferirPDF(matriz,par,tipo);
   if(selo.perfil)pares[tipo]={html,pdf:p.pdf,dados:lista.get(tipo+'/apresentacao.json')};
   edicoes[tipo]=par;
  }
  if(selo.perfil)await LegadoEditorial.validar(base,lista.get('perfil.json'),selo.perfil,pares);
  exigir(selo.familiar.pdf!==selo.privada.pdf,'Os PDFs de cada público devem ser distintos.');
  const perfil=selo.perfil?Verificar.lerDados(texto(lista.get('perfil.json'))):null;
  return {matriz,selo,edicoes,perfil};
 }
 return Object.freeze({abrir,preparar,compor,conferir,proteger,fragmentos,texto,sha});
})();
