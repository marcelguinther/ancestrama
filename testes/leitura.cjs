// node testes/leitura.cjs AMOSTRA.html [PASTA_FOTOS] [--v3.5|--v4]
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const input=path.resolve(process.argv[2]),args=process.argv.slice(3);
 const versao=args.find(a=>a.startsWith('--')),shots=args.find(a=>!a.startsWith('--'));
 if(versao)assert.match(versao,/^--v(3\.5|4)$/);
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
   // O anúncio da busca identifica o leitor v4 independentemente da árvore.
   const v4=await p.locator('#estadoBusca').count()===1;
   if(versao)assert.equal(v4,versao==='--v4','Versão do leitor diferente da solicitada');
   assert.equal(await p.locator('nav [data-aba="distantes"]').count(),0);
   assert.doesNotMatch(await p.locator('nav').textContent(),/parentes\s+distantes/i);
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
   const arvore=p.locator(v4?'main.geracoes':'main.explorar');
   const nos=arvore.locator(v4?'button.no[data-pessoa]':'svg[aria-label="Árvore radial"] g.no[data-pessoa]');
   const elos=arvore.locator(v4?'path.elo[data-de][data-para][data-nivel]':'path.elo');
   assert.equal(await arvore.locator('.no').count(),6);assert.equal(await arvore.locator('.elo').count(),5);
   assert.equal(await nos.count(),6);assert.equal(await elos.count(),5);
   assert(await arvore.locator('.elo[stroke-dasharray]').count()>=1);
   assert(await elos.evaluateAll(lista=>lista.every(a=>a.getTotalLength()>0)));
   if(v4){
    const {raiz,edicao}=await p.locator('#dados').evaluate(el=>JSON.parse(el.textContent));
    const nomes=await nos.evaluateAll(lista=>Object.fromEntries(lista.map(el=>{
     const r=el.getBoundingClientRect();
     return [el.dataset.pessoa,{nome:el.getAttribute('aria-label'),texto:el.innerText.replace(/\s+/g,' '),
      x:r.x+r.width/2,y:r.y,fim:r.bottom}];
    })));
    assert.equal(nomes[raiz].nome.includes('Iara do Vale'),edicao==='Privada');
    assert.equal(nomes[raiz].nome.includes('Pessoa reservada'),edicao==='Familiar');
    assert.match(nomes[raiz].texto,edicao==='Privada'?/Iara .*Vale/:/Pessoa reservada/);
    const colunas=[[raiz],['raul','eva'],['joao','beatriz','luz']];
    for(const ids of colunas){
     const coluna=ids.map(id=>nomes[id]).sort((a,b)=>a.y-b.y);
     assert(coluna.every((r,i)=>Math.abs(r.x-coluna[0].x)<1 && (!i||r.y>=coluna[i-1].fim)),
      'Nomes alinhados sem sobreposição em cada geração');
    }
    assert(nomes[raiz].x<nomes.raul.x && nomes.raul.x<nomes.joao.x);
    for(const [de,para,nivel,tracejado] of [[raiz,'raul',null,true],[raiz,'eva',null,true],
      ['raul','joao','provado',false],['raul','beatriz','provado',false],['eva','luz','pista',true]]){
     const elo=arvore.locator(`path.elo[data-de="${de}"][data-para="${para}"]`);
     assert.equal(await elo.count(),1,`${de} → ${para}`);
     if(nivel)assert.equal(await elo.getAttribute('data-nivel'),nivel);
     assert.equal(await elo.getAttribute('stroke-dasharray')!==null,tracejado);
    }
    for(const id of ['joao','raul','beatriz'])assert(await arvore.locator(`[data-pessoa="${id}"] span.sinal-origem`).isVisible());
    assert.equal(await arvore.locator('[data-pessoa="eva"] span.sinal-origem').count(),0);
   }
   const alvo=arvore.locator(v4?'button.no[data-pessoa="raul"]':'.viewport svg');
   const larguraAlvo=()=>alvo.evaluate(el=>el.getBoundingClientRect().width);
   await p.click('[aria-label="Enquadrar"]');
   if(shots&&width===1366)await p.screenshot({path:path.join(shots,'arvore.png')});
   const enquadrado=await larguraAlvo();
   await p.click('[aria-label="Ampliar"]');
   const ampliado=await larguraAlvo();assert(ampliado>enquadrado);
   await p.click('[aria-label="Reduzir"]');assert(await larguraAlvo()<ampliado);
   await p.fill('#busca','joannes');await p.press('#busca','Enter');
   assert.match(await p.locator('#painel').innerText(),/João do Vale/);
   await p.click('#fechar');
   await p.fill('#busca','inexistente');assert.match(await p.locator('#achados').innerText(),/Nenhum/);
   await p.press('#busca','Escape');await p.fill('#busca','');
   await go('mapa');assert.equal(await p.locator('[data-lugar]').count(),2);
   await p.press('#ano','Home');assert.equal(await p.locator('[data-lugar]').count(),1);
   await go('livro');assert.equal(await p.locator('.pagina').evaluate(el=>el.scrollTop),pos);
   await go('fontes');await p.fill('#consulta','batismo');assert.equal(await p.locator('.item').count(),1);
   for(const id of ['linhas','aberto','livro']){await go(id);await largura()}
   await p.emulateMedia({media:'print'});
   await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
   const poster=p.locator('#impressao .ramo-pdf svg[aria-label="Árvore radial"]');
   assert(await poster.isVisible());
   assert.equal(await poster.locator('g.no').count(),6);
   assert.equal(await poster.locator('path.elo').count(),5);
   assert.deepEqual(erros,[]);console.log('Leitura verificada',width);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
