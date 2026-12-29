// Firefox de bancada, perfil descartável e WebDriver BiDi somente em loopback.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ancestrama-firefox-'));
const prefs={'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':1,
 'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':1,'network.trr.mode':5,
 'browser.shell.checkDefaultBrowser':false,'browser.startup.page':0,'app.update.auto':false,
 'datareporting.policy.dataSubmissionEnabled':false,'browser.newtabpage.enabled':false};
fs.writeFileSync(path.join(dir,'user.js'),Object.entries(prefs).map(([k,v])=>'user_pref('+JSON.stringify(k)+','+JSON.stringify(v)+');').join('\n'));
const bin=process.env.FIREFOX_BIN||'/Applications/Firefox.app/Contents/MacOS/firefox';
const ff=spawn(bin,['-headless','-no-remote','-profile',dir,'--remote-debugging-port','0','about:blank']);
let socket,id=0;const chamadas=new Map(),rede=[];
function chamar(method,params){
 return new Promise((resolve,reject)=>{
  chamadas.set(++id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));
 });
}
const limite=setTimeout(()=>{console.error('Firefox excedeu o limite');process.exitCode=1;socket?.close();ff.kill()},100000);
ff.once('exit',()=>{clearTimeout(limite);fs.rmSync(dir,{recursive:true,force:true})});
(async()=>{
 const porta=await new Promise((resolve,reject)=>{
  ff.once('error',reject);
  ff.stderr.on('data',s=>{const m=s.toString().match(/BiDi listening on ws:\/\/[^:]+:(\d+)/);if(m)resolve(m[1])});
 });
 socket=new WebSocket('ws://127.0.0.1:'+porta+'/session');
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});
 socket.onmessage=({data})=>{
  const m=JSON.parse(data),q=chamadas.get(m.id);
  if(q){chamadas.delete(m.id);if(m.error)q.reject(Error(m.message));else q.resolve(m.result)}
  else if(m.method==='network.beforeRequestSent'&&/^https?:/i.test(m.params.request.url))rede.push(m.params.request.url);
 };
 const sessao=await chamar('session.new',{capabilities:{alwaysMatch:{}}});
 console.log('Firefox',sessao.capabilities.browserVersion);
 const {context}=await chamar('browsingContext.create',{type:'tab'});
 await chamar('session.subscribe',{events:['network.beforeRequestSent'],contexts:[context]});
 await chamar('browsingContext.navigate',{context,url:pathToFileURL(path.resolve(__dirname,'../dist/Ancestrama.html')).href,wait:'complete'});
 const r=await chamar('script.evaluate',{target:{context},awaitPromise:true,expression:`(async()=>{
 const resultados=[];
 for(const privado of [false,true]){
  const ed=Nucleo.preparar(RECURSOS.exemplo,privado).dados;
  const {pdf,html,paginas}=await Livro.gerar(ed);
  if(paginas!==8||html.includes("Iara do Vale")!==privado)throw Error('Público ou paginação');
  resultados.push(await Auditoria.verificar(ed,html,pdf,['livro-1907'],privado?[]:['Iara do Vale']));
 }
 return resultados.join(' / ')
 })()`});
 if(r.type!=='success')throw Error(r.exceptionDetails?.text||'Falha BiDi');
 console.log(r.result.value);assert.deepEqual(rede,[]);console.log('Zero HTTP(S) na aba de ensaio');
 await chamar('session.end',{});
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{socket?.close();ff.kill()});
