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
  const codigo = valor => typeof valor === 'string' && /^[a-f0-9]{32}$/.test(valor);
  const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const chavesOrigem = ['versao', 'projeto', 'revisao', 'recorte', 'operacao', 'colecao', 'id'];
  const limite = 256 * 1024;

  function exigir(ok, mensagem) {
    if (!ok) throw Error(mensagem);
  }

  function origem({ indice }) {
    exigir(indice && texto(indice.projeto) && texto(indice.revisao), 'Abra um projeto com revisão.');
    return { versao: 2, projeto: indice.projeto, revisao: indice.revisao };
  }

  function registro(dados, colecao, id) {
    exigir(typeof colecao === 'string' && Object.hasOwn(rotulos, colecao) && texto(id),
      'Selecione uma pessoa ou fonte.');
    const lista = dados[colecao] || [];
    const itens = lista.filter(x => x.id === id);
    exigir(itens.length === 1, 'ID ausente ou ambíguo na coleção.');
    return itens[0];
  }

  function chavesExatas(obj, chaves) {
    return objeto(obj) && Object.keys(obj).length === chaves.length && chaves.every(k => Object.hasOwn(obj, k));
  }

  function campoEditavel(item, colecao, campo, cego) {
    return typeof campo === 'string' && Object.hasOwn(rotulos[colecao], campo) &&
      (!cego || campo === 'transcricao' || campo === 'lido') &&
      (item[campo] === undefined || typeof item[campo] === 'string');
  }

  function permissoes(item, colecao, lista, cego) {
    exigir(Array.isArray(lista) && lista.length <= Object.keys(rotulos[colecao]).length &&
      new Set(lista).size === lista.length && lista.every(campo => campoEditavel(item, colecao, campo, cego)),
    'Confira os campos permitidos para alteração.');
  }

  function contexto(projeto, { colecao, id, campos = [], permitidos = [], pergunta, cobertura = '', teste = '', cego = false }) {
    const item = registro(projeto.dados, colecao, id);
    exigir(texto(pergunta) && (!cobertura || texto(cobertura)) && (!teste || texto(teste)), 'Informe uma pergunta e confira os textos.');
    exigir(typeof cego === 'boolean' && Array.isArray(campos), 'Confira a seleção.');
    exigir(!cego || colecao === 'documentos', 'Para leitura cega, selecione uma fonte.');
    permissoes(item, colecao, permitidos, cego);
    const recorte = novoCodigo();
    const operacao = cego ? 'leitura-cega' : 'editar';
    const base = { ...origem(projeto), recorte, operacao, colecao, id: cego ? 'fonte-' + recorte : id };
    const exportavel = { ...base, pergunta, permitidos: [...permitidos] };
    if (!cego) {
      if (cobertura) exportavel.cobertura = cobertura;
      if (teste) exportavel.teste = teste;
      exportavel.campos = {};
      for (const campo of campos) {
        exigir(typeof campo === 'string' && Object.hasOwn(rotulos[colecao], campo) &&
          texto(item[campo]), 'Escolha somente campos de texto preenchidos.');
        exportavel.campos[campo] = item[campo];
      }
    }
    const comprovante = { ...base, alvo: id, permitidos: [...permitidos] };
    // Integrações 4.0 serializavam diretamente o retorno. Só o recorte pode
    // sair por JSON, cópia enumerável ou structuredClone, inclusive na leitura cega.
    return Object.defineProperties({ ...exportavel }, {
      contexto: { value: exportavel },
      comprovante: { value: comprovante },
    });
  }

  function conferirOrigem(base, outra) {
    exigir(outra.projeto === base.projeto, 'A proposta ou o comprovante pertence a outro projeto.');
    exigir(outra.revisao === base.revisao, 'A revisão mudou. Prepare um novo contexto.');
  }

  function conferirComprovante(projeto, comprovante) {
    const base = origem(projeto);
    exigir(chavesExatas(comprovante, [...chavesOrigem, 'alvo', 'permitidos']) &&
      comprovante.versao === base.versao && codigo(comprovante.recorte), 'Abra o comprovante local guardado ao preparar o contexto.');
    conferirOrigem(base, comprovante);
    const { operacao, colecao, id, alvo, recorte, permitidos } = comprovante;
    const cego = operacao === 'leitura-cega';
    exigir(cego ? colecao === 'documentos' && id === 'fonte-' + recorte : operacao === 'editar' && id === alvo,
      'Confira a operação e o registro do comprovante local.');
    const item = registro(projeto.dados, colecao, alvo);
    permissoes(item, colecao, permitidos, cego);
  }

  // Uma proposta tem um alvo e uma operação. A revisão devolve uma cópia, sem alterar a sessão.
  function revisar(projeto, proposta, comprovante) {
    const base = origem(projeto);
    exigir(chavesExatas(proposta, [...chavesOrigem, 'campos', 'justificativa']) && proposta.versao === base.versao,
      'Formato ou versão de proposta incompatível. Use a proposta de um novo contexto.');
    conferirOrigem(base, proposta);
    exigir(!projeto.perfil, 'Preserve o perfil aprovado. Uma mudança na base exige nova revisão editorial.');
    conferirComprovante(projeto, comprovante);
    exigir(chavesOrigem.every(k => proposta[k] === comprovante[k]), 'A proposta não corresponde ao recorte conferido localmente.');
    const { colecao, alvo: id, permitidos } = comprovante;
    const { campos, justificativa } = proposta;
    exigir(objeto(campos) && texto(justificativa), 'Confira os campos e a justificativa.');
    let dados = structuredClone(projeto.dados);
    const alvo = registro(dados, colecao, id);
    const diferencas = [];
    for (const [campo, depois] of Object.entries(campos)) {
      exigir(permitidos.includes(campo) && texto(depois), 'A proposta contém um campo ou valor não permitido pelo recorte.');
      const antes = alvo[campo];
      if (antes === depois) continue;
      diferencas.push({ colecao, id, campo, antes, depois });
      alvo[campo] = depois;
    }
    exigir(diferencas.length, 'A proposta não altera a ficha.');
    Nucleo.reabrirAfirmacoes(projeto.dados, dados);
    dados = Nucleo.preservarNomesReservados(projeto.dados, dados);
    const { erros, avisos } = Nucleo.conferir(dados);
    exigir(!erros.length, erros.join('\n'));
    return { dados, diferencas, avisos, impactos: Reconciliar.comparar(projeto.dados, dados) };
  }

  globalThis.Agente = Object.freeze({ contexto, revisar });
  if (!globalThis.Oficina) return;
  const { $, abrir, acao, campo, el, botao, state, dialog, avisar, download, marcar, mostrar } = Oficina;
  const comprovantesLocais = new WeakMap();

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
        const item = registro(dados, colecao, alvo.value), checks = [], autorizacoes = [];
        const identificado = el(selecao, 'p', (item.nome || item.titulo) + ' · ' + item.id);
        identificado.style.overflowWrap = 'anywhere';
        if (cego) el(selecao, 'small', 'O JSON contém a pergunta, os códigos e os nomes dos campos que podem ser alterados. Escreva sem sugerir a resposta. Escolha a imagem separadamente.');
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
        el(selecao, 'small', 'Escolha separadamente os campos em que aceita uma proposta de alteração. Para só consultar, deixe todos sem marca.');
        for (const [k, nome] of Object.entries(rotulos[colecao])) {
          if (!campoEditavel(item, colecao, k, cego)) continue;
          const label = el(selecao, 'label', '', 'opcao'), check = el(label, 'input');
          check.type = 'checkbox';
          label.append(document.createTextNode('Permitir alterar ' + nome));
          autorizacoes.push([k, check]);
        }
        const pergunta = campo(selecao, 'Pergunta');
        const cobertura = !cego && campo(selecao, 'O que já foi consultado (opcional)');
        const teste = !cego && campo(selecao, 'O que distinguiria as hipóteses (opcional)');
        const selecionados = lista => lista.filter(([, c]) => c.checked).map(([k]) => k);
        const selecoes = () => ({ colecao, id: alvo.value, cego, pergunta: pergunta.value,
          cobertura: cobertura?.value, teste: teste?.value, campos: selecionados(checks), permitidos: selecionados(autorizacoes) });
        botao(selecao, 'Conferir contexto', () => {
          const opcoes = selecoes(), selecaoConferida = JSON.stringify(opcoes);
          const { contexto: recorte, comprovante } = contexto(projeto, opcoes);
          const json = JSON.stringify(recorte, null, 2);
          const conferirSelecao = () => exigir(projeto === state.projeto && !state.pendente &&
            selecaoConferida === JSON.stringify(selecoes()), 'A seleção mudou. Confira o contexto novamente.');
          if (comprovante.permitidos.length) {
            if (!comprovantesLocais.has(projeto)) comprovantesLocais.set(projeto, new Map());
            comprovantesLocais.get(projeto).set(comprovante.recorte, comprovante);
          }
          previa.replaceChildren();
          el(previa, 'pre', json);
          botao(previa, 'Baixar contexto', () => {
            conferirSelecao();
            download(json, 'application/json', 'Contexto-privado.json');
            el(previa, 'small', 'Download solicitado. Confira o arquivo antes de compartilhá-lo.');
          }, 'principal');
          if (comprovante.permitidos.length) {
            el(previa, 'small', 'Para revisar em outra sessão, guarde o comprovante local separado. Compartilhe apenas o contexto.');
            botao(previa, 'Baixar comprovante local', () => {
              conferirSelecao();
              download(JSON.stringify(comprovante, null, 2), 'application/json', 'Comprovante-local-do-contexto.json');
            });
          }
        });
        const previa = el(selecao, 'div', '', 'detalhes');
        selecao.oninput = () => previa.replaceChildren();
      };
    };
    tipo.onchange();
  }

  function receber(area) {
    el(area, 'small', 'Use uma proposta JSON da skill Ancestrama. Confira a fonte original e cada diferença antes de aplicar.');
    const local = campo(area, 'Abrir comprovante local', '', 'file');
    local.accept = '.json,application/json';
    el(area, 'small', 'Se preparou o recorte em outra sessão, abra aqui a cópia confiável que você guardou.');
    const estadoLocal = el(area, 'p');
    estadoLocal.setAttribute('role', 'status');
    let localLido, vezLocal = 0;
    const arquivo = campo(area, 'Abrir proposta local', '', 'file');
    arquivo.accept = '.json,application/json';
    const textoJSON = campo(area, 'Proposta JSON', '', 'textarea');
    let leitura = 0;
    textoJSON.oninput = () => { leitura++; previa.replaceChildren() };
    local.onchange = acao(async () => {
      const file = local.files[0];
      if (!file) return;
      local.value = '';
      const vez = ++vezLocal, projeto = state.projeto;
      previa.replaceChildren();
      localLido = null;
      estadoLocal.textContent = '';
      exigir(file.size <= limite, 'Use um comprovante local de até 256 KiB.');
      const json = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (vez !== vezLocal || !area.isConnected || projeto !== state.projeto) return;
      let comprovante;
      try { comprovante = Verificar.lerDados(json) } catch { throw Error('Confira o JSON do comprovante guardado localmente.') }
      conferirComprovante(projeto, comprovante);
      localLido = comprovante;
      estadoLocal.textContent = 'Comprovante local aberto. Compare agora a proposta.';
    });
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
      const comprovante = localLido === undefined ? comprovantesLocais.get(projeto)?.get(proposta?.recorte) : localLido;
      const { diferencas, avisos, impactos } = revisar(projeto, proposta, comprovante);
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
      el(previa, 'h3', 'Impactos a conferir');
      el(previa, 'b', 'Pessoas a rever');
      const nomes = new Map(projeto.dados.pessoas.map(pessoa => [pessoa.id, pessoa.nome]));
      const pessoas = impactos.caminhos_a_rever.map(id => `${nomes.get(id)} · ${id}`);
      const capitulos = impactos.capitulos_a_reler.map(c => `${c.numero}. ${c.titulo}`);
      el(previa, 'p', pessoas.join(', ') || 'Nenhuma ficha relacionada.');
      el(previa, 'b', 'Capítulos a reler');
      el(previa, 'p', capitulos.join(', ') || 'Nenhum capítulo relacionado.');
      el(previa, 'small', 'Confira se os textos podem circular. A alteração ficará na sessão até salvar uma nova cópia privada.');
      const vez = vezLocal;
      botao(previa, 'Aplicar proposta', () => {
        exigir(projeto === state.projeto && !state.pendente && json === textoJSON.value && vez === vezLocal,
          'A proposta ou a base mudou. Confira novamente.');
        const { dados } = revisar(state.projeto, proposta, comprovante);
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
