// Primeiro argumento: caminho do HTML gerado a partir da amostra fictícia.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const input=path.resolve(process.argv[2]),shots=process.argv[3];
 const executablePath=process.env.ANCESTRAMA_CHROME||process.env.GENEALOGIA_CHROME;
 const opts=executablePath?{executablePath}:{channel:'chrome'};
 const b=await chromium.launch({...opts,headless:true});
 try{
  for(let [width,height] of [[320,568],[390,844],[1366,768]]){
   const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:width<500});
   p.setDefaultTimeout(4500);const erros=[];
   p.on('pageerror',x=>erros.push(x.message));
   p.on('console',x=>{if(x.type()==='error')erros.push(x.text())});
   await p.goto(pathToFileURL(input).href);
   await p.evaluate(async()=>{await document.fonts.ready;await document.querySelector('.capa img').decode()});
   const go=async id=>{
    const t=p.locator('nav>button[data-aba="'+id+'"]');
    if(await t.isVisible())return t.click();
    await p.click('#mais');await p.locator('#extras button[data-aba="'+id+'"]').click();
   };
   const largura=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight+1));
   await largura();
   assert.equal(await p.locator('link[rel=icon]').count(),1);
   assert(await p.evaluate(()=>document.fonts.check('700 21px Barlow')));
   await p.keyboard.press('/');assert(await p.locator('#busca').evaluate(x=>document.activeElement===x));
   await p.locator('#busca').blur();
   assert.equal(await p.locator('.capa').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(14, 41, 57)');
   if(shots&&width===390)await p.screenshot({path:path.join(shots,'capa.png')});
   const save=p.waitForEvent('download');await p.click('#baixar');
   assert(fs.readFileSync(await(await save).path()).equals(fs.readFileSync(input.replace(/\.html$/,'.pdf'))));
   await p.click('[data-pag="-2"]');
   await p.click('summary');assert.match(await p.locator('.grafia').first().innerText(),/Joannes/);
   await p.click('.sumario [data-pag="0"]');
   assert.equal(await p.locator('article h2').innerText(),'Dois nomes na mesma folha');
   await p.click('article [data-ref="livro-1907"]');assert(await p.locator('dialog').isVisible());await p.keyboard.press('Escape');
   const pos=await p.locator('.pagina').evaluate(el=>(el.scrollTop=128,el.scrollTop));
   await go('arvore');await largura();
   if(width<=600)assert(await p.evaluate(()=>document.querySelector('.guia').getBoundingClientRect().bottom<=document.querySelector('.viewport').getBoundingClientRect().top));
   assert.equal(await p.locator('.no').count(),6);assert.equal(await p.locator('.elo').count(),5);
   assert(await p.locator('.elo[stroke-dasharray]').count()>=1);
   assert(await p.evaluate(()=>Array.from(document.querySelectorAll('.elo')).every(a=>a.getTotalLength()>0)));
   await p.click('[aria-label="Enquadrar"]');
   if(shots&&width===1366)await p.screenshot({path:path.join(shots,'arvore.png')});
   await p.click('[aria-label="Ampliar"]');await p.click('[aria-label="Reduzir"]');
   await p.fill('#busca','joannes');await p.press('#busca','Enter');
   assert.match(await p.locator('#painel').innerText(),/João do Vale/);
   await p.click('#fechar');
   await p.fill('#busca','inexistente');assert.match(await p.locator('#achados').innerText(),/Nenhum/);
   await p.press('#busca','Escape');await p.fill('#busca','');
   await go('mapa');assert.equal(await p.locator('[data-lugar]').count(),2);
   await p.press('#ano','Home');assert.equal(await p.locator('[data-lugar]').count(),1);
   await go('livro');assert.equal(await p.locator('.pagina').evaluate(el=>el.scrollTop),pos);
   await go('fontes');await p.fill('#consulta','batismo');assert.equal(await p.locator('.item').count(),1);
   for(const id of ['linhas','aberto','distantes','livro']){await go(id);await largura()}
   assert.deepEqual(erros,[]);console.log('Leitura verificada',width);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
