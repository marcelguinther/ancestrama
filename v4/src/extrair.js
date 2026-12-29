'use strict';
// PDF.js 6.5.438, Apache-2.0. Só carrega o código distribuído com a oficina.
// Em file://, o módulo local substitui a criação de um worker de origem nula.
globalThis.Extrair=(()=>{
 // O prazo limita o trabalho com a aba ativa. Uma aba oculta pode concluir
 // normalmente ou ficar suspensa pelo navegador até voltar à tela.
 function prazoVisivel(expirar,restante=90000){
  let inicio=null,timer,encerrado=false;
  function pausar(){
   if(inicio===null)return;
   clearTimeout(timer);
   restante=Math.max(0,restante-(performance.now()-inicio));
   inicio=null;
  }
  function atualizar(){
   if(encerrado)return;
   if(document.hidden){pausar();return}
   if(inicio!==null)return;
   inicio=performance.now();
   timer=setTimeout(()=>{
    if(document.hidden){pausar();return}
    encerrar();
    expirar();
   },restante);
  }
  function encerrar(){
   encerrado=true;pausar();
   document.removeEventListener('visibilitychange',atualizar);
   window.removeEventListener('pagehide',pausar);
   window.removeEventListener('pageshow',atualizar);
  }
  document.addEventListener('visibilitychange',atualizar);
  window.addEventListener('pagehide',pausar);
  window.addEventListener('pageshow',atualizar);
  atualizar();
  return encerrar;
 }
 let modulo;
 function local(js){return URL.createObjectURL(new Blob([js],{type:'text/javascript'}))}
 async function carregar(){
  const url=local(RECURSOS.pdfjs),worker=local(RECURSOS.worker);
  try{
   const lib=await import(url);
   await import(worker);
   return lib;
  }finally{URL.revokeObjectURL(url);URL.revokeObjectURL(worker)}
 }
 async function abrir(bytes){
  if(!bytes?.length||bytes.length>128*1024*1024)throw Error('Selecione um PDF de até 128 MB.');
  const tentativa=modulo??=carregar();
  let lib;
  try{lib=await tentativa}
  catch(e){if(modulo===tentativa)modulo=null;throw e}
  const tarefa=lib.getDocument({data:bytes.slice(),maxImageSize:40000000,useWorkerFetch:false,useWasm:false,
    isEvalSupported:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:true,verbosity:0});
  tarefa.onPassword=()=>tarefa.destroy();
  return tarefa;
 }
 // Nem todos os leitores expõem os textos opcionais de um link, como /T.
 // Compare também os campos originais nas edições geradas pela oficina.
 function rotulos(bytes){
  const {paginas,resolver}=Enxerto.abrir(bytes);
  return JSON.stringify(paginas.map(({pg})=>(resolver(pg.get('/Annots'))||[]).map(ref=>{
   const anotacao=resolver(ref);
   return ['/T','/Contents','/Subj','/NM','/RC','/Alt','/ActualText'].map(chave=>{
    if(!anotacao.has(chave))return null;
    const texto=resolver(anotacao.get(chave));
    if(typeof texto!=='string')throw Error('Metadados de anotação inválidos.');
    return texto;
   });
  })));
 }
 async function paginas(bytes, imagens=null, verificar=false){
  if((imagens||verificar)&&!/%%EOF[\t\r\n ]*$/.test(new TextDecoder().decode(bytes.slice(-32))))throw Error('Final do PDF inválido ou conteúdo adicional.');
  // O limite cobre também a abertura e a liberação do documento. Se uma
  // delas travar, a interface recebe o erro sem esperar a mesma promessa.
  let tarefa,encerrar,expirou=false,fechando;
  const fechar=()=>fechando??=Promise.resolve().then(()=>tarefa.destroy());
  async function executar(){
   tarefa=await abrir(bytes);
   try{if(!expirou)return await ler(tarefa,imagens,verificar,bytes)}
   finally{await fechar()}
  }
  const trabalho=executar(),tentativa=modulo;
  const limite=new Promise((_,reject)=>{
   encerrar=prazoVisivel(()=>{
    expirou=true;
    if(!tarefa&&modulo===tentativa)modulo=null;
    reject(Error('A leitura do PDF excedeu o tempo previsto. Confira o arquivo e tente novamente.'));
    if(tarefa)fechar().catch(()=>{});
   });
  });
  try{return await Promise.race([trabalho,limite])}
  finally{encerrar()}
 }
 async function ler(tarefa,imagens,verificar,bytes){
   const pdf=await tarefa.promise,resultado=[];
   if(!pdf.numPages||pdf.numPages>1500)throw Error('Quantidade de páginas fora do limite da oficina.');
   if(imagens||verificar){
    const meta=await pdf.getMetadata();
    const {CreationDate,...info}=meta.info;
    if(await pdf.getAttachments()||await pdf.getJSActions())throw Error('O PDF contém anexos ou ações não esperadas.');
    if(verificar)resultado.extras=[info,meta.metadata?.getRaw(),await pdf.getOutline()];
    if(imagens){
     // PDFKit registra o mesmo instante em Info e XMP. Uma nova composição
     // muda o relógio, mas os dois registros do próprio PDF devem concordar.
     let xmp=meta.metadata?.getRaw();
     if(xmp&&/^D:\d{14}Z$/.test(CreationDate)){
      const iso=CreationDate.replace(/^D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/, '$1-$2-$3T$4:$5:$6Z');
      if(Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString()===iso.replace('Z','.000Z'))
       xmp=xmp.replace('<xmp:CreateDate>'+iso+'</xmp:CreateDate>','<xmp:CreateDate/>');
     }
     imagens.metadados=JSON.stringify([info,xmp,await pdf.getOutline(),rotulos(bytes)]);
    }
   }
   for(let i=1;i<=pdf.numPages;i++){
    const page=await pdf.getPage(i);
    const texto=await page.getTextContent();
    resultado.push(texto.items.map(item=>item.str||'').join(' '));
    if(imagens||verificar){
     // Leitores de tela também recebem conteúdo que não aparece no raster.
     const estrutura=await page.getStructTree();
     if(imagens)imagens.metadados+='\n'+JSON.stringify(estrutura);
     if(verificar&&estrutura)resultado.extras.push(estrutura);
    }
    if(verificar)for(const a of await page.getAnnotations()){
     if(a.subtype!=='Link')throw Error('Anotação inesperada no PDF.');
     resultado.extras.push(a.url,a.unsafeUrl,a.contentsObj?.str,a.titleObj?.str);
    }
    if(imagens){
     // A comparação visual é complementar ao texto e aos bytes do anexo.
     const [x,y,w,h]=page.view,largura=w-x,altura=h-y;
     if(!(largura>0&&altura>0))throw Error('Página com dimensões inválidas.');
     const viewport=page.getViewport({scale:Math.min(1.5,2000/Math.max(largura,altura))});
     const tela=document.createElement('canvas');
     tela.width=Math.ceil(viewport.width);tela.height=Math.ceil(viewport.height);
     const ctx=tela.getContext('2d',{willReadFrequently:true});
     await page.render({canvasContext:ctx,viewport}).promise;
     const pixels=ctx.getImageData(0,0,tela.width,tela.height).data;
     const soma=await crypto.subtle.digest('SHA-256',pixels);
     const destinos=[];
     for(const a of await page.getAnnotations()){
      if(a.subtype!=='Link')throw Error('Anotação inesperada no PDF. Revise o arquivo.');
      const dest=typeof a.dest==='string'?await pdf.getDestination(a.dest):a.dest;
      if(a.dest&&!dest)throw Error('Link interno sem destino no PDF.');
      const alvo=dest?await pdf.getPageIndex(dest[0]):null;
      destinos.push([a.rect,a.url,a.unsafeUrl,alvo,dest?.slice(1),a.contentsObj?.str,a.titleObj?.str]);
     }
     imagens.push(JSON.stringify([viewport.width,viewport.height,...new Uint8Array(soma),destinos]));
     tela.width=tela.height=0;
    }
    page.cleanup();
   }
   return resultado;
 }
 return {paginas,abrir,prazoVisivel};
})();
