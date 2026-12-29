// Depois da construção, simula um download recusado sem alterar ajustes do navegador.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
for(const motor of ['Chrome','WebKit'])test(motor+' · projeto protegido após download bloqueado e verificação da cópia',async t=>{
 const chrome=motor==='Chrome';
 const b=await(chrome?chromium.launch({channel:'chrome'}):webkit.launch({executablePath:process.env.WEBKIT_BIN}));
 t.after(()=>b.close());
 const p=await b.newPage({offline:chrome,acceptDownloads:true,viewport:{width:320,height:720}});
 const falhas=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>falhas.push(e.message));
 await p.route(/^https?:/i,r=>{falhas.push(r.request().url());return r.abort()});
 await p.goto(pathToFileURL(resolve(__dirname,'../dist/Ancestrama.html')).href);
 await p.click('#novo');await p.getByLabel('Nome da pessoa inicial').fill('Pessoa fictícia');
 await p.getByRole('button',{name:'Criar projeto',exact:true}).click();
 await p.evaluate(()=>{
  const click=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){
   if(this.download){window.recusado=this.download;HTMLAnchorElement.prototype.click=click;return}
   return click.call(this);
  };
 });
 await p.click('#salvar');await p.click('#conteudo .principal');
 await p.waitForFunction(()=>window.recusado&&!document.querySelector('#mesa').inert);
 assert.equal(await p.evaluate(()=>Oficina.state.pendente),true);
 p.once('dialog',d=>d.dismiss());
 await p.click('#inicio');assert(await p.isVisible('#mesa'));
 const versao=await p.evaluate(()=>Oficina.state.projeto.indice.revisao);
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#repetirZip')]);
 assert.equal(d.suggestedFilename(),await p.evaluate(()=>window.recusado));
 const partes=[];for await(const parte of await d.createReadStream())partes.push(parte);
 const bytes=Buffer.concat(partes),outro=Buffer.from(bytes);
 outro[outro.length-1]^=1;
 const comparar=async buffer=>{
  await p.locator('#copiaLocal').setInputFiles({name:'copia.zip',mimeType:'application/zip',buffer});
 };
 await comparar(outro);
 await p.locator('#mudancas').filter({hasText:'não coincide'}).waitFor();
 assert.equal(await p.evaluate(()=>Oficina.state.pendente),true);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await comparar(bytes);
 await p.locator('#mudancas').filter({hasText:'Cópia conferida'}).waitFor();
 assert.deepEqual(await p.evaluate(()=>[Oficina.state.pendente,Oficina.state.projeto.indice.revisao]),[false,versao]);
 assert(await p.isHidden('#repetirZip'));
 await p.click('#inicio');assert(await p.isVisible('#boas'));
 await p.click('#demo');assert(await p.isHidden('#conferirZip'));
 assert.deepEqual(falhas,[]);
});
