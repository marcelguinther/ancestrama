'use strict';
(()=>{
 const {$,el,acao,campo,botao,abrir,projetoAtivo,registrar,state}=Oficina;
 const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
 const boas=()=>el($('conteudo'),'small','Registro guardado na sessão. Baixe o projeto privado para continuar depois.');
 function painel(modo='Nomes', preferencia = {}){
  const box=abrir('Pesquisa privada'),tabs=el(box,'div','','botoes');
  for(const m of ['Nomes','Investigar','Diário','Campanhas','Retomada']) {
   const b = botao(tabs,m,()=>painel(m),modo===m?'selecionado':'contorno');
   b.setAttribute('aria-pressed', String(modo === m));
   if (modo === m && document.activeElement === document.body) b.focus();
  }
  el(box,'small','Esta área usa a base privada, mesmo durante a prévia familiar. Os registros de pesquisa ficam no projeto.');
  if(modo==='Nomes')nomes(box);
  else if(modo==='Diário')diario(box);
  else if(modo==='Campanhas')campanhas(box, preferencia);
  else if(modo==='Investigar')investigar(box);
  else notas(box);
 }
 function opcoes(box, titulo) {
  const grupo = el(box, 'details');
  el(grupo, 'summary', titulo);
  return el(grupo, 'section', '', 'detalhes');
 }

 function indicePrivado(box, projeto) {
  const local = Projeto.caminho(projeto.manifesto.diario + '/nomes-v3.json');
  const salvos = projeto.arquivos.get(local);
  const area = opcoes(box, 'Índice privado de nomes');
  const status = el(area, 'small');
  const selecionar = campo(area, 'Consultar outro índice, matriz JSON ou livro HTML', '', 'file');
  selecionar.accept = '.json,.html,.htm';
  const pessoa = campo(area, 'Pessoa no índice', '', 'select');
  const formas = el(area, 'p');
  const anotacoes = opcoes(area, 'Acrescentar grafia ou pessoa ao índice');
  const nome = campo(anotacoes, 'Nome para nova anotação');
  const outros = campo(anotacoes, 'Grafias adicionais, uma por linha', '', 'textarea');
  const campos = {};
  for (const [k, rotulo] of Object.entries({ ramo:'Ramo', nasceu:'Ano de nascimento', morreu:'Ano de morte',
    lugar:'Lugar', pai_ou_mae:'Pai ou mãe', conjuge:'Cônjuge', sexo:'Sexo' })) {
   campos[k] = campo(anotacoes, rotulo, '', ['nasceu','morreu'].includes(k) ? 'number' : 'text');
  }
  let lista, externo, bloqueado = false;
  function exibir(itens, origem, id = '') {
   lista = itens;
   externo = origem;
   pessoa.replaceChildren(new Option('Nova anotação…', ''));
   for (const item of lista) pessoa.add(new Option(item.nome + ' · ' + item.id, item.id));
   pessoa.value = id || lista[0]?.id || '';
   pessoa.onchange();
   status.textContent = (origem || 'Projeto ativo') + ' · ' + lista.length + ' registros. ' +
    (origem ? 'Índice temporário. Baixe uma cópia antes de sair. A matriz do projeto não será alterada.' :
     'As anotações ficam no diário privado. Salve o projeto para mantê-las.');
   atualizar.disabled = !!origem || bloqueado;
   gravar.disabled = bloqueado && !origem;
  }
  function carregar() {
   let itens = [];
   try { if (salvos) itens = Nomes.validar(Nomes.ler(dec.decode(salvos))) }
   catch {
    bloqueado = true;
    el(box, 'p', 'O índice do diário não pôde ser lido. A pesquisa usa a matriz e preserva o arquivo anterior.');
   }
   exibir(salvos && !bloqueado ? itens : Nomes.montar(projeto.dados), '');
  }
  function guardar(itens, id) {
   if (!externo) {
    if (bloqueado || local === projeto.base) throw Error('O arquivo do índice está protegido.');
    const bytes = enc.encode(JSON.stringify(itens, null, 2));
    registrar(new Map([[local, bytes]]));
    projeto.arquivos.set(local, bytes);
   }
   exibir(itens, externo, id);
  }
  pessoa.onchange = () => {
   const item = lista.find(p => p.id === pessoa.value);
   nome.disabled = !!item;
   nome.value = item?.nome || '';
   outros.value = '';
   for (const input of Object.values(campos)) input.value = '';
   formas.textContent = item ? [...new Set([...Nomes.formas(item.nome), ...(item.outros_nomes || []),
    ...(item.formas || [])])].join(' · ') : '';
  };
  selecionar.onchange = acao(async () => {
   const file = selecionar.files[0];
   if (!file) return;
   if (file.size > Projeto.limites.arquivo) throw Error('O arquivo excede o limite do projeto.');
   const dados = Nomes.ler(dec.decode(await file.arrayBuffer()));
   if (file !== selecionar.files[0] || !area.isConnected) return;
   exibir(Array.isArray(dados) ? Nomes.validar(dados) : Nomes.montar(dados), file.name);
  });
  const gravar = botao(anotacoes, 'Acrescentar anotação', () => {
   const detalhes = {};
   for (const [k, input] of Object.entries(campos)) {
    if (input.value.trim()) detalhes[k] = input.type === 'number' ? Number(input.value) : input.value.trim();
   }
   const grafias = outros.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
   if (pessoa.value && !grafias.length && !Object.keys(detalhes).length) throw Error('Preencha uma grafia ou observação.');
   const itens = Nomes.anotar(lista, { ...detalhes, nome: nome.value.trim(), quem: pessoa.value, formas: grafias });
   guardar(itens, pessoa.value || itens.at(-1).id);
   el(anotacoes, 'small', externo ? 'Anotação temporária. Baixe o índice para conservá-la.' : 'Anotação registrada no diário desta sessão.');
  });
  const atualizar = botao(area, 'Atualizar índice com a matriz', () => {
   guardar(Nomes.montar(projeto.dados, lista), pessoa.value);
   el(area, 'small', 'Índice atualizado na sessão. Salve uma cópia privada.');
  });
  botao(area, 'Baixar índice privado', () => Oficina.download(JSON.stringify(lista, null, 2), 'application/json', 'nomes-v3.json'));
  botao(area, 'Voltar ao índice do projeto', () => {
   selecionar.value = '';
   exibir(projeto.arquivos.has(local) && !bloqueado ? Nomes.validar(Nomes.ler(dec.decode(projeto.arquivos.get(local)))) : Nomes.montar(projeto.dados), '');
  });
  carregar();
  return () => ({ lista, externo });
 }

 function nomes(box) {
  const projeto = projetoAtivo();
  const termo = campo(box, 'Nome ou grafia'), ano = campo(box, 'Ano de referência (opcional)', '', 'number');
  const texto = campo(box, 'Transcrição para pesquisar (opcional)', '', 'textarea');
  const importar = campo(box, 'Transcrições locais em TXT', '', 'file');
  importar.accept = '.txt';
  importar.multiple = true;
  const area = opcoes(box, 'Opções de busca nas transcrições');
  const modo = campo(area, 'Como comparar os termos', 'grafias', 'select',
   [['grafias', 'Com variantes de grafia'], ['normal', 'Palavras sem acentos'], ['literal', 'Trecho literal']]);
  const termos = campo(area, 'Outros termos, um por linha', '', 'textarea');
  const listaTXT = campo(area, 'Lista de termos em TXT', '', 'file');
  listaTXT.accept = '.txt';
  const motorRegex = campo(area, 'Sintaxe da expressão', 'python', 'select',
   [['python', 'Python (subconjunto de re.I)'], ['javascript', 'JavaScript']]);
  const regex = campo(area, 'Expressão regular (opcional)');
  el(area, 'small', 'A expressão compara cada linha, com acentos e sem diferenciar maiúsculas. O prazo é de dois segundos.');
  const cruzar = campo(area, 'Comparar também com o índice', 'nao', 'select',
   [['nao','Não'],['sim','Procurar menções por página']]);
  const alvo = campo(area, 'Alvo por nome ou ID'), so = campo(area, 'Filtrar menções por nome, ID ou ramo');
  const max = campo(area, 'Máximo de resultados de cada tipo', '100', 'number');
  max.min = '1'; max.max = '1000';
  const indice = indicePrivado(box, projeto);
  let busca;
  const iniciar = botao(box, 'Pesquisar no projeto', async () => {
   box.querySelector('.erro')?.remove();
   const consulta = termo.value.trim(), limite = Number(max.value), anoRef = ano.value ? Number(ano.value) : null;
   if (!Number.isInteger(limite) || limite < 1 || limite > 1000) throw Error('Use um limite de 1 a 1000.');
   if (anoRef !== null && !Number.isInteger(anoRef)) throw Error('Informe um ano inteiro.');
   const { lista, externo } = indice();
   const arquivos = [], files = Array.from(importar.files);
   const lerTranscricao = new TextDecoder('utf-8', { ignoreBOM: true });
   const fazerCruzamento = cruzar.value === 'sim' || !!alvo.value || !!so.value;
   const mais = listaTXT.files[0];
   if (files.length > 1024 || files.reduce((n, f) => n + f.size, 0) > 32 * 1024 * 1024 || mais?.size > 65536) {
    throw Error('Selecione até 1024 transcrições, 32 MiB ao todo, e uma lista de até 64 KiB.');
   }
   out.replaceChildren();
   iniciar.disabled = true;
   cancelar.hidden = false;
   busca = new AbortController();
   const parar = () => busca.abort();
   Oficina.dialog.addEventListener('close', parar, { once: true });
   try {
    const palavras = [consulta, termos.value, mais ? await mais.text() : ''].join('\n').split(/\r\n?|\n/).map(s => s.trim()).filter(Boolean);
    if (palavras.length > 1000 || palavras.some(t => t.length > 512)) throw Error('Use até mil termos de no máximo 512 caracteres.');
    if (texto.value) arquivos.push({ arquivo: 'Texto colado', texto: texto.value });
    for (const f of files) {
     if (busca.signal.aborted || !out.isConnected) return;
     arquivos.push({ arquivo: f.name, texto: lerTranscricao.decode(await f.arrayBuffer()) });
    }
    if (!arquivos.length && (regex.value || fazerCruzamento || mais || termos.value)) throw Error('Cole ou selecione uma transcrição.');
    if (!palavras.length && !regex.value && !fazerCruzamento) throw Error('Informe um nome, termo ou expressão.');
    if (arquivos.length && (palavras.length || regex.value)) {
     const { trechos, avisos } = await Nomes.localizar(arquivos,
      { termos: palavras, modo: modo.value, regex: regex.value, motorRegex: motorRegex.value, limite, sinal: busca.signal });
     for (const aviso of avisos) el(out, 'small', aviso);
     resultados('Trechos', trechos, t => t.arquivo + ' · pág. ' + t.pagina + ', linha ' + t.linha + ' · ' + t.trecho);
    }
    if (fazerCruzamento) {
     const itens = Nomes.mencoes(lista, arquivos, { ano: anoRef, procurava: alvo.value.trim(), so: so.value.trim(), limite });
     resultados('Menções', itens, t => t.arquivo + ' · pág. ' + t.pagina + ' · ' + t.nome + ' (' + t.id + ') · ' + t.forma + ' · ' + t.tipo);
    }
    if (consulta) {
     const encontrados = Busca.quem(lista, consulta, anoRef);
     el(out, 'h3', (externo ? 'Índice temporário' : 'Fichas possíveis') + ' · ' + encontrados.length);
     for (const x of encontrados.slice(0, limite)) el(out, 'p', x.nome + ' (' + x.id + ') · ' + x.forma);
     el(out, 'h3', 'Grafias para testar'); el(out, 'p', Busca.grafias(consulta).join(' · '));
     const partes = consulta.split(/\s+/);
     if (partes.length > 1) {
      const vars = Busca.variantes(partes.slice(0, -1).join(' '), partes.at(-1));
      el(out, 'p', 'Sobrenomes · ' + vars.sobrenomes_para_busca.join(', '));
     }
     el(out, 'small', 'Uma variante de busca não identifica uma pessoa.');
     if (!externo) {
      const indices = Memoria.buscar(projeto, consulta);
      el(out, 'h3', 'Nos índices · ' + indices.length);
      for (const i of indices.slice(0, limite)) el(out, 'p', i.linha);
     }
    }
    out.scrollIntoView({ block: 'nearest' });
   } catch (e) {
    if (out.isConnected && Oficina.dialog.open) throw e;
   } finally {
    Oficina.dialog.removeEventListener('close', parar);
    iniciar.disabled = false;
    cancelar.hidden = true;
   }
   function resultados(titulo, itens, descrever) {
    el(out, 'h3', titulo + ' · ' + itens.length + ' (até ' + limite + ')');
    for (const item of itens) el(out, 'p', descrever(item));
    if (itens.length) botao(out, 'Baixar ' + titulo.toLowerCase(), () =>
     Oficina.download(JSON.stringify(itens, null, 2), 'application/json', titulo + '-privados.json'));
   }
  }, 'principal');
  const cancelar = botao(box, 'Cancelar busca', () => busca.abort());
  cancelar.hidden = true;
  const out = el(box, 'section', '', 'detalhes');
 }
 const rotulosIntervalo = {
  unidade: 'Unidade consultada', total_imagens: 'Total de imagens', imagens_vistas: 'Imagens vistas',
  imagens_bloqueadas: 'Imagens bloqueadas', lacunas: 'Lacunas', retomada: 'Ponto de retomada',
 };
 const rotulosBusca = {
  ...rotulosIntervalo, resultado: 'Classificação do resultado', controle: 'Controle positivo',
  escopo: 'Escopo efetivamente conferido', justificativa_repeticao: 'Justificativa da repetição',
 };
 function exibirDiario(out, item) {
  const registro = el(out, 'article');
  const resumo = Object.entries(item).filter(([chave, valor]) => valor && !Object.hasOwn(rotulosBusca, chave));
  el(registro, 'p', resumo.map(([, valor]) => valor).join(' · '));
  if (Object.hasOwn(item, 'leu') && !['imagens_vistas', 'imagens_bloqueadas', 'lacunas', 'retomada', 'escopo']
   .some(chave => item[chave])) el(registro, 'small', 'Cobertura por intervalo desconhecida.');
  for (const [chave, rotulo] of Object.entries(rotulosBusca)) {
   if (item[chave]) el(registro, 'p', rotulo + ' · ' + item[chave]);
  }
 }
 function diario(box){
  const tipo=campo(box,'Atividade','consulta','select',[['consulta','Consultar registros'],['busca','Anotar uma busca realizada'],['pagina','Transcrever uma página']]);
  const area=el(box,'div','','detalhes');
  tipo.onchange=()=>{
   area.replaceChildren();const campos={};
   if(tipo.value==='consulta'){
    const termo=campo(area,'Lugar ou termo (opcional)'),ano=campo(area,'Ano (opcional)','','number');
    botao(area,'Consultar diário',()=>{
     const itens=Memoria.consultar(projetoAtivo(),termo.value,ano.value);
     out.replaceChildren();el(out,'h3',itens.length+' registros');
     for(const item of itens)exibirDiario(out,item);
    },'principal');
    const out=el(area,'div','','detalhes');
   }else{
    const busca=tipo.value==='busca';
    const labels=busca?{lugar:'Local',tipo:'Tipo de documento',anos:'Período',leu:'O que foi consultado',quem:'Pessoa procurada',achou:'Resultado'}:{livro:'Livro',numero:'Página',texto:'Transcrição'};
    for(const [k,t] of Object.entries(labels))campos[k]=campo(area,t,'',k==='texto'?'textarea':'text');
    if (busca) {
     campos.resultado=campo(area,rotulosBusca.resultado,'','select',[['','Relato livre'],['negativo','Negativo no recorte conferido']]);
     campos.controle=campo(area,rotulosBusca.controle);
     campos.escopo=campo(area,rotulosBusca.escopo);
     const cobertura=opcoes(area,'Cobertura por intervalo (opcional)');
     el(cobertura,'small','Informe imagens como 1–2, 4. Em listas numéricas, o diário pode sugerir onde retomar.');
     for (const [chave, rotulo] of Object.entries(rotulosIntervalo)) {
      campos[chave]=campo(cobertura,rotulo,'',chave==='total_imagens'?'number':'text');
     }
     campos.total_imagens.min='1';
     campos.justificativa_repeticao=campo(area,rotulosBusca.justificativa_repeticao);
    }
    botao(area,'Registrar no diário',()=>{
     registrar(Memoria.registrar(projetoAtivo(),tipo.value,Object.fromEntries(Object.entries(campos).map(([k,v])=>[k,v.value]))));
     painel('Diário');boas();
    },'principal');
   }
  };tipo.onchange();
 }
 function notas(box){
  const projeto=projetoAtivo();
  el(box,'p','Base ativa · '+projeto.base);
  const rel=el(box,'details');el(rel,'summary','Consultar os cinco índices');
  for(const [k,v] of Memoria.indices(projeto)){
   const t=el(rel,'details');el(t,'summary',k);el(t,'pre',v);
  }
  const opcoes=['RETOMADA.md','PENDENCIAS.md','DECISOES.md','ENTREGAS.md'];
  const sel=campo(box,'Nota do projeto',opcoes[0],'select',opcoes.map(x=>[x,x]));
  const texto=campo(box,'Conteúdo','','textarea');texto.rows=7;
  sel.onchange=()=>{texto.value=dec.decode(projeto.arquivos.get(sel.value)||new Uint8Array())};sel.onchange();
  botao(box,'Registrar nota',()=>{
   if(!texto.value.trim())throw Error('Escreva uma nota antes de registrar.');
   registrar(new Map([[sel.value,enc.encode(texto.value)]]));painel('Retomada');boas();
  },'principal');
  botao(box,'Conferir última versão salva',()=>{
   out.textContent=Memoria.retomar(state.projeto);
  });
  const out=el(box,'pre');
 }
 const temas = { filiacao:'Filiação', identidade:'Identidade', casamento:'Casamento', origem:'Origem',
  migracao:'Migração', nacionalidade:'Nacionalidade' };

 function investigar(box) {
  const {achados, total, truncado} = Investigacao.analisar(state.dados);
  const pessoas = new Map(state.dados.pessoas.map(p => [p.id, p.nome]));
  const fontes = new Map((state.dados.documentos || []).map(d => [d.id, d]));
  const tipos = {contradicao_documental:'Conflitos', citacao_contraria:'Citações contrárias',
   cronologia:'Datas incompatíveis', homonimos:'Homônimos', grafias_historicas:'Grafias para busca'};
  el(box, 'h3', 'O que vale conferir?');
  el(box, 'small', 'A triagem usa os campos da árvore. Não lê imagens ou textos livres e não muda vínculos.');
  if (!total) {
   el(box, 'p', 'Nenhum alerta ou grafia sugerida nos campos examinados. Ainda é preciso comparar as fontes.');
   return;
  }
  if (truncado) el(box, 'p', 'Mostrando os primeiros ' + achados.length + ' de ' + total +
   ' itens, com prioridade para conflitos. A triagem está incompleta.');
  const filtros = el(box, 'div', '', 'linha');
  const tipo = campo(filtros, 'Tipo de revisão', '', 'select', [['', 'Todos'],
   ...Object.entries(tipos).filter(([k]) => achados.some(a => a.tipo === k))]);
  const busca = campo(filtros, 'Nome ou ID');
  const status = el(box, 'small');
  status.setAttribute('role', 'status');
  const lista = el(box, 'div', '', 'detalhes');
  const mais = botao(box, 'Mostrar mais', () => desenhar(false));
  const normal = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const pessoa = id => [pessoas.get(id), id].filter(Boolean).join(' · ');
  const porId = new Map(state.dados.pessoas.map(p => [p.id,p]));
  const linguas = {de:'alemão', it:'italiano', pl:'polonês', pt:'português'};
  let vistos;
  function desenhar(reiniciar = true) {
   if (reiniciar) { lista.replaceChildren(); vistos = 0 }
   const q = normal(busca.value);
   const itens = achados.filter(a => (!tipo.value || a.tipo === tipo.value) &&
    (!q || a.pessoas.some(id => normal(pessoa(id)).includes(q))));
   const inicio = vistos;
   for (const a of itens.slice(vistos, vistos + 10)) {
    const ids = q ? a.pessoas.filter(id => normal(pessoa(id)).includes(q))
     .concat(a.pessoas.filter(id => !normal(pessoa(id)).includes(q))) : a.pessoas;
    const item = opcoes(lista, pessoas.get(ids[0]) + ' · ' + a.titulo);
    el(item, 'b', ids.slice(0, 12).map(pessoa).join(' / ') + (ids.length > 12 ? ' e mais ' + (ids.length-12) : ''));
    el(item, 'p', a.motivo);
    const ficha = porId.get(a.pessoas[0]);
    const fato = /^fatos\[(\d+)\]$/.exec(a.evento);
    const evento = fato ? ficha?.fatos?.[Number(fato[1])] : ficha?.[a.evento];
    const afirmacao = evento?.afirmacoes?.find(c => c.campo === a.campo);
    if (afirmacao) {
     el(item,'b', 'Afirmação · ' + afirmacao.texto);
     if (a.campo === 'data' && evento.ano) el(item,'small','Ano na ficha · ' + evento.ano);
     for (const c of afirmacao.citacoes || []) {
      const papel = {apoio:'Apoio',contraria:'Objeção',contexto:'Contexto'}[c.papel];
      el(item,'p',[papel, c.doc, c.localizador, c.trecho].filter(Boolean).join(' · '));
     }
    }
    if (a.tipo === 'cronologia' || a.tipo === 'homonimos') {
     for (const id of ids.slice(0,12)) {
      const p = porId.get(id);
      const datas = [['Nascimento',p.nasc],['Óbito',p.morte]].filter(([,ev]) => ev?.ano || ev?.texto)
       .map(([rotulo,ev]) => rotulo + ' · ' + (ev.texto || ev.ano));
      if (datas.length) el(item,'small',[p.nome,...datas].join(' · '));
     }
    }
    if (a.variantes?.length) el(item, 'p', a.variantes.map(v => v.nome + ' (' + linguas[v.idioma] + ')').join(' · '));
    for (const id of a.fontes.slice(0,20)) {
     const doc = fontes.get(id);
     const detalhes = opcoes(item, [doc?.titulo, id].filter(Boolean).join(' · '));
     el(detalhes, 'b', doc?.onde || 'Localizador pendente');
     el(detalhes, 'p', doc?.lido || 'Leitura pendente');
    }
    if (a.fontes.length > 20) el(item,'small','Outras fontes nas fichas · ' + (a.fontes.length - 20));
    for (const teste of a.proximosTestes) el(item, 'p', teste.texto);
    botao(item, 'Preparar campanha', () => painel('Campanhas', {nova:true,
     pergunta: [pessoa(ids[0]), a.titulo, a.proximosTestes[0]?.texto].filter(Boolean).join(' · ')}));
    if (!vistos) item.parentNode.open = true;
    vistos++;
   }
   status.textContent = !itens.length ? 'Nenhum item corresponde aos filtros.' :
    itens.length === 1 ? '1 item nesta seleção' : vistos + ' de ' + itens.length + ' itens nesta seleção';
   mais.hidden = vistos >= itens.length;
   if (!reiniciar) lista.children[inicio]?.querySelector('summary').focus();
  }
  tipo.onchange = busca.oninput = () => desenhar();
  desenhar();
 }

 function porRamo(box, todas) {
  const resumo = Campanhas.paralelas(todas);
  const area = opcoes(box, 'Investigar em paralelo · ' + resumo.lote.length);
  el(area, 'small', 'Até quatro ramos por rodada. Cada canal externo recebe uma tarefa. Compare com o diário antes de consultar. A oficina não envia pesquisas.');
  if (!resumo.lote.length) el(area,'p','Sem tarefas independentes disponíveis. Confira as revisões e pendências em cada campanha.');
  for (const {nome, objetivo, tarefa:t} of resumo.lote) {
   el(area,'b', t.ramo + ' · ' + t.canal);
   el(area,'p', objetivo);
   el(area,'p', t.acao + ' ' + t.teste);
   botao(area,'Abrir tarefa · ' + t.id, () => painel('Campanhas', {nome, ramo:t.ramo, tarefa:t.id}));
  }
  if (resumo.repetidas.length) {
   const repetidas = opcoes(area,'Consultas repetidas · ' + resumo.repetidas.length);
   for (const t of resumo.repetidas) el(repetidas,'p', [t.ramo, todas.get(t.nome).fila.objetivo, t.id,
    t.registrada ? 'Já registrada em outra campanha' : 'Consulta equivalente na fila'].join(' · '));
  }
  for (const t of resumo.alternativas) {
   const vias = opcoes(area, 'Outra via · ' + t.ramo + ' · ' + t.id);
   el(vias, 'b', t.objetivo);
   for (const rota of t.rotas) el(vias,'p',rota.acao + ' ' + rota.teste);
  }
 }

 function novaCampanha(area, projeto, dir, pergunta = '') {
  const tema = campo(area, 'Tema', Campanhas.temas[0], 'select', Campanhas.temas.map(t => [t, temas[t]]));
  const extras = opcoes(area, 'Combinar com outros temas');
  const checks = Campanhas.temas.map(t => {
   const label = el(extras, 'label', '', 'opcao');
   const incluir = el(label, 'input');
   incluir.type = 'checkbox';
   label.append(document.createTextNode(temas[t]));
   return [t, incluir];
  });
  tema.onchange = () => {
   for (const [t, check] of checks) check.parentNode.hidden = t === tema.value;
  };
  tema.onchange();
  const objetivo = campo(area, 'Pergunta', pergunta), recorte = campo(area, 'Local e período'), ramo = campo(area, 'Ramo');
  el(area, 'small', 'O plano sugere consultas. A oficina não acessa acervos por você.');
  const montar = () => Campanhas.gerar({
   temas: [...new Set([tema.value, ...checks.filter(([, c]) => c.checked).map(([t]) => t)])],
   objetivo: objetivo.value, recorte: recorte.value, ramo: ramo.value,
  });
  const previa = opcoes(area, 'Conferir o plano antes de criar');
  const etapas = el(previa, 'div', '', 'detalhes');
  botao(previa, 'Mostrar etapas', () => {
   const fila = montar();
   etapas.replaceChildren();
   for (const t of fila.tarefas) {
    el(etapas, 'b', t.id + ' · ' + t.canal);
    el(etapas, 'p', t.acao + ' ' + t.teste);
   }
  });
  area.addEventListener('input', () => etapas.replaceChildren());
  botao(area, 'Planejar campanha', () => {
   const fila = montar();
   const id = crypto.getRandomValues(new Uint32Array(2)).join('-');
   const pasta = dir + 'campanha-' + id + '/';
   if ([...projeto.arquivos.keys()].some(k => k.startsWith(pasta))) throw Error('Pasta de campanha já existente.');
   const nome = pasta + 'fila.json';
   registrar(new Map([[nome, enc.encode(JSON.stringify(fila, null, 2) + '\n')]]));
   painel('Campanhas', { nome });
   boas();
  }, 'principal');
 }

 function mostrarPlano(area, plano, registros) {
  el(area, 'h3', 'Próximo passo · ' + plano.decisao.replaceAll('_', ' '));
  el(area, 'p', plano.balanco + ' · ' + registros.length + (registros.length === 1 ? ' registro' : ' registros'));
  if (plano.canais_suspensos.length) el(area, 'p', 'Canais suspensos no projeto · ' + plano.canais_suspensos.join(', '));
  for (const item of plano.revisoes) {
   el(area, 'b', 'Revisar · ' + item.id);
   el(area, 'p', [item.evidencia.nota, item.evidencia.fonte, item.teste].filter(Boolean).join(' · '));
  }
  for (const item of plano.lote) {
   el(area, 'b', item.id + ' · ' + item.canal);
   el(area, 'p', item.acao + ' ' + item.teste);
   const motivos = plano.prioridade_por_obstaculo[item.id];
   if (Array.isArray(motivos)) el(area, 'small', 'Prioridade por dificuldade em ' + motivos.join(', ') + '.');
  }
  if (plano.aguardam_outro_lote) el(area, 'small', 'Tarefas para outro lote · ' + plano.aguardam_outro_lote);
  for (const [id, origem] of Object.entries(plano.invalidados)) {
   el(area, 'p', 'Reavaliar ' + id + ' após reabertura de ' + origem + '.');
  }
  if (plano.bloqueios_a_rever.length) {
   el(area, 'p', 'Verifique se há outra fonte autorizada para ' + plano.bloqueios_a_rever.join(', ') + '.');
  }
  if (Object.keys(plano.rotas_a_conferir).length) {
   el(area, 'h3', 'Alternativas a conferir');
   el(area, 'small', 'Compare com o diário antes de iniciar outra consulta.');
   for (const [id, rotas] of Object.entries(plano.rotas_a_conferir)) {
    const vias = opcoes(area, 'Alternativas para ' + id + ' · ' + rotas.length);
    for (const rota of rotas) {
     const { acao, teste } = plano.estrategias[rota];
     el(vias, 'b', rota);
     el(vias, 'p', acao + ' ' + teste);
    }
   }
  }
  const detalhes = opcoes(area, 'Ver decisões e condições');
  for (const [id, motivo] of Object.entries(plano.condicionais)) el(detalhes, 'p', id + ' · ' + motivo);
  for (const item of registros) {
   el(detalhes, 'b', [item.data, item.id, item.resultado].filter(Boolean).join(' · '));
   el(detalhes, 'p', [item.nota, item.fonte, item.controle, item.revisao].filter(Boolean).join(' · '));
  }
  el(opcoes(detalhes, 'Dados completos do plano'), 'pre', JSON.stringify({ registros, plano }, null, 2));
 }

 function campanhas(box, preferencia) {
  const projeto = projetoAtivo(), dir = projeto.manifesto.diario + '/campanhas/';
  const filas = [...projeto.arquivos.keys()].filter(k =>
   k.startsWith(dir) && k.endsWith('/fila.json') && k.slice(dir.length).split('/').length === 2);
  const todas = new Map(filas.map(k => {
   const fila = Verificar.lerDados(dec.decode(projeto.arquivos.get(k)));
   const log = k.slice(0, -9) + 'decisoes.jsonl';
   return [k, { fila, log, registros: Memoria.ler(projeto, log) }];
  }));
  const suspensos = Campanhas.suspensoes(todas.values());
  if (filas.length) porRamo(box, todas);
  const options = filas.map(k => [k, todas.get(k).fila.objetivo]);
  const select = campo(box, 'Campanha', preferencia.nova ? '' : preferencia.nome || filas[0] || '', 'select', [...options, ['', 'Criar campanha…']]);
  const area = el(box, 'section', '', 'detalhes');
  select.onchange = acao(() => {
   area.replaceChildren();
   const nome = select.value;
   if (!nome) return novaCampanha(area, projeto, dir, preferencia.pergunta);
   const { fila, log, registros } = todas.get(nome);
   const ramos = [...new Set(fila.tarefas.map(item => item.ramo))].map(r => [r, r]);
   if (fila.temas?.length) el(area, 'small', fila.temas.map(t => temas[t] || t).join(' · '));
   const atual = nome === preferencia.nome ? preferencia : {};
   const filtros = el(area, 'div', '', 'linha');
   const ramo = campo(filtros, 'Filtrar por ramo', atual.ramo || '', 'select', [['', 'Todos os ramos'], ...ramos]);
   const limite = campo(filtros, 'Limite do lote', atual.limite || 3, 'number');
   limite.min = '1';
   const corpo = el(area, 'section', '', 'detalhes');
   function calcular() {
    const foco = ramo.value || null, quantidade = Number(limite.value);
    corpo.replaceChildren();
    if (!Number.isSafeInteger(quantidade) || quantidade < 1) throw Error('Escolha um limite inteiro positivo.');
    const plano = Campanhas.decidir(fila, registros, quantidade, foco, suspensos);
    const tarefas = Campanhas.tarefasDoRamo(fila, foco);
    mostrarPlano(corpo, plano, registros);
    const inicial = tarefas.find(t => t.id === atual.tarefa)?.id || plano.revisoes[0]?.id || plano.lote[0]?.id || tarefas[0].id;
    const tarefa = campo(corpo, 'Tarefa', inicial, 'select', tarefas.map(t => [t.id, t.id + ' · ' + t.canal]));
    const resultado = campo(corpo, 'Resultado', Campanhas.resultados[0], 'select', Campanhas.resultados.map(x => [x, x]));
    const nota = campo(corpo, 'Justificativa'), fonte = campo(corpo, 'Fonte ou registro do bloqueio');
    const controle = campo(corpo, 'Controle do resultado negativo'), revisao = campo(corpo, 'Revisão independente');
    botao(corpo, 'Registrar resultado', () => {
     if (Number(limite.value) !== quantidade || (ramo.value || null) !== foco) throw Error('Confira o lote atualizado.');
     const item = Campanhas.registrar(fila, registros, { id: tarefa.value, resultado: resultado.value,
      nota: nota.value, fonte: fonte.value, controle: controle.value, revisao: revisao.value }, suspensos);
     registrar(new Map([[log, Memoria.adicionar(projeto, log, item)]]));
     painel('Campanhas', { nome, ramo: foco, limite: quantidade });
     boas();
    }, 'principal');
   }
   ramo.onchange = limite.onchange = acao(calcular);
   calcular();
  });
  select.onchange();
 }
 $('pesquisar').onclick=acao(()=>painel());
})();
