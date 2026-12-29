'use strict';
globalThis.RevisaoInclusoes=(()=>{
 const {el,campo,botao,acao}=Oficina;
 const destinos=[['privada','Somente na edição privada'],['ambas','Nas duas edições']];
 const publico=x=>x&&!x.privada&&!x.privado&&!x.reservado&&x.revisado_circulacao!==false;
 const linha=s=>s.replace(/\r\n?|\n/gu,' ');
 const paragrafos=s=>s.trim().split(/\r?\n[ \t]*\r?\n[\r\n \t]*/u).map(linha);

 function arquivo(area,rotulo,mudou,conferir){
  const entrada=campo(area,rotulo,'','file');entrada.accept='image/jpeg,image/png';
  const previa=el(area,'img','','previaInclusao');previa.alt='Prévia da nova foto';
  const status=el(area,'small');status.setAttribute('role','status');
  let seq=0,preparada=null;
  function cancelar(){
   seq++;preparada=null;previa.hidden=true;previa.removeAttribute('src');status.textContent='';
  }
  function limpar(){entrada.value='';cancelar()}
  entrada.onchange=acao(async()=>{
   mudou();cancelar();conferir();
   const file=entrada.files[0],vez=seq;
   if(!file)return;
   const dialogo=area.closest('dialog');
   const vigente=()=>vez===seq&&area.isConnected&&(!dialogo||dialogo.open);
   status.textContent='Preparando a foto…';
   try{
    const foto=await Fotos.preparar(file);
    if(!vigente())return;
    previa.src=foto.src;previa.hidden=false;
    await previa.decode();
    if(!vigente())return;
    preparada=foto;status.textContent=foto.largura+' × '+foto.altura+' px';conferir();
   }catch(e){
    if(vigente()){limpar();conferir();throw e}
   }
  });
  limpar();
  function restaurar(f){
   limpar();if(!f)return;
   preparada=f;previa.src=f.src;previa.hidden=false;
   status.textContent=f.largura+' × '+f.altura+' px · foto da proposta';
  }
  return {limpar,restaurar,selecionada:()=>!!(entrada.files.length||preparada),preparada:()=>preparada};
 }

 function montar(det,a,invalidar){
  const {livro}=a.matriz,privado=a.edicoes.privada.d.livro,familiar=a.edicoes.familiar.d.livro;
  const alvos=Fotos.alvos(a),propostas=[];
  const capitulos=[...livro.entries()].filter(([i,c])=>privado[i]?.titulo===c.titulo);

  let editandoFoto=null,editandoCap=null;
  function secao(nome){
   const d=el(det,'details','','editorialInclusoes');el(d,'summary',nome);return d;
  }
  function formulario(secao,rotulo){
   let pendente=false;
   const destino=campo(secao,rotulo,'privada','select',destinos);
   const confirma=el(secao,'label','','confirmaInclusao'),aceite=el(confirma,'input');
   const mensagem=el(confirma,'span');aceite.type='checkbox';
   function mostrarPublico(){
    mensagem.textContent=destino.value==='ambas'
     ?'Conferi a proposta e autorizo o conteúdo nas duas edições.'
     :'Conferi a proposta e autorizo o conteúdo somente na edição privada.';
   }
   function mudou(){pendente=true;aceite.checked=false;invalidar()}
   function permitir(ok){aceite.disabled=!ok}
   function publicoDisponivel(ambas){
    destino.options[1].disabled=!ambas;
    if(!ambas)destino.value='privada';
    mostrarPublico();
   }
   function limpar(){pendente=false;aceite.checked=false;destino.value='privada';mostrarPublico()}
   aceite.onchange=()=>{pendente=true;invalidar()};
   destino.onchange=()=>{mudou();mostrarPublico()};
   return {mudou,permitir,publicoDisponivel,limpar,pendente:()=>pendente,
    revisao:()=>({ambas:destino.value==='ambas',revisada:aceite.checked&&!aceite.disabled})};
  }

  const edicao=secao('Editar fotos e legendas');
  const cap=campo(edicao,'Capítulo da imagem',String(capitulos[0]?.[0]??''),'select',
   capitulos.map(([i,c])=>[i,(i+1)+' · '+c.titulo]));
  const operacao=campo(edicao,'Operação','adicionar','select',[
   ['adicionar','Adicionar foto'],['legenda','Alterar legenda e crédito'],['remover','Remover foto']]);
  const dica=el(edicao,'small');
  const originais=el(edicao,'div');
  const alvo=campo(originais,'Imagem do capítulo','','select');
  const original=el(originais,'img','','previaInclusao');original.alt='Imagem original do capítulo';
  const descricao=el(originais,'small');
  const novaImagem=el(edicao,'div');
  const foto=arquivo(novaImagem,'Nova foto (JPEG ou PNG)',()=>revFoto.mudou(),conferirFoto);
  const metadados=el(edicao,'div');
  const legenda=campo(metadados,'Legenda'),credito=campo(metadados,'Crédito');
  legenda.maxLength=220;credito.maxLength=160;
  const revFoto=formulario(edicao,'Destino da alteração');
  const i=()=>Number(cap.value);
  const imagem=()=>alvos.find(x=>x.i===i()&&x.campo===alvo.value);
  const adicionar=()=>operacao.value==='adicionar';
  botao(edicao,'Aplicar alteração',()=>{
   invalidar();
   const q={tipo:operacao.value,i:i(),...revFoto.revisao()};
   if(adicionar())q.foto=foto.preparada();
   else q.campo=alvo.value;
   if(q.tipo!=='remover'){q.legenda=legenda.value;q.credito=credito.value}
   const dados=Inclusoes.conferir(q);
   if(q.tipo==='legenda'&&dados.legenda===(imagem().legenda||'')&&dados.credito===(imagem().im.credito||''))
    throw Error('A legenda e o crédito continuam iguais.');
   if(q.campo&&propostas.some(x=>x!==editandoFoto&&x.i===q.i&&x.campo===q.campo))
    throw Error('Remova a proposta já registrada para editar esta imagem.');
   if(adicionar()&&propostas.filter(x=>x!==editandoFoto&&x.tipo==='adicionar').length>=24)
    throw Error('Inclua até 24 fotos adicionais por prova.');
   registrar(q,editandoFoto);limparFoto();listar();
  },'principal');
  botao(edicao,'Descartar alteração em edição',()=>{invalidar();limparFoto()});
  function conferirFoto(){
   revFoto.permitir(!!cap.value&&(adicionar()?!!foto.preparada():!!imagem()));
  }
  function mostrarImagem(){
   const x=imagem(),c=livro[i()],p=familiar[i()];
   dica.textContent=adicionar()?'A foto ficará numa folha própria após o capítulo.':operacao.value==='legenda'
    ?'Altere a legenda e o crédito. Para retirar a legenda, apague o texto dela.'
    :'Remova apenas a foto deste capítulo. Outras ocorrências e o arquivo original serão preservados.';
   originais.hidden=adicionar();novaImagem.hidden=!adicionar();metadados.hidden=operacao.value==='remover';
   original.hidden=adicionar()||!x;
   if(original.hidden)original.removeAttribute('src');
   else original.src=x.im.src;
   descricao.textContent=x?[x.legenda,x.im.credito].filter(Boolean).join(' · '):'Nenhuma imagem JPEG disponível neste capítulo.';
   if(!adicionar()){
    legenda.value=operacao.value==='legenda'?x?.legenda||'':'';
    credito.value=operacao.value==='legenda'?x?.im.credito||'':'';
   }
   revFoto.publicoDisponivel(adicionar()?publico(c)&&p?.titulo===c.titulo&&publico(p):x?.ambas);
   conferirFoto();
  }
  function escolherCapitulo(){
   alvo.replaceChildren();
   for(const x of alvos.filter(x=>x.i===i()))
    alvo.add(new Option(x.campo==='imagem'?'Foto principal':'Segunda foto',x.campo));
   alvo.disabled=!alvo.options.length;mostrarImagem();
  }
  function limparImagem(){foto.limpar();legenda.value=credito.value=''}
  function limparFoto(){
   editandoFoto=null;cap.value=String(capitulos[0]?.[0]??'');operacao.value='adicionar';
   limparImagem();revFoto.limpar();escolherCapitulo();
  }
  cap.onchange=()=>{revFoto.mudou();escolherCapitulo()};
  operacao.onchange=()=>{revFoto.mudou();limparImagem();mostrarImagem()};
  alvo.onchange=()=>{revFoto.mudou();mostrarImagem()};
  legenda.oninput=credito.oninput=revFoto.mudou;
  edicao.hidden=!capitulos.length;limparFoto();

  const novo=secao('Novo capítulo');
  const titulo=campo(novo,'Título do capítulo'),periodo=campo(novo,'Período');
  titulo.maxLength=95;titulo.required=true;periodo.maxLength=65;
  const texto=campo(novo,'Texto do capítulo','','textarea');texto.rows=7;texto.required=true;
  el(novo,'small','Separe os parágrafos por uma linha em branco.');
  const fontes=campo(novo,'Fontes do capítulo','','textarea');fontes.maxLength=600;fontes.required=true;
  const fotoDoCapitulo=arquivo(novo,'Foto do capítulo (opcional)',()=>revCap.mudou(),conferirCapitulo);
  const legendaDoCapitulo=campo(novo,'Legenda da foto'),creditoDoCapitulo=campo(novo,'Crédito da foto');
  legendaDoCapitulo.maxLength=220;creditoDoCapitulo.maxLength=160;
  const revCap=formulario(novo,'Destino do capítulo');
  function conferirCapitulo(){
   const selecionada=fotoDoCapitulo.selecionada();
   legendaDoCapitulo.required=creditoDoCapitulo.required=selecionada;
   revCap.permitir(!selecionada||!!fotoDoCapitulo.preparada());
  }
  function limparCapitulo(){
   editandoCap=null;aplicarCap.textContent='Adicionar capítulo';
   titulo.value=periodo.value=texto.value=fontes.value=legendaDoCapitulo.value=creditoDoCapitulo.value='';
   fotoDoCapitulo.limpar();revCap.limpar();conferirCapitulo();
  }
  for(const entrada of [titulo,periodo,texto,fontes,legendaDoCapitulo,creditoDoCapitulo])entrada.oninput=revCap.mudou;
  botao(novo,'Retirar foto da proposta',()=>{
   revCap.mudou();fotoDoCapitulo.limpar();legendaDoCapitulo.value=creditoDoCapitulo.value='';conferirCapitulo();
  });
  const aplicarCap=botao(novo,'Adicionar capítulo',()=>{
   invalidar();
   const q={tipo:'capitulo',titulo:titulo.value,periodo:periodo.value,texto:paragrafos(texto.value),
    referencia:linha(fontes.value),legenda:legendaDoCapitulo.value,credito:creditoDoCapitulo.value,
    foto:fotoDoCapitulo.preparada(),...revCap.revisao()};
   const dados=Inclusoes.conferir(q);
   const capitulosNovos=propostas.filter(x=>x!==editandoCap&&x.tipo==='capitulo');
   if(capitulosNovos.length>=8)throw Error('Inclua até oito capítulos por prova.');
   const igual=c=>c.titulo.trim().replace(/\s+/gu,' ').normalize('NFC').toLocaleLowerCase('pt-BR')===dados.titulo.toLocaleLowerCase('pt-BR');
   if([...privado,...capitulosNovos,...(q.ambas?familiar:[])].some(igual))
    throw Error('Escolha um título de capítulo que ainda não exista.');
   registrar(q,editandoCap);limparCapitulo();listar();
  },'principal');
  botao(novo,'Descartar capítulo em edição',()=>{invalidar();limparCapitulo()});
  limparCapitulo();

  const lista=el(det,'ul','','propostasInclusoes');lista.setAttribute('aria-live','polite');
  const operacoes={adicionar:'Adicionar foto',legenda:'Alterar legenda e crédito',remover:'Remover foto'};
  function registrar(q,anterior){
   if(anterior)propostas[propostas.indexOf(anterior)]=q;
   else propostas.push(q);
  }
  function editar(q){
   preparar();invalidar();
   if(q.tipo==='capitulo'){
    limparCapitulo();editandoCap=q;novo.open=true;
    titulo.value=q.titulo;periodo.value=q.periodo||'';texto.value=q.texto.join('\n\n');fontes.value=q.referencia;
    fotoDoCapitulo.restaurar(q.foto);legendaDoCapitulo.value=q.legenda||'';creditoDoCapitulo.value=q.credito||'';
    novo.querySelector('select').value=q.ambas?'ambas':'privada';
    revCap.publicoDisponivel(true);revCap.mudou();conferirCapitulo();
    aplicarCap.textContent='Atualizar capítulo';titulo.focus();
   }else{
    limparFoto();editandoFoto=q;edicao.open=true;
    cap.value=String(q.i);operacao.value=q.tipo;escolherCapitulo();
    if(q.campo)alvo.value=q.campo;
    edicao.querySelector('[aria-label="Destino da alteração"]').value=q.ambas?'ambas':'privada';
    mostrarImagem();foto.restaurar(q.foto);
    legenda.value=q.legenda||'';credito.value=q.credito||'';revFoto.mudou();conferirFoto();operacao.focus();
   }
  }
  function listar(){
   lista.replaceChildren();
   propostas.forEach((q,j)=>{
    const item=el(lista,'li');
    const alvo=q.campo?(q.campo==='imagem'?' · Foto principal':' · Segunda foto'):'';
    el(item,'strong',q.tipo==='capitulo'?'Novo capítulo · '+q.titulo:operacoes[q.tipo]+' · '+livro[q.i].titulo+alvo);
    if(q.foto){const im=el(item,'img','','fotoRascunho');im.src=q.foto.src;im.alt=q.legenda||'Foto da proposta'}
    if(q.legenda||q.credito)el(item,'small',[q.legenda,q.credito].filter(Boolean).join(' · '));
    el(item,'small',destinos[q.ambas?1:0][1]);
    botao(item,'Editar proposta',()=>editar(q));
    if(q.tipo==='capitulo'){
     const indices=propostas.flatMap((v,k)=>v.tipo==='capitulo'?[k]:[]);
     for(const passo of [-1,1]){
      const k=indices[indices.indexOf(j)+passo];
      botao(item,passo===-1?'Subir capítulo':'Descer capítulo',()=>{
       preparar();invalidar();[propostas[j],propostas[k]]=[propostas[k],propostas[j]];listar();
       lista.children[k].querySelector('button').focus();
      }).disabled=k===undefined;
     }
    }
    botao(item,'Remover proposta',()=>{
     if(q===editandoFoto||q===editandoCap)throw Error('Aplique ou descarte a edição desta proposta primeiro.');
     invalidar();propostas.splice(j,1);listar();
     const vizinho=lista.children[j]||lista.lastElementChild;
     (vizinho?.querySelector('button')||(q.tipo==='capitulo'?novo:edicao).querySelector('summary')).focus();
    });
   });
  }
  function preparar(){
   if(revFoto.pendente()||revCap.pendente())
    throw Error('Aplique ou descarte as alterações de foto e de capítulo em edição antes de recompor.');
   return [...propostas];
  }
  function limpar(){
   propostas.length=0;limparFoto();limparCapitulo();edicao.open=novo.open=false;listar();
  }
  function restaurar(itens){
   limpar();for(const q of itens)propostas.push({...q,revisada:true});
   listar();
  }
  return {limpar,preparar,restaurar,ocupado:()=>!!(propostas.length||revFoto.pendente()||revCap.pendente())};
 }
 return {montar};
})();
