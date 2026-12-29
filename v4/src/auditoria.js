'use strict';
globalThis.Auditoria=(()=>{
 const {$,el,campo,botao,abrir,state,projetoAtivo}=Oficina;
 const itens=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const normal=s=>s.normalize('NFKD').toLowerCase().replaceAll('ł','l').replace(/[^\p{L}\p{N}_]/gu,'');
 function arquivo(box,titulo,ext,multi=false){
  const input=campo(box,titulo,'','file');input.multiple=multi;input.accept=ext;return input;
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
   if(a.metadados!==b.metadados)falhas.push('Metadados ou sumário do PDF divergentes.');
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
  if(r.livro_mudou)el(box,'p','A lista ou o conteúdo dos capítulos mudou.');
 }
 function painel(modo='Livro'){
  const box=abrir('Conferir arquivos'),linha=el(box,'div','','botoes');
  for(const k of ['Livro','Versões','Anexos'])botao(linha,k,()=>painel(k),modo===k?'selecionado':'contorno');
  const out=el(box,'section','','detalhes');out.setAttribute('role','status');
  async function rodar(fn){
   box.querySelector('.erro')?.remove();out.textContent='Conferindo…';
   try{await fn()}catch(e){out.textContent='Conferência incompleta.';throw e}
  }
  if(modo==='Livro'){
   const ed=state.edicao;
   if(!ed){el(box,'p','Corrija as pendências da edição antes da conferência.');return}
   el(box,'p','Selecione os arquivos gerados nesta versão para a edição '+ed.edicao.toLowerCase()+'. Para o HTML avulso, deixe o PDF vazio.');
   const modo=campo(box,'Tipo de conferência','atual','select',[['atual','Oficina atual · leitor e páginas'],['legado','Edição anterior ou só PDF · parcial']]);
   const h=arquivo(box,'Livro em HTML','.html'),p=arquivo(box,'PDF separado','.pdf');
   const ids=campo(box,'Fontes exigidas · um ID por linha','','textarea'),termos=campo(box,'Termos reservados · um por linha','','textarea');
   botao(box,'Conferir edição',()=>rodar(async()=>{
    if(!h.files.length&&(!p.files.length||modo.value!=='legado')||h.files[0]?.size>196*1024*1024||p.files[0]?.size>128*1024*1024)throw Error('Selecione HTML de até 196 MB e PDF de até 128 MB.');
    const html=await h.files[0]?.text(),pdf=p.files.length?new Uint8Array(await p.files[0].arrayBuffer()):null;
    const conferir=modo.value==='legado'?conferirAnterior:verificar;
    out.textContent=await conferir(ed,html,pdf,itens(ids.value),itens(termos.value));
   }),'principal');
   el(box,'small','Use o navegador que gerou os arquivos. Outro mecanismo de composição pode mudar o desenho. A conferência de imagens não lê textos em fotografias.');
  }else if(modo==='Versões'){
   el(box,'p','Compare a base privada em uso com um JSON anterior ou outra cópia ZIP. Nenhum arquivo será substituído.');
   const entrada=arquivo(box,'Outra versão','.json,.zip');
   botao(box,'Comparar versões',()=>rodar(async()=>{
    const outra=await Projeto.abrir(entrada.files,state.projeto.perfil?.sha256);
    relatorio(out,outra.dados);
    if(outra.indice.projeto===state.projeto.indice.projeto){
     const a=state.projeto.indice,b=outra.indice;
     el(out,'p',a.revisao===b.revisao?'Mesma revisão salva.':a.antecessor===b.revisao?'A cópia é a versão anterior.':b.antecessor===a.revisao?'A cópia é uma revisão posterior.':'As versões não são consecutivas. Preserve as duas e revise os conflitos antes de editar.');
    }
   }),'principal');
   if(state.projeto.indice.antecessor)botao(box,'Comparar com a versão anterior',()=>rodar(async()=>relatorio(out,(await Projeto.anterior(state.projeto)).dados)));
  }else{
   const anexos=arquivo(box,'Arquivos a comparar','',true);
   botao(box,'Encontrar arquivos idênticos',()=>rodar(async()=>{
    if(anexos.files.length<2)throw Error('Selecione pelo menos dois arquivos.');
    const grupos=(await Reconciliar.anexos(anexos.files)).filter(g=>g.length>1);
    out.textContent=grupos.length+' grupos de arquivos idênticos.';
    for(const g of grupos)el(out,'p',g.join(' · '));
   }),'principal');
  }
  box.append(out);
 }
 $('conferir').onclick=()=>painel();
 return {verificar,conferirAnterior};
})();
