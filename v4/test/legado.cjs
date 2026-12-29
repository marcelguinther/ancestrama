// PDF.js lê documentos reais em vez de um extrator de texto simulado.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {exemplo}=require('./perfil.cjs');
let browser,p;
before(async()=>{
 browser=await chromium.launch({channel:'chrome'});
 p=await browser.newPage({offline:true});
 await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href);
 await p.evaluate(async()=>{
  const dados=Nucleo.preparar(RECURSOS.exemplo,false).dados;
  const inserir=(html,s)=>html.replace('</body>',()=>s+'</body>');
  const outra=structuredClone(dados);outra.capa.titulo='Nome Sigilôso';
  const {pdf}=await Livro.imprimir(dados),{pdf:privado}=await Livro.imprimir(outra);
  const html=Livro.leitor(dados);
  const bloco=b=>btoa(Array.from(b,x=>String.fromCharCode(x)).join(''));
  const avulso=b=>inserir(html,'<script>const download="'+bloco(b)+'";window.executado=true;</script>');
  const incorporado=inserir(html,"<script type='application/octet-stream' id='pdf-integral'>\n"+bloco(privado)+"\n</script>");
  window.ensaio={dados,pdf,privado,html,avulso,incorporado};
 });
});
after(async()=>browser?.close());
test('reconciliacao.test_html_avulso_sem_download',async()=>{
 const resultados=await p.evaluate(async()=>{
  const {dados,html,pdf}=ensaio;
  return Promise.all([null,pdf].map(x=>Auditoria.conferirAnterior(dados,html,x,[],['NomeSigiloso'])));
 });
 assert.match(resultados[0],/PDF ausente/);assert.match(resultados[1],/Texto do PDF conferido/);
});
test('reconciliacao.test_download_privado_com_e_sem_pdf_externo',async()=>{
 const erros=await p.evaluate(async()=>{
  const {dados,incorporado,pdf}=ensaio;
  return Promise.all([null,pdf].map(x=>Auditoria.conferirAnterior(dados,incorporado,x,[],['Nome Sigiloso']).catch(e=>e.message)));
 });
 for(const msg of erros){assert.match(msg,/Termo reservado 1 no PDF incorporado/);assert.doesNotMatch(msg,/Sigiloso/)}
 assert.match(erros[1],/não coincidem/);
});
test('reconciliacao.test_perfil_com_posicao_propria_de_download',async()=>{
 const [igual,divergente,executado]=await p.evaluate(async()=>{
  const {dados,pdf,privado,avulso}=ensaio;
  return [await Auditoria.conferirAnterior(dados,avulso(pdf),pdf),
   await Auditoria.conferirAnterior(dados,avulso(privado),pdf).catch(e=>e.message),!!window.executado];
 });
 assert.match(igual,/Anexos idênticos/);assert.match(divergente,/não coincidem/);assert.equal(executado,false);
});
test('composicao.test_perfil_revisado',async()=>{
 const {arquivos,chave}=exemplo(1,({perfil})=>{perfil.assinatura='A & B'});
 const zip=Buffer.from(fflate.zipSync(arquivos)).toString('base64');
 const texto=await p.evaluate(async({zip,chave})=>{
  const file=new File([Uint8Array.from(atob(zip),c=>c.charCodeAt(0))],'teste.zip');
  const projeto=await Projeto.abrir([file],chave);
  const d=Projecao.preparar(projeto,false).dados;
  const frame=document.createElement('iframe');frame.sandbox='allow-scripts';
  frame.srcdoc=Livro.leitor(d);document.body.append(frame);
  return d.assinatura;
 },{zip,chave});
 assert.equal(texto,'A & B');
 const assinatura=p.frameLocator('iframe[sandbox="allow-scripts"]').locator('.dizeres b').first();
 assert.equal(await assinatura.innerHTML(),'A &amp; B');
});
