'use strict';
globalThis.Livro=(()=>{
 function base64(bytes){
  let b='';for(let i=0;i<bytes.length;i+=32768)b+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return btoa(b);
 }
 function midia(dados,projeto){
  const familiar=dados.edicao==='Familiar'||dados.capa?.privada===false;
  function converter(src){
   const bytes=src.startsWith('data:')?Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0)):Projeto.midia(projeto,src);
   const sig=Array.from(bytes.slice(0,12)).join(',');
   const tipo=sig.startsWith('255,216,255,')?'jpeg':sig.startsWith('137,80,78,71,13,10,26,10,')?'png':
    sig.startsWith('71,73,70,56,')?'gif':sig.startsWith('82,73,70,70,')&&sig.endsWith(',87,69,66,80')?'webp':'';
   if(!tipo)throw Error('Imagem inválida. Use JPEG, PNG, GIF ou WebP.');
   const copia=familiar?Metadados.limpar(bytes,tipo):bytes;
   return 'data:image/'+tipo+';base64,'+base64(copia);
  }
  function percorrer(x){
   if(!x||typeof x!=='object')return;
   for(const [k,v] of Object.entries(x)){
    if(['foto','imagem','comparar','src'].includes(k)&&typeof v==='string')x[k]=converter(v);
    else if(familiar&&['foto','imagem','comparar','src'].includes(k)&&
     (k==='src'||!v||Array.isArray(v)||typeof v.src!=='string'))throw Error('Imagem inválida na edição familiar.');
    else if(k!=='informantes')percorrer(v);
   }
  }
  percorrer(dados);
  if(dados.editorial?.bandeiras)for(const k of Object.keys(dados.editorial.bandeiras))
   dados.editorial.bandeiras[k]=converter(dados.editorial.bandeiras[k]);
 }
 function leitor(dados,pdf=null){
  const raw=JSON.stringify(dados).replaceAll('<','\\u003c');
  let html=RECURSOS.modelo.replace('@@BASE@@',()=>raw);
  if(pdf)html=html.replace('<script id="leitura">',m=>'<script id="pdf-integral" type="application/octet-stream">'+base64(pdf)+'</script>'+m);
  return html;
 }
 function imprimir(dados){
  // Documento opaco e efêmero. Apenas o recorte escolhido atravessa a fronteira.
  return new Promise((resolve,reject)=>{
   const frame=document.createElement('iframe');
   frame.sandbox='allow-scripts';frame.className='oficina';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
   const fim=()=>{encerrar();window.removeEventListener('message',resposta);frame.remove()};
   const encerrar=Extrair.prazoVisivel(()=>{fim();reject(Error('A geração excedeu o tempo previsto. Salve o projeto e confira o tamanho das imagens.'))});
   function resposta(e){
    if(e.source!==frame.contentWindow||e.data?.tipo!=='livro-pdf')return;
    fim();
    if(e.data.erro)return reject(Error(e.data.erro));
    resolve({pdf:new Uint8Array(e.data.pdf),paginas:e.data.paginas,avisos:e.data.avisos});
   }
   window.addEventListener('message',resposta);
   try{
    frame.srcdoc=leitor(dados).replace('</body>',()=>RECURSOS.emissor+'</body>');
    document.body.append(frame);
   }catch(e){fim();reject(e)}
  });
 }
 async function gerar(dados){
  const saida=await imprimir(dados);
  const html=leitor(dados,saida.pdf);
  const erros=Verificar.par(dados,html,saida.pdf);
  const paginas=await Extrair.paginas(saida.pdf);
  if(paginas.length!==saida.paginas)erros.push('A contagem de páginas do PDF diverge.');
  erros.push(...Reconciliar.texto(dados,paginas));
  if(erros.length)throw Error(erros.join(' · '));
  return {...saida,html};
 }
 return {leitor,midia,gerar,imprimir,base64};
})();
