'use strict';
const {before,after,test}=require('node:test'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const fs=require('node:fs/promises');
let browser;
before(async()=>{browser=await chromium.launch({channel:'chrome'})});
after(async()=>{await browser?.close()});
async function abrir(t,chave='a'){
 const p=await browser.newPage({offline:true,viewport:{width:320,height:765}});
 p.setDefaultTimeout(4800);
 const erros=[];
 p.on('pageerror',e=>erros.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))erros.push('rede')});
 t.after(async()=>{await p.close();assert.deepEqual(erros,[])});
 await p.goto(pathToFileURL(resolve(__dirname,'../dist/Ancestrama.html')).href);
 await p.evaluate(chave=>{
  const matriz={raiz:'f1',pessoas:[{id:'f1',nome:'Bento Teste',vivo:false},{id:'f2',nome:'Rosa da Serra',vivo:false}],livro:[{titulo:'O Vale',texto:['Primeiro texto.']}]};
  const marca='a'.repeat(64),par={pdf:marca,html:marca,poster:marca};
  const selo={formato:'ancestrama.edicoes/1',zip:chave.repeat(64),matriz:marca,perfil:marca,familiar:par,privada:par};
  const ed=edicao=>({d:{...structuredClone(matriz),edicao},poster:true});
  const a={matriz,selo,edicoes:{privada:ed('Privada'),familiar:ed('Familiar')}};
  const grade=Oficina.el(Oficina.abrir('Teste'),'div','','gradeLivro');
  const painel=Oficina.el(grade,'div','','painelLivro');
  Oficina.dialog.classList.add('arquivo');
  window.acervo=a;window.limpezas=0;
  const ui=RevisaoArvore.montar(painel,a,()=>{},()=>{window.limpezas++});
  ui.det.open=true;
 },chave);
 const botao=name=>p.getByRole('button',{name,exact:true}),campo=n=>p.getByLabel(n,{exact:true});
 const click=n=>botao(n).click(),salvar=async()=>{
  const [d]=await Promise.all([Promise.race([p.waitForEvent('download'),p.locator('.erro').innerText().then(msg=>{throw Error(msg)})]),click('Salvar rascunho privado')]);
  assert.equal(d.suggestedFilename(),'Rascunho-editorial-privado.json');
  return fs.readFile(await d.path());
 };
 async function escolher(buffer){
  await campo('Rascunho privado (JSON)').setInputFiles({name:'privado.json',mimeType:'application/json',buffer});
  await click('Retomar rascunho');
 }
 return {p,campo,botao,click,salvar,escolher,erro:()=>p.locator('.erro').innerText()};
}
async function digitar(s,valor){
 const texto=s.p.locator('.miolo').first();
 if(!await texto.evaluate(n=>n.open))await texto.locator('summary').click();
 await s.campo('Novo texto').fill(valor);
}
test('retoma entre contextos, exige nova revisão e permite corrigir de novo sem duplicar',async t=>{
 const a=await abrir(t);
 await digitar(a,'Texto revisado.');await a.click('Usar este texto');
 const secao=a.p.locator('.editorialInclusoes').last();await secao.locator('summary').click();
 for(const titulo of ['Memória reservada','Travessia']){
  await a.campo('Título do capítulo').fill(titulo);
  await a.campo('Texto do capítulo').fill('Uma história fictícia.');
  await a.campo('Fontes do capítulo').fill('Relato de ensaio');
  if(titulo==='Travessia')await a.campo('Destino do capítulo').selectOption('ambas');
  await secao.getByRole('checkbox').check();await a.click('Adicionar capítulo');
 }
 const bytes=await a.salvar();
 assert(!bytes.includes('"revisada"'));await a.p.close();
 const b=await abrir(t);await b.escolher(bytes);
 await b.botao('Usar estas alterações').waitFor();await b.p.waitForFunction(()=>document.activeElement.tagName==='H3');
 assert(await b.botao('Usar estas alterações').isDisabled());
 assert.equal(await b.botao('Recompor os dois livros').count(),0);
 const resumo=await b.p.locator('.mudancaEditorial').allInnerTexts();
 assert.equal(resumo.length,3);assert.match(resumo[1],/Somente na edição privada/);
 assert.match(resumo[2],/Nas duas edições/);
 await b.click('Cancelar retomada');assert.equal(await b.p.evaluate(()=>window.limpezas),0);assert.equal(await b.p.locator('.propostasInclusoes li').count(),0);
 await b.escolher(bytes);await b.p.locator('.aceiteRascunho input').check();await b.click('Usar estas alterações');
 assert.deepEqual(await b.salvar(),bytes);
 await b.click('Revisar parágrafo');assert.equal(await b.campo('Novo texto').inputValue(),'Texto revisado.');
 await digitar(b,'Terceira versão.');await b.click('Usar este texto');
 await b.botao('Subir capítulo').last().click();await b.botao('Editar proposta').first().click();
 assert.equal(await b.campo('Título do capítulo').inputValue(),'Travessia');
 const aceite=b.p.locator('.editorialInclusoes').last().getByRole('checkbox');
 assert(!await aceite.isChecked());await b.campo('Título do capítulo').fill('Travessia revisada');
 await aceite.check();await b.click('Atualizar capítulo');
 const {dados}=JSON.parse(await b.salvar());
 assert.equal(dados.matriz.livro[0].texto[0],'Terceira versão.');
 assert.deepEqual(dados.propostas.map(x=>[x.titulo,x.ambas]),[['Travessia revisada',true],['Memória reservada',false]]);
 assert(await b.p.locator('#janela').evaluate(j=>j.scrollWidth<=j.clientWidth+1));
});
test('impede importar sobre texto em curso, troca de pacote e arquivo alterado',async t=>{
 const a=await abrir(t);await digitar(a,'Registro privado.');
 await a.click('Salvar rascunho privado');assert.match(await a.erro(),/Aplique ou descarte/);
 await a.click('Usar este texto');const bytes=await a.salvar();
 await digitar(a,'Em curso.');await a.escolher(bytes);assert.match(await a.erro(),/nesta sessão/);
 assert.equal(await a.campo('Novo texto').inputValue(),'Em curso.');
 const b=await abrir(t,'b');await b.escolher(bytes);assert.match(await b.erro(),/pacote/);
 const c=await abrir(t);await c.escolher(Buffer.from(bytes.toString().replace('Registro privado.','Registro alterado.')));
 assert.match(await c.erro(),/soma/);
 assert.equal(await c.p.locator('.mudancaEditorial').count(),0);
 assert.equal(await c.p.locator('.pendenciasMiolo>div').count(),0);
});
test('um pedido de download não comprova a gravação e uma nova edição volta a avisar',async t=>{
 const s=await abrir(t),avisos=[];
 s.p.on('dialog',async d=>{avisos.push(d.message());await d.dismiss()});
 await digitar(s,'Outro texto de ensaio.');await s.click('Usar este texto');await s.salvar();
 await s.p.click('#fechar');assert.equal(avisos.length,1);assert.match(avisos[0],/download/);
 assert(await s.p.locator('#janela').isVisible());
 await s.click('Conferi o arquivo salvo');await digitar(s,'Outra revisão.');
 await s.p.keyboard.press('Escape');assert.equal(avisos.length,2);assert.match(avisos[1],/sem salvar/);
 assert.equal(await s.campo('Novo texto').inputValue(),'Outra revisão.');
});
test('a ordem da matriz externa sobrevive mesmo sem mudança no conteúdo das fichas',async t=>{
 const a=await abrir(t);const matriz=await a.p.evaluate(()=>acervo.matriz);
 matriz.pessoas.reverse();matriz.livro[0].texto[0]='Outro texto.';
 await a.campo('Nova matriz privada (JSON)').setInputFiles({name:'dados.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(matriz))});
 const r=await a.salvar(),b=await abrir(t);
 await b.escolher(r);await b.p.locator('.aceiteRascunho input').check();await b.click('Usar estas alterações');
 assert.deepEqual(JSON.parse(await b.salvar()).dados.matriz,matriz);
});
