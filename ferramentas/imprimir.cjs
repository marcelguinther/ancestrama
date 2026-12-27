const {pathToFileURL}=require('node:url');
(async()=>{
 let chrome;
 try{chrome=require('playwright-core').chromium}catch{try{chrome=require('playwright').chromium}catch{process.exitCode=72;return}}
 const [executablePath,input,path]=process.argv.slice(2);
 const browser=await chrome.launch({executablePath,headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:420,height:850}});
  let errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.emulateMedia({media:'print'});
  await p.goto(pathToFileURL(input).href+'#impressao');
  await p.evaluate(async()=>{
   await document.fonts.ready;
   if(!document.querySelector('.ramo-pdf svg')||!document.querySelector('#impressao .leituras'))throw Error('Anexo incompleto');
   if(!document.querySelector('#impressao .capa img')||document.documentElement.dataset.modelo!=='atlantico')throw Error('Modelo editorial ausente');
   for(const svg of document.querySelectorAll('.ramo-pdf svg')){
     const paths=[...svg.querySelectorAll('.elo')];
     if(paths.length!==svg.querySelectorAll('.no').length-1||paths.some(p=>/undefined|NaN/.test(p.getAttribute('d'))||!p.getTotalLength()))throw Error('Conexão de parentesco incompleta');
   }
   await Promise.all([...document.querySelectorAll('#impressao img')].map(i=>i.decode()));
  });
  if(errors.length)throw Error(errors.join(' '));
  await p.pdf({path,preferCSSPageSize:true,printBackground:true,outline:true,tagged:true});
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
