// Execute com node testes/eventos.cjs. Requer playwright-core e Chrome.
const fs = require('node:fs');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const pasta=fs.mkdtempSync(path.join(os.tmpdir(),'ancestrama-eventos-'));
 let b;
 try {
  const base=JSON.parse(fs.readFileSync(path.join(__dirname,'../exemplo/familia.json'),'utf8'));
  const raul=base.pessoas.find(p=>p.id==='raul');
  Object.assign(raul.nasc,{nivel:'provado',docs:['bat'],texto:'Nascimento fictício com fonte documental'});
  raul.ligacao_pai={nivel:'certo',docs:['bat'],porque:'O batismo cita o pai.'};
  base.documentos.find(d=>d.id==='bat').privado=true;
  const entrada=path.join(pasta,'familia.json');
  fs.writeFileSync(entrada,JSON.stringify(base));
  function gerar(nome,opcao){
    const saida=path.join(pasta,nome+'.html');
    execFileSync(process.env.PYTHON||'python3',['-B',path.join(__dirname,'../ferramentas/montar.py'),entrada,saida,opcao]);
    return saida;
  }
  const privada=gerar('privada','--privado-integral'), familiar=gerar('familiar','--compartilhar');
  const exe=process.env.ANCESTRAMA_CHROME||process.env.GENEALOGIA_CHROME;
  b=await chromium.launch(exe?{headless:true,executablePath:exe}:{headless:true,channel:'chrome'});
  for(const [input,rotulo,tracejada] of [[privada,'Documentado',false],[familiar,'Pista',true]]){
   for(const [width,height] of [[320,568],[390,844],[1366,768]]){
    const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:width<500});
    p.setDefaultTimeout(5000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(input)).href);await p.evaluate(()=>document.fonts.ready);
    await p.fill('#busca','Raul');await p.press('#busca','Enter');
    const painel=p.locator('#painel');await painel.waitFor({state:'visible'});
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
    // Examina geometricamente o caminho entre os nós, sem presumir a ordem dos SVGs.
    await painel.locator('[data-raiz="raul"]').click();
    const dashes=await p.locator('main .viewport svg').evaluate(svg=>{
      const point=id=>{const t=svg.querySelector(`[data-pessoa="${id}"]`).getAttribute('transform');return t.match(/translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number)};
      const a=point('raul'),z=point('joao');
      const near=(q,v)=>Math.hypot(q.x-v[0],q.y-v[1])<0.01;
      const link=[...svg.querySelectorAll('.elo')].find(x=>near(x.getPointAtLength(0),a)&&near(x.getPointAtLength(x.getTotalLength()),z));
      return link?link.hasAttribute('stroke-dasharray'):null;
    });
    assert.equal(dashes,tracejada,'Raul → João: traço da edição');
    assert.deepEqual(errors,[]);
    console.log(`${path.basename(input)} ${width}x${height}: ${rotulo}, ficha sem corte horizontal; Raul → João ${tracejada?'tracejado':'sólido'}`);
    await p.close();
   }
  }
 }finally{await b?.close();fs.rmSync(pasta,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
