// node v4/test/oficina.cjs DESTINO_INEDITO
'use strict';
const {chromium,webkit,firefox}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),
 {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]);fs.mkdirSync(dir);
const file=n=>path.join(dir,n);
const entrada=file('Árvore de teste · Ancestrama.html');
fs.copyFileSync(path.resolve(__dirname,'../dist/Ancestrama.html'),entrada,fs.constants.COPYFILE_EXCL);
const app=pathToFileURL(entrada).href;
const referencia=path.resolve(__dirname,'../../exemplo/familia.json');
const zip=require('../vendor/fflate.js');
(async()=>{
 const motor=process.argv[3]||'chrome';
 const iniciar={
  chrome:()=>chromium.launch({channel:'chrome'}),
  'chrome-for-testing':()=>chromium.launch({channel:'chromium',args:['--disable-gpu']}),
  msedge:()=>chromium.launch({channel:'msedge'}),
  chromium:()=>chromium.launch(),
  firefox:()=>firefox.launch(),
  webkit:()=>webkit.launch(process.env.WEBKIT_BIN?{executablePath:process.env.WEBKIT_BIN}:{}),
 };
 assert(Object.hasOwn(iniciar,motor),'Motor de navegador desconhecido');
 const browser=await iniciar[motor]();let p;
 const erros=[],rede=[];
 async function abrir(width,offline=true){
  if(p)await p.close();
  p=await browser.newPage({viewport:{width,height:840},offline:offline&&motor!=='webkit',acceptDownloads:true});
  p.on('pageerror',e=>{erros.push(e.message);console.log(e.stack.slice(0,240))});
  p.on('console',m=>{if(m.type()==='error'){erros.push(m.text());console.log(m.text().slice(0,220))}});
  await p.route(/^https?:/i,r=>{rede.push(r.request().url());return r.abort()});
  p.setDefaultTimeout(15000);
  await p.goto(app);
 }
 async function baixar(id,nome){
  const alvo=typeof id==='string'?p.locator(id):id;
  await alvo.click({trial:true});
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:45000}),alvo.click()]);
  await d.saveAs(file(nome));
  return d;
 }
 async function salvarProjeto(nome){
  await p.getByRole('button',{name:'Salvar projeto privado',exact:true}).click();
  const painel=p.locator('#janela[open] #conteudo');
  const alvo=painel.getByRole('button',{name:'Baixar projeto privado',exact:true});
  const d=await baixar(alvo,nome);
  assert.match(d.suggestedFilename(),/^Projeto-privado-[a-f0-9]{8}\.zip$/i);
  await p.locator('#conferirZip').waitFor({state:'visible'});
  await p.locator('#copiaLocal').setInputFiles(file(nome));
  await p.locator('#mudancas').filter({hasText:'Cópia conferida'}).waitFor();
  assert.equal(await p.evaluate(()=>Oficina.state.pendente),false);
  console.log(nome,'· download conferido com a cópia em memória');
 }
 const botao=n=>p.getByRole('button',{name:n,exact:true}).click();
 const campo=(n,v)=>p.getByLabel(n,{exact:true}).fill(v);
 const conferir=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 async function gerar(priv){
  const nome=priv?'Familia-privado':'Familia';
  await p.check('[value='+ (priv?'privado':'familia')+']');
  assert(!await p.isVisible('#resultado'));
  assert(await p.isDisabled('#gerar'));
  await p.check('#revisao');await p.click('#gerar');
  await p.locator('#resultado').waitFor({state:'visible',timeout:45000});
  assert.match(await p.innerText('#feito'),/8 páginas/);
  for(const ext of ['pdf','html','zip'])await baixar(ext==='zip'?'#par':'#'+ext,nome+'.'+ext);
  const pair=zip.unzipSync(fs.readFileSync(file(nome+'.zip')));
  assert.deepEqual(Object.keys(pair).sort(),[nome+'.html',nome+'.pdf']);
  for(const [n,b] of Object.entries(pair))assert.deepEqual(Buffer.from(b),fs.readFileSync(file(n)));
  const h=fs.readFileSync(file(nome+'.html'),'utf8');
  assert.equal(h.includes('Iara do Vale'),priv);assert(!h.includes('ancestrama.projeto.json'));
  assert(!h.includes('window.RECURSOS='));assert.equal(priv,!h.includes('Pessoa reservada'));
  console.log(nome,'· par gerado, público e conteúdo do ZIP conferidos');
 }
 try{
  await abrir(1366);console.log(process.platform,motor,browser.version());await conferir();
  await p.screenshot({path:file('inicio.png')});
  await p.click('#demo');
  await p.click('#roteiroVale summary');
  assert.match(await p.locator('#roteiroVale').innerText(),/Joannes[\s\S]*Eva/);
  await p.click('#roteiroVale summary');
  assert.equal(await p.locator('h1:visible').count(),1);
  const leitor=p.frameLocator('#previa');
  await leitor.locator('#busca').fill('Joannes');
  assert.match(await leitor.locator('#estadoBusca').textContent(),/resultado/);
  assert.equal(await leitor.locator('#busca').getAttribute('aria-expanded'),null);
  await leitor.locator('#busca').press('Enter');
  await leitor.locator('#painel [data-ref="livro-1907"]:visible').last().click();
  assert.match(await leitor.locator('dialog').innerText(),/livro B, folha 17/);
  await leitor.locator('dialog').press('Escape');
  await p.screenshot({path:file('mesa.png')});
  await gerar(false);await gerar(true);
  await p.check('[value=familia]');assert(!await p.isVisible('#resultado'));
  await p.click('#editar');await botao('Livro');await campo('Título do livro','Título fictício revisado');await botao('Aplicar alterações');
  assert.equal(await p.innerText('#nomeLivro'),'Título fictício revisado');
  await p.click('#pesquisar');await campo('Nome ou grafia','Joannes');await botao('Pesquisar no projeto');
  assert.match(await p.innerText('#conteudo'),/João do Vale/);
  await botao('Diário');await p.getByLabel('Atividade').selectOption('pagina');
  await campo('Livro','Livro de ensaio');await campo('Página','14');await campo('Transcrição','Registro fictício Zeta');
  await botao('Registrar no diário');await botao('Consultar diário');
  assert.match(await p.innerText('#conteudo'),/Registro fictício Zeta/);
  await botao('Campanhas');await campo('Pergunta','Quem assinou?');await campo('Local e período','Porto 1910');await campo('Ramo','Vale');
  await botao('Planejar campanha');await campo('Justificativa','Exemplo');await campo('Fonte ou registro do bloqueio','Livro B');await botao('Registrar resultado');
  assert.match(await p.innerText('#conteudo'),/1 registros?/);
  await p.click('#fechar');await salvarProjeto('Projeto.zip');
  const projeto=zip.unzipSync(fs.readFileSync(file('Projeto.zip')));
  assert.match(Buffer.from(projeto['indices/CAMPANHAS.md']).toString(),/Quem assinou/);
  assert(Object.keys(projeto).some(k=>/^diario\/campanhas\/[^/]+\/decisoes.jsonl$/.test(k)));
  await abrir(390,false);await conferir();await p.screenshot({path:file('celular.png'),fullPage:true});
  await p.click('#abrir');await p.locator('#arquivos').setInputFiles(file('Projeto.zip'));await p.locator('#mesa').waitFor();
  assert.equal(await p.innerText('#nomeLivro'),'Título fictício revisado');await conferir();
  await p.click('#pesquisar');await botao('Diário');await botao('Consultar diário');assert.match(await p.innerText('#conteudo'),/Registro fictício Zeta/);
  await botao('Retomada');await botao('Conferir última versão salva');assert.match(await p.innerText('#conteudo'),/Base ativa do manifesto/);
  await p.click('#fechar');await p.click('#anterior');await p.waitForFunction(()=>document.querySelector('#nomeLivro').textContent.includes('família do Vale'));
  console.log('Edição, pesquisa, diário, campanha, índices e recuperação de versão passaram');
  await abrir(320);await conferir();
  await p.click('#novo');await campo('Nome da pessoa inicial','Ana Fictícia');await botao('Criar projeto');
  await p.locator('#mesa').waitFor();await conferir();
  // Uma tentativa rejeitada não pode desproteger a ficha no envio seguinte.
  await p.click('#editar');
  const campoExato=n=>p.getByLabel(n,{exact:true});
  await campoExato('Privacidade').selectOption('falecida');
  await campoExato('Nascimento · ano').fill('1800');
  await campoExato('Evidência').first().selectOption('provado');
  await botao('Aplicar alterações');
  await p.locator('#janela .erro').waitFor();
  await campoExato('Privacidade').selectOption('reservada');
  await campoExato('Nascimento · ano').fill('');
  await campoExato('Evidência').first().selectOption('pista');
  await botao('Aplicar alterações');
  await p.locator('#janela').waitFor({state:'hidden'});
  const ficha=await p.evaluate(()=>Oficina.state.dados.pessoas[0]);
  assert.equal(ficha.privado,true);assert.equal(ficha.vivo,undefined);
  assert.deepEqual(ficha.nasc,{nivel:'pista'});
  await p.click('#editar');await botao('+ Pessoa');await campo('Nome','Bia Fictícia');await botao('Aplicar alterações');
  await p.click('#editar');await p.getByLabel('Mãe',{exact:true}).selectOption('p2');
  await p.getByLabel('Nível do vínculo').last().selectOption('certo');await botao('Aplicar alterações');
  assert.match(await p.innerText('#conteudo'),/sem evidência/);
  await campo('Justificativa do vínculo com mãe','Reconhecimento fictício.');await botao('Aplicar alterações');
  await p.locator('#janela').waitFor({state:'hidden'});await p.check('#revisao');await p.click('#gerar');
  await p.locator('#resultado').waitFor({state:'visible'});await baixar('#html','minimo.html');
  assert(!fs.readFileSync(file('minimo.html'),'utf8').includes('Ana Fictícia'));
  await abrir(1366);await p.click('#abrir');await p.locator('#arquivos').setInputFiles(referencia);
  await p.locator('#mesa').waitFor();assert.match(await p.innerText('#nomeLivro'),/família do Vale/);
  // Uma edição sem mudança não deve conceder autorização nem desproteger a ficha.
  const legado={titulo:'Ensaio',assinatura:'ASSINATURA_RESTRITA',assinatura_publica:'false',raiz:'a',
   pessoas:[{id:'a',nome:'PESSOA_RESTRITA',vivo:null,nasc:{ano:1875}}]};
  const pacote=zip.zipSync({'genealogia.json':Buffer.from(JSON.stringify({versao:1,base:'exemplo.json',diario:'diario'})),
   'exemplo.json':Buffer.from(JSON.stringify(legado)),'indices/FONTES.md':Buffer.from('Arquivo manual')});
  await p.click('#inicio');await p.click('#abrir');await p.locator('#arquivos').setInputFiles({name:'origem.zip',mimeType:'application/zip',buffer:Buffer.from(pacote)});
  await p.locator('#mesa').waitFor();
  for(const aba of ['Pessoas','Livro']){
   await p.click('#editar');await botao(aba);await botao('Aplicar alterações');
   await p.check('#revisao');await baixar('#avulso',aba+'.html');
   const h=fs.readFileSync(file(aba+'.html'),'utf8');
   assert(!h.includes('PESSOA_RESTRITA')&&!h.includes('ASSINATURA_RESTRITA'));assert(h.includes('Pessoa reservada'));
  }
  p.once('dialog',async d=>{assert.match(d.message(),/arquivo manual/);await d.accept()});
  await salvarProjeto('manual.zip');
  assert.equal(Buffer.from(zip.unzipSync(fs.readFileSync(file('manual.zip')))['indices/FONTES.md']).toString(),'Arquivo manual');
  console.log('Sigilo legado, HTML avulso e recuperação do índice manual · OK');
  assert.deepEqual(erros,[]);assert.deepEqual(rede,[]);console.log('Criação, proteção, vínculos, JSON avulso e zero requisições HTTP(S) · OK');
 }catch(e){
  // Um navegador travado pode recusar os próprios diagnósticos.
  console.error(e.stack?.slice(0,1200));
  if(p&&!p.isClosed()){
   try{
    console.error((await p.locator('body').innerText({timeout:5000})).slice(-650));
    await p.screenshot({path:file('falha.png'),timeout:5000});
   }catch(falha){console.error('Diagnóstico indisponível:',falha.message.slice(0,200))}
  }
  throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,900));process.exitCode=1});
