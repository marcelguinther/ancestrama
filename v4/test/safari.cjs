// Constrói uma cópia de teste local. Não abre navegador nem transmite resultados.
// node v4/test/safari.cjs DESTINO_NOVO.html [HTML_DA_OFICINA]
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const fonte=process.argv[3]||path.resolve(__dirname,'../dist/Ancestrama.html');
const app=fs.readFileSync(fonte,'utf8');
const fim=app.lastIndexOf('</body>');
assert(fim>0&&app.includes('window.RECURSOS='));
async function ensaio(){
 const painel=document.createElement('section'),inicio=Date.now();
 Object.assign(painel.style,{position:'fixed',inset:'0',overflow:'auto',background:'white',color:'black',
  zIndex:99999,padding:'24px',whiteSpace:'pre-wrap',fontSize:'18px'});
 document.body.append(painel);
 function registrar(msg){
  const linha=document.createElement('p');
  linha.textContent=Math.round((Date.now()-inicio)/1000)+' s · '+msg;
  painel.append(linha);
  painel.scrollTop=painel.scrollHeight;
 }
 let rodando=false,etapa='início';
 const exigir=(ok,msg)=>{if(!ok)throw Error(msg)};
 const marcar=m=>{etapa=m;registrar(m)};
 registrar(document.querySelector('.marca').innerText+' · '+navigator.userAgent);
 registrar('Aguarde a indicação para trocar de aba. O teste usa só a família do Vale.');
 const visibilidade=()=>{
  registrar('Visibilidade '+document.visibilityState);
  if(document.hidden&&!rodando){rodando=true;executar()}
 };
 async function executar(){
  try{
   marcar('Demonstração');
   const base=structuredClone(RECURSOS.exemplo);
   const projeto=await Projeto.novo(base);
   const pares=[];
   for(const priv of [false,true]){
    const tipo=priv?'privada':'familiar';
    const ed=Projecao.preparar(projeto,priv).dados;
    Livro.midia(ed,projeto);
    marcar('Gerar '+tipo);
    const par=await Livro.gerar(ed);
    exigir(par.paginas===8&&par.html.includes('Iara do Vale')===priv,'Público ou paginação');
    marcar('Conferir '+tipo);
    await Auditoria.verificar(ed,par.html,par.pdf,['livro-1907'],priv?[]:['Iara do Vale']);
    pares.push({ed,par});
   }
   marcar('Recusar troca de público');
   let recusou=false;
   try{await Auditoria.verificar(pares[0].ed,pares[1].par.html,pares[1].par.pdf)}catch{recusou=true}
   exigir(recusou,'Aceitou troca de público');
   marcar('Salvar e reabrir o projeto em memória');
   const nova=structuredClone(base);
   nova.capa.titulo='Revisão de teste';
   const zip=await Projeto.salvar(projeto,nova,new Map(),p=>Memoria.atualizar(p,p.dados));
   const salvo=await Projeto.abrir([new File([zip],'teste.zip')]);
   exigir(salvo.dados.capa.titulo===nova.capa.titulo,'Título divergente');
   exigir((await Projeto.anterior(salvo)).dados.capa.titulo===base.capa.titulo,'Histórico divergente');
   marcar('PASSOU');
  }catch(e){registrar('FALHOU em '+etapa+' · '+e.name+' · '+e.message)}
 }
 await new Promise(r=>setTimeout(r,1500));
 registrar('Abra outra aba por mais de 90 segundos e retorne.');
 document.addEventListener('visibilitychange',visibilidade);
 visibilidade();
}
fs.writeFileSync(process.argv[2],app.slice(0,fim)+'<script>('+ensaio.toString()+')();</script>'+app.slice(fim),{flag:'wx'});
