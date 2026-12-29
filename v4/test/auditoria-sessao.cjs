// node --test v4/test/auditoria-sessao.cjs
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

test('A conferência pertence aos campos, à edição e ao painel de origem',async t=>{
 const navegador=await chromium.launch({channel:'chrome'});
 t.after(()=>navegador.close());
 const p=await navegador.newPage({offline:true,acceptDownloads:true});
 p.setDefaultTimeout(45000);
 const erros=[];
 p.on('pageerror',e=>erros.push(e.message));
 await p.route(/^https?:/i,r=>{erros.push('Requisição externa');return r.abort()});
 await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href);
 const campo=name=>p.getByLabel(name,{exact:true});
 const botao=name=>p.getByRole('button',{name,exact:true});
 const termos=campo('Termos reservados · um por linha'),pdf=campo('PDF separado');
 const conferir=botao('Conferir edição'),status=p.locator('#conteudo [role=status]');
 const erro=p.locator('#conteudo .erro');
 async function baixar(id){
  const [arquivo]=await Promise.all([p.waitForEvent('download'),p.click(id)]);
  return arquivo.path();
 }
 await p.click('#demo');
 await p.check('#revisao');
 await p.click('#gerar');
 const livro=await baixar('#html'),separado=await baixar('#pdf');
 async function abrir(){
  await p.click('#conferir');
  await campo('Livro em HTML').setInputFiles(livro);
  await pdf.setInputFiles(separado);
 }
 async function limpo(){
  assert.equal(await status.textContent(),'');
  assert.equal(await erro.count(),0);
 }
 async function aprovar(){
  await conferir.click();
  await status.filter({hasText:'imagem das páginas conferidos'}).waitFor();
  assert.equal(await erro.count(),0);
 }
 // O botão original pode ser removido ao navegar. Observe a conclusão
 // nessa instância para detectar inclusive erros tardios, sem pausa fixa.
 async function durante(mudar){
  const original=await conferir.elementHandle();
  await conferir.click();
  assert(await original.isDisabled());
  await mudar();
  await p.waitForFunction(b=>!b.disabled,original);
  await original.dispose();
 }
 await abrir();
 await durante(()=>termos.fill('João do Vale'));
 await limpo();
 await conferir.click();
 await erro.filter({hasText:'Termo reservado 1 no PDF'}).waitFor();
 assert.match(await erro.innerText(),/Termo reservado 1 no HTML/);
 await termos.fill('Iara do Vale');
 await limpo();
 await aprovar();
 await pdf.setInputFiles({name:'invalido.pdf',mimeType:'application/pdf',buffer:Buffer.from('invalido')});
 await limpo();
 await conferir.click();
 await erro.filter({hasText:'PDF incorporado diverge'}).waitFor();
 await pdf.setInputFiles(separado);
 await limpo();
 await aprovar();
 await campo('Tipo de conferência').selectOption('legado');
 await limpo();
 await campo('Tipo de conferência').selectOption('atual');
 await termos.fill('João do Vale');
 await durante(()=>botao('Versões').click());
 await limpo();
 await p.click('#fechar');
 await abrir();
 await termos.fill('João do Vale');
 await durante(async()=>{
  await p.click('#fechar');
  await p.check('[value=privado]');
  await p.click('#editar');
 });
 assert.equal(await p.innerText('#tituloJanela'),'Editar dados');
 assert.equal(await erro.count(),0);
 assert.equal(await p.isVisible('#noticia'),false);
 await p.click('#fechar');
 await p.check('[value=familia]');
 assert(await p.isDisabled('#gerar'));
 assert(!await p.isChecked('#revisao'));
 for(const id of ['html','pdf','par'])assert.equal(await p.getAttribute('#'+id,'href'),null);
 await abrir();
 await limpo();
 await aprovar();
 assert.deepEqual(erros,[]);
});
