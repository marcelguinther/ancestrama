// Renderização offline do miolo e do pôster vetorial da composição revisada.
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const [executablePath,file,miolo,poster,data]=process.argv.slice(2);
(async()=>{
 if(!/^[\p{L}0-9 .\/-]+$/u.test(data))throw Error('Data inválida');
 const browser=await chromium.launch({executablePath,headless:true});
 try{
 const erros=[];
 for(const arvore of [false,true]){
 const p=await browser.newPage({offline:true,viewport:arvore?{width:1360,height:950}:{width:460,height:890}});
 p.on('pageerror',e=>erros.push(e.message));
 await p.goto(pathToFileURL(file).href);
 await p.evaluate(()=>document.fonts.ready);
 if(!arvore){
 await p.emulateMedia({media:'print'});
 await p.evaluate(async()=>{
   // A folha editorial já tem CSS de impressão. Isole o CSS do leitor de tela.
   for (const estilo of document.querySelectorAll('style')){
     if(estilo.textContent.startsWith('.leituras{'))estilo.media='screen';
   }
   poeImpressao();
   await Promise.all([...document.querySelectorAll('#impressao img')].map(i=>i.decode()));
   await document.fonts.ready;
   for(const el of document.querySelectorAll('#impressao article')){
    if(el.scrollHeight>891||el.scrollWidth>461)throw Error('Conteúdo além da página '+el.id);
   }
 });
 await p.pdf({path:miolo,preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});
 }else{
 const dims=await p.evaluate(async data=>{
 removeEventListener('beforeprint',poeImpressao);vai('arvore');
 const el=document.querySelector('#v-arvore svg.palco'),canvas=el.firstElementChild
 canvas.removeAttribute('transform')
 const cs=capArv,w=Math.ceil(cs.x1-cs.x0)+120,h=Math.ceil(cs.y1-cs.y0)+80
 el.setAttribute("viewBox",[cs.x0-60,cs.y0-40,w,h].join(' '))
 const headers=['Nossa árvore de família',D.capa.privada?'ACERVO PRIVADO':'EDIÇÃO DA FAMÍLIA']
 let c=document.createElement("div");c.id='v-arvore';
 c.innerHTML='<div class="head"><div><span>'+headers[1]+'　 /　 '+data+'</span><h1>'+headers[0]+'</h1></div><div><strong>Como ler os nomes</strong><p>Em destaque, o nome da família ou do registro brasileiro. Logo abaixo, a outra grafia ou o equivalente em português.</p></div><div><strong>O que está em estudo</strong><p>“Possível” indica uma identidade em pesquisa. Uma tradução ajuda a ler o nome, sem provar que a pessoa o usava.</p></div><div><strong>Como seguir cada ramo</strong><p>As cores separam as famílias. Linhas tracejadas indicam vínculos prováveis e pontos marcam pistas. As bandeiras situam as origens citadas.</p></div></div>'
 c.append(el)
 document.body.replaceChildren(c)
 const css=document.createElement('style')
 css.textContent='@page{size:'+w+'px '+(h+310)+'px;margin:0} html,body,#v-arvore{margin:0!important;padding:0!important;width:'+w+'px!important;height:'+(h+310)+'px!important;overflow:hidden!important;display:block!important;position:static!important;background:#f5f8fa!important;print-color-adjust:exact}#v-arvore svg.palco{display:block!important;width:'+w+'px!important;height:'+h+'px!important;position:static!important}.head{height:310px;box-sizing:border-box;display:grid;align-items:center;padding:0 104px;grid-template-columns:1.24fr 1fr 1fr 1fr;gap:115px;background:#102f44;color:white;font:37px/1.3 -apple-system,sans-serif}.head h1{font-size:100px;margin:12px 0;color:white;line-height:1.1}.head span{font-weight:700;color:#8de5d7;letter-spacing:5px;font-size:32px}.head strong{color:#8de5d7;font-size:44px}.head p{margin:10px 0 0;}'
 document.head.append(css)
 await document.fonts.ready
 return [w,h,document.querySelectorAll('.no').length]
 },data)

 if(!dims[2]) throw Error('Árvore ausente');
 await p.pdf({path:poster,preferCSSPageSize:true,printBackground:true,tagged:true});
 }
 await p.close();
 }
 if(erros.length)throw Error(erros.join(' '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
