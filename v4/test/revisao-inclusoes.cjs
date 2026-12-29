'use strict';
const {before,after,test}=require('node:test'),assert=require('node:assert/strict');
const {copyFile,mkdtemp,rm,writeFile}=require('node:fs/promises');
const {tmpdir}=require('node:os'),{join,resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

const raiz=resolve(__dirname,'..');
let navegador,pasta,oficina;
before(async()=>{
 pasta=await mkdtemp(join(tmpdir(),'ancestrama-inclusoes-'));
 oficina=join(pasta,'Oficina.html');
 await copyFile(join(raiz,'dist/Ancestrama.html'),oficina);
 navegador=await chromium.launch({channel:'chrome'});
});
after(async()=>{
 await navegador?.close();
 if(pasta)await rm(pasta,{recursive:true,force:true});
});

async function montar(t,largura=320){
 const p=await navegador.newPage({offline:true,viewport:{width:largura,height:650}});
 const erros=[];p.on('pageerror',e=>erros.push(e.message));
 t.after(async()=>{await p.close();assert.deepEqual(erros,[])});
 await p.goto(pathToFileURL(oficina).href);
 const pg=await p.evaluate(()=>{
  const tela=document.createElement('canvas');tela.width=36;tela.height=24;
  const ctx=tela.getContext('2d');ctx.fillStyle='#175557';ctx.fillRect(0,0,36,24);
  const imagem={src:tela.toDataURL('image/jpeg'),legenda:'Margem original',credito:'Coleção do ensaio'};
  ctx.fillStyle='#ac7031';ctx.fillRect(0,0,36,24);
  const comparar={src:tela.toDataURL('image/jpeg'),legenda:'Segunda margem',credito:'Arquivo fictício'};
  const png=tela.toDataURL('image/png');
  const matriz={raiz:'p1',pessoas:[{id:'p1',nome:'Joana Exemplo'}],livro:[
   {titulo:'Vale fictício',texto:['Primeira leitura.'],imagem,comparar},
   {titulo:'Encosta protegida',texto:['Outra leitura.'],imagem,privada:true},
   {titulo:'Estampa antiga',texto:['Uma leitura.'],imagem:{...imagem,src:png},revisado_circulacao:false}
  ]};
  const a={matriz,edicoes:{familiar:{d:structuredClone(matriz)},privada:{d:structuredClone(matriz)}}};
  a.edicoes.familiar.d.livro[1]={titulo:'Recorte público'};
  const box=Oficina.abrir('Ensaio fictício');
  const det=Oficina.el(box,'details','','atualizacao');Oficina.el(det,'summary','Atualizar árvore');det.open=true;
  const invalidar=()=>box.querySelector('.erro')?.remove();
  RevisaoMiolo.montar(det,a,invalidar);
  const ui=RevisaoInclusoes.montar(det,a,invalidar);
  const planejar=()=>{
   const plano={edicoes:{familiar:structuredClone(a.edicoes.familiar.d),privada:structuredClone(a.edicoes.privada.d)},
    fotos:{familiar:[],privada:[]}};
   Inclusoes.planejar(a,plano,ui.preparar(),matriz);
   return plano.edicoes;
  };
  window.ensaio={ui,planejar,matriz};
  return png.split(',')[1];
 });
 const arquivo=join(pasta,largura+'-foto-ficticia.png');
 await writeFile(arquivo,Buffer.from(pg,'base64'));
 const fotos=p.locator('details.editorialInclusoes').filter({has:p.getByText('Editar fotos e legendas',{exact:true})});
 const capitulos=p.locator('details.editorialInclusoes').filter({has:p.getByText('Novo capítulo',{exact:true})});
 return {p,fotos,capitulos,arquivo};
}
const campo=(area,nome)=>area.getByLabel(nome,{exact:true});
const botao=(area,nome)=>area.getByRole('button',{name:nome,exact:true});
const confirmar=area=>area.getByRole('checkbox');
const preparar=p=>p.evaluate(()=>ensaio.ui.preparar());
const alerta=p=>p.getByRole('alert').textContent();
async function abrir(area){await area.locator('summary').click()}
async function aguardarFoto(area){
 await area.getByRole('img',{name:'Prévia da nova foto'}).waitFor();
 await area.getByRole('status').getByText('36 × 24 px',{exact:true}).waitFor();
}

test('a foto nova exige prévia, legenda, crédito e revisão do público atual',async t=>{
 const {p,fotos,arquivo}=await montar(t);await abrir(fotos);
 assert.equal(await p.getByText('Fotos dos capítulos',{exact:true}).count(),1);
 assert.equal(await campo(fotos,'Destino da alteração').inputValue(),'privada');
 assert.equal(await confirmar(fotos).isDisabled(),true);
 await campo(fotos,'Nova foto (JPEG ou PNG)').setInputFiles(arquivo);await aguardarFoto(fotos);
 assert.equal(await fotos.getByRole('img',{name:'Prévia da nova foto'}).evaluate(im=>im.naturalWidth),36);
 await confirmar(fotos).check();await botao(fotos,'Aplicar alteração').click();
 assert.match(await alerta(p),/Preencha os campos/);
 await campo(fotos,'Legenda').fill('Ponte do ensaio');
 assert.equal(await confirmar(fotos).isChecked(),false);
 await confirmar(fotos).check();await botao(fotos,'Aplicar alteração').click();
 assert.match(await alerta(p),/Preencha os campos/);
 await campo(fotos,'Crédito').fill('Arquivo fictício');await confirmar(fotos).check();
 await campo(fotos,'Destino da alteração').selectOption('ambas');
 assert.equal(await confirmar(fotos).isChecked(),false);
 assert.equal(await fotos.getByRole('checkbox',{name:/nas duas edições/}).count(),1);
 await campo(fotos,'Capítulo da imagem').selectOption('2');
 assert.equal(await campo(fotos,'Destino da alteração').locator('option[value=ambas]').isDisabled(),true);
 await campo(fotos,'Capítulo da imagem').selectOption('1');
 assert.equal(await campo(fotos,'Destino da alteração').inputValue(),'privada');
 assert.equal(await campo(fotos,'Destino da alteração').locator('option[value=ambas]').isDisabled(),true);
 assert.equal(await fotos.getByRole('checkbox',{name:/somente na edição privada/}).count(),1);
 await assert.rejects(preparar(p),/Aplique ou descarte/);
 await confirmar(fotos).check();await botao(fotos,'Aplicar alteração').click();
 const prova=await p.evaluate(()=>{
  const q=ensaio.ui.preparar()[0],ed=ensaio.planejar();
  return {autorizada:Fotos.preparada(q.foto),ambas:q.ambas,
   privada:ed.privada.livro[1].fotosAdicionais[0].legenda,familiar:ed.familiar.livro[1].fotosAdicionais??[],
   original:ensaio.matriz.livro[1].fotosAdicionais??[]};
 });
 assert.deepEqual(prova,{autorizada:true,ambas:false,privada:'Ponte do ensaio',familiar:[],original:[]});
 assert.equal(await p.locator('#janela').evaluate(d=>d.scrollWidth<=d.clientWidth+1),true);
 await botao(p,'Remover proposta').click();assert.deepEqual(await preparar(p),[]);
});

test('só oferece originais JPEG e permite apagar legenda e crédito ou retirar a foto',async t=>{
 const {p,fotos}=await montar(t,390);await abrir(fotos);
 await campo(fotos,'Operação').selectOption('legenda');
 assert.equal(await campo(fotos,'Legenda').inputValue(),'Margem original');
 assert.equal(await campo(fotos,'Crédito').inputValue(),'Coleção do ensaio');
 await confirmar(fotos).check();await botao(fotos,'Aplicar alteração').click();
 assert.match(await alerta(p),/continuam iguais/);
 await campo(fotos,'Legenda').fill('');await campo(fotos,'Crédito').fill('');
 await confirmar(fotos).check();await botao(fotos,'Aplicar alteração').click();
 await campo(fotos,'Operação').selectOption('remover');
 await campo(fotos,'Capítulo da imagem').selectOption('2');
 assert.equal(await campo(fotos,'Imagem do capítulo').isDisabled(),true);
 assert.equal(await confirmar(fotos).isDisabled(),true);
 await campo(fotos,'Capítulo da imagem').selectOption('0');
 await campo(fotos,'Imagem do capítulo').selectOption('comparar');
 await campo(fotos,'Destino da alteração').selectOption('ambas');
 await confirmar(fotos).check();await botao(fotos,'Aplicar alteração').click();
 assert.deepEqual(await preparar(p),[
  {tipo:'legenda',i:0,ambas:false,revisada:true,campo:'imagem',legenda:'',credito:''},
  {tipo:'remover',i:0,ambas:true,revisada:true,campo:'comparar'}
 ]);
 const recorte=await p.evaluate(()=>{
  const {familiar,privada}=ensaio.planejar();
  return [familiar.livro[0].imagem.legenda,privada.livro[0].imagem.legenda,...[familiar,privada].map(e=>!!e.livro[0].comparar)];
 });
 assert.deepEqual(recorte,['Margem original','',false,false]);
});

test('capítulos entram em ordem, têm fonte obrigatória e respeitam o limite de oito',async t=>{
 const {p,capitulos,arquivo}=await montar(t,1366);await abrir(capitulos);
 const aplicar=botao(capitulos,'Adicionar capítulo');
 async function preencher(nome){
  await campo(capitulos,'Título do capítulo').fill(nome);
  await campo(capitulos,'Período').fill('1840');
  await campo(capitulos,'Texto do capítulo').fill('Primeiro trecho.\nContinuação.\n \nSegundo trecho.');
 }
 const fonte=campo(capitulos,'Fontes do capítulo');
 await preencher('Caderno inicial');await confirmar(capitulos).check();await aplicar.click();
 assert.match(await alerta(p),/Preencha os campos/);
 await fonte.fill('Caderno de campo\nFólio 12');
 await campo(capitulos,'Foto do capítulo (opcional)').setInputFiles(arquivo);await aguardarFoto(capitulos);
 await confirmar(capitulos).check();await aplicar.click();assert.match(await alerta(p),/Preencha os campos/);
 await campo(capitulos,'Legenda da foto').fill('Marco geográfico');
 await campo(capitulos,'Crédito da foto').fill('Coleção fictícia');
 await campo(capitulos,'Destino do capítulo').selectOption('ambas');
 assert.equal(await confirmar(capitulos).isChecked(),false);
 await confirmar(capitulos).check();await aplicar.click();
 const recorte=await p.evaluate(()=>{
  const q=ensaio.ui.preparar()[0],livro=ensaio.planejar().familiar.livro;
  return [q.texto,q.referencia,Fotos.preparada(q.foto),livro.at(-1).titulo,livro.at(-1).imagem.credito];
 });
 assert.deepEqual(recorte,[['Primeiro trecho. Continuação.','Segundo trecho.'],'Caderno de campo Fólio 12',true,'Caderno inicial','Coleção fictícia']);
 assert.equal(await campo(capitulos,'Destino do capítulo').inputValue(),'privada');
 for(let i=2;i<=9;i++){
  await preencher('Caderno '+i);await fonte.fill('Inventário fictício');await confirmar(capitulos).check();await aplicar.click();
 }
 assert.match(await alerta(p),/até oito capítulos/);
 await botao(capitulos,'Descartar capítulo em edição').click();
 assert.deepEqual((await preparar(p)).map(q=>q.titulo),['Caderno inicial',...Array.from({length:7},(_,i)=>'Caderno '+(i+2))]);
 const contagem=await p.evaluate(()=>Object.values(ensaio.planejar()).map(d=>d.livro.length));
 assert.deepEqual(contagem,[4,11]);
});

test('arquivo substituído ou descartado durante a preparação perde a autorização',async t=>{
 const {p,fotos,capitulos,arquivo}=await montar(t);await abrir(fotos);await abrir(capitulos);
 await p.evaluate(()=>{
  const preparar=Fotos.preparar;
  window.pausas=[];
  Fotos.preparar=file=>new Promise((resolve,reject)=>pausas.push(()=>preparar(file).then(resolve,reject)));
 });
 const entrada=campo(fotos,'Nova foto (JPEG ou PNG)');
 await entrada.setInputFiles(arquivo);
 await entrada.setInputFiles({name:'invalida.png',mimeType:'image/png',buffer:Buffer.from('dados fictícios inválidos')});
 assert.equal(await confirmar(fotos).isDisabled(),true);
 await p.evaluate(()=>pausas[0]());
 assert.equal(await fotos.getByRole('img',{name:'Prévia da nova foto'}).count(),0);
 assert.equal(await confirmar(fotos).isDisabled(),true);
 await p.evaluate(()=>pausas[1]());
 assert.match(await alerta(p),/JPEG ou PNG/);
 await entrada.setInputFiles(arquivo);
 await campo(capitulos,'Foto do capítulo (opcional)').setInputFiles(arquivo);
 await assert.rejects(preparar(p),/Aplique ou descarte/);
 await p.evaluate(()=>ensaio.ui.limpar());
 await p.evaluate(()=>Promise.all([pausas[2](),pausas[3]()]));
 await abrir(fotos);await abrir(capitulos);
 assert.equal(await fotos.getByRole('img',{name:'Prévia da nova foto'}).count(),0);
 assert.equal(await capitulos.getByRole('img',{name:'Prévia da nova foto'}).count(),0);
 assert.equal(await confirmar(fotos).isDisabled(),true);
 assert.equal(await confirmar(capitulos).isChecked(),false);
 assert.equal(await campo(capitulos,'Destino do capítulo').inputValue(),'privada');
 assert.deepEqual(await preparar(p),[]);
});
