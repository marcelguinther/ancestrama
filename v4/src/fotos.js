// Somente substituições locais de um mesmo motivo. A autorização vale para uma
// imagem recodificada em memória e para o destino indicado na revisão.
'use strict';
globalThis.Fotos=(()=>{
 const exigir=(ok,msg='Foto incompatível com o recorte aprovado.')=>{if(!ok)throw Error(msg)};
 const prefixo='data:image/jpeg;base64,', cache=new WeakMap();
 function dimensoes(b){
  const v=new DataView(b.buffer,b.byteOffset,b.length);
  const erro='Use uma foto JPEG ou PNG estática e válida.';
  exigir(b.length>=24,erro);
  if(v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(12)===0x49484452){
   let i=8;
   while(i+12<=b.length){
    const k=v.getUint32(i+4);
    exigir(k!==0x6163544c,erro);
    if(k===0x49444154)return [v.getUint32(16),v.getUint32(20),'png'];
    i+=12+v.getUint32(i);
   }
  }else if(v.getUint16(0)===0xffd8){
   for(let i=2;i+9<b.length;){
    exigir(b[i++]===255,erro);
    while(b[i]===255)i++;
    const tag=b[i++];exigir(i+7<b.length&&tag!==218&&tag!==217,erro);
    const len=v.getUint16(i);exigir(len>=2&&i+len<=b.length,erro);
    if([192,193,194].includes(tag))return [v.getUint16(i+5),v.getUint16(i+3),'jpeg'];
    i+=len;
   }
  }
  throw Error(erro);
 }
 async function preparar(file){
  exigir(file?.size>0&&file.size<=16*1024*1024,'Escolha um JPEG ou PNG de até 16 MiB.');
  const b=new Uint8Array(await file.arrayBuffer());
  const [w,h,tipo]=dimensoes(b);
  exigir(w&&h&&w*h<=32000000&&Math.max(w,h)<=12000,'Confira as dimensões da foto. Limite de 32 megapixels e 12.000 pixels por lado.');
  const im=new Image();
  im.src='data:image/'+tipo+';base64,'+Livro.base64(b);
  try{await im.decode()}catch{throw Error('O navegador não conseguiu abrir a foto.')}
  // O navegador aplica a orientação EXIF ao decodificar. Não transferir bytes
  // auxiliares, miniaturas, transparência oculta ou o nome do arquivo de origem.
  const x=im.naturalWidth,y=im.naturalHeight,k=Math.min(1,3000/Math.max(x,y));
  exigir(x*y===w*h&&x*y>0&&Math.max(x,y)<=12000);
  const tela=document.createElement('canvas');
  const largura=tela.width=Math.max(1,Math.round(x*k)),altura=tela.height=Math.max(1,Math.round(y*k));
  const ctx=tela.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,largura,altura);
  ctx.drawImage(im,0,0,largura,altura);
  const jpg=tela.toDataURL('image/jpeg',.93);tela.width=tela.height=0;
  exigir(jpg.startsWith(prefixo));
  const bytes=Metadados.limpar(Uint8Array.from(atob(jpg.slice(prefixo.length)),c=>c.charCodeAt(0)),'jpeg');
  const foto=Object.freeze({src:prefixo+Livro.base64(bytes),largura,altura});
  cache.set(foto,bytes);
  return foto;
 }
 function conferirJPEG(b,largura,altura){
  const erro='Use o JPEG preparado pela oficina, sem metadados adicionais.';
  const v=new DataView(b.buffer,b.byteOffset,b.length);
  exigir(b.length>=24&&v.getUint16(0)===0xffd8,erro);
  let quadro=false,scan=false,emScan=false;
  for(let i=2;i<b.length;){
   if(emScan)while(i<b.length&&b[i]!==255)i++;
   const inicio=i;
   exigir(b[i++]===255,erro);
   while(b[i]===255)i++;
   const tag=b[i++];
   if(emScan&&(tag===0||tag>=208&&tag<=215))continue;
   emScan=false;
   if(tag===217){exigir(scan&&i===b.length,erro);return}
   exigir(i+2<=b.length,erro);
   const n=v.getUint16(i);
   exigir(n>=2&&i+n<=b.length,erro);
   if(tag>=192&&tag<=194){
    exigir(!quadro&&n===17&&b[i+2]===8&&b[i+7]===3&&
     v.getUint16(i+3)===altura&&v.getUint16(i+5)===largura,erro);
    quadro=true;
   }else if(tag===218){
    const componentes=b[i+2];
    exigir(quadro&&componentes>=1&&componentes<=3&&n===6+2*componentes,erro);
    scan=emScan=true;
   }else if(tag===224){
    // O JFIF emitido pelo canvas tem tamanho fixo e nenhuma miniatura.
    exigir(inicio===2&&n===16&&v.getUint32(i+2)===0x4a464946&&b[i+6]===0&&
     b[i+7]===1&&b[i+8]<=2&&b[i+9]<=2&&!b[i+14]&&!b[i+15],erro);
   }else exigir(tag===196&&n>2||tag===219&&n>2||tag===221&&n===4,erro);
   i+=n;
  }
  throw Error(erro);
 }
 async function restaurar({src,largura,altura}){
  const erro='A prévia restaurada deve ser um JPEG da oficina com até 3.000 pixels por lado.';
  exigir(typeof src==='string'&&src.startsWith(prefixo)&&src.length<=32*1024*1024&&
    [largura,altura].every(n=>Number.isInteger(n)&&n>=1&&n<=3000),erro);
  const dados=src.slice(prefixo.length);
  let bruto;
  try{bruto=atob(dados)}catch{throw Error(erro)}
  exigir(btoa(bruto)===dados,erro);
  const bytes=new Uint8Array(bruto.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=bruto.charCodeAt(i);
  conferirJPEG(bytes,largura,altura);
  const im=new Image();im.src=src;
  try{await im.decode()}catch{throw Error('O navegador não conseguiu abrir a prévia restaurada.')}
  exigir(im.naturalWidth===largura&&im.naturalHeight===altura,erro);
  const foto=Object.freeze({src,largura,altura});
  cache.set(foto,bytes);
  return foto;
 }
 function alvos(a){
  const lista=[];
  for(const [i,c] of a.matriz.livro.entries())for(const campo of ['imagem','comparar']){
   const im=c[campo];
   if(!im?.src?.startsWith(prefixo))continue;
   const legenda=im.legenda||c.legenda;
   const coincide=t=>{
    const cap=a.edicoes[t].d.livro[i],f=cap?.[campo];
    return cap?.titulo===c.titulo&&f?.src===im.src&&(f.legenda||cap.legenda)===legenda&&f.credito===im.credito;
   };
   if(coincide('privada'))lista.push({i,campo,im,legenda,ambas:coincide('familiar')&&![c,im,a.edicoes.familiar.d.livro[i],a.edicoes.familiar.d.livro[i][campo]].some(x=>x.privada||x.privado||x.reservado||x.revisado_circulacao===false),titulo:c.titulo});
  }
  return lista;
 }
 function aplicar(a,plano,fotos){
  const lista=alvos(a),vistos=new Set(),trocas={privada:[],familiar:[]};
  let total=0;
  for(const {i,campo='imagem',foto,ambas,revisada} of fotos){
   const alvo=lista.find(x=>x.i===i&&x.campo===campo);
   exigir(alvo&&cache.has(foto)&&revisada===true&&typeof ambas==='boolean'&&(!ambas||alvo.ambas)&&!vistos.has(alvo),
    'Confira a foto, a legenda, o crédito e a autorização de cada edição.');
   vistos.add(alvo);total+=foto.src.length;
   exigir(total<=32*1024*1024,'Use arquivos menores. As fotos preparadas ultrapassam 32 MiB.');
   exigir(foto.src!==alvo.im.src,'A foto selecionada já está no livro.');
   for(const t of ambas?['privada','familiar']:['privada']){
    const c=plano.edicoes[t].livro[i];
    c[campo]={...c[campo],src:foto.src};
    trocas[t].push({i,campo,foto,antes:alvo.im.src});
   }
  }
  return trocas;
 }
 function ajustar(s,nome,foto){
  exigir(/^\/X\d+$/.test(nome),'Identificador de imagem incompatível.');
  const exp=new RegExp('(^|\\n)q\\n([\\d.]+) 0 0 -([\\d.]+) ([\\d.]+) ([\\d.]+) cm\\n((?:(?!\\n(?:q|Q)\\n)[^\\r]){0,300}?' +nome+' Do\\nQ\\n)','g');
  exigir(s.split(nome+' Do').length===2&&[...s.matchAll(exp)].length===1,'A moldura da foto não é única.');
  return s.replace(exp,(_,inicio,w,h,x,y,fim)=>{
   const k=Math.min(w/foto.largura,h/foto.altura);
   exigir(isFinite(k)&&k>0);
   const l=k*foto.largura,a=k*foto.altura;
   const num=n=>n.toFixed(5);
   return inicio+'q\n'+num(l)+' 0 0 -'+num(a)+' '+num(+x+(w-l)/2)+' '+num(+y-(h-a)/2)+' cm\n'+fim;
  });
 }
 async function substituir(doc,trocas,paginas,alterados,ler,gravar){
  const recursos=p=>doc.resolver(doc.resolver(p.atributos.get('/Resources'))?.get('/XObject'));
  const usados=new Set();
  for(const {i,foto,antes} of trocas){
   const p=doc.paginas[paginas[i+4]-1],nomes=[];
   const origem=Uint8Array.from(atob(antes.slice(prefixo.length)),c=>c.charCodeAt(0));
   for(const [nome,r] of recursos(p)||[]){
    const obj=doc.objeto(r);
    if(obj.valor.get('/Subtype')==='/Image'&&obj.valor.get('/Filter')==='/DCTDecode'&&
       obj.dados?.length===origem.length&&obj.dados.every((n,j)=>origem[j]===n))nomes.push([nome,r]);
   }
   exigir(nomes.length===1,'A foto do capítulo não tem correspondência única no PDF.');
   const [nome,r]=nomes[0];
   exigir(!usados.has(r.id)&&doc.paginas.every((g,k)=>{
    const refs=[...(recursos(g)?.entries()||[])].filter(([,v])=>v.id===r.id);
    if(g===p)return refs.length===1;
    if(!refs.length)return true;
    // A continuação herda o dicionário de recursos do capítulo, sem desenhar a foto.
    return k+1>paginas[i+4]&&k+1<paginas[i+5]&&refs.every(([x])=>!ler(g.pg.get('/Contents')).includes(x+' Do'));
   }),
    'A mesma foto está ligada a várias molduras. Revise o original.');
   usados.add(r.id);
   const dados=cache.get(foto);
   const valor=new Map(Object.entries({'/Type':'/XObject','/Subtype':'/Image','/Width':String(foto.largura),
    '/Height':String(foto.altura),'/ColorSpace':'/DeviceRGB','/BitsPerComponent':'8','/Filter':'/DCTDecode','/Length':String(dados.length)}));
   alterados.set(r.id,{valor,dados});
   const ref=p.pg.get('/Contents');
   gravar(ref,ajustar(ler(ref),nome,foto));
  }
 }
 return {preparada:foto=>cache.has(foto),preparar,restaurar,alvos,aplicar,substituir,dimensoes,ajustar};
})();
