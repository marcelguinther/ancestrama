// Adaptador de bancada. O HTML de uso pessoal não depende desta interface.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {parseArgs}=require('node:util'),{pathToFileURL}=require('node:url');
const {createHash,randomUUID}=require('node:crypto');
globalThis.fflate=require('./vendor/fflate.js');
for(const mod of ['verificar','nucleo','perfil','projeto','projecao','metadados','livro','busca','memoria','campanhas'])require('./src/'+mod+'.js');
const escopo='A conferência verifica se os documentos citados existem, não se o conteúdo deles comprova o parentesco.';
const manifest='genealogia.json',app=path.join(__dirname,'dist/Ancestrama.html');
const exigir=(ok,msg)=>{if(!ok)throw Error(msg)};
const formato=d=>JSON.stringify(d,null,2)+'\n';
const noLink=fs.constants.O_NOFOLLOW||0;
function local(raiz,nome){
 const partes=Projeto.caminho(nome).split('/');
 let dir=path.resolve(raiz);
 for(const parte of ['',...partes]){
  dir=path.join(dir,parte);
  exigir(!fs.lstatSync(dir,{throwIfNoEntry:false})?.isSymbolicLink(),'O caminho contém um link simbólico.');
 }
 return dir;
}
function ler(dir,nome){
 const file=local(dir,nome);
 if(!fs.existsSync(file))return null;
 const fd=fs.openSync(file,fs.constants.O_RDONLY|noLink);
 try{exigir(fs.fstatSync(fd).isFile(),'Arquivo inválido.');return fs.readFileSync(fd)}
 finally{fs.closeSync(fd)}
}
const json=bytes=>Verificar.lerDados(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
function novo(nome,bytes){
 fs.writeFileSync(nome,bytes,{flag:'wx',mode:0o600});
}
function gravar(dir,nome,bytes,antes){
 const file=local(dir,nome);
 fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
 if(!antes)return novo(file,bytes);
 exigir(ler(dir,nome)?.equals(antes),'O arquivo mudou. Reabra a cópia antes de gravar.');
 const aux=file+'.'+randomUUID()+'.tmp';
 novo(aux,bytes);try{fs.renameSync(aux,file)}finally{fs.rmSync(aux,{force:true})}
}
function config(cfg){
 exigir(cfg?.versao===1,'Versão do manifesto desconhecida.');
 if(cfg.base!=null)Projeto.caminho(cfg.base);Projeto.caminho(cfg.diario);return cfg;
}
function pasta(){
 const env=process.env.ANCESTRAMA_DIARIO??process.env.GENEALOGIA_DIARIO;
 if(env)return path.resolve(env.replace(/^~(?=\/|$)/,os.homedir()));
 for(let d=process.cwd();;d=path.dirname(d)){
  const bytes=ler(d,manifest);
  if(bytes)return local(d,config(json(bytes)).diario);
  if(path.dirname(d)===d)break;
 }
 throw Error('Abra a pasta com genealogia.json ou defina ANCESTRAMA_DIARIO para o diário privado.');
}
function diario([modo,a,b,c],op){
 const dir=pasta(),arquivos=new Map();
 for(const nome of ['paginas.jsonl','buscas.jsonl']){
  const conteudo=ler(dir,nome);if(conteudo)arquivos.set('diario/'+nome,conteudo);
 }
 const p={manifesto:{diario:'diario'},arquivos};
 if(modo==='ja'){
  exigir(a,'Informe o lugar.');for(const item of Memoria.consultar(p,a,b??null))console.log(JSON.stringify(item));return;
 }
 const campos=modo==='pagina'?{livro:a,numero:b,texto:c}:{lugar:a,tipo:b,anos:c,...op};
 for(const [k,bytes] of Memoria.registrar(p,modo,campos))gravar(dir,path.basename(k),bytes,arquivos.get(k));
}
function fila([dir],op){
 const nome='decisoes.jsonl',bytes=ler(dir,nome),fila=json(ler(dir,'fila.json'));
 const linhas=bytes?bytes.toString().split(/\r?\n/).filter(x=>x.trim()).map(Verificar.lerDados):[];
 const limite=Number(op.limite??3),ramo=op.ramo||null;
 Campanhas.decidir(fila,linhas,limite,ramo);
 if(op.id||op.resultado){
  const item=Campanhas.registrar(fila,linhas,op);
  const prox=Buffer.concat([bytes||Buffer.alloc(0),Buffer.from((bytes?.length&&bytes.at(-1)!==10?'\n':'')+JSON.stringify(item)+'\n')]);
  gravar(dir,nome,prox,bytes);linhas.push(item);
 }
 console.log(formato(Campanhas.decidir(fila,linhas,limite,ramo)));
}
async function projeto([acao,dir],op){
 const atual=ler(dir,manifest);
 exigir(atual||acao==='iniciar','Falta genealogia.json.');
 const cfg=config(atual?json(atual):{versao:1,base:op.base||null,diario:op.diario||'diario'});
 for(const k of ['base','diario'])if(op[k])exigir(acao==='iniciar'&&op[k]===cfg[k],'Projeto existente. Revise o manifesto antes de trocar a base ou o diário.');
 const arquivos=new Map([[manifest,atual||Buffer.from(formato(cfg))]]);
 function adicionar(n){const bytes=ler(dir,n);if(bytes)arquivos.set(n,bytes)}
 if(cfg.base)adicionar(cfg.base);
 const campanhas=cfg.diario+'/campanhas';
 const raiz=local(dir,campanhas);
 if(fs.existsSync(raiz))for(const n of fs.readdirSync(raiz)){
  const nome=campanhas+'/'+n;
  if(!fs.statSync(local(dir,nome)).isDirectory())continue;
  for(const f of ['fila.json','decisoes.jsonl'])adicionar(nome+'/'+f);
 }
 for(const n of ['RETOMADA','DECISOES','PENDENCIAS','README','ENTREGAS','indices/RESUMO','indices/PESSOAS','indices/FONTES','indices/GRAFIAS','indices/CAMPANHAS'])adicionar(n+'.md');
 const dados=cfg.base?json(arquivos.get(cfg.base)): {pessoas:[]};
 exigir(Array.isArray(dados?.pessoas),'Base ausente ou sem pessoas.');
 const p={arquivos,dados,manifesto:cfg,indice:{arquivos:cfg.base?[{nome:cfg.base,sha256:createHash('sha256').update(arquivos.get(cfg.base)).digest('hex')}]:[]}};
 if(acao==='buscar'){for(const r of Memoria.buscar(p,op.termo||''))console.log(r.nome,r.linha);return}
 if(['verificar','retomar'].includes(acao)){const s=Memoria.retomar(p);if(acao==='retomar')console.log(s);return}
 exigir(['iniciar','atualizar'].includes(acao)&&!cfg.ancestrama4,'Use a oficina para salvar a próxima revisão de um ZIP 4.0.');
 const mudancas=Memoria.atualizar(p);
 if(!atual)gravar(dir,manifest,arquivos.get(manifest));
 for(const [n,bytes] of mudancas)gravar(dir,n,bytes,arquivos.get(n));
}
async function livro([entrada,destino],op,entrega){
 const priv=!!op['privado-integral'];
 exigir(!priv||!op.compartilhar,'Escolha apenas um público.');
 const dir=path.dirname(entrada),nome=path.basename(entrada),base=json(ler(dir,nome));
 (entrega?console.error:console.log)(escopo);
 const {erros,avisos}=Nucleo.conferir(base);
 exigir(!erros.length,erros.join('\n'));for(const msg of avisos)console.log(msg);
 if(op['so-conferir'])return;
 exigir(destino&&!fs.existsSync(destino),'Indique um destino novo.');
 exigir(!op['perfil-revisado']&&!fs.existsSync(local(dir,path.parse(nome).name+'.atlantico.json'))&&!fs.existsSync(local(dir,'edicao.json')),
  'Abra o projeto completo na oficina para conferir o perfil editorial.');
 const dados=Nucleo.preparar(base,priv).dados;
 const arquivos=new Map();
 function coletar(item){
  if(!item||typeof item!=='object')return;
  for(const [k,v] of Object.entries(item)){
   if(['foto','imagem','src','comparar'].includes(k)&&typeof v==='string'&&!v.startsWith('data:'))arquivos.set(v,ler(dir,v));
   else if(k!=='informantes')coletar(v);
  }
 }
 coletar(dados);Livro.midia(dados,{arquivos,base:nome});
 if(!entrega){
  const fonte=fs.readFileSync(app,'utf8'),marca='<script>window.RECURSOS=',i=fonte.indexOf(marca);
  exigir(i!==-1,'Reconstrua a oficina.');
  globalThis.RECURSOS=JSON.parse(fonte.slice(i+marca.length,fonte.indexOf('</script>',i)));
  const html=Livro.leitor(dados);
  exigir(!Verificar.par(dados,html,null).length,'Falha na conferência do HTML.');
  novo(destino,html);return;
 }
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({offline:true});
  await p.goto(pathToFileURL(app).href);
  const html=await p.evaluate(async d=>(await Livro.gerar(d)).html,dados);
  const pdf=Verificar.incorporado(html);
  exigir(pdf&&!Verificar.par(dados,html,pdf).length,'Falha na conferência do par.');
  fs.mkdirSync(destino,{mode:0o700});
  const prefixo=path.join(destino,priv?'Familia-privado':'Familia');
  novo(prefixo+'.pdf',pdf);novo(prefixo+'.html',html);console.log(prefixo+'.html');console.log(prefixo+'.pdf');
 }finally{await browser.close()}
}
async function executar([acao,...args]){
 const chaves={diario:'leu quem achou controle',orquestrar:'limite ramo id resultado nota fonte controle revisao',
  projeto:'base diario termo',montar:'so-conferir compartilhar privado-integral perfil-revisado',entregar:'compartilhar privado-integral perfil-revisado'};
 exigir(Object.hasOwn(chaves,acao),'Use montar, entregar, projeto, diario ou orquestrar.');
 const options=Object.fromEntries(chaves[acao].split(' ').map(k=>[k,{type:['so-conferir','compartilhar','privado-integral'].includes(k)?'boolean':'string'}]));
 const {positionals:a,values:v}=parseArgs({args,options,allowPositionals:true});
 if(acao==='diario')return diario(a,v);
 if(acao==='projeto')return projeto(a,v);
 if(acao==='orquestrar')return fila(a,v);
 return livro(a,v,acao==='entregar');
}
module.exports={executar,pasta};
if(require.main===module)executar(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
