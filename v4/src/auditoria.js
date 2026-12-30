'use strict';
globalThis.Auditoria=(()=>{
 const {$,el,campo,botao,abrir,state,projetoAtivo}=Oficina;
 const itens=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const normal=s=>s.normalize('NFKD').toLowerCase().replaceAll('ł','l').replace(/[^\p{L}\p{N}_]/gu,'');
 function arquivo(box,titulo,ext,multi=false){
  const input=campo(box,titulo,'','file');
  input.multiple=multi;input.accept=ext;
  const nomes=el(box,'small');
  nomes.hidden=true;
  nomes.id='selecao-'+box.querySelectorAll('input[type=file]').length;
  input.setAttribute('aria-describedby',nomes.id);
  input.onchange=()=>{
   nomes.textContent=Array.from(input.files,f=>f.name).join(' · ');
   nomes.hidden=!nomes.textContent;
  };
  return input;
 }
 async function conferirAnterior(dados,html,pdf,exigir=[],restrito=[]){
  if(!html&&!pdf)throw Error("Faltam arquivos para comparar.");
  const erros=[],anexo=html?Verificar.incorporado(html,true):null;
  if(html){
   const salvo=Nomes.ler(html);
   Verificar.comparar(dados,salvo,'dados',erros);
   const texto=normal(html.replace(/data:image\/[^,]+,[-+/a-zA-Z0-9=]+/g,'').replace(/JVBERi0[a-zA-Z0-9+/]*={0,2}/g,'')+JSON.stringify(salvo));
   for(const [i,x] of restrito.entries())if(normal(x)&&texto.includes(normal(x)))erros.push('Termo reservado '+(i+1)+' no HTML.');
   if(pdf&&anexo&&(pdf.length!==anexo.length||pdf.some((x,i)=>x!==anexo[i])))erros.push('PDF separado e incorporado não coincidem.');
  }
  if(pdf||anexo){
   const distinto=pdf&&anexo&&(pdf.length!==anexo.length||pdf.some((x,i)=>x!==anexo[i]));
   if(anexo&&(!pdf||distinto)){
    const falhas=Reconciliar.texto(dados,await Extrair.paginas(anexo),exigir,restrito);
    erros.push(...falhas.map(x=>x.replace('no PDF','no PDF incorporado')));
   }
   if(pdf)erros.push(...Reconciliar.texto(dados,await Extrair.paginas(pdf),exigir,restrito));
  }else for(const [i,id] of exigir.entries()){
   if(!dados.documentos?.some(d=>d.id===id)||!dados.livro?.some(c=>c.fontes?.includes(id)))erros.push('Referência '+(i+1)+' ausente.');
  }
  if(erros.length)throw Error(erros.join('\n'));
  return ['Conferência parcial da edição anterior.',html?'JSON comparado.':'HTML ausente.',
   pdf||anexo?'Texto do PDF conferido.':'PDF ausente.',pdf&&anexo?'Anexos idênticos.':'Sem comparação entre anexos.',
   'Modelo, diagramação e imagens do PDF não foram validados.'].join(' ');
 }
 async function verificar(dados,html,pdf,exigir=[],restrito=[]){
  const interno=pdf===null?Verificar.incorporado(html):null;
  if(interno)pdf=interno;
  const falhas=Verificar.par(dados,html,pdf);
  if(falhas.length)throw Error(falhas.join('\n'));
  if(Livro.leitor(dados,pdf)!==html)throw Error('O modelo, os dados ou o código do leitor divergem da edição atual. O arquivo não foi executado.');
  const bruto=normal(JSON.stringify(dados).replace(/data:image\/[^,]+,[-+/a-zA-Z0-9=]+/g,''));
  for(const [i,x] of restrito.entries())if(normal(x)&&bruto.includes(normal(x)))falhas.push('Termo reservado '+(i+1)+' no HTML.');
  if(pdf===null){
   for(const [i,id] of exigir.entries())if(!dados.documentos?.some(d=>d.id===id)||!dados.livro?.some(c=>c.fontes?.includes(id)))falhas.push('Referência '+(i+1)+' ausente.');
  }else{
   // Nunca executar HTML recebido. Recriar o livro a partir da base da sessão.
   const esperado=await Livro.imprimir(dados),a=[],b=[];
   const paginas=await Extrair.paginas(pdf,a);
   falhas.push(...Reconciliar.texto(dados,paginas,exigir,restrito));
   const textos=await Extrair.paginas(esperado.pdf,b);
   if(a.metadados!==b.metadados)falhas.push('Metadados, sumário ou estrutura de leitura do PDF divergentes.');
   if(a.length!==b.length)falhas.push('Quantidade de páginas divergente.');
   for(const [i,hash] of a.entries())if(b[i]!==hash||textos[i]!==paginas[i])
    falhas.push('Página '+(i+1)+' difere na imagem, no texto ou nos links. Confira se o mesmo navegador e as mesmas fontes foram usados.');
  }
  if(falhas.length)throw Error(falhas.join('\n'));
  return pdf?'Dados, leitor, PDF incorporado, texto e imagem das páginas conferidos. '+(interno?'Sem PDF separado para comparar. ':'')+'Revise ainda nomes, fotos, links e permissões.':'Leitor e dados do HTML avulso conferidos. Nenhum PDF foi avaliado.';
 }
 function relatorio(box,anterior){
  const r=Reconciliar.comparar(anterior,state.dados);
  box.replaceChildren();el(box,'h3','Revisão privada');
  for(const [k,ids] of Object.entries(r.alterados))el(box,'p','Mudanças em '+k+' · '+(ids.join(', ')||'nenhuma'));
  el(box,'p','Pessoas e descendentes a rever · '+(r.caminhos_a_rever.join(', ')||'nenhum'));
  el(box,'p','Capítulos a reler · '+(r.capitulos_a_reler.map(c=>c.numero+' '+c.titulo).join(', ')||'nenhum'));
  for(const item of r.afirmacoes_a_rever||[])el(box,'p','Rever · '+item.pessoa+' · '+item.evento+' · '+item.campo);
  if(r.livro_mudou)el(box,'p','A lista ou o conteúdo dos capítulos mudou.');
 }
 function painel(modo='Livro',troca=false){
  const box=abrir('Conferir arquivos'),linha=el(box,'div','','botoes');
  linha.setAttribute('role','group');linha.setAttribute('aria-label','Tipo de análise');
  const opcoes=['Livro','Versões','Anexos'].map(k=>{
   const b=botao(linha,k,()=>painel(k,true),modo===k?'selecionado':'contorno');
   b.setAttribute('aria-pressed',String(modo===k));
   return b;
  });
  linha.onkeydown=e=>{
   if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
   e.preventDefault();
   const n=opcoes.length;
   opcoes[(opcoes.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+n)%n].focus();
  };
  if(troca)linha.querySelector('.selecionado').focus();
  const out=el(box,'section','','detalhes');out.setAttribute('role','status');
  // Resultados e erros pertencem ao painel, aos arquivos e aos termos
  // presentes no início da conferência, inclusive depois de trocar de aba.
  let revisao=0,ocupado=false;
  function invalidar(){
   revisao++;
   out.replaceChildren();
   box.querySelector('.erro')?.remove();
  }
  async function rodar(fn){
   if(ocupado)return;
   invalidar();
   const rodada=revisao,edicao=state.edicao,projeto=state.projeto;
   const atual=()=>rodada===revisao&&out.isConnected&&Oficina.dialog.open&&
    state.projeto===projeto&&state.edicao===edicao;
   const botoes=[...box.querySelectorAll(':scope > button')];
   const resultado=document.createDocumentFragment();
   ocupado=true;
   for(const b of botoes)b.disabled=true;
   out.textContent='Conferindo…';
   try{
    await fn(resultado);
    if(atual())out.replaceChildren(resultado);
   }catch(e){
    if(atual()){
     out.textContent='Conferência incompleta.';
     Oficina.erro(e);
    }
   }finally{
    ocupado=false;
    for(const b of botoes)b.disabled=false;
   }
  }
  if(modo==='Livro'){
   const ed=state.edicao;
   if(!ed){el(box,'p','Corrija as pendências da edição antes da conferência.');return}
   el(box,'p','Selecione os arquivos gerados nesta versão para a edição '+ed.edicao.toLowerCase()+'. Para o HTML avulso, deixe o PDF vazio.');
   const modo=campo(box,'Tipo de conferência','atual','select',[['atual','Oficina atual'],['legado','Conferência parcial']]);
   el(box,'small','A oficina atual confere o leitor e as páginas. Use a conferência parcial para uma edição anterior ou um PDF sem HTML.');
   const h=arquivo(box,'Livro em HTML','.html'),p=arquivo(box,'PDF separado','.pdf');
   const ids=campo(box,'Fontes exigidas · um ID por linha','','textarea'),termos=campo(box,'Termos reservados · um por linha','','textarea');
   botao(box,'Conferir edição',()=>rodar(async resultado=>{
    const [livro]=h.files,[separado]=p.files,legado=modo.value==='legado';
    const exigir=itens(ids.value),restrito=itens(termos.value);
    if(!livro&&(!separado||!legado)||livro?.size>196*1024*1024||separado?.size>128*1024*1024)throw Error('Selecione HTML de até 196 MB e PDF de até 128 MB.');
    const html=await livro?.text(),pdf=separado?new Uint8Array(await separado.arrayBuffer()):null;
    const conferir=legado?conferirAnterior:verificar;
    resultado.textContent=await conferir(ed,html,pdf,exigir,restrito);
   }),'principal');
   el(box,'small','Use o navegador que gerou os arquivos. Outro mecanismo de composição pode mudar o desenho. A conferência de imagens não lê textos em fotografias.');
  }else if(modo==='Versões'){
   el(box,'p','Compare a base privada em uso com um JSON anterior ou outra cópia ZIP. Nenhum arquivo será substituído.');
   const entrada=arquivo(box,'Outra versão','.json,.zip');
   botao(box,'Comparar versões',()=>rodar(async resultado=>{
    const outra=await Projeto.abrir([...entrada.files],state.projeto.perfil?.sha256);
    relatorio(resultado,outra.dados);
    if(outra.indice.projeto===state.projeto.indice.projeto){
     const a=state.projeto.indice,b=outra.indice;
     el(resultado,'p',a.revisao===b.revisao?'Mesma revisão salva.':a.antecessor===b.revisao?'A cópia é a versão anterior.':b.antecessor===a.revisao?'A cópia é uma revisão posterior.':'As versões não são consecutivas. Preserve as duas e revise os conflitos antes de editar.');
    }
   }),'principal');
   if(state.projeto.indice.antecessor)botao(box,'Comparar com a versão anterior',()=>rodar(async resultado=>relatorio(resultado,(await Projeto.anterior(state.projeto)).dados)));
  }else{
   const anexos=arquivo(box,'Arquivos a comparar','',true);
   botao(box,'Encontrar arquivos idênticos',()=>rodar(async resultado=>{
    if(anexos.files.length<2)throw Error('Selecione pelo menos dois arquivos.');
    const grupos=(await Reconciliar.anexos([...anexos.files])).filter(g=>g.length>1);
    resultado.textContent=grupos.length+' grupos de arquivos idênticos.';
    for(const g of grupos)el(resultado,'p',g.join(' · '));
   }),'principal');
  }
  for(const campo of box.querySelectorAll('input,select,textarea')){
   campo.addEventListener('input',invalidar);
   if(campo.type==='file'||campo.tagName==='SELECT')campo.addEventListener('change',invalidar);
  }
  box.append(out);
 }
 $('conferir').onclick=()=>painel();
 return {verificar,conferirAnterior};
})();
