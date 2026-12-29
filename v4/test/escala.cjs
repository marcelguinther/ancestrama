'use strict';
const {chromium,webkit}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const safari=process.argv[2]==='webkit';
 const b=await(safari?webkit.launch({executablePath:process.env.WEBKIT_BIN}):chromium.launch({channel:'chrome'}));
 try{
  const p=await b.newPage({offline:!safari}),erros=[];
  p.on('pageerror',e=>erros.push(e.message));
  await p.route(/^https?:/i,r=>{erros.push('Tentativa HTTP');return r.abort()});
  const inicio=Date.now();
  await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href);
  console.log(safari?'WebKit':'Chrome',b.version(),'· abrir arquivo em ms',Date.now()-inicio);
  for(const n of [1000,1800]){
   const r=await p.evaluate(async n=>{
    const inicio=performance.now();
    const base=structuredClone(RECURSOS.exemplo);
    const extra=Array.from({length:n-base.pessoas.length},(_,i)=>({id:'t'+i,nome:'Fictícia Łucja '+i,vivo:false}));
    for(const [i,p] of extra.entries()){
     if(i>0){p.pai=extra[Math.floor((i-1)/2)].id;p.ligacao_pai={nivel:'pista',porque:'Exercício sintético.'}}
    }
    base.pessoas.push(...extra);
    if(n>1000){
     base.livro[0].texto=Array.from({length:130},(_,i)=>'Folha '+(i+1)+' · '+('Łucja e João aparecem juntos no registro fictício. '.repeat(3)));
     const tela=document.createElement('canvas');tela.width=tela.height=64;
     const ctx=tela.getContext('2d');ctx.fillStyle='#14766d';ctx.fillRect(0,0,64,64);
     const foto={src:tela.toDataURL('image/webp'),revisado_circulacao:true};
     base.pessoas.find(p=>p.id===base.raiz).foto=foto;
     for(const p of extra.slice(0,60))p.foto=foto;
     base.documentos[0].imagem={src:tela.toDataURL(),revisado_circulacao:true};
    }
    const projeto=await Projeto.novo(base),dados=Nucleo.preparar(base,false).dados;
    Livro.midia(dados,projeto);
    const zip=await Projeto.salvar(projeto,base,new Map(),p=>Memoria.atualizar(p,p.dados));
    const aberto=await Projeto.abrir([new File([zip],'ensaio.zip')]);
    const anterior=await Projeto.anterior(aberto);
    if([aberto,anterior].some(p=>JSON.stringify(p.dados)!==JSON.stringify(base)))throw Error('Perda na volta');
    const {html,pdf,paginas}=await Livro.gerar(dados);
    if(!html.includes('Fictícia Łucja '+(extra.length-1))||html.includes('Iara do Vale'))throw Error('Conteúdo divergente');
    return {pessoas:n,paginas,html:html.length,pdf:pdf.length,zip:zip.length,ms:Math.round(performance.now()-inicio)};
   },n);
   console.log(JSON.stringify(r));assert(r.paginas>=(n===1000?8:15));
  }
  const resultado=await p.evaluate(async()=>{
   const itens=[{arquivo:'folha.txt',texto:'Um ato\fJoan-\nnes do Vale'},{arquivo:'teste.txt',texto:'João do Vale'}];
   const {trechos}=await Nomes.localizar(itens,{regex:'Jo(annes|ão) do Vale'});
   let falha=false;try{await Nomes.localizar(itens,{regex:'(?P<nome>João)'})}catch{falha=true}
   return [trechos.map(x=>x.pagina),falha];
  });
  assert.deepEqual(resultado,[[2,1],true]);assert.deepEqual(erros,[]);console.log('Busca isolada, hífen, dois arquivos e erro de sintaxe incompatível · OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
