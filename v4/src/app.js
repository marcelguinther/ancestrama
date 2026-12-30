'use strict';
globalThis.Oficina=(()=>{
 const $=id=>document.getElementById(id),state={projeto:null,dados:null,edicao:null,alteracoes:new Map(),pendente:false};
 const content=$('conteudo'),dialog=$('janela'),enc=new TextEncoder();
 let seq=0,timer=null,busy=false,origem=null;
 function avisar(msg){
  timer?.();$('noticia').textContent=msg;$('noticia').hidden=false;
  timer=Extrair.prazoVisivel(()=>$('noticia').hidden=true,7500);
 }
 function erro(e){
  const msg=e.message||String(e);
  if(!dialog.open){avisar(msg);return}
  let box=content.querySelector('.erro');
  if(!box){box=el(content,'div','','erro');box.setAttribute('role','alert')}
  box.textContent=msg;box.scrollIntoView({block:'nearest'});
 }
 function acao(fn){return async ev=>{try{await fn(ev)}catch(e){erro(e)}}}
 function el(parent,tag,text='',cls=''){
  const control=document.createElement(tag);control.textContent=text;
  if(cls)control.className=cls;parent.append(control);return control;
 }
 function botao(parent,label,fn,cls='contorno'){
  const b=el(parent,'button',label,cls);b.type='button';b.onclick=acao(fn);return b;
 }
 function campo(parent,label,value='',type='text',items=[]){
  const holder=el(parent,'label',label);
  const input=el(holder,['textarea','select'].includes(type)?type:'input');
  if(input.tagName==='INPUT')input.type=type;
  if(type==='select')for(const [id,name] of items)input.add(new Option(name,id));
  input.setAttribute('aria-label',label);input.value=value??'';return input;
 }
 function abrir(title){
  content.replaceChildren();$('tituloJanela').textContent=title;
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;return content;
 }
 $('fechar').onclick=()=>dialog.close();
 // No Safari, clicar num botão nem sempre lhe dá o foco antes de showModal.
 document.addEventListener('click',e=>{
  if(!dialog.open)origem=e.target.closest('button');
 },true);
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  content.replaceChildren();
  if(!busy&&origem?.isConnected&&!origem.disabled)origem.focus({preventScroll:true});
  origem=null;
 });
 function bloquear(on){
  busy=on;
  for(const id of ['mesa','boas'])$(id).inert=on;
  for(const id of ['inicio','salvar','ajuda'])$(id).disabled=on;
 }
 async function tarefa(msg,fn){
  if(busy)return;
  dialog.close();bloquear(true);avisar(msg);
  try{await fn()}finally{bloquear(false)}
 }
 // O navegador pode recusar a gravação depois do clique. Conserve o Blob
 // exato até a conferência, a próxima alteração ou o encerramento da sessão.
 let copia=null;
 function esquecerCopia(){
  copia=null;$('verificarCopia').hidden=true;$('copiaLocal').value='';
 }
 function atualizarStatus(){
  if(copia){
   $('verificarCopia').hidden=false;
   $('mudancas').textContent='Confira se o ZIP privado chegou aos seus arquivos antes de sair.';
   return;
  }
  $('mudancas').textContent=state.pendente?'Há mudanças nesta sessão. Salve uma cópia privada antes de sair.':'';
 }
 function marcar(){esquecerCopia();state.pendente=true;atualizarStatus()}
 function projetoAtivo(){
  return {...state.projeto,dados:state.dados,arquivos:new Map([...state.projeto.arquivos,...state.alteracoes])};
 }
 function registrar(changes){
  for(const [nome,bytes] of changes)state.alteracoes.set(nome,bytes);
  marcar();
 }
 function descartar(){return !state.pendente||confirm(copia?'O ZIP ainda não foi conferido. Sair mesmo assim?':'Sair sem salvar as mudanças desta sessão?')}
 function invalidar(){
  seq++;$('avulso').disabled=true;$('resultado').hidden=true;$('gerar').disabled=true;$('revisao').checked=false;
  for(const id of ['html','pdf','par']){
   const link=$(id);if(link.href)URL.revokeObjectURL(link.href);link.removeAttribute('href');
  }
 }
 function mostrar(dados){
  state.dados=dados;invalidar();state.edicao=null;
  const privado=document.querySelector('[name=publico]:checked').value==='privado';
  $('nomeLivro').textContent=dados.capa?.titulo||dados.titulo||'Nossa família';
  $('resumo').textContent=[['pessoas','pessoa'],['livro','capítulo'],['documentos','documento']].map(([k,t])=>{const n=dados[k]?.length||0;return n+' '+t+(n===1?'':'s')}).join(' · ');
  $('gerar').textContent=privado?'Gerar edição privada':'Gerar edição familiar';
  $('revisaoTexto').textContent=privado?'Entendo que este livro inclui os dados privados.':'Revisei textos, imagens, fontes e nomes desta edição.';
  $('escopo').textContent=privado?'Inclui pessoas vivas, anotações privadas e informantes. Guarde em local seguro.':'Protege as fichas reservadas. Confira também textos livres e imagens antes de compartilhar.';
  $('revisao').disabled=true;$('mensagens').textContent='';$('pendencias').textContent='';
  $('previa').hidden=true;$('previa').removeAttribute('srcdoc');$('vazio').hidden=false;$('ampliar').disabled=true;
  $('anterior').hidden=!state.projeto.indice.antecessor;atualizarStatus();
  try{
   if(!dados.pessoas?.length)throw Error('Em Editar dados, cadastre a primeira pessoa para criar a base.');
   const recorte=Projecao.preparar(projetoAtivo(),privado);
   delete recorte.dados.cronologia;
   if(!state.projeto.perfil && $('tempo').checked)recorte.dados.cronologia=true;
   Livro.midia(recorte.dados,projetoAtivo());
   if(!privado&&/data:image\//.test(JSON.stringify(recorte.dados)))recorte.avisos.push('Confira cores e orientação das imagens após a remoção dos metadados de circulação.');
   const html=Livro.leitor(recorte.dados);
   const falhas=Verificar.par(recorte.dados,html,null);
   if(falhas.length)throw Error(falhas.join('\n'));
   $('mensagens').textContent=recorte.avisos.join('\n');
   $('previa').srcdoc=html;$('previa').hidden=false;$('vazio').hidden=true;$('ampliar').disabled=false;
   state.edicao=recorte.dados;$('revisao').disabled=false;
  }catch(e){$('pendencias').textContent=e.message}
 }
 function iniciar(projeto,nome,pendente=false){
  dialog.close();esquecerCopia();state.projeto=projeto;state.alteracoes.clear();state.pendente=pendente;
  $('boas').hidden=true;$('mesa').hidden=$('inicio').hidden=$('salvar').hidden=false;
  $('tempo').checked=false;$('opcaoTempo').hidden=!!projeto.perfil;
  $('editar').disabled=!!projeto.perfil;$('avulso').hidden=!!projeto.perfil;
  $('roteiroVale').hidden=nome!=='DEMONSTRAÇÃO FICTÍCIA';$('roteiroVale').open=false;
  $('origem').textContent=nome+(projeto.perfil?' · PERFIL REVISADO':'')+' · ÁREA PRIVADA';
  document.querySelector('[value=familia]').checked=true;
  mostrar(projeto.dados);window.scrollTo(0,0);$('noticia').hidden=true;
 }
 $('inicio').onclick=()=>{
  if(!descartar())return;
  invalidar();esquecerCopia();state.pendente=false;state.projeto=state.dados=state.edicao=null;state.alteracoes.clear();
  $('boas').hidden=false;$('mesa').hidden=$('inicio').hidden=$('salvar').hidden=true;
  $('previa').removeAttribute('srcdoc');content.replaceChildren();
  for(const id of ['nomeLivro','resumo','mensagens','pendencias','origem'])$(id).textContent='';
  $('noticia').hidden=true;window.scrollTo(0,0);
 };
 $('demo').onclick=acao(()=>tarefa('Abrindo a demonstração…',async()=>iniciar(await Projeto.novo(RECURSOS.exemplo),'DEMONSTRAÇÃO FICTÍCIA')));
 $('novo').onclick=()=>{
  const box=abrir('Começar uma pesquisa');
  const title=campo(box,'Título do livro','Nossa família');
  const name=campo(box,'Nome da pessoa inicial');
  el(box,'small','A ficha começa protegida. Você poderá acrescentar pais, fontes e capítulos e revisar a privacidade a qualquer momento.');
  botao(box,'Criar projeto',async()=>{
   if(!name.value.trim()||!title.value.trim())throw Error('Preencha o título e o nome.');
   const base={titulo:title.value.trim(),raiz:'p1',pessoas:[{id:'p1',nome:name.value.trim(),privado:true}],documentos:[],lugares:[],livro:[]};
   iniciar(await Projeto.novo(base),'NOVO PROJETO',true);
  },'principal');name.focus();
 };
 function importarGed(){
  const box=abrir('Importar uma árvore GEDCOM');
  el(box,'p','Crie um projeto privado separado. O original fica no ZIP e não será alterado. Os vínculos começam como pistas.');
  const arquivo=campo(box,'Arquivo GEDCOM 5.5.1 ou 7 em UTF-8','','file');
  arquivo.accept='.ged,.gedcom';
  const painel=el(box,'div');
  arquivo.onchange=acao(async()=>{
   const file=arquivo.files[0];
   painel.replaceChildren();
   box.querySelector('.erro')?.remove();
   if(!file)return;
   if(file.size>Gedcom.limites.bytes)throw Error('O GEDCOM excede o limite de 16 MiB.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!arquivo.isConnected||!dialog.open||arquivo.files[0]!==file)return;
   const a=Gedcom.analisar(bytes);
   const {familias,referenciasResolvidas,camposSemConversao,parentescos,diagnosticos}=a.relatorio;
   const exibir=(titulo,itens,formatar,aberto=false)=>{
    if(!itens.length)return;
    const detalhes=el(painel,'details');
    el(detalhes,'summary',titulo+' ('+itens.length+')');
    detalhes.open=aberto;
    const lista=el(detalhes,'ul');
    for(const item of itens.slice(0,40))el(lista,'li',formatar(item));
    if(itens.length>40)el(detalhes,'small','A lista mostra os primeiros 40 itens. O diagnóstico privado contém a lista completa.');
   };
   el(painel,'h3','GEDCOM '+a.versao);
   const contagem=new Intl.NumberFormat('pt-BR');
   const plural=(n,singular,muitos)=>contagem.format(n)+' '+(n===1?singular:muitos);
   el(painel,'p',[
    plural(a.pessoas.length,'pessoa','pessoas'),plural(familias.length,'família','famílias'),
    plural(referenciasResolvidas.length,'referência resolvida','referências resolvidas'),
    plural(camposSemConversao,'campo sem conversão','campos sem conversão'),
   ].join(' · '));
   const nomes=new Map(a.pessoas.map(({id,nome})=>[id,nome]));
   const pessoa=id=>nomes.get(id)+' ('+id+')';
   if(a.relatorio.homonimos.length){
    el(painel,'p','Há nomes coincidentes. Compare datas, lugares e filiação. As fichas permanecerão separadas.');
    exibir('Possíveis homônimos',a.relatorio.homonimos,ids=>{
     const exemplos=ids.slice(0,6).map(pessoa).join(' · ');
     return ids.length>6?exemplos+' · mais '+(ids.length-6)+' no diagnóstico privado':exemplos;
    },true);
   }
   const papeis={pai:'Pai',mae:'Mãe'};
   exibir('Prévia dos parentescos',parentescos,p=>{
    const origem=p.familia+' · linha '+p.linha;
    if(p.tipo==='par')return 'Par registrado · pista · '+p.pessoas.map(pessoa).join(' e ')+' · '+origem;
    const destino=p.tipo==='filiacao'?'na árvore':'em fatos a revisar';
    const elos=p.ascendentes.map(e=>(papeis[e.papel]||e.papel)+' '+pessoa(e.id));
    return ['Filiação '+destino+' · pista',pessoa(p.pessoa),...elos,...p.qualificadores,origem].join(' · ');
   },parentescos.length<=6);
   if(!parentescos.length)el(painel,'p','Nenhum parentesco identificado na prévia.');
   exibir('Famílias no arquivo',familias,f=>f.xref+' · linha '+f.linha);
   exibir('Referências resolvidas no GEDCOM',referenciasResolvidas,r=>
    'Linha '+r.linha+' · '+r.tag+' → '+r.xref+' · '+r.destino+' na linha '+r.linhaDestino);
   const mensagem=d=>'Linha '+d.linha+' · '+d.tag+' — '+d.mensagem;
   exibir('Campos sem conversão',diagnosticos.filter(d=>d.tipo==='perda'),mensagem);
   exibir('Avisos de revisão',diagnosticos.filter(d=>d.tipo!=='perda'),mensagem);
   botao(painel,'Baixar diagnóstico privado',()=>download(JSON.stringify({...a.relatorio,listaPessoas:a.pessoas},null,2)+'\n',
    'application/json','Revisao-GEDCOM.json'));
   const raiz=campo(painel,'Pessoa inicial','','select',[['','Escolha uma pessoa'],...a.pessoas.map(p=>[p.id,p.nome+' · '+p.id])]);
   const confirmar=campo(painel,'Revisei a importação e quero criar uma nova pesquisa privada.','','checkbox');
   const criar=botao(painel,'Criar projeto a partir da árvore',async()=>{
    if(!raiz.value||!confirmar.checked)throw Error('Escolha a pessoa inicial e confirme a revisão.');
    criar.disabled=true;
    try{
     const projeto=await Gedcom.criar(a,raiz.value);
     if(raiz.isConnected&&dialog.open&&arquivo.files[0]===file)iniciar(projeto,'IMPORTAÇÃO GEDCOM',true);
    }finally{criar.disabled=false}
   },'principal');
  });
 }
 $('importarGed').onclick=importarGed;
 $('abrir').onclick=()=>{
  const box=abrir('Abrir projeto');
  el(box,'p','Escolha o ZIP privado da oficina, uma base JSON com suas imagens ou uma pasta com genealogia.json. Os originais permanecem intactos.');
  botao(box,'Escolher arquivos ou ZIP',()=>$('arquivos').click(),'principal');
  botao(box,'Importar GEDCOM',importarGed);
  botao(box,'Edições aprovadas',()=>Arquivo.abrir());
  if('webkitdirectory' in $('pasta'))botao(box,'Escolher pasta do projeto',()=>$('pasta').click());
  el(box,'small','Selecione apenas o projeto desejado. Tudo na pasta será incluído na cópia privada. Para perfis editoriais compatíveis, tenha a soma SHA-256 da revisão aprovada em mãos.');
 };
 for(const id of ['arquivos','pasta'])$(id).onchange=acao(async ev=>{
  const files=[...ev.target.files];ev.target.value='';
  if(!files.length)return;
  try{iniciar(await Projeto.abrir(files),'PROJETO LOCAL')}
  catch(e){
   if(e.code!=='PERFIL_REVISAO')throw e;
   const box=abrir('Confirmar o perfil editorial');
   el(box,'p','Use a soma obtida na revisão externa do perfil. As duas edições, inclusive os textos livres, devem ter sido aprovadas. Nunca use uma chave que veio dentro do pacote.');
   const chave=campo(box,'SHA-256 do perfil aprovado');
   const arquivo=campo(box,'Ou escolha sua cópia externa do perfil aprovado','','file');arquivo.accept='.json';
   botao(box,'Conferir perfil',async()=>{
    let soma=chave.value.trim().toLowerCase();
    if(arquivo.files[0]){
     if(soma)throw Error('Use somente a soma ou somente a cópia externa.');
     if(arquivo.files[0].size>Projeto.limites.arquivo)throw Error('O perfil excede o limite de 64 MiB.');
     const hash=await crypto.subtle.digest('SHA-256',await arquivo.files[0].arrayBuffer());
     soma=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
    }
    iniciar(await Projeto.abrir(files,soma),'PROJETO LOCAL');
   },'principal');
  }
 });
 $('anterior').onclick=acao(async()=>{
  if(!descartar())return;
  iniciar(await Projeto.anterior(state.projeto),'REVISÃO ANTERIOR');
 });
 function download(content,tipo,nome){
  const url=URL.createObjectURL(content instanceof Blob&&content.type===tipo?content:new Blob([content],{type:tipo}));
  const link=document.createElement('a');link.href=url;link.download=nome;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 function baixarCopia(){
  if(copia)download(copia.blob,'application/zip',copia.nome);
 }
 $('repetirZip').onclick=acao(baixarCopia);
 $('conferirZip').onclick=()=>$('copiaLocal').click();
 $('copiaLocal').onchange=acao(async ev=>{
  const atual=copia,arquivo=ev.target.files[0];
  ev.target.value='';
  if(!atual||!arquivo||busy)return;
  bloquear(true);
  const status=$('mudancas');
  try{
   status.textContent='Comparando o arquivo com o ZIP desta sessão…';
   let igual=arquivo.size===atual.blob.size;
   const bloco=1024*1024;
   for(let i=0;igual&&i<arquivo.size;i+=bloco){
    const [a,b]=await Promise.all([arquivo,atual.blob].map(async f=>new Uint8Array(await f.slice(i,i+bloco).arrayBuffer())));
    igual=a.length===b.length&&a.every((byte,j)=>byte===b[j]);
   }
   if(copia!==atual)return;
   if(!igual){status.textContent='O arquivo não coincide com o ZIP desta sessão. Confira a seleção ou tente baixar de novo.';return}
   esquecerCopia();state.pendente=false;
   status.textContent='Cópia conferida. O ZIP selecionado é idêntico ao desta sessão.';
  }catch{
   if(copia===atual)status.textContent='Não foi possível ler o ZIP. Selecione o arquivo novamente.';
  }finally{bloquear(false);status.focus()}
 });
 $('salvar').onclick=()=>{
  const box=abrir('Salvar projeto privado');
  el(box,'p','O ZIP preserva dados, originais e histórico, inclusive informações que o livro familiar oculta. Guarde-o em local privado. O arquivo não é criptografado.');
  el(box,'small','Para continuar, abra a nova cópia pelo botão Abrir projeto. A oficina verifica o pacote em memória, mas o navegador decide o local do download.');
  botao(box,'Baixar projeto privado',()=>tarefa('Conferindo o projeto…',async()=>{
   let semIndices=false;
   const zip=await Projeto.salvar(state.projeto,state.dados,state.alteracoes,p=>{
    try{return Memoria.atualizar(p,p.dados)}
    catch(e){
     if(!confirm(e.message+'\n\nSalvar uma cópia com os índices anteriores? Seus arquivos manuais serão preservados. A retomada automática ficará pendente.'))throw Error('Download cancelado. As mudanças continuam na sessão.');
     semIndices=true;return new Map();
    }
   });
   const file=new File([zip],'Projeto.zip',{type:'application/zip'});
   const salvo=await Projeto.abrir([file],state.projeto.perfil?.sha256);
   copia={blob:file,nome:'Projeto-privado-'+salvo.indice.revisao.slice(0,8)+'.zip'};
   state.projeto=salvo;state.dados=salvo.dados;state.alteracoes.clear();
   $('anterior').hidden=false;atualizarStatus();baixarCopia();avisar(semIndices?'Download solicitado sem atualizar os índices. Confira o ZIP e preserve as notas manuais.':'Download solicitado. Confira o ZIP nos seus arquivos antes de fechar.');
  }),'principal');
 };
 $('tempo').onchange=()=>mostrar(state.dados);
 for(const radio of document.querySelectorAll('[name=publico]'))radio.onchange=()=>mostrar(state.dados);
 $('revisao').onchange=()=>{
  $('avulso').disabled=$('gerar').disabled=!state.edicao||!$('revisao').checked;
  if(!$('revisao').checked && !$('resultado').hidden)mostrar(state.dados);
 };
 $('avulso').onclick=acao(()=>{
  if(state.projeto.perfil)throw Error('Use o par completo para o perfil revisado.');
  if(!state.edicao||!$('revisao').checked)throw Error('Confirme a revisão desta edição primeiro.');
  const html=Livro.leitor(state.edicao);
  const erros=Verificar.par(state.edicao,html,null);
  if(erros.length)throw Error(erros.join(' '));
  download(html,'text/html;charset=utf-8','Arvore-'+state.edicao.edicao.toLowerCase()+'.html');
 });
 $('gerar').onclick=acao(async()=>{
  try{await tarefa('Compondo o PDF no navegador…',gerar)}
  catch(e){$('gerar').focus({preventScroll:true});throw e}
  if(!$('resultado').hidden)$('feito').focus({preventScroll:true});
 });
 async function gerar(){
  const anterior=seq,ed=state.edicao;
  if(!ed||!$('revisao').checked)throw Error('Confira o público e a prévia.');
  const {html,pdf,paginas,avisos}=await Livro.gerar(ed);
  if(anterior!==seq)return;
  const nome=ed.edicao==='Privada'?'Familia-privado':'Familia';
  function oferecer(id,blob,ext){
   const link=$(id);if(link.href)URL.revokeObjectURL(link.href);
   link.href=URL.createObjectURL(blob);link.download=nome+'.'+ext;
  }
  const files={[nome+'.html']:enc.encode(html),[nome+'.pdf']:pdf};
  oferecer('html',new Blob([html],{type:'text/html;charset=utf-8'}),'html');
  oferecer('pdf',new Blob([pdf],{type:'application/pdf'}),'pdf');
  oferecer('par',new Blob([fflate.zipSync(files,{level:1})],{type:'application/zip'}),'zip');
  $('feito').textContent='Edição '+ed.edicao.toLowerCase()+' · '+paginas+' páginas';
  $('relatorio').textContent=['Dados, texto dos capítulos e PDF incorporado conferidos. Revise a diagramação do PDF antes de usar.',...avisos].join('\n');
  $('resultado').hidden=false;$('previa').srcdoc=html;$('noticia').hidden=true;
  $('resultado').scrollIntoView({block:'nearest'});
 }
 function ampliar(sim){
  $('visor').classList.toggle('grande',sim);$('voltar').hidden=!sim;
  document.querySelector('header').inert=sim;document.querySelector('aside').inert=sim;
  (sim?$('voltar'):$('ampliar')).focus();
 }
 $('ampliar').onclick=()=>ampliar(true);$('voltar').onclick=()=>ampliar(false);
 $('ajuda').onclick=()=>{
  const box=abrir('Como usar a oficina');
  for(const [title,body] of [
   ['A skill e a oficina','A Ancestrama é uma skill de genealogia para Claude e GPT. Investigue as fontes na conversa com seu assistente. Nesta oficina, você pode organizar a pesquisa e gerar o livro sem conexão com a IA.'],
   ['1. Explore o exemplo','Abra a família do Vale e busque Joannes na prévia. Na ficha de João, selecione a fonte do casamento de 1907.'],
   ['2. Monte sua árvore','Crie um projeto, importe um GEDCOM como pistas ou abra uma cópia. Em Editar dados, registre pessoas, documentos e capítulos. Uma referência indica onde conferir a informação. Ela não garante o parentesco.'],
   ['3. Guarde seu trabalho','As mudanças ficam nesta sessão até você baixar o projeto privado. Use Conferir ZIP baixado para verificar a cópia privada. Se o navegador bloquear o download, escolha Tentar baixar de novo.'],
   ['4. Revise a edição','Confira o público e revise todas as páginas. O livro HTML funciona offline e leva o PDF. A edição privada e o ZIP do projeto devem ficar com você.'],
   ['5. Confira o que baixou','Em Conferir arquivos, selecione o HTML e o PDF no mesmo navegador e público. Para uma edição anterior, escolha a conferência parcial. A aba Versões mostra quem pode ser afetado por uma mudança.'],
   ['6. Peça uma revisão, se quiser','Em Assistente, confira os dados que serão fornecidos e os campos em que aceita alterações. Para revisar em outra sessão, salve o projeto antes de preparar o contexto e guarde o comprovante local separado do arquivo que enviar.'],
   ['Privacidade e compatibilidade','Comece pela demonstração e guarde uma cópia dos originais. Use um computador para editar. A abertura de arquivos locais em celulares depende do sistema e do navegador. A oficina não consulta acervos nem envia dados a uma IA. Links de fontes externas abrem pela sua ação.']
  ]){el(box,'h3',title);el(box,'p',body)}
  const details=el(box,'details');el(details,'summary','Autoria e licenças');el(details,'pre',RECURSOS.licencas);
 };
 window.addEventListener('beforeunload',e=>{if(state.pendente){e.preventDefault();e.returnValue=''}});
 return {$,el,acao,erro,campo,botao,abrir,dialog,state,mostrar,marcar,projetoAtivo,registrar,avisar,download};
})();
