// Retira dados auxiliares da cópia familiar. Nunca grava os originais.
// Uma fotografia ainda pode mostrar pessoas ou inscrições identificáveis.
globalThis.Metadados=(()=>{
 function limpar(bytes,tipo){
  const partes=[],view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const texto=(i,n)=>String.fromCharCode(...bytes.subarray(i,i+n));
  function validar(ok){if(!ok)throw Error('Estrutura de imagem incompatível com a circulação. Revise uma cópia sem metadados.')}
  const guardar=(i,j)=>{validar(j>i&&j<=bytes.length);partes.push(bytes.subarray(i,j))};
  let i=0;
  if(tipo==='png'){
   guardar(0,8);i=8;
   for(;;){
    validar(i+12<=bytes.length);
    const fim=i+12+view.getUint32(i),k=texto(i+4,4);
    if(['IHDR','PLTE','IDAT','IEND','tRNS','gAMA','cHRM','sRGB','acTL','fcTL','fdAT'].includes(k))guardar(i,fim);
    i=fim;if(k==='IEND')break;
   }
  }else if(tipo==='webp'){
   const cabeca=Uint8Array.from(bytes.subarray(0,12));partes.push(cabeca);i=12;
   const fim=view.getUint32(4,true)+8;validar(fim<=bytes.length);
   while(i<fim){
    validar(i+8<=fim);
    const n=view.getUint32(i+4,true),k=texto(i,4),j=i+8+n+(n%2);
    validar(j<=fim);
    if(k==='VP8X'){
     const parte=Uint8Array.from(bytes.subarray(i,j));parte[8]&=~(32|8|4);partes.push(parte);
    }else if(['VP8 ','VP8L','ALPH','ANIM','ANMF'].includes(k))guardar(i,j);
    i=j;
   }
   new DataView(cabeca.buffer).setUint32(4,partes.reduce((s,p)=>s+p.length,0)-8,true);
  }else if(tipo==='gif'){
   const paleta=p=>p&128?6<<(p&7):0;
   i=13+paleta(bytes[10]);guardar(0,i);
   for(;;){
    const inicio=i,k=bytes[i++];
    if(k===59){guardar(inicio,i);break}
    validar(k===33||k===44);
    let manter=true;
    if(k===44)i+=10+paleta(bytes[i+8]);
    else{
     const ext=bytes[i++];
     manter=ext===249||ext===255&&['NETSCAPE2.0','ANIMEXTS1.0'].includes(texto(i+1,11));
    }
    while(bytes[i])i+=bytes[i]+1;
    validar(++i<=bytes.length);
    if(manter)guardar(inicio,i);
   }
  }else if(tipo==='jpeg'){
   guardar(0,2);i=2;
   for(;;){
    validar(bytes[i]===255);while(bytes[i]===255)i++;
    const tag=bytes[i++],inicio=i-2;
    if(tag===217){guardar(inicio,i);break}
    validar(i+2<=bytes.length);
    const n=view.getUint16(i);validar(n>=2&&i+n<=bytes.length);i+=n;
    if(tag===218){
     // Leitura até o próximo marcador, inclusive em JPEG progressivo.
     while(i<bytes.length){
      if(bytes[i]!==255){i++;continue}
      if(bytes[i+1]!==0&&(bytes[i+1]<208||bytes[i+1]>215))break;
      i+=2;
     }
    }
    if((tag<224||tag>239)&&tag!==254)guardar(inicio,i);
   }
  }else throw Error('Formato de imagem desconhecido.');
  const saida=new Uint8Array(partes.reduce((s,p)=>s+p.length,0));
  let offset=0;for(const p of partes){saida.set(p,offset);offset+=p.length}
  return saida;
 }
 return {limpar};
})();
