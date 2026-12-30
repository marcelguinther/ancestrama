// node testes/eventos.cjs [--v3.5|--v4]. A opção --v4 usa o aplicativo já construído.
const fs = require('node:fs');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function verificarRadial(svg,tracejada){
  // Identifica o par pelas duas pontas do caminho, sem presumir a ordem do SVG.
  const dashes=await svg.evaluate(el=>{
    const point=id=>{const t=el.querySelector(`[data-pessoa="${id}"]`).getAttribute('transform');return t.match(/translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number)};
    const a=point('raul'),z=point('joao');
    const near=(q,v)=>Math.hypot(q.x-v[0],q.y-v[1])<0.01;
    const link=[...el.querySelectorAll('.elo')].find(x=>near(x.getPointAtLength(0),a)&&near(x.getPointAtLength(x.getTotalLength()),z));
    return link?link.hasAttribute('stroke-dasharray'):null;
  });
  assert.equal(dashes,tracejada,'Raul → João: traço da edição radial');
}
(async()=>{
 const versao=process.argv[2]||'--v3.5';
 assert.match(versao,/^--v(3\.5|4)$/);
 const v4=versao==='--v4';
 const pasta=fs.mkdtempSync(path.join(os.tmpdir(),'ancestrama-eventos-'));
 let b;
 try {
  const base=JSON.parse(fs.readFileSync(path.join(__dirname,'../exemplo/familia.json'),'utf8'));
  const raul=base.pessoas.find(p=>p.id==='raul');
  Object.assign(raul.nasc,{nivel:'provado',docs:['bat'],texto:'Nascimento fictício com fonte documental'});
  raul.ligacao_pai={nivel:'certo',docs:['bat'],porque:'O batismo cita o pai.'};
  base.documentos.find(d=>d.id==='bat').privado=true;
  if(v4)base.pessoas.find(p=>p.id==='beatriz').origem.nota='Brasil ou Portugal? A origem segue em estudo.';
  const entrada=path.join(pasta,'familia.json');
  fs.writeFileSync(entrada,JSON.stringify(base));
  const exe=process.env.ANCESTRAMA_CHROME||process.env.GENEALOGIA_CHROME;
  b=await chromium.launch(exe?{headless:true,executablePath:exe}:{headless:true,channel:'chrome'});
  const app=v4?await b.newPage({offline:true}):null;
  if(v4)await app.goto(pathToFileURL(path.resolve(__dirname,'../v4/dist/Ancestrama.html')).href);
  async function gerar(nome,privada){
    const saida=path.join(pasta,nome+'.html');
    if(v4){
      const html=await app.evaluate(({base,privada})=>{
        const {dados}=Projecao.preparar({dados:base},privada);
        Livro.midia(dados,{});
        return Livro.leitor(dados);
      },{base,privada});
      fs.writeFileSync(saida,html);
    }else{
      execFileSync(process.env.PYTHON||'python3',['-B',path.join(__dirname,'../ferramentas/montar.py'),entrada,saida,
        privada?'--privado-integral':'--compartilhar']);
    }
    return saida;
  }
  const privada=await gerar('privada',true), familiar=await gerar('familiar',false);
  for(const [input,rotulo,tracejada] of [[privada,'Documentado',false],[familiar,'Pista',true]]){
   for(const [width,height] of [[320,568],[390,844],[1366,768]]){
    const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:width<500});
    p.setDefaultTimeout(5000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(input)).href);await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('#estadoBusca').count(),v4?1:0);
    assert.equal(await p.locator('nav [data-aba="distantes"]').count(),0);
    await p.fill('#busca','Raul');await p.press('#busca','Enter');
    const painel=p.locator('#painel');await painel.waitFor({state:'visible'});
    const pai=painel.locator('.registro p').filter({has:p.locator('[data-id="joao"]')});
    assert.match(await pai.innerText(),tracejada?/Pista/:/Confirmado/);
    assert.equal(await pai.locator('[data-ref="bat"]').count(),tracejada?0:1);
    const evento=painel.locator('.registro p').filter({hasText:'Nascimento'}).first();
    assert.match(await evento.innerText(),new RegExp(rotulo));
    assert.match(await evento.innerText(),/Nascimento fictício com fonte documental/);
    await evento.locator('small').scrollIntoViewIfNeeded();
    if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,`${tracejada?'familiar':'privada'}-${width}.png`)});
    const medida=await evento.evaluate(el=>{
     const small=el.querySelector('small'),d=el.closest('dialog');
     if(!small)return null;
     const r=small.getBoundingClientRect(),dr=d.getBoundingClientRect(),cs=getComputedStyle(small);
     return {fontSize:parseFloat(cs.fontSize),width:small.clientWidth,scrollWidth:small.scrollWidth,
      dialogWidth:d.clientWidth,dialogScrollWidth:d.scrollWidth,left:r.left,right:r.right,dialogLeft:dr.left,dialogRight:dr.right};
    });
    assert(medida && medida.fontSize>=12 && medida.width>0,JSON.stringify(medida));
    assert(medida.scrollWidth<=medida.width+1 && medida.dialogScrollWidth<=medida.dialogWidth+1,JSON.stringify(medida));
    assert(medida.left>=medida.dialogLeft-1 && medida.right<=medida.dialogRight+1,JSON.stringify(medida));
    await painel.locator('[data-raiz="raul"]').click();
    if(v4){
      const arvore=p.locator('main.geracoes');
      const elo=arvore.locator('path.elo[data-de="raul"][data-para="joao"]');
      assert.equal(await elo.getAttribute('data-nivel'),tracejada?'pista':'certo');
      // Na tela, confirmação familiar e pista têm padrões próprios.
      assert.equal(await elo.getAttribute('stroke-dasharray'),tracejada?'1 4':'9 3 1 3');
      assert(await elo.evaluate(el=>el.getTotalLength()>0));
      const no=arvore.locator('button.no[data-pessoa="raul"]');
      assert.match(await no.innerText(),/Raul[\s\S]*Vale/);
      assert.match(await no.getAttribute('aria-label'),/^Raul do Vale ·/);
      assert.equal(await no.locator('span.sinal-origem').count(),tracejada?0:1);
      const joao=arvore.locator('button.no[data-pessoa="joao"]');
      assert.match(await joao.getAttribute('aria-label'),tracejada?/Pista/:/Confirmado pela família/);
      assert.equal(await joao.locator('span.sinal-origem').textContent(),'🇵🇹');
      const beatriz=arvore.locator('button.no[data-pessoa="beatriz"]');
      assert.equal(await beatriz.locator('span.sinal-origem').textContent(),'🇧🇷🇵🇹?');
      assert.match(await beatriz.getAttribute('aria-label'),/Origem em dúvida · Brasil ou Portugal/);
      await beatriz.press('Enter');
      assert.match(await painel.locator('.origem').innerText(),/Origem em dúvida · Brasil ou Portugal/);
      await p.keyboard.press('Escape');
    }else{
      await verificarRadial(p.locator('main .viewport svg'),tracejada);
    }
    await p.emulateMedia({media:'print'});
    await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
    await verificarRadial(p.locator('#impressao .ramo-pdf svg[aria-label="Árvore radial"]'),tracejada);
    assert.deepEqual(errors,[]);
    console.log(`${path.basename(input)} ${width}x${height} · ${rotulo}, ficha sem corte horizontal, radial Raul → João ${tracejada?'tracejado':'sólido'}`);
    await p.close();
   }
  }
 }finally{await b?.close();fs.rmSync(pasta,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
