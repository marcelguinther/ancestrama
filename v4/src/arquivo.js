'use strict';
globalThis.Arquivo=(()=>{
 const {$,el,acao,campo,botao,abrir:janela,dialog,download}=Oficina;
 const tipos=['familiar','privada'];
 function arquivo(box,nome,ext,opcional=false){
  const f=campo(box,nome,'','file');f.accept='.'+ext;
  return async()=>{
   const a=f.files[0],limite=ext==='zip'?Projeto.limites.zip:Projeto.limites.arquivo;
   if(!a&&opcional)return;
   if(!a||a.size>limite)throw Error('Selecione um arquivo dentro do limite em '+nome+'.');
   return new Uint8Array(await a.arrayBuffer());
  };
 }
 function aceite(box,label){
  const l=el(box,'label','','opcao'),c=el(l,'input');c.type='checkbox';el(l,'span',label);return c;
 }
 function executar(box,nome,fn){
  const b=botao(box,nome,async()=>{
   const controles=[...box.querySelectorAll('button,input,select,textarea')].filter(x=>!x.disabled);
   controles.forEach(x=>x.disabled=true);
   box.querySelector('.erro')?.remove();
   b.textContent='Conferindo arquivos…';
   try{await fn(()=>b.isConnected&&dialog.open)}
   catch(e){if(b.isConnected&&dialog.open)throw e}
   finally{b.textContent=nome;controles.forEach(x=>x.disabled=false)}
  },'principal');
  return b;
 }
 function abrir(){
  const box=janela('Edições aprovadas');
  el(box,'p','Recupere a arte de uma edição já revisada. Use um comprovante guardado separadamente e de procedência conhecida. A conferência detecta mudanças desde o preparo.');
  const zip=arquivo(box,'Pacote editorial privado','zip'),selo=arquivo(box,'Comprovante externo','json');
  executar(box,'Conferir e abrir',async ativo=>{
   const a=await Acervo.abrir(await zip(),await selo());
   if(ativo())await visualizar(a);
  });
  botao(box,'Preparar pacote',preparar);
 }
 function preparar(){
  const box=janela('Preparar pacote');
  el(box,'p','Somente para seus originais de confiança. Os livros podem conter scripts. Confira a procedência, a matriz e os recortes de cada público antes de prosseguir.');
  const base=arquivo(box,'Matriz privada','json'),campos={};
  for(const t of tipos){
   const row=el(box,'div','','linha');
   campos[t]={html:arquivo(row,'HTML '+t,'html'),pdf:arquivo(row,'PDF '+t,'pdf'),poster:arquivo(row,'Pôster '+t+' (opcional)','pdf',true)};
  }
  const extra=el(box,'details');el(extra,'summary','Conferir perfil Atlântico v1 (opcional)');
  el(extra,'p','Compare os leitores com o modelo exato da revisão autorizada. Use a soma de confiança guardada fora da pasta de origem.');
  const perfil=arquivo(extra,'Perfil Atlântico','json',true),chave=campo(extra,'SHA-256 externo do perfil');
  for(const t of tipos)campos[t].dados=arquivo(extra,'Dados da edição '+t,'json',true);
  const ok=aceite(box,'Conferi os originais, o conteúdo e a exposição da pessoa inicial em cada edição.');
  box.addEventListener('input',e=>{if(e.target!==ok)ok.checked=false});
  executar(box,'Criar pacote privado',async ativo=>{
   if(!ok.checked)throw Error('Confira os livros e confirme a revisão.');
   const pares={};
   for(const t of tipos)pares[t]={html:Acervo.texto(await campos[t].html()),pdf:await campos[t].pdf(),poster:await campos[t].poster()};
   const matriz=await base(),modelo=await perfil();
   for(const t of tipos)pares[t].dados=await campos[t].dados();
   if(modelo||chave.value||tipos.some(t=>pares[t].dados)){
    if(!modelo||!chave.value||!tipos.every(t=>pares[t].dados))throw Error('Complete os quatro campos do perfil Atlântico.');
   }
   const {zip,recibo}=await Acervo.preparar(matriz,pares,modelo,chave.value.trim());
   if(!ativo())return;
   const fim=janela('Guarde os dois arquivos');
   el(fim,'p','O ZIP reúne a matriz e ambas as edições. Guarde-o em local privado. Mantenha o comprovante JSON em outro local confiável. Quem alterar os dois arquivos poderá substituir o conteúdo.');
   botao(fim,'Baixar pacote privado',()=>download(zip,'application/zip','Edicoes-privadas.zip'),'principal');
   botao(fim,'Baixar comprovante',()=>download(recibo,'application/json','Comprovante-editorial.json'));
   botao(fim,'Voltar à abertura',abrir);
  });
 }
 async function visualizar(a){
  const box=janela('Edições aprovadas');
  dialog.classList.add('arquivo');
  const grade=el(box,'div','','gradeLivro'),painel=el(grade,'div','','painelLivro'),pag=el(grade,'section','','paginaLivro');
  const tipo=campo(painel,'Edição','familiar','select',[['familiar','Familiar'],['privada','Privada']]);
  if(a.selo.perfil)el(painel,'small','Perfil Atlântico v1 conferido com a matriz e os dois leitores.');
  let provas=null;
  const resumo=el(painel,'p');
  function limpar(){
   ok.checked=false;ok.disabled=true;saidas.replaceChildren();aviso.textContent='';
   if(provas){
    provas=null;par=null;prova.replaceChildren();visor.replaceChildren();texto.textContent='';
    ++seq;pdf=null;tarefa?.destroy();tarefa=null;resumo.textContent='A seleção mudou. Recomponha as provas ou volte ao original.';
    botao(prova,'Voltar ao original',()=>carregar(a.edicoes[tipo.value]));
   }
  }
  const atualizacao=RevisaoArvore.montar(painel,a,async resultado=>{
   provas=resultado;
   if(!provas)return carregar(a.edicoes[tipo.value]);
   const nova=provas[tipo.value];
   await carregar(nova,nova.foco||nova.pagina,true);
  },limpar);
  const prova=el(painel,'div'),aviso=el(painel,'p');aviso.setAttribute('role','status');
  const ok=aceite(painel,'Revisei esta edição e confio na procedência do leitor. O HTML baixado contém código ativo.');
  const saidas=el(painel,'div','','botoes');
  const nav=el(pag,'div','','navegar'),visor=el(pag,'div','','papel');
  const transcricao=el(pag,'details');el(transcricao,'summary','Texto da página');const texto=el(transcricao,'p');
  let tarefa,pdf,par,seq=0,numero=1;
  const fechar=()=>{provas=null;++seq;dialog.classList.remove('arquivo');tarefa?.destroy();tarefa=pdf=par=null;};
  dialog.addEventListener('close',fechar,{once:true});
  const ant=botao(nav,'Anterior',()=>pagina(numero-1));
  const ir=campo(nav,'Página','1','number');ir.min=1;
  ir.onchange=acao(()=>pagina(+ir.value));
  const total=el(nav,'span');
  const prox=botao(nav,'Próxima',()=>pagina(numero+1));
  visor.tabIndex=0;visor.setAttribute('aria-label','Prévia do PDF, use as setas para navegar na ampliação.');
  const zoom=botao(nav,'Ampliar',async()=>{
   zoom.textContent=visor.classList.toggle('ampliado')?'Ajustar':'Ampliar';
   if(pdf)await pagina(numero);
  });
  async function pagina(n){
   if(!pdf||!Number.isInteger(n)||n<1||n>pdf.numPages){ir.value=numero;return}
   const s=++seq;ir.value=numero=n;total.textContent='de '+pdf.numPages;
   ant.disabled=n===1;prox.disabled=n===pdf.numPages;
   texto.textContent='';visor.replaceChildren();visor.setAttribute('aria-busy','true');
   const page=await pdf.getPage(n);
   if(s!==seq)return;
   const v=page.getViewport({scale:1}),grande=visor.classList.contains('ampliado')&&v.width>v.height*.8;
   const viewport=page.getViewport({scale:Math.min(grande?12:2.6,(grande?3600:2100)/Math.max(v.width,v.height))});
   const c=document.createElement('canvas');c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);
   c.setAttribute('role','img');c.setAttribute('aria-label','Página '+n+' da edição '+tipo.value);
   await page.render({canvasContext:c.getContext('2d'),viewport}).promise;
   const conteudo=await page.getTextContent();page.cleanup();
   if(s!==seq)return;
   texto.textContent=conteudo.items.map(i=>i.str).join(' ')||'Página sem texto extraível.';
   if(grande)c.style.width=c.width+'px';
   visor.replaceChildren(c);visor.setAttribute('aria-busy','false');
   visor.scrollTo(grande?(visor.scrollWidth-visor.clientWidth)/2:0,grande?(visor.scrollHeight-visor.clientHeight)/2:0);
  }
  async function carregar(p,n=1,rascunho=false){
   tipo.disabled=true;ok.checked=false;ok.disabled=true;saidas.replaceChildren();
   resumo.textContent='Abrindo PDF…';aviso.textContent='';prova.replaceChildren();
   visor.replaceChildren();texto.textContent='';pdf=null;par=null;
   const s=++seq;
   try{
    await tarefa?.destroy();
    const doc=await Extrair.abrir(p.pdf);
    if(s!==seq)return doc.destroy();
    tarefa=doc;const atual=await doc.promise;
    if(s!==seq)return;
    if(!atual.numPages||atual.numPages>1500)throw Error('Número de páginas fora do limite.');
    par=p;pdf=atual;ir.max=pdf.numPages;
    $('tituloJanela').textContent=p.atualizada?'Provas dos livros':rascunho?'Prova de texto':'Edições aprovadas';
    resumo.textContent=(rascunho?'Prova para revisão · ':'Original conferido · ')+p.d.livro.length+' capítulos · '+pdf.numPages+' páginas';
    await pagina(n);
    if(!grade.isConnected||par!==p)return;
    if(atualizacao)atualizacao.det.hidden=rascunho;
    if(p.atualizada){
     el(prova,'span','REVISÃO PENDENTE','chapeu');
     el(prova,'p',p.mudou?'Árvore recomposta na página '+p.pagina+'. Revise esta prova e o pôster.':'A ascendência impressa não mudou. Confira as alterações no leitor e no texto.');
     el(prova,'small','Fichas · '+p.d.pessoas.length+' / Parágrafos · '+p.correcoes+' / Fotos · '+p.fotos+' / Páginas extras · '+p.extras);
     if(p.estruturaPendente)el(prova,'p','Estrutura de leitura incompatível. Há páginas sem marcação no PDF. Consulte também o HTML e revise a acessibilidade.','erro');
     if(p.revisar.length){
      const mapa=campo(prova,'Páginas para conferir',String(n),'select',p.revisar.map(([i,titulo])=>[String(i),i+' · '+titulo]));
      mapa.onchange=acao(()=>pagina(+mapa.value));
      botao(prova,'Ir à página selecionada',()=>pagina(+mapa.value));
     }
     const grupo=el(prova,'div','','salvarProva');
     botao(grupo,'Continuar editando',atualizacao.continuar);
     botao(grupo,'Salvar rascunho privado',atualizacao.salvar);
     el(grupo,'small','O JSON inclui a matriz e as fotos sem criptografia. Guarde em local privado.');
     el(grupo,'p','','avisoSalvar').setAttribute('role','status');
     botao(prova,'Descartar atualização',atualizacao.descartar);
    }else Recompor.painel(prova,a,tipo.value,p,carregar);
    ok.disabled=false;
    const gerar=botao(saidas,'Gerar edição '+tipo.value,async()=>{
     const t=tipo.value,html=Acervo.compor(p);
     if(!rascunho)await Acervo.conferir(a.selo,t,html,p.pdf);
     if(!ok.checked||par!==p||!grade.isConnected)return;
     const base=(p.atualizada?'Prova-arvore-':rascunho?'Prova-':'Reedicao-')+t;
     saidas.replaceChildren(gerar);
     botao(saidas,'Livro HTML',()=>download(html,'text/html;charset=utf-8',base+'.html'));
     botao(saidas,'PDF',()=>download(p.pdf,'application/pdf',base+'.pdf'));
     if(p.poster)botao(saidas,'Pôster da árvore',()=>download(p.poster,'application/pdf',(p.atualizada?'Prova-poster-':'Arvore-')+t+'.pdf'));
     botao(saidas,'Par em ZIP',()=>download(fflate.zipSync({[base+'.html']:new TextEncoder().encode(html),[base+'.pdf']:p.pdf},{level:1}),'application/zip',base+'.zip'));
     aviso.textContent=rascunho?'Prova sem aprovação. Revise o par e registre a proposta à parte.':'HTML e PDF idênticos aos do comprovante.';
    },'principal');
    gerar.disabled=true;
    ok.onchange=()=>{gerar.disabled=!ok.checked;saidas.replaceChildren(gerar);aviso.textContent=''};
   }finally{tipo.disabled=false}
  }
  tipo.onchange=acao(()=>{
   const p=provas?.[tipo.value]||a.edicoes[tipo.value];
   return carregar(p,p.foco||p.pagina||1,Boolean(provas));
  });
  await carregar(a.edicoes.familiar);
 }
 return {abrir};
})();
