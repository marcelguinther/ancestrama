// Exercita continuidade entre motores e volta à leitura com as ferramentas estáveis.
// Rodar com as duas saídas de oficina.cjs, sempre em diretórios descartáveis.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright-core');
const {pathToFileURL}=require('node:url'),{unzipSync}=require('../vendor/fflate.js');
const base=path.resolve(__dirname,'../..');
const html=path.resolve(__dirname,'../dist/Ancestrama.html');
function python(...args){return execFileSync('python3',['-B',...args],{cwd:base,encoding:'utf-8'})}
(async()=>{
 const t=fs.mkdtempSync(path.join(os.tmpdir(),'Árvore de ensaio ')),app=path.join(t,'Ancestrama 4.html');
 try{
  fs.copyFileSync(html,app);
  for(const [i,motor] of [webkit,chromium].entries()){
   const zip=path.resolve(process.argv[2+i],'Projeto.zip');
   const b=await (i?chromium.launch({channel:'chrome'}):webkit.launch({executablePath:process.env.WEBKIT_BIN}));
   const destino=path.join(t,'projeto '+i);fs.mkdirSync(destino);
   try{
    const p=await b.newPage({offline:!!i});p.setDefaultTimeout(12000);
    const rede=[];await p.route(/^https?:/i,r=>{rede.push(r.request().url());return r.abort()});
    await p.goto(pathToFileURL(app).href);
    await p.click('#abrir');await p.locator('#arquivos').setInputFiles(zip);await p.locator('#mesa').waitFor();
    assert.equal(await p.innerText('#nomeLivro'),'Título fictício revisado');
    const resumo=await p.evaluate(async()=>{
     const anterior=await Projeto.anterior(Oficina.state.projeto);
     return [Memoria.retomar(Oficina.state.projeto),anterior.dados.capa.titulo];
    });
    assert.match(resumo[0],/Base ativa/);assert.match(resumo[1],/família do Vale/);
    for(const [nome,arquivo] of Object.entries(unzipSync(fs.readFileSync(zip)))){
     const local=path.resolve(destino,nome);assert(local.startsWith(destino+path.sep));
     fs.mkdirSync(path.dirname(local),{recursive:true});fs.writeFileSync(local,arquivo,{flag:'wx'});
    }
    if(i){
     await p.click('#inicio');await p.click('#abrir');
     await p.locator('#pasta').setInputFiles(destino);await p.locator('#mesa').waitFor();
     assert.equal(await p.innerText('#nomeLivro'),'Título fictício revisado');
     console.log('Seleção da pasta com manifesto e histórico · OK');
    }
    assert.deepEqual(rede,[]);
   }finally{await b.close()}
   const cfg=JSON.parse(fs.readFileSync(path.join(destino,'genealogia.json')));
   const matriz=path.join(destino,cfg.base);
   const ativa=python('ferramentas/projeto.py','retomar',destino);
   assert(ativa.includes(cfg.base));
   python('ferramentas/montar.py',matriz,'--so-conferir');
   const saida=path.join(t,'retorno '+i+'.html');
   python('ferramentas/montar.py',matriz,saida,'--compartilhar');
   const leitor=fs.readFileSync(saida,'utf8');assert(leitor.includes('Título fictício revisado')&&!leitor.includes('Iara do Vale'));
   console.log(i?'WebKit → Chrome':'Chrome → WebKit','· pasta com acento e espaço, ZIP, retomada, histórico, índices e HTML de volta em 3.5 · OK');
  }
 }finally{fs.rmSync(t,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
