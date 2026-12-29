'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtemp,rm,writeFile,readFile}=require('node:fs/promises');
const {tmpdir}=require('node:os'),{join,resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core'),PDF=require('../vendor/pdfkit.js');
const modulos=['verificar','projeto','acervo','nucleo','atualizar','fotos','inclusoes','rascunho'];
for(const modulo of modulos)require('../src/'+modulo+'.js');

function amostra(){
 const matriz={raiz:'inicio',pessoas:[{id:'inicio',nome:'Ada do Vale',vivo:false,nasc:{ano:1872}},
  {id:'oculta',nome:'Lia do Pinhal',vivo:true}],lugares:[],documentos:[],
  livro:[{titulo:'A travessia',texto:['Um relato em aberto.']}]};
 const selo={formato:'ancestrama.edicoes/1',matriz:'1'.repeat(64),zip:'2'.repeat(64),perfil:'3'.repeat(64),
  familiar:{html:'4'.repeat(64),pdf:'5'.repeat(64),poster:'6'.repeat(64)},
  privada:{html:'7'.repeat(64),pdf:'8'.repeat(64),poster:'9'.repeat(64)}};
 const edicoes={};
 for(const t of ['familiar','privada']){
  const d=structuredClone(matriz);
  d.capa={privada:t==='privada'};
  if(t==='familiar')d.pessoas.pop();
  edicoes[t]={d};
 }
 const nova=structuredClone(matriz);
 nova.livro[0].texto[0]='O termo situa a travessia em junho.';
 nova.pessoas.push({id:'ascendente',nome:'Otávio das Pedras',nasc:{ano:1840}});
 Object.assign(nova.pessoas[0],{pai:'ascendente',ligacao_pai:{nivel:'pista',porque:'Declaração no termo fictício.'}});
 const proposta={tipo:'capitulo',titulo:'A estampa',periodo:'Século XIX',texto:['Uma impressão do porto.'],
  referencia:'Inventário fictício, fólio 6',ambas:false,revisada:true,foto:null,legenda:'',credito:''};
 return {a:{matriz,selo,edicoes},trabalho:{matriz:nova,fotos:[],propostas:[proposta]}};
}
const arquivo=doc=>new Blob([typeof doc==='string'?doc:JSON.stringify(doc)],{type:'application/json'});
async function assinar(doc){
 const {formato,selo,dados}=doc;
 doc.sha256=await Acervo.sha(new TextEncoder().encode(JSON.stringify({formato,selo,dados})));
 return arquivo(doc);
}

test('retoma parágrafo, ascendente e capítulo privado sem restaurar aceites',async()=>{
 const {a,trabalho}=amostra(),antes=structuredClone({a,trabalho});
 const blob=await Rascunho.salvar(a,trabalho);
 assert.equal(blob.type,'application/json');
 const texto=await blob.text(),doc=JSON.parse(texto);
 assert.deepEqual(doc.selo,a.selo);
 assert.match(texto,/Lia do Pinhal/);
 assert.doesNotMatch(texto,/"(revisada|foto|provas)":/);
 const retomado=await Rascunho.abrir(a,blob);
 const {revisada,foto,...proposta}=trabalho.propostas[0];
 assert.deepEqual(retomado,{...trabalho,propostas:[proposta]});
 assert.deepEqual({a,trabalho},antes);
 assert.equal(await (await Rascunho.salvar(a,retomado)).text(),texto);
});

test('recusa todo selo diferente, mesmo com a mesma matriz e o mesmo ZIP',async()=>{
 const {a,trabalho}=amostra(),blob=await Rascunho.salvar(a,trabalho);
 for(const [t,k] of [['selo','zip'],['selo','matriz'],['selo','perfil'],['familiar','html'],
  ['familiar','pdf'],['familiar','poster'],['privada','html'],['privada','pdf'],['privada','poster']]){
  const outro=structuredClone(a);
  (t==='selo'?outro.selo:outro.selo[t])[k]='a'.repeat(64);
  await assert.rejects(Rascunho.abrir(outro,blob),/mesmo pacote/);
 }
 const reordenado={...a,selo:Object.fromEntries(Object.entries(a.selo).reverse())};
 assert.deepEqual(await Rascunho.abrir(reordenado,blob),await Rascunho.abrir(a,blob));
});

test('recusa versão, UTF-8, chaves repetidas, alteração, aceite e arquivo acima do limite',async()=>{
 const {a,trabalho}=amostra(),blob=await Rascunho.salvar(a,trabalho),texto=await blob.text();
 const doc=JSON.parse(texto);
 await assert.rejects(Rascunho.abrir(a,arquivo({...doc,formato:'ancestrama.rascunho/2'})),/formato/i);
 await assert.rejects(Rascunho.abrir(a,new Blob([Uint8Array.of(255)])),/JSON/);
 await assert.rejects(Rascunho.abrir(a,arquivo(texto.replace('{','{"formato":1,'))),/repetidas/);
 const adulterado=texto.replace('Inventário fictício','Relato fictício');
 await assert.rejects(Rascunho.abrir(a,arquivo(adulterado)),/soma de verificação/);
 doc.dados.propostas[0].revisada=true;
 await assert.rejects(Rascunho.abrir(a,await assinar(doc)),/formato/i);
 let abriu=false;
 await assert.rejects(Rascunho.abrir(a,{size:104*1024*1024+1,arrayBuffer(){abriu=true}}),/104 MiB/);
 assert.equal(abriu,false);
});

test('a validação do motor roda ao gravar e ao abrir com uma soma atualizada',async()=>{
 const {a,trabalho}=amostra(),blob=await Rascunho.salvar(a,trabalho);
 const casos=[
  [d=>d.matriz.livro.push({titulo:'Outro capítulo'}),/número de capítulos/],
  [d=>Object.assign(d.propostas[0],{ambas:true,referencia:'Lia do Pinhal'}),/reservado/],
  [d=>d.propostas[0].referencia='file:///tmp/foto',/caminhos/],
  [d=>d.propostas.push({...d.propostas[0]}),/título/]
 ];
 for(const [mudar,motivo] of casos){
  const doc=JSON.parse(await blob.text());
  mudar(doc.dados);
  await assert.rejects(Rascunho.salvar(a,doc.dados),motivo);
  await assert.rejects(Rascunho.abrir(a,await assinar(doc)),motivo);
 }
});

function pdf(titulo){
 return new Promise((ok,erro)=>{
  const doc=new PDF(),partes=[];
  doc.on('error',erro);
  doc.on('data',p=>partes.push(p));
  doc.on('end',()=>ok(Buffer.concat(partes).toString('base64')));
  doc.text(titulo);doc.end();
 });
}
test('Chrome offline abre acervo fictício e reutiliza prévias sem recodificar os JPEGs',async t=>{
 const pasta=await mkdtemp(join(tmpdir(),'ancestrama-rascunho-'));
 t.after(()=>rm(pasta,{recursive:true,force:true}));
 const pagina=join(pasta,'oficina.html');
 await writeFile(pagina,'<!doctype html><meta charset="utf-8"><title>Ensaio fictício de rascunho</title>');
 const b=await chromium.launch({channel:'chrome'});
 t.after(()=>b.close());
 const p=await b.newPage({offline:true}),rede=[];
 await p.route(/^https?:/,r=>{rede.push(r.request().url());return r.abort()});
 await p.goto(pathToFileURL(pagina).href);
 for(const script of ['vendor/fflate.js',...modulos.map(n=>'src/'+n+'.js'),
  ...['extrair','livro','nomes','metadados'].map(n=>'src/'+n+'.js')])
  await p.addScriptTag({path:resolve(__dirname,'..',script)});
 const ler=n=>readFile(resolve(__dirname,'../vendor',n),'utf8');
 const [pdfjs,worker,familiar,privada]=await Promise.all([
  ler('pdf.min.mjs'),ler('pdf.worker.min.mjs'),pdf('Edição da família'),pdf('Edição privada')
 ]);
 const resultado=await p.evaluate(async({pdfjs,worker,familiar,privada,base})=>{
  globalThis.RECURSOS={pdfjs,worker};
  const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
  const prefixo='data:image/jpeg;base64,';
  const tela=document.createElement('canvas');tela.width=48;tela.height=32;
  const nativo=tela.toDataURL('image/jpeg');
  const ctx=tela.getContext('2d');ctx.fillStyle='#c74853';ctx.fillRect(0,0,48,32);
  const origem=tela.toDataURL('image/jpeg');
  for(const matriz of [base.a.matriz,base.a.edicoes.familiar.d,base.a.edicoes.privada.d,base.trabalho.matriz]){
   matriz.livro[0].imagem={src:origem,legenda:'A ponte',credito:'Coleção fictícia'};
  }
  const pares={};
  for(const [t,dados] of Object.entries({familiar,privada})){
   const pdf=bytes(dados),d=base.a.edicoes[t].d;
   const html='<script type="application/json" id="dados">'+JSON.stringify(d)+'</script>'+
    '<script id="pdf-integral" type="application/octet-stream">'+dados+'</script>';
   pares[t]={html,pdf,poster:pdf};
  }
  const {zip,recibo}=await Acervo.preparar(new TextEncoder().encode(JSON.stringify(base.a.matriz)),pares);
  const a=await Acervo.abrir(zip,recibo),trabalho=base.trabalho;
  ctx.fillStyle='#257a88';ctx.fillRect(0,0,48,32);
  const png=tela.toDataURL('image/png').split(',')[1];
  const foto=await Fotos.preparar(new File([bytes(png),'MARCADOR_ARQUIVO'],'nome-reservado.png'));
  trabalho.fotos.push({i:0,foto,ambas:false,revisada:true});
  trabalho.propostas.push({tipo:'adicionar',i:0,foto,ambas:true,revisada:true,legenda:'O ensaio',credito:'Acervo fictício'});
  const blob=await Rascunho.salvar(a,trabalho),texto=await blob.text();
  const criar=document.createElement;
  document.createElement=function(tag,...args){if(tag==='canvas')throw Error('Houve recodificação');return criar.call(this,tag,...args)};
  let r;
  try{r=await Rascunho.abrir(a,new File([blob],'Rascunho-editorial-privado.json'))}finally{document.createElement=criar}
  const plano=Atualizar.planejar(a,r.matriz),confirma=q=>({...q,revisada:true});
  let aguardouAceite=false;
  try{Fotos.aplicar(a,plano,r.fotos)}catch{aguardouAceite=true}
  plano.fotos=Fotos.aplicar(a,plano,r.fotos.map(confirma));
  Inclusoes.planejar(a,plano,r.propostas.map(confirma),r.matriz);
  const novo=r.fotos[0].foto,im=new Image();im.src=novo.src;await im.decode();
  const jpeg=atob(foto.src.slice(prefixo.length));
  const segmento=(tipo,payload)=>String.fromCharCode(255,tipo,0,payload.length+2)+payload;
  const falha=async src=>{try{await Fotos.restaurar({...foto,src});return false}catch{return true}};
  const mutacoes=[
   jpeg.slice(0,2)+segmento(225,'Exif\0\0ensaio')+jpeg.slice(2),
   jpeg.slice(0,2)+segmento(224,'JFIF\0\x01\x01\0\0\x01\0\x01\x01\x01XYZ')+jpeg.slice(2),
   jpeg.slice(0,2)+segmento(226,'ICC_PROFILE\0ensaio')+jpeg.slice(2),
   jpeg.slice(0,-2)+segmento(254,'COMENTARIO')+jpeg.slice(-2),
   jpeg+'ANEXO',jpeg.slice(0,-2)
  ];
  const recusas=[];
  for(const mutacao of mutacoes)recusas.push(await falha(prefixo+btoa(mutacao)));
  recusas.push(await falha(foto.src+'\n'));
  const alterado=JSON.parse(texto);
  alterado.dados.fotos[0].foto.src=prefixo+btoa(mutacoes[0]);
  const {formato,selo,dados}=alterado;
  alterado.sha256=await Acervo.sha(new TextEncoder().encode(JSON.stringify({formato,selo,dados})));
  try{await Rascunho.abrir(a,new Blob([JSON.stringify(alterado)]));recusas.push(false)}catch{recusas.push(true)}
  try{await Fotos.restaurar({...novo,largura:49});recusas.push(false)}catch{recusas.push(true)}
  const aceitouNativo=(await Fotos.restaurar({...foto,src:nativo})).src===nativo;
  return {aguardouAceite,aceitouNativo,recusas,
   confereSelo:JSON.stringify(JSON.parse(texto).selo.familiar)===JSON.stringify(a.selo.familiar),
   foto:Fotos.preparada(novo)&&novo.src===foto.src&&im.naturalWidth===48&&im.naturalHeight===32&&
     plano.edicoes.privada.livro[0].imagem.src===foto.src&&plano.edicoes.familiar.livro[0].imagem.src===origem,
   adicao:plano.edicoes.familiar.livro[0].fotosAdicionais[0].src===foto.src,
   expurgo:!texto.includes('nome-reservado')&&!texto.includes('revisada')&&!jpeg.includes('MARCADOR_ARQUIVO')};
 },{pdfjs,worker,familiar,privada,base:amostra()});
 assert.deepEqual(resultado,{aguardouAceite:true,aceitouNativo:true,recusas:Array(9).fill(true),
  confereSelo:true,foto:true,adicao:true,expurgo:true});
 assert.deepEqual(rede,[]);
});
