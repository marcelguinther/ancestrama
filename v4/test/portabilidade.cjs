// node v4/test/portabilidade.cjs ORIGEM_ZIP MOTOR [DESTINO_ZIP]
// A primeira etapa recebe Projeto.zip de oficina.cjs. A segunda valida o retorno.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit,firefox}=require('playwright-core');
const [origem,motor,destino]=process.argv.slice(2);
const motores={
 chrome:()=>chromium.launch({channel:'chrome'}),msedge:()=>chromium.launch({channel:'msedge'}),
 chromium:()=>chromium.launch(),firefox:()=>firefox.launch(),
 webkit:()=>webkit.launch({executablePath:process.env.WEBKIT_BIN})
};
const antes='Título fictício revisado',depois='Edição em outro computador';
(async()=>{
 assert.ok(origem&&Object.hasOwn(motores,motor),'Informe um ZIP de teste e um motor válido');
 if(destino)assert(!fs.existsSync(destino),'Escolha um arquivo novo');
 const browser=await motores[motor]();
 try{
  const p=await browser.newPage({offline:motor!=='webkit',acceptDownloads:true});
  const falhas=[];
  p.on('pageerror',e=>falhas.push(e.message));
  await p.route(/^https?:/i,r=>{falhas.push('Requisição de rede');return r.abort()});
  p.setDefaultTimeout(25000);
  const botao=name=>p.getByRole('button',{name,exact:true}).click();
  async function conferir(arquivo,volta){
   await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href);
   await p.click('#abrir');await p.locator('#arquivos').setInputFiles(path.resolve(arquivo));
   await p.locator('#mesa').waitFor();
   assert.equal(await p.innerText('#nomeLivro'),volta?depois:antes);
   const [retomada,titulo]=await p.evaluate(async()=>{
    const projeto=Oficina.state.projeto;
    return [Memoria.retomar(projeto),(await Projeto.anterior(projeto)).dados.capa.titulo];
   });
   assert.match(retomada,/Base ativa/);
   if(volta)assert.equal(titulo,antes);else assert.match(titulo,/família do Vale/);
   await p.click('#pesquisar');await botao('Diário');await botao('Consultar diário');
   assert.match(await p.innerText('#conteudo'),/Registro fictício Zeta/);
   await p.click('#fechar');
  }
  await conferir(origem,!destino);
  if(destino){
   await p.click('#editar');await botao('Livro');
   await p.getByLabel('Título do livro',{exact:true}).fill(depois);
   await botao('Aplicar alterações');await p.click('#salvar');
   const [zip]=await Promise.all([p.waitForEvent('download'),botao('Baixar projeto privado')]);
   fs.mkdirSync(path.dirname(destino),{recursive:true});
   await zip.saveAs(destino);
   await p.locator('#copiaLocal').setInputFiles(path.resolve(destino));
   await p.locator('#mudancas').filter({hasText:'Cópia conferida'}).waitFor();
   await conferir(destino,true);
  }
  assert.deepEqual(falhas,[]);
  console.log(process.platform,motor,browser.version(),destino?'edição e reabertura':'retorno','· título, pesquisa, diário e histórico conferidos');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
