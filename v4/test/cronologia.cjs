'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

function exemplo() {
  const base={titulo:'Calendário de pesquisa',raiz:'p0',pessoas:[],documentos:[],livro:[]};
  for (let i=0;i<11;i++){
    const id='p'+i,doc='d'+i,privado=i===10;
    const nome=privado?'AmostraReservada':'Pessoa do Vale '+i;
    const nasc={ano:1870+i,docs:[doc],nivel:i%2?'familia':'pista',texto:'Ano registrado '+i};
    base.pessoas.push({id,nome,vivo:privado,nasc});
    base.documentos.push({id:doc,titulo:privado?'LivroReservado':'Fonte de teste '+i,onde:'Folha '+(i+1)});
  }
  for(const k of [0,1]){
    const pessoas=base.pessoas.slice(k*5,k*5+5).map(p=>p.id);
    base.livro.push({titulo:'Capítulo '+k,ramo:k?'Serra':'Vale',texto:['Exemplo de cronologia.'],pessoas,
      fontes:pessoas.map(id=>'d'+id.slice(1))});
  }
  return base;
}
test('cronologia opcional, teclado, separação de públicos e referências paginadas', async t=>{
  const b=await chromium.launch({channel:'chrome'});t.after(()=>b.close());
  const p=await b.newPage({offline:true});
  p.setDefaultTimeout(5000);
  const erros=[];p.on('pageerror',e=>erros.push(e.message));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href);
  await p.click('#demo');
  assert.equal(await p.isChecked('#tempo'),false);
  await p.check('#revisao');
  await p.check('#tempo');
  assert.equal(await p.isChecked('#revisao'),false);
  const previa=p.frameLocator('#previa');
  await previa.getByRole('button',{name:'Sumário',exact:true}).click();
  await previa.getByRole('button',{name:'Ver cronologia e perguntas →'}).click();
  await previa.locator('#eventosTempo').waitFor();
  for(const privada of [false,true]){
    const resultado=await p.evaluate(async ({base,privada})=>{
      const {dados}=Projecao.preparar({dados:base},privada);
      dados.cronologia=true;
      Livro.midia(dados,{});
      const {html,pdf}=await Livro.gerar(dados);
      const paginas=await Extrair.paginas(Verificar.incorporado(html),null,true);
      return {html,paginas:paginas.map(s=>s.replace(/\s+/g,' ')),erros:Verificar.par(dados,html,pdf)};
    },{base:exemplo(),privada});
    assert.deepEqual(resultado.erros,[]);
    assert.equal(resultado.html.includes('AmostraReservada'),privada);
    const todo=resultado.paginas.join(' ').replace(/\s/g,'');
    assert.equal(todo.includes('LivroReservado'),privada);
    assert.match(todo,/Perguntasparaafamília/);
    for(let i=0;i<3;i++){
      const pg=resultado.paginas.findIndex(s=>s.replace(/\s/g,'').includes('Fontedeteste'+i))+1;
      assert.ok(pg>0);
      assert.ok(todo.includes('d'+i+'·pág.'+pg),todo.slice(-400));
    }
    if(process.env.ANCESTRAMA_PROVA_TEMPO){
      const dest=path.join(process.env.ANCESTRAMA_PROVA_TEMPO,privada?'privada':'familiar');
      fs.writeFileSync(dest+'.html',resultado.html);
      fs.writeFileSync(dest+'.pdf',Buffer.from(await p.evaluate(html=>Array.from(Verificar.incorporado(html)),resultado.html)));
    }
    for(const width of [320,390,1366]){
      const leitor=await b.newPage({offline:true,viewport:{width,height:800}});
      leitor.on('pageerror',e=>erros.push(e.message));leitor.setDefaultTimeout(4000);
      await leitor.setContent(resultado.html);
      await leitor.getByRole('button',{name:'Sumário',exact:true}).click();
      await leitor.locator('button[data-aba=cronologia]').press('Enter');
      const eventos=leitor.locator('#eventosTempo li');
      await eventos.first().waitFor();
      assert.equal(await eventos.count(),privada?11:10);
      assert.equal(await leitor.locator('#perguntas h3').count(),3);
      assert.equal(await leitor.evaluate(()=>document.querySelector('main').scrollWidth<=innerWidth+1),true);
      for(let i=0;i<10;i++){
        const linha=eventos.nth(i);
        assert.match(await linha.innerText(),i%2?/Relato familiar/:/Pista/);
        await linha.locator('[data-id]').press('Enter');
        assert.match(await leitor.locator('#painel').innerText(),new RegExp('Pessoa do Vale '+i));
        await leitor.keyboard.press('Escape');
        await linha.locator('[data-ref]').press('Enter');
        assert.match(await leitor.locator('#painel').innerText(),new RegExp('Fonte de teste '+i));
        await leitor.keyboard.press('Escape');
      }
      await leitor.locator('#ramoTempo').selectOption('1');
      assert.equal(await eventos.count(),5);
      assert.match(await leitor.locator('#perguntas').innerText(),/Pessoa do Vale 5/);
      assert.doesNotMatch(await leitor.locator('#perguntas').innerText(),/Pessoa do Vale 0/);
      if(width<=390)await leitor.click('#mais');
      await leitor.locator('nav button[data-aba=aberto]:visible').click();
      await leitor.locator('main button[data-aba=cronologia]').press('Enter');
      assert.equal(await eventos.count(),privada?11:10);
      await leitor.locator('nav [data-aba=arvore]').first().click();
      // A amostra não liga os onze registros. Só a raiz entra nas colunas.
      const arvore=leitor.locator('main.geracoes');
      const raiz=arvore.locator('button.no[data-pessoa="p0"]');
      await raiz.waitFor();
      assert.equal(await arvore.locator('.no').count(),1);
      assert.equal(await arvore.locator('.elo').count(),0);
      assert.match(await raiz.getAttribute('aria-label'),/^Pessoa do Vale 0 ·/);
      assert.match(await raiz.innerText(),/Pessoa[\s\S]*0/);
      assert.equal(await leitor.locator('nav [data-aba=distantes]').count(),0);
      if(width<=390){
        assert.ok(await raiz.evaluate(el=>el.clientWidth>0 && el.scrollWidth<=el.clientWidth+1));
        const tamanho=()=>raiz.evaluate(el=>el.getBoundingClientRect().width);
        const comando=name=>arvore.getByRole('button',{name,exact:true}).click();
        await comando('Enquadrar');
        const inicial=await tamanho();
        await comando('Ampliar');
        assert.ok(await tamanho()>inicial);
        await comando('Enquadrar');
        assert.equal(await tamanho(),inicial);
      }
      // A busca conserva os registros permitidos fora da ascendência.
      await leitor.fill('#busca','AmostraReservada');
      assert.equal(await leitor.locator('#achados button').count(),privada?1:0);
      await leitor.fill('#busca','Pessoa do Vale 5');
      await leitor.locator('#achados [data-id="p5"]').press('Enter');
      assert.match(await leitor.locator('#painel .registro h3').innerText(),/Pessoa do Vale 5/);
      await leitor.keyboard.press('Escape');
      await arvore.locator('button.no[data-pessoa="p5"]').waitFor();
      await leitor.close();
    }
  }
  assert.deepEqual(erros,[]);
});
