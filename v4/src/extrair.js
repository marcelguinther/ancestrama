'use strict';
// PDF.js 6.5.438, Apache-2.0. Só carrega o código distribuído com a oficina.
// Em file://, o módulo local substitui a criação de um worker de origem nula.
globalThis.Extrair=(()=>{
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
  const lib=await (modulo??=carregar());
  const tarefa=lib.getDocument({data:bytes.slice(),maxImageSize:40000000,useWorkerFetch:false,useWasm:false,
    isEvalSupported:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:true,verbosity:0});
  tarefa.onPassword=()=>tarefa.destroy();
  return tarefa;
 }
 async function paginas(bytes, imagens=null, verificar=false){
  if((imagens||verificar)&&!/%%EOF[\t\r\n ]*$/.test(new TextDecoder().decode(bytes.slice(-32))))throw Error('Final do PDF inválido ou conteúdo adicional.');
  const tarefa=await abrir(bytes);
  const timer=setTimeout(()=>tarefa.destroy(),90000);
  try{
   const pdf=await tarefa.promise,resultado=[];
   if(!pdf.numPages||pdf.numPages>1500)throw Error('Quantidade de páginas fora do limite da oficina.');
   if(imagens||verificar){
    const meta=await pdf.getMetadata();
    const {CreationDate,...info}=meta.info;
    if(await pdf.getAttachments()||await pdf.getJSActions())throw Error('O PDF contém anexos ou ações não esperadas.');
    if(verificar)resultado.extras=[info,meta.metadata?.getRaw(),await pdf.getOutline()];
    if(imagens)imagens.metadados=JSON.stringify([info,meta.metadata?.getRaw(),await pdf.getOutline()]);
   }
   for(let i=1;i<=pdf.numPages;i++){
    const page=await pdf.getPage(i);
    const texto=await page.getTextContent();
    resultado.push(texto.items.map(item=>item.str||'').join(' '));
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
      destinos.push([a.rect,a.url,a.unsafeUrl,alvo,dest?.slice(1)]);
     }
     imagens.push(JSON.stringify([viewport.width,viewport.height,...new Uint8Array(soma),destinos]));
     tela.width=tela.height=0;
    }
    page.cleanup();
   }
   return resultado;
  }finally{clearTimeout(timer);await tarefa.destroy()}
 }
 return {paginas,abrir};
})();
