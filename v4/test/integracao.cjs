// Uso: node v4/test/integracao.cjs DIRETORIO_INEDITO [webkit]
'use strict';
const {chromium,webkit}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {exemplo}=require('./perfil.cjs');
const out=path.resolve(process.argv[2]);fs.mkdirSync(out);
const app=pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href;
(async()=>{
 const safari=process.argv[3]==='webkit';
 const b=await(safari?webkit.launch({executablePath:process.env.WEBKIT_BIN}):chromium.launch({channel:'chrome'}));
 const p=await b.newPage({offline:!safari,acceptDownloads:true});
 const problemas=[];
 p.on('pageerror',e=>problemas.push(e.message));
 p.on('console',m=>{if(m.type()==='error')problemas.push(m.text().slice(0,190))});
 await p.route(/^https?:/i,r=>{problemas.push('Tentativa HTTP');return r.abort()});
 p.setDefaultTimeout(15000);
 const label=name=>p.getByLabel(name,{exact:true}),clicar=name=>p.getByRole('button',{name,exact:true}).click();
 const result=p.locator('#conteudo [role=status]');
 const salvar=async(loc,nome)=>{
  const [d]=await Promise.all([p.waitForEvent('download'),loc.click()]);
  await d.saveAs(path.join(out,nome));
 };
 try{
  await p.goto(app);
  p.on('dialog',d=>{if(d.type()==='confirm')console.log('Aviso ao salvar',d.message());d.accept()});await p.click('#demo');
  await p.check('#revisao');await p.click('#gerar');
  for(const tipo of ['html','pdf'])await salvar(p.locator('#'+tipo),'teste.'+tipo);
  await p.click('#conferir');
  await label('Livro em HTML').setInputFiles(path.join(out,'teste.html'));
  await label('PDF separado').setInputFiles(path.join(out,'teste.pdf'));
  await label('Fontes exigidas · um ID por linha').fill('livro-1907');
  await label('Termos reservados · um por linha').fill('Iara do Vale');
  await clicar('Conferir edição');
  await result.filter({hasText:'imagem das páginas conferidos'}).waitFor({timeout:45000});
  await label('Termos reservados · um por linha').fill('João do Vale');await clicar('Conferir edição');
  await p.locator('.erro').filter({hasText:'Termo reservado'}).waitFor({timeout:45000});
  await clicar('Anexos');
  const anexo=name=>({name,mimeType:'text/plain',buffer:Buffer.from('mesma leitura')});
  await label('Arquivos a comparar').setInputFiles([anexo('a.txt'),anexo('b.txt')]);await clicar('Encontrar arquivos idênticos');
  await result.filter({hasText:'a.txt · b.txt'}).waitFor();
  await clicar('Versões');
  const anterior=structuredClone(require('../../exemplo/familia.json'));
  anterior.documentos.find(d=>d.id==='livro-1907').lido='Outra leitura';
  await label('Outra versão').setInputFiles({name:'base.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(anterior))});
  await clicar('Comparar versões');await result.filter({hasText:'livro-1907'}).waitFor();
  await p.click('#fechar');
  const negativo=await p.evaluate(async()=>{
   const d=Oficina.state.edicao,x=structuredClone(d);
   x.capa.titulo='Capa divergente';
   const {pdf}=await Livro.imprimir(x);
   try{await Auditoria.verificar(d,Livro.leitor(d,pdf),pdf)}catch(e){return e.message}
  });
  assert.match(negativo,/Página 1 difere/);
  console.log('Conferência do par baixado, páginas trocadas, sigilo, versões e anexos · OK');
  await p.click('#assistente');await label('Registro').selectOption('livro-1907');await label('Acervo, livro ou página').check();
    await label('Permitir alterar Leitura do registro').check();
  await label('Pergunta').fill('Qual é a folha?');await clicar('Conferir contexto');
  await salvar(p.getByRole('button',{name:'Baixar contexto'}),'contexto.json');
  const ctx=JSON.parse(fs.readFileSync(path.join(out,'contexto.json')));
  assert.deepEqual(Object.keys(ctx.campos),['onde']);assert(!JSON.stringify(ctx).includes('Iara'));
  delete ctx.pergunta; delete ctx.permitidos;ctx.campos={lido:'Texto de teste'};ctx.justificativa='Livro B, fl. 17.';
  await clicar('Revisar proposta');await label('Proposta JSON').fill(JSON.stringify(ctx));await clicar('Conferir diferenças');
  await clicar('Aplicar proposta');
  assert(await p.evaluate(()=>Oficina.state.pendente&&Oficina.state.dados.documentos.some(d=>d.lido==='Texto de teste')));
  await p.click('#inicio');
  console.log('Assistente, escolha dos campos, revisão e aplicação local · OK');
  for(const v of [1,2]){
   const {arquivos,chave}=exemplo(v);
   await p.click('#abrir');await p.locator('#arquivos').setInputFiles({name:'perfil.zip',mimeType:'application/zip',buffer:Buffer.from(fflate.zipSync(arquivos))});
   await label('SHA-256 do perfil aprovado').fill(chave);await clicar('Conferir perfil');
   await p.locator('#mesa').waitFor();assert(await p.isDisabled('#editar'));
   for(const priv of [false,true]){
    await p.check('[value='+(priv?'privado':'familia')+']');
    assert.equal(await p.innerText('#pendencias'),'');
    await p.frameLocator('#previa').locator('.selo').filter({hasText:priv?/privada/i:/família/i}).first().waitFor();
    await p.check('#revisao');await p.click('#gerar');
    const nome='perfil-'+v+(priv?'-privado':'-familia');
    for(const tipo of ['html','pdf'])await salvar(p.locator('#'+tipo),nome+'.'+tipo);
    await p.frameLocator('#previa').locator('#pdf-integral').waitFor({state:'attached'});
    const html=fs.readFileSync(path.join(out,nome+'.html'),'utf8');
    assert.equal(html.includes('Iara Fictícia'),priv);assert(!html.includes(chave));
    assert.equal(html.includes('Assinatura da edição privada'),v===2&&priv);
    const pages=await p.evaluate(s=>Extrair.paginas(Uint8Array.from(atob(s),c=>c.charCodeAt(0))),fs.readFileSync(path.join(out,nome+'.pdf')).toString('base64'));
    assert.match(pages.join(' '),/Grafias do Vale/i);
   }
   await p.locator('#salvar').press('Enter');await p.locator('#janela[open]').waitFor();await salvar(p.getByRole('button',{name:'Baixar projeto privado'}),'reaberto-'+v+'.zip');
   await p.frameLocator('#previa').locator('.selo').first().waitFor();
   await p.click('#inicio');
   await p.frameLocator('#previa').locator('.selo').waitFor({state:'detached'});
   console.log('Perfil '+v+', dois públicos, par, assinatura e nova revisão · OK');
  }
  assert.deepEqual(problemas,[]);console.log('Sem requisições de rede ou erros do navegador');
 }catch(e){
  console.error(problemas,(await p.locator('body').innerText()).slice(-650));throw e;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
