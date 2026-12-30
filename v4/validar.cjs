// Bancada de desenvolvimento. Executar com ambiente de teste ativo e diretório inédito.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const assert=require('node:assert/strict');
if(!process.argv[2])throw Error('Indique uma nova pasta de resultados.');
const dir=path.resolve(process.argv[2]),raiz=path.resolve(__dirname,'..');
fs.mkdirSync(dir);
const pasta=n=>path.join(dir,n);
async function etapa(log,...comandos){
 const fd=fs.openSync(pasta(log),'wx');
 try{
  for(const [cmd,...args] of comandos){
   const processo=spawn(cmd,args,{cwd:raiz,stdio:['ignore',fd,fd]});
   await new Promise((ok,erro)=>{
    processo.once('error',erro);
    processo.once('exit',code=>code===0?ok():erro(Error(log+' falhou · '+cmd+' '+args.slice(0,3).join(' '))));
   });
  }
  console.log('OK',log);
 }finally{fs.closeSync(fd)}
}
const node=(nome,...args)=>[process.execPath,'v4/test/'+nome+'.cjs',...args];
const python=(nome,...args)=>['python3','-B',nome,...args];
async function navegador(motor){
 const out=pasta(motor),opts=motor==='webkit'?['webkit']:[];
 await etapa(motor+'.txt',node('oficina',out,...opts));
 await etapa(motor+'-integracao.txt',node('integracao',out+'-perfis',...opts));
 await etapa(motor+'-escala.txt',node('escala',...opts));
 for(const priv of [false,true]){
  const id=priv?'Familia-privado':'Familia',destino=path.join(out,id),referencia=pasta('referencia-'+id);
  const dados='exemplo/familia.json';
  if(motor==='chrome')await etapa('referencia-'+id+'.txt',python('ferramentas/entregar.py',dados,referencia,priv?'--privado-integral':'--compartilhar'));
  await etapa(motor+'-'+id+'.txt',
   python('ferramentas/reconciliar.py',dados,'--html',destino+'.html','--pdf',destino+'.pdf','--exigir','livro-1907',...priv?[]:['--compartilhar','--restrito','Iara do Vale']),
   ['node','testes/leitura.cjs',destino+'.html','--v4']);
 }
}
async function principal(){
 await etapa('build.txt',['node','v4/build.cjs'],['node','v4/skill.cjs']);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ancestrama-validacao-'));
 try{
  const val=path.join(os.homedir(),'.codex/skills/.system/skill-creator/scripts/quick_validate.py');
  await etapa('estrutura.txt',python(val,'.'),
   ['unzip','-q','v4/dist/ancestrama-skill-4.4.2.zip','-d',tmp],python(val,path.join(tmp,'ancestrama')),
   python('-m','unittest','discover','-s','testes','-p','teste*.py'));
  assert(fs.readFileSync(path.join(tmp,'ancestrama/Ancestrama.html')).equals(fs.readFileSync(path.join(__dirname,'dist/Ancestrama.html'))));
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
 // Isolar os processos de navegador da bancada diferencial e das medições de memória.
 await Promise.all([navegador('chrome'),navegador('webkit')]);
 {
   await etapa('unidade.txt',['node','--test',...['busca','campanhas','paralelas','investigacao','matriz44','memoria','metadados','nomes','nucleo','prova-publico','afirmacoes','gedcom','fontes-brasil','intervalos','paridade_extra','perfil','projeto','atualizar','enxerto','recompor','legado-editorial','regex','reconciliar','verificar','cli','legado'].map(n=>'v4/test/'+n+'.cjs')]);
   await etapa('diferenciais.txt',...['memoria','reconciliar','verificar','cli'].map(n=>node(n,'--referencia')));
   await etapa('provas-42.txt',node('prova-publico','--navegador'),node('fluxo42'));
   await etapa('pesquisa-44.txt',node('pesquisa44'),node('pesquisa44','--webkit'));
   await etapa('pesquisa-43.txt',node('cronologia'),node('intervalos','--navegador'),node('intervalos','--navegador','--webkit'));
   await etapa('agente-editor.txt',node('agente','--pacote'),node('editor'),node('nomes','--navegador'));
   await etapa('suspensao.txt',node('prazo'),node('segundo-plano'),node('auditoria-sessao'));
   await etapa('download.txt',node('download'));
   await etapa('portabilidade.txt',node('portabilidade',pasta('chrome/Projeto.zip'),'webkit',pasta('Volta.zip')),node('portabilidade',pasta('Volta.zip'),'chrome'));
   await etapa('pdf-acessivel.txt',node('pdf-acessivel'));
   if(process.env.ANCESTRAMA_AXE==='1')await etapa('acessibilidade.txt',node('acessibilidade'));
   await etapa('piloto.txt',node('piloto'));
   await etapa('entrega-skill.txt',node('entrega-skill'));
   await etapa('paridade.md',node('paridade','--relatorio','--estrito'));
   if(process.env.FIREFOX_BIN||fs.existsSync('/Applications/Firefox.app/Contents/MacOS/firefox'))await etapa('firefox.txt',node('firefox'));
 }
 await etapa('protecoes.txt',['node','--test','--test-concurrency=1','v4/test/seguranca.cjs','v4/test/acervo.cjs','v4/test/montagem.cjs','v4/test/paginacao.cjs','v4/test/fotos.cjs','v4/test/contagem.cjs','v4/test/revisao-inclusoes.cjs','v4/test/inclusoes.cjs','v4/test/rascunho.cjs','v4/test/revisao-rascunho.cjs','v4/test/estresse.cjs']);
 await etapa('radial.txt',node('radial',pasta('arvore-familiar.pdf')),node('radial',pasta('arvore-privada.pdf'),'privada'));
 await etapa('retorno.txt',node('retorno',pasta('chrome'),pasta('webkit')));
 for(const id of ['Familia','Familia-privado']){
  await Promise.all(['chrome','webkit'].map(m=>etapa(m+'-visual-'+id+'.txt',python('v4/test/visual.py',pasta('referencia-'+id+'/'+id+'.pdf'),pasta(m+'/'+id+'.pdf'),pasta(m+'/'+id+'-visual')))));
 }
}
principal().catch(e=>{console.error(e);process.exitCode=1});
