// O rascunho é escolhido pelo usuário em cada sessão. Só a confirmação
// da prévia autoriza o editor a importar as propostas e seus públicos.
'use strict';
globalThis.RevisaoRascunho=(()=>{
 const {el,botao,campo,download,dialog}=Oficina;
 function resumir(pai,dados,plano){
  const {matriz,fotos,propostas}=dados;
  el(pai,'h3','Confira o rascunho');
  const resumo=el(pai,'dl','','resumoRascunho');
  for(const [nome,total] of [['Fichas novas ou alteradas',plano.mudancas.length],['Parágrafos',plano.capitulos.length],
   ['Fotos substituídas',fotos.length],['Propostas',propostas.length]]){
   el(resumo,'dt',nome);el(resumo,'dd',String(total));
  }
  const pessoas=new Map(matriz.pessoas.map(p=>[p.id,p]));
  const familia=new Map(plano.edicoes.familiar.pessoas.map(p=>[p.id,p]));
  function linha(titulo,publico){
   const item=el(pai,'div','','mudancaEditorial');
   el(item,'strong',titulo);el(item,'small',publico);return item;
  }
  const publico=q=>q.ambas?'Nas duas edições':'Somente na edição privada';
  const rotulos={pai:'Pai',mae:'Mãe',ligacao_pai:'Vínculo com o pai',ligacao_mae:'Vínculo com a mãe',
   nivel:'Certeza',porque:'Justificativa',docs:'Documentos',nasc:'Nascimento',morte:'Falecimento',
   nome_paralelo:'Nome paralelo',outros_nomes:'Outros nomes',evidencia_historica:'Evidência histórica',
   conjuges:'Cônjuges',duvidas:'Dúvidas',variantes_busca:'Variantes de busca',aprox:'Aproximado'};
  const rotulo=k=>Object.hasOwn(rotulos,k)?rotulos[k]:k.charAt(0).toUpperCase()+k.slice(1).replaceAll('_',' ');
  function mostrar(pai,k,v,lista){
   const linha=el(pai,'div','','campoRascunho');
   el(linha,'b',rotulo(k));
   if(v&&typeof v==='object'){
    const entradas=Object.entries(v);
    if(!entradas.length)el(linha,'span','Sem conteúdo');
    for(const [nome,valor] of entradas)mostrar(linha,Array.isArray(v)?String(+nome+1):nome,valor,lista);
   }else{
    const alvo=(k==='pai'||k==='mae')&&lista.get(v);
    el(linha,'span',alvo?alvo.nome+' · '+v:v==null?'Sem valor':v===true?'Sim':v===false?'Não':String(v));
   }
  }
  for(const {id,campos} of plano.mudancas){
   const pessoa=pessoas.get(id),recorte=familia.get(id);
   const comum=recorte&&campos.every(k=>JSON.stringify(pessoa[k])===JSON.stringify(recorte[k]));
   const item=linha(pessoa.nome+' · '+id,comum?'Nas duas edições':'Ficha na matriz privada');
   for(const k of campos)mostrar(item,k,pessoa[k],pessoas);
   if(!recorte)el(item,'small','Ficha ausente da edição familiar');
   else if(!comum){
    el(item,'strong','Na edição familiar');
    for(const k of campos)mostrar(item,k,recorte[k],familia);
   }
  }
  for(const {i,j,texto} of plano.capitulos){
   const item=linha('Cap. '+(i+1)+' · Parágrafo '+(j+1),'Nas duas edições');
   el(item,'p',texto);
  }
  const operacao={adicionar:'Adicionar foto',remover:'Retirar foto',legenda:'Legenda e crédito',substituir:'Substituir foto'};
  for(const q of [...fotos.map(x=>({...x,tipo:'substituir'})),...propostas]){
   const c=matriz.livro[q.i],original=c?.[q.campo||'imagem'];
   const cab=q.tipo==='capitulo'?'Novo capítulo · '+q.titulo:
    operacao[q.tipo]+' · '+(q.i+1)+' · '+c.titulo+(q.campo==='comparar'?' · Segunda foto':'');
   const item=linha(cab,publico(q));
   const im=q.foto||(q.campo?original:null);
   if(im){
    const foto=el(item,'img','','fotoRascunho');foto.loading='lazy';foto.src=im.src;
    foto.alt=q.tipo==='remover'?'Foto a retirar':q.legenda||'Imagem da proposta';
    const legenda=q.legenda??original?.legenda??c?.legenda,credito=q.credito??original?.credito;
    el(item,'p',(legenda||'Sem legenda')+' · '+(credito||'Sem crédito'));
   }
   if(q.tipo==='capitulo'){
    if(q.periodo)el(item,'small',q.periodo);
    for(const p of q.texto)el(item,'p',p);
    el(item,'p','Fontes · '+q.referencia);
   }
  }
 }
 function montar(det,editor,a,{ocupado,obter,aplicar}){
  const sec=el(det,'details','','rascunhoEditorial');sec.open=true;
  det.insertBefore(sec,editor);
  el(sec,'summary','Rascunho editorial');
  const acoes=el(sec,'div');
  el(acoes,'small','O JSON contém a matriz privada, textos e fotos sem criptografia. Guarde-o em uma pasta privada. A oficina não salva automaticamente.');
  const selecao=el(acoes,'div'),revisao=el(sec,'div'),status=el(sec,'p');
  status.setAttribute('role','status');
  let versao=0,salvo=false,solicitado=false,analisando=false;
  const vigente=n=>n===versao&&det.isConnected&&(!det.closest('dialog')||dialog.open);
  const grade=det.closest('.gradeLivro')||det;
  function aviso(msg){
   status.textContent=msg;
   const outro=grade.querySelector('.avisoSalvar');
   if(outro)outro.textContent=msg;
  }
  function mudou(){
   versao++;salvo=false;solicitado=false;aviso('');
  }
  function sair(){
   revisao.replaceChildren();editor.hidden=false;acoes.hidden=false;analisando=false;
   arquivo.value='';aviso('');
  }
  function cancelar(){
   mudou();sair();sec.open=true;
  }
  function prevenir(e){
   if(!salvo&&ocupado()){e.preventDefault();e.returnValue=''}
  }
  function fechar(e){
   const msg=solicitado?'O download foi solicitado. Você já conferiu se o JSON foi salvo e deseja fechar?':
    'Há alterações sem salvar. Fechar e perder o trabalho desta sessão?';
   if(!salvo&&ocupado()&&!confirm(msg)){
    e.preventDefault();e.stopImmediatePropagation();det.open=sec.open=true;
    (det.hidden?grade.querySelector('.salvarProva button'):salvarAqui)?.focus();
   }
  }
  const fecharJanela=det.closest('dialog'),fecharBtn=document.getElementById('fechar');
  if(fecharJanela){
   window.addEventListener('beforeunload',prevenir);
   fecharJanela.addEventListener('cancel',fechar);
   fecharBtn.addEventListener('click',fechar,true);
   fecharJanela.addEventListener('close',()=>{
    versao++;window.removeEventListener('beforeunload',prevenir);
    fecharJanela.removeEventListener('cancel',fechar);fecharBtn.removeEventListener('click',fechar,true);
   },{once:true});
  }
  const erro=()=>det.closest('#conteudo')?.querySelector('.erro')?.remove();
  async function executar(fn){
   erro();const n=++versao;grade.inert=true;
   try{await fn(()=>vigente(n))}
   catch(e){if(vigente(n)){aviso('');throw e}}
   finally{grade.inert=false}
  }
  function salvar(){
   if(analisando)throw Error('Conclua a conferência do rascunho.');
   return executar(async ativo=>{
    aviso('Conferindo o rascunho…');
    const dados=await obter();
    if(!ativo())return;
    const blob=await Rascunho.salvar(a,dados);
    if(!ativo())return;
    download(blob,'application/json','Rascunho-editorial-privado.json');
    // Um navegador pode cancelar ou limitar downloads em sequência.
    // O clique em um link de download não comprova a gravação do arquivo.
    solicitado=true;aviso('Download solicitado. Confira o JSON na pasta privada antes de fechar.');
    const local=grade.querySelector('.avisoSalvar')||status;
    if(!salvo&&ocupado())botao(local,'Conferi o arquivo salvo',()=>{
     salvo=true;solicitado=false;aviso('Gravação confirmada. Salve outro rascunho se fizer mais alterações.');
    });
   });
  }
  const salvarAqui=botao(acoes,'Salvar rascunho privado',salvar);
  acoes.insertBefore(salvarAqui,selecao);
  el(selecao,'small','Para continuar, use o mesmo pacote e comprovante. Abra apenas rascunhos de procedência conhecida.');
  const arquivo=campo(selecao,'Rascunho privado (JSON)','','file');arquivo.accept='.json';
  arquivo.onchange=()=>{erro();aviso('')};
  botao(selecao,'Retomar rascunho',()=>executar(async ativo=>{
   if(ocupado())throw Error('Há alterações nesta sessão. Salve o rascunho e cancele a atualização antes de retomar outra versão.');
   const file=arquivo.files[0];if(!file)throw Error('Selecione o JSON privado do rascunho.');
   aviso('Conferindo o arquivo e o pacote de origem…');
   const dados=await Rascunho.abrir(a,file);
   if(!ativo()||arquivo.files[0]!==file)return;
   const plano=Atualizar.planejar(a,dados.matriz);
   const previa=document.createDocumentFragment();
   resumir(previa,dados,plano);
   const confirmar=el(previa,'label','','aceiteRascunho'),ok=el(confirmar,'input');ok.type='checkbox';
   confirmar.append('Conferi o conteúdo e os públicos deste rascunho privado.');
   const usar=botao(previa,'Usar estas alterações',()=>{
    if(!ativo()||!ok.checked||ocupado()||!analisando)throw Error('Confira as mudanças antes de retomar.');
    aplicar(dados,plano);sair();salvo=true;
    aviso('Rascunho retomado. Continue editando ou recomponha os dois livros.');
    salvarAqui.focus();
   },'principal');
   usar.disabled=true;ok.onchange=()=>{usar.disabled=!ok.checked};
   botao(previa,'Cancelar retomada',()=>{cancelar();arquivo.focus()});
   editor.hidden=true;acoes.hidden=true;analisando=true;
   revisao.replaceChildren(previa);aviso('Confira cada mudança antes de usar o rascunho.');
   const inicio=revisao.firstElementChild;inicio.tabIndex=-1;
   requestAnimationFrame(()=>{if(ativo()&&analisando){inicio.focus({preventScroll:true});inicio.scrollIntoView({block:'start'})}});
  }));
  return {salvar,cancelar,mudou};
 }
 return {montar};
})();
