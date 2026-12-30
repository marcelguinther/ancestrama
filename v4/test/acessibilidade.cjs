// Bancada de desenvolvimento. Não incorporar o axe ou o Playwright no aplicativo.
'use strict';
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const axe=require.resolve('axe-core/axe.min.js');
const app=pathToFileURL(resolve(__dirname,'../dist/Ancestrama.html')).href;

async function conferir(frame,nome) {
  if(!await frame.evaluate(()=>!!window.axe))await frame.addScriptTag({path:axe});
  const erros=await frame.evaluate(async()=>{
    const regras=['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice'];
    const r=await axe.run(document,{runOnly:{type:'tag',values:regras}});
    return r.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]);
  });
  assert.deepEqual(erros,[],nome+' · axe-core');
}

test('oficina, busca, árvore por gerações, ficha e editor em sessão offline',async t=>{
  const b=await chromium.launch({channel:'chrome'});
  t.after(()=>b.close());
  const p=await b.newPage({offline:true,viewport:{width:1366,height:840}});
  const rede=[];
  await p.route(/^https?:/i,r=>{rede.push(r.request().url());return r.abort()});
  await p.goto(app);
  await conferir(p,'Início');
  await p.focus('#demo');
  await p.keyboard.press('Enter');
  await p.frameLocator('#previa').locator('#busca').waitFor();
  await conferir(p,'Oficina');
  const leitor=await (await p.locator('#previa').elementHandle()).contentFrame();
  await conferir(leitor,'Leitor');
  await leitor.focus('#busca');
  await p.keyboard.type('Joannes');
  assert.match(await leitor.innerText('#estadoBusca'),/resultado/);
  await p.keyboard.press('Enter');
  await leitor.locator('#painel [data-ref="livro-1907"]:visible').last().waitFor();
  await conferir(leitor,'Ficha');
  await p.keyboard.press('Escape');
  await leitor.locator('#painel').waitFor({state:'hidden'});
  assert.equal(await leitor.evaluate(()=>document.activeElement.id),'busca');
  await leitor.locator('nav > button[data-aba="arvore"]').press('Enter');
  const joao=leitor.locator('main.geracoes button.no[data-pessoa="joao"]');
  await joao.waitFor();
  await conferir(leitor,'Árvore por gerações');
  await leitor.focus('main.geracoes button.no[data-pessoa="raul"]');
  for(const [tecla,id] of [['ArrowDown','eva'],['ArrowRight','luz'],['ArrowLeft','eva'],
    ['ArrowUp','raul'],['ArrowRight','joao']]){
    await p.keyboard.press(tecla);
    assert.equal(await leitor.evaluate(()=>document.activeElement.dataset.pessoa),id,tecla);
  }
  await p.keyboard.press('Space');
  await leitor.locator('#painel').waitFor({state:'visible'});
  assert.match(await leitor.innerText('#painel .registro h3'),/João do Vale/);
  assert.deepEqual(await leitor.locator('#painel .trilha [data-id]').evaluateAll(
    botoes=>botoes.slice(0,2).map(b=>b.dataset.id)),['joao','raul']);
  await p.keyboard.press('Escape');
  await leitor.locator('#painel').waitFor({state:'hidden'});
  assert(await joao.evaluate(el=>el===document.activeElement),'O foco deve voltar ao nome que abriu a ficha');
  await p.focus('#editar');
  await p.keyboard.press('Enter');
  await p.locator('#janela').waitFor();
  await conferir(p,'Editor');
  await p.keyboard.press('Escape');
  await p.locator('#janela').waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>document.activeElement.id),'editar');
  await p.click('#conferir');
  await p.focus('#conteudo button.selecionado');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Versões');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Anexos');
  await p.keyboard.press('Escape');
  await p.locator('#janela').waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>document.activeElement.id),'conferir');
  await p.check('#revisao');await p.click('#gerar');
  await p.locator('#feito:focus').waitFor();
  assert.deepEqual(rede,[]);
});
