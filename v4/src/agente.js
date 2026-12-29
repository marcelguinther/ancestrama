// Troca local de dados. O contexto é uma lista de campos permitidos, nunca a matriz inteira.
(function () {
  'use strict';

  const rotulos = {
    pessoas: { nome: 'Nome', resumo: 'Resumo da ficha' },
    documentos: { titulo: 'Título da fonte', onde: 'Acervo, livro ou página', lido: 'Leitura do registro',
      transcricao: 'Transcrição', explicacao: 'Explicação' },
  };
  const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const texto = x => typeof x === 'string' && x.trim() && x.length <= 32000;
  const limite = 256 * 1024;

  function exigir(ok, mensagem) {
    if (!ok) throw Error(mensagem);
  }

  function origem({ indice }) {
    exigir(indice && texto(indice.projeto) && texto(indice.revisao), 'Abra um projeto com revisão.');
    return { versao: 1, projeto: indice.projeto, revisao: indice.revisao };
  }

  function registro(dados, colecao, id) {
    exigir(typeof colecao === 'string' && Object.hasOwn(rotulos, colecao) && texto(id),
      'Selecione uma pessoa ou fonte.');
    const lista = dados[colecao] || [];
    const itens = lista.filter(x => x.id === id);
    exigir(itens.length === 1, 'ID ausente ou ambíguo na coleção.');
    return itens[0];
  }

  function contexto(projeto, { colecao, id, campos = [], pergunta, cobertura = '', teste = '', cego = false }) {
    const item = registro(projeto.dados, colecao, id);
    exigir(texto(pergunta) && (!cobertura || texto(cobertura)) && (!teste || texto(teste)), 'Informe uma pergunta e confira os textos.');
    exigir(typeof cego === 'boolean' && Array.isArray(campos), 'Confira a seleção.');
    const recorte = { ...origem(projeto), operacao: 'editar', colecao, id, pergunta };
    if (cego) {
      // A posição serve apenas como pseudônimo no conjunto imutável desta revisão.
      exigir(colecao === 'documentos', 'Para leitura cega, selecione uma fonte.');
      recorte.operacao = 'leitura-cega';
      recorte.id = 'fonte-' + (projeto.dados.documentos.indexOf(item) + 1);
      return recorte;
    }
    if (cobertura) recorte.cobertura = cobertura;
    if (teste) recorte.teste = teste;
    recorte.campos = {};
    for (const campo of campos) {
      exigir(typeof campo === 'string' && Object.hasOwn(rotulos[colecao], campo) &&
        texto(item[campo]), 'Escolha somente campos de texto preenchidos.');
      recorte.campos[campo] = item[campo];
    }
    return recorte;
  }

  // Uma proposta tem um alvo e uma operação. A revisão devolve uma cópia, sem alterar a sessão.
  function revisar(projeto, proposta) {
    const base = origem(projeto);
    const chaves = ['versao', 'projeto', 'revisao', 'operacao', 'colecao', 'id', 'campos', 'justificativa'];
    exigir(objeto(proposta) && Object.keys(proposta).length === chaves.length &&
      chaves.every(k => Object.hasOwn(proposta, k)) && proposta.versao === base.versao, 'Formato ou versão de proposta incompatível.');
    exigir(proposta.projeto === base.projeto, 'A proposta pertence a outro projeto.');
    exigir(proposta.revisao === base.revisao, 'A revisão mudou. Prepare um novo contexto.');
    exigir(!projeto.perfil, 'Preserve o perfil aprovado. Uma mudança na base exige nova revisão editorial.');
    const { operacao, colecao, campos, justificativa } = proposta;
    exigir(objeto(campos) && texto(justificativa), 'Confira os campos e a justificativa.');
    let id = proposta.id;
    if (operacao === 'leitura-cega') {
      exigir(colecao === 'documentos' && typeof id === 'string' && /^fonte-[1-9]\d*$/.test(id) &&
        Object.keys(campos).every(k => k === 'transcricao' || k === 'lido'), 'Proposta de leitura cega inválida.');
      id = projeto.dados.documentos?.[Number(id.slice(6)) - 1]?.id;
    } else exigir(operacao === 'editar', 'Operação de proposta não permitida.');
    const dados = structuredClone(projeto.dados);
    const alvo = registro(dados, colecao, id);
    const diferencas = [];
    for (const [campo, depois] of Object.entries(campos)) {
      exigir(Object.hasOwn(rotulos[colecao], campo) && texto(depois), 'A proposta contém um campo ou valor não permitido.');
      const antes = alvo[campo];
      exigir(antes === undefined || typeof antes === 'string', 'O campo contém dados estruturados. Preserve o original.');
      if (antes === depois) continue;
      diferencas.push({ colecao, id, campo, antes, depois });
      alvo[campo] = depois;
    }
    exigir(diferencas.length, 'A proposta não altera a ficha.');
    const { erros, avisos } = Nucleo.conferir(dados);
    exigir(!erros.length, erros.join('\n'));
    return { dados, diferencas, avisos };
  }

  globalThis.Agente = Object.freeze({ contexto, revisar });
  if (!globalThis.Oficina) return;
  const { $, abrir, acao, campo, el, botao, state, dialog, avisar, download, marcar, mostrar } = Oficina;

  function painel(modo = 'Preparar contexto') {
    const box = abrir('Assistente');
    if (state.pendente) {
      el(box, 'p', 'Salve o projeto privado antes de continuar. Assim a proposta fica vinculada à revisão correta.');
      botao(box, 'Salvar projeto privado', () => $('salvar').click(), 'principal');
      return;
    }
    el(box, 'p', 'Área privada. Nada é enviado. Você decide se quer compartilhar o recorte e com quem.');
    const abas = el(box, 'div', '', 'botoes');
    for (const opcao of ['Preparar contexto', 'Revisar proposta']) {
      botao(abas, opcao, () => painel(opcao), modo === opcao ? 'selecionado' : 'contorno');
    }
    const area = el(box, 'section', '', 'detalhes');
    if (modo === 'Preparar contexto') preparar(area, state.projeto);
    else receber(area);
  }

  function preparar(area, projeto) {
    const { dados } = projeto;
    const tipo = campo(area, 'Tipo de registro', 'documentos', 'select',
      [['documentos', 'Fonte'], ['pessoas', 'Pessoa'], ['cego', 'Fonte para leitura cega']]);
    const selecao = el(area, 'div', '', 'detalhes');
    tipo.onchange = () => {
      selecao.replaceChildren();
      const cego = tipo.value === 'cego', colecao = cego ? 'documentos' : tipo.value;
      const opcoes = (dados[colecao] || []).map(item => [item.id, (item.nome || item.titulo) + ' · ' + item.id]);
      const alvo = campo(selecao, 'Registro', '', 'select', [['', 'Escolha um registro'], ...opcoes]);
      alvo.onchange = () => {
        while (selecao.lastChild !== alvo.parentNode) selecao.lastChild.remove();
        if (!alvo.value) return;
        const item = registro(dados, colecao, alvo.value), checks = [];
        if (cego) el(selecao, 'small', 'Apenas a pergunta e códigos de referência sairão no JSON. Escreva sem sugerir a resposta. Escolha a imagem separadamente.');
        else {
          el(selecao, 'small', 'Selecione somente os dados necessários. O ID também fará parte do arquivo.');
          for (const [k, nome] of Object.entries(rotulos[colecao])) {
            if (!texto(item[k])) continue;
            const label = el(selecao, 'label', '', 'opcao'), check = el(label, 'input');
            check.type = 'checkbox';
            label.append(document.createTextNode(nome));
            checks.push([k, check]);
          }
        }
        const pergunta = campo(selecao, 'Pergunta');
        const cobertura = !cego && campo(selecao, 'O que já foi consultado (opcional)');
        const teste = !cego && campo(selecao, 'O que distinguiria as hipóteses (opcional)');
        const montar = () => contexto(projeto, { colecao, id: alvo.value, cego, pergunta: pergunta.value,
          cobertura: cobertura?.value, teste: teste?.value, campos: checks.filter(([, c]) => c.checked).map(([k]) => k) });
        botao(selecao, 'Conferir contexto', () => {
          const json = JSON.stringify(montar(), null, 2);
          previa.replaceChildren();
          el(previa, 'pre', json);
          botao(previa, 'Baixar contexto', () => {
            exigir(projeto === state.projeto && !state.pendente && json === JSON.stringify(montar(), null, 2),
              'A seleção mudou. Confira o contexto novamente.');
            download(json, 'application/json', 'Contexto-privado.json');
            el(previa, 'small', 'Download solicitado. Confira o arquivo antes de compartilhá-lo.');
          }, 'principal');
        });
        const previa = el(selecao, 'div', '', 'detalhes');
        selecao.oninput = () => previa.replaceChildren();
      };
    };
    tipo.onchange();
  }

  function receber(area) {
    el(area, 'small', 'Use uma proposta JSON da skill Ancestrama. Confira a fonte original e cada diferença antes de aplicar.');
    const arquivo = campo(area, 'Abrir proposta local', '', 'file');
    arquivo.accept = '.json,application/json';
    const textoJSON = campo(area, 'Proposta JSON', '', 'textarea');
    let leitura = 0;
    textoJSON.oninput = () => { leitura++; previa.replaceChildren() };
    arquivo.onchange = acao(async () => {
      const file = arquivo.files[0];
      if (!file) return;
      arquivo.value = '';
      const seq = ++leitura;
      previa.replaceChildren();
      textoJSON.value = '';
      exigir(file.size <= limite, 'Use uma proposta de até 256 KiB.');
      const json = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (seq === leitura && area.isConnected) textoJSON.value = json;
    });
    botao(area, 'Conferir diferenças', () => {
      previa.replaceChildren();
      const json = textoJSON.value;
      exigir(json.length <= limite && new TextEncoder().encode(json).length <= limite, 'Use uma proposta de até 256 KiB.');
      let proposta;
      try { proposta = Verificar.lerDados(json) } catch { throw Error('Confira a proposta. O JSON é inválido ou contém campos repetidos.') }
      const projeto = state.projeto;
      const { diferencas, avisos } = revisar(projeto, proposta);
      const { colecao, id } = diferencas[0];
      const item = registro(projeto.dados, colecao, id);
      el(previa, 'h3', (item.nome || item.titulo) + ' · ' + id);
      el(previa, 'b', 'Justificativa do assistente');
      el(previa, 'p', proposta.justificativa);
      for (const d of diferencas) {
        el(previa, 'b', rotulos[colecao][d.campo]);
        el(previa, 'small', 'Antes');
        el(previa, 'pre', d.antes ?? '(sem valor)');
        el(previa, 'small', 'Depois');
        el(previa, 'pre', d.depois);
      }
      for (const aviso of avisos) el(previa, 'p', aviso);
      el(previa, 'small', 'Confira se os textos podem circular. A alteração ficará na sessão até salvar uma nova cópia privada.');
      botao(previa, 'Aplicar proposta', () => {
        exigir(projeto === state.projeto && !state.pendente && json === textoJSON.value,
          'A proposta ou a base mudou. Confira novamente.');
        const { dados } = revisar(state.projeto, proposta);
        dialog.close();
        marcar();
        mostrar(dados);
        avisar('Proposta aplicada na sessão. Confira a edição e salve o projeto privado.');
      }, 'principal');
    });
    const previa = el(area, 'section', '', 'detalhes');
  }
  $('assistente').onclick = acao(() => painel());
})();
