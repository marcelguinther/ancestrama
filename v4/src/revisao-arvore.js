// O formulário mantém uma cópia privada. Tanto o JSON externo quanto o formulário
// passam pelo mesmo planejador. O objeto aprovado nunca é editado.
'use strict';
globalThis.RevisaoArvore=(()=>{
 const {el,campo,botao,download}=Oficina;
 function montar(painel,a,atualizar,limpar){
  if(!a.selo.perfil||!a.edicoes.familiar.poster||!a.edicoes.privada.poster)return;
  const det=el(painel,'details','','atualizacao');
  el(det,'summary','Atualizar árvore');
  el(det,'small','Texto, fotos, legendas e novos capítulos.');
  const editor=el(det,'div');
  el(editor,'p','Revise o texto, as fotos e a árvore a partir dos originais. Se já tiver uma matriz atualizada, selecione o JSON da mesma família.');
  const entrada=campo(editor,'Nova matriz privada (JSON)','','file');entrada.accept='.json';
  const ou=el(editor,'details');el(ou,'summary','Ou incluir um ascendente');
  el(ou,'small','Comece pela matriz aprovada. Para uma pessoa histórica, escolha uma ligação em aberto. O vínculo começa como pista. Nome, ano e justificativa entram também no HTML familiar. Evite detalhes reservados.');
  let copia=null,retomada=null;
  const pessoa=campo(ou,'Ligação em aberto','','select');
  function opcoes(){
   pessoa.replaceChildren();
   const base=copia||a.matriz;
   const ids=new Set(Radial.distribuir(a.edicoes.familiar.d,{}).todos.map(n=>n.p.id));
   for(const p of base.pessoas){
    if(!ids.has(p.id)&&a.matriz.pessoas.some(x=>x.id===p.id))continue;
    for(const lado of ['pai','mae'])if(!p[lado]&&!p['ligacao_'+lado]){
     pessoa.add(new Option((lado==='pai'?'Pai':'Mãe')+' de '+p.nome+' · '+p.id,JSON.stringify([p.id,lado])));
    }
   }
  }
  const nome=campo(ou,'Nome do ascendente');
  const ano=campo(ou,'Ano de nascimento','','number');ano.min=1;ano.max=new Date().getFullYear()-110;
  const nota=campo(ou,'Por que é uma pista?','','textarea');
  const quant=el(ou,'small');
  botao(ou,'Incluir na cópia',()=>{
   invalidar();
   if(entrada.files.length)throw Error('Limpe o arquivo selecionado para começar pela matriz aprovada.');
   if(!pessoa.value||!nome.value.trim()||!nota.value.trim()||!ano.value||!ano.checkValidity())
    throw Error('Preencha o nome, a pista e um ano de nascimento de pelo menos 110 anos atrás. Para outros casos, use uma matriz revisada.');
   const [id,lado]=JSON.parse(pessoa.value),m=structuredClone(copia||a.matriz);
   const filho=m.pessoas.find(x=>x.id===id);
   if(filho.nasc?.ano&&filho.nasc.ano-Number(ano.value)<12)throw Error('Confira a cronologia do vínculo.');
   const novo='a-'+crypto.randomUUID();
   m.pessoas.push({id:novo,nome:nome.value.trim(),nasc:{ano:Number(ano.value)}});
   filho[lado]=novo;filho['ligacao_'+lado]={nivel:'pista',porque:nota.value.trim()};
   Atualizar.planejar(a,m);
   copia=m;entrada.value='';entrada.disabled=true;
   quant.textContent='Inclusões na cópia privada · '+(m.pessoas.length-a.matriz.pessoas.length);
   nome.value=ano.value=nota.value='';opcoes();salvar.hidden=false;desfazer.hidden=false;
  });
  const salvar=botao(ou,'Baixar matriz privada',()=>download(JSON.stringify(copia,null,2)+'\n','application/json','Matriz-privada-prova.json'));
  const desfazer=botao(ou,'Limpar inclusões',()=>{
   invalidar();copia=retomada;opcoes();entrada.disabled=!!copia;
   quant.textContent=copia?'Matriz do rascunho retomado.':'';
   salvar.hidden=!copia;desfazer.hidden=true;
  });
  salvar.hidden=desfazer.hidden=true;
  ou.ontoggle=()=>{if(ou.open&&!pessoa.options.length)opcoes()};
  const status=el(editor,'p');status.setAttribute('role','status');
  function invalidar(){
   rascunho.mudou();
   limpar();status.textContent='';painel.closest('#conteudo').querySelector('.erro')?.remove();
  }
  const miolo=RevisaoMiolo.montar(editor,a,invalidar);
  const inclusoes=RevisaoInclusoes.montar(editor,a,invalidar);
  entrada.onchange=()=>{
   invalidar();ou.open=false;nome.value=ano.value=nota.value='';
  };
  ou.addEventListener('input',invalidar);
  function ocupado(){
   return !!(copia||entrada.files.length||nome.value||ano.value||nota.value||miolo.ocupado()||inclusoes.ocupado());
  }
  async function obter(){
   if(nome.value||ano.value||nota.value)throw Error('Use Incluir na cópia para registrar o ascendente primeiro.');
   const propostas=inclusoes.preparar(),f=entrada.files[0];
   if(f&&f.size>Projeto.limites.arquivo)throw Error('Escolha uma matriz JSON de até 64 MiB.');
   let m=copia||a.matriz;
   if(f){
    try{m=Verificar.lerDados(Acervo.texto(new Uint8Array(await f.arrayBuffer())))}
    catch{throw Error('Revise o JSON da nova matriz. Confira a codificação e as chaves repetidas.')}
   }
   return {...miolo.preparar(m),propostas};
  }
  function aplicar({matriz,fotos,propostas},plano){
   // Extrair cada correção para o seu controle. A base de trabalho fica com
   // os parágrafos aprovados, sem reaplicar um texto que já mudou no JSON.
   const base=structuredClone(matriz);
   for(const {i,j,antigo} of plano.capitulos)base.livro[i].texto[j]=antigo;
   invalidar();miolo.restaurar(plano.capitulos,fotos);inclusoes.restaurar(propostas);
   // A ordem de uma matriz importada também é parte da versão de trabalho.
   copia=retomada=plano.mudancas.length||JSON.stringify(base)!==JSON.stringify(a.matriz)?base:null;
   entrada.disabled=!!copia;salvar.hidden=!copia;desfazer.hidden=true;
   quant.textContent=copia?'Fichas retomadas · '+plano.mudancas.length:'';
   if(copia)opcoes();
  }
  const rascunho=RevisaoRascunho.montar(det,editor,a,{ocupado,obter,aplicar});
  botao(editor,'Recompor os dois livros',async()=>{
   limpar();status.textContent='';painel.closest('#conteudo').querySelector('.erro')?.remove();
   const grade=det.closest('.gradeLivro');grade.inert=true;
   try{
    const {matriz,fotos,propostas}=await obter();
    const provas=await Montagem.recompor(a,matriz,msg=>{status.textContent=msg},fotos,propostas);
    if(!det.isConnected)return;
    await atualizar(provas);
    status.textContent='Duas provas prontas. Confira a árvore, os vínculos e o conteúdo reservado antes de baixar.';
    det.open=false;
   }catch(e){
    status.textContent='Nenhuma nova prova foi liberada.';
    if(det.isConnected)throw e;
   }finally{grade.inert=false}
  },'principal');
  function descartar(){
   invalidar();rascunho.cancelar();miolo.limpar();inclusoes.limpar();copia=retomada=null;entrada.value=nome.value=ano.value=nota.value='';
   quant.textContent='';entrada.disabled=false;salvar.hidden=desfazer.hidden=true;
   pessoa.replaceChildren();ou.open=false;det.open=false;
   return atualizar(null);
  }
  async function continuar(){
   limpar();await atualizar(null);det.open=true;det.querySelector('summary').focus();
  }
  botao(editor,'Cancelar atualização',descartar);
  return {det,status,descartar,continuar,salvar:rascunho.salvar};
 }
 return {montar};
})();
