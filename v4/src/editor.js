'use strict';
(() => {
  const { $, el, campo, botao, abrir, dialog, state, mostrar, marcar, projetoAtivo, registrar } = Oficina;
  const niveis = [['', 'Sem classificação'], ['pista', 'Pista'], ['familia', 'Relato familiar'],
    ['provavel', 'Provável'], ['certo', 'Confirmado'], ['provado', 'Documentado']];
  const simNao = [['nao', 'Não'], ['sim', 'Sim']];
  const secoes = [
    ['pessoas', 'Pessoas', 'Pessoa', 'p'], ['documentos', 'Fontes', 'Fonte', 'd'],
    ['lugares', 'Lugares', 'Lugar', 'l'], ['livro', 'Capítulos', 'Capítulo'], ['capa', 'Livro'],
  ];
  let abertura = 0;

  function obrigatorio(input) {
    const v = input.value.trim();
    if (!v) {
      input.focus();
      throw Error('Preencha ' + input.getAttribute('aria-label').toLowerCase() + '.');
    }
    return v;
  }

  function lista(box, titulo, opcoes, iniciais = []) {
    const selecionados = new Set(iniciais || []);
    if (opcoes.length) {
      const bloco = el(box, 'details');
      const resumo = el(bloco, 'summary', titulo + ' · ' + selecionados.size);
      for (const [id, nome] of opcoes) {
        const rotulo = el(bloco, 'label', '', 'opcao'), c = el(rotulo, 'input');
        c.type = 'checkbox';
        c.checked = selecionados.has(id);
        rotulo.append(document.createTextNode(nome));
        c.onchange = () => {
          if (c.checked) selecionados.add(id);
          else selecionados.delete(id);
          resumo.textContent = titulo + ' · ' + selecionados.size;
        };
      }
    }
    return () => [...selecionados];
  }

  function gravar(obj, k, v) {
    if (v === '' || v == null || (Array.isArray(v) && !v.length)) delete obj[k];
    else obj[k] = v;
  }

  // As funções dos campos guardam referências e só escrevem diferenças.
  // A cada envio, restaure os objetos de trabalho sem trocar essas referências.
  // Os controles, inclusive arquivos escolhidos e linhas novas, ficam intactos.
  function restaurador(...objetos) {
    const originais = objetos.map(obj => Object.getOwnPropertyDescriptors(obj));
    return () => objetos.forEach((obj, i) => {
      for (const chave of Object.keys(obj)) if (!Object.hasOwn(originais[i], chave)) delete obj[chave];
      Object.defineProperties(obj, originais[i]);
    });
  }

  function idNovo(lista, prefixo) {
    let n = lista.length + 1;
    while (lista.some(x => x.id === prefixo + n)) n++;
    return prefixo + n;
  }

  function conversaoNumero(input) {
    if (input.validity.badInput || (input.value && !input.checkValidity())) {
      input.focus();
      throw Error('Confira ' + input.getAttribute('aria-label').toLowerCase() + '.');
    }
    return input.value === '' ? null : Number(input.value);
  }

  function editarValor(box, obj, chave, rotulo, tipo = 'text', opcoes, converter = i => i.value.trim()) {
    const input = campo(box, rotulo, obj[chave], tipo, opcoes);
    const anterior = input.value;
    return () => {
      if (input.value !== anterior || input.validity.badInput) gravar(obj, chave, converter(input));
    };
  }

  function editarLinhas(box, obj, chave, rotulo) {
    const inicial = Array.isArray(obj[chave]) ? obj[chave].join('\n') : '';
    const input = campo(box, rotulo, inicial, 'textarea');
    return () => {
      if (input.value !== inicial) gravar(obj, chave, input.value.split('\n').map(x => x.trim()).filter(Boolean));
    };
  }

  function editarLista(box, obj, chave, rotulo, opcoes) {
    const ler = lista(box, rotulo, opcoes, obj[chave]);
    const anterior = JSON.stringify(ler());
    return () => {
      const itens = ler();
      if (JSON.stringify(itens) !== anterior) gravar(obj, chave, itens);
    };
  }

  function editarSigilo(box, obj, rotulo = 'Acesso') {
    const anterior = obj.privado || obj.privada ? 'sim' : 'nao';
    const input = campo(box, rotulo, anterior, 'select',
      [['sim', 'Manter em sigilo'], ['nao', 'Aplicar regras da edição']]);
    return () => {
      if (anterior === input.value) return;
      delete obj.privada;
      gravar(obj, 'privado', input.value === 'sim' ? true : null);
    };
  }

  function revisar(box, obj, chave, rotulo, substituicao = null) {
    const anterior = obj[chave] === true ? 'sim' : 'nao';
    const input = campo(box, rotulo, anterior, 'select', simNao);
    substituicao?.addEventListener('input', () => { input.value = 'nao'; });
    return () => {
      if (anterior !== input.value) obj[chave] = input.value === 'sim';
    };
  }

  function bloco(box, titulo) {
    const details = el(box, 'details');
    el(details, 'summary', titulo);
    return details;
  }

  function repetidos(box, obj, chave, titulo, singular, formulario, novo = () => ({})) {
    const details = bloco(box, titulo), rows = el(details, 'div');
    const entradas = [];
    let mudou = false;
    function adicionar(item) {
      const row = el(rows, 'fieldset');
      const ler = formulario(row, item);
      const restaurar = restaurador(item);
      const entrada = { ler() { restaurar(); return ler(); } };
      entradas.push(entrada);
      botao(row, 'Remover ' + singular, () => {
        entradas.splice(entradas.indexOf(entrada), 1);
        row.remove();
        mudou = true;
      });
    }
    for (const item of obj[chave] || []) adicionar(item);
    botao(details, '+ ' + singular, () => {
      adicionar(novo());
      mudou = true;
    });
    return () => {
      if (mudou || entradas.length) gravar(obj, chave, entradas.map(x => x.ler()));
    };
  }

  function afirmacoes(box, ev, fontes, vinculo = false) {
    const tipos = vinculo ? [['vinculo','Parentesco']] : [['data','Data'],['local','Local'],['fato','Outro fato']];
    return repetidos(box, ev, 'afirmacoes', 'Por que sabemos disso?', 'afirmação', (b, a) => {
      if (a.rever) el(b, 'p', 'A fonte ou o dado mudou. Confira o trecho e o grau antes de aprovar esta leitura.');
      const campos = [
        editarValor(b, a, 'campo', 'O que está em análise?', 'select', tipos),
        editarValor(b, a, 'texto', 'Conclusão'),
        editarValor(b, a, 'nivel', 'Grau da afirmação', 'select', niveis.slice(1)),
        editarValor(b, a, 'motivo', 'Justificativa e conflitos', 'textarea'),
        editarValor(b, a, 'proximo', 'Próxima verificação'),
        repetidos(b, a, 'citacoes', 'Trechos e fontes', 'citação', (c, item) => {
          const editores = [
            editarValor(c, item, 'doc', 'Fonte já selecionada acima', 'select', [['','Escolha'], ...fontes]),
            editarValor(c, item, 'papel', 'Papel da fonte', 'select', [['apoio','Apoia'],['contraria','Contradiz'],['contexto','Contexto']]),
            editarValor(c, item, 'trecho', 'Trecho da fonte', 'textarea'),
            editarValor(c, item, 'localizador', 'Livro, folha ou imagem'),
            editarValor(c, item, 'origem', 'Ato de origem · mesmo código para cópias'),
            editarValor(c, item, 'informante', 'Informante, se conhecido · privado'),
          ];
          return () => { editores.forEach(f => f()); return item; };
        }, () => ({ papel: 'apoio' })),
      ];
      const aprovar = campo(b, 'Conferi estes trechos e a conclusão para a família', '', 'checkbox');
      aprovar.checked = a.revisado_circulacao === true && !a.rever;
      b.addEventListener('input', e => { if (e.target !== aprovar) aprovar.checked = false; });
      b.addEventListener('click', e => { if (e.target.closest('button')) aprovar.checked = false; });
      return () => {
        campos.forEach(f => f());
        a.citacoes ??= [];
        if (aprovar.checked) { a.revisado_circulacao = true; delete a.rever; }
        else delete a.revisado_circulacao;
        return a;
      };
    }, () => ({ campo: tipos[0][0], nivel: 'pista', citacoes: [] }));
  }

  function evento(box, ev, rotulo, locais, fontes, noMapa = false) {
    const linha = el(box, 'div', '', 'linha');
    const ano = editarValor(linha, ev, 'ano', rotulo + ' · ano', 'number', null, conversaoNumero);
    const lugar = editarValor(linha, ev, 'lugar', rotulo + ' · lugar', 'select', [['', 'Sem local'], ...locais]);
    const evidencia = noMapa ? () => {} : editarValor(linha, ev, 'nivel', 'Evidência', 'select', niveis);
    const data = editarValor(box, ev, 'texto', 'Texto ou justificativa de ' + rotulo.toLowerCase());
    const docs = editarLista(box, ev, 'docs', 'Fontes de ' + rotulo.toLowerCase(), fontes);
    const sigilo = editarSigilo(box, ev, 'Acesso ao evento');
    const prova = noMapa ? () => {} : afirmacoes(box, ev, fontes);
    return () => {
      for (const aplicar of [ano, lugar, evidencia, data, docs, sigilo, prova]) aplicar();
      return ev;
    };
  }

  function grafia(box, item, fontes) {
    const nome = campo(box, 'Grafia registrada', item.nome);
    const tipo = campo(box, 'Tipo de grafia', item.tipo || 'registro', 'select',
      [...new Set(['assinatura', 'registro', 'documentado', 'índice', 'possível', 'tradução', 'equivalente', 'busca', item.tipo])]
        .filter(Boolean).map(k => [k, k]));
    const fonte = campo(box, 'Fonte da grafia', item.doc, 'select', [['', 'Selecione uma fonte'], ...fontes]);
    const inicial = [nome.value, tipo.value, fonte.value];
    return () => {
      if (Object.keys(item).length && [nome.value, tipo.value, fonte.value].every((v, i) => v === inicial[i])) return item;
      if (tipo.value !== 'busca' && !fonte.value) throw Error('Escolha a fonte em que a grafia aparece.');
      item.nome = obrigatorio(nome);
      item.tipo = tipo.value;
      gravar(item, 'doc', fonte.value);
      return item;
    };
  }

  function informante(box, item, pessoas) {
    const sobre = { ...item.sobre };
    const pessoa = campo(box, 'Pessoa da afirmação', sobre.pessoa, 'select', [['', 'Escolha uma pessoa'], ...pessoas]);
    const clausula = campo(box, 'Afirmação', sobre.campo, 'select', [
      ['', 'Escolha uma afirmação'], ['nasc', 'Nascimento'], ['morte', 'Falecimento'],
      ['ligacao_pai', 'Vínculo paterno'], ['ligacao_mae', 'Vínculo materno'],
    ]);
    const escolha = campo(box, 'Informante', Object.hasOwn(item, 'informante_nome') ? 'nome' : item.informante ? 'id:' + item.informante : 'ignorado',
      'select', [['ignorado', 'Desconhecido'], ['nome', 'Pessoa sem ficha'], ...pessoas.map(([k, v]) => ['id:' + k, v])]);
    const nome = campo(box, 'Nome do informante sem ficha', item.informante_nome);
    const conhecimento = campo(box, 'Conhecimento', item.conhecimento || 'desconhecido', 'select',
      [['desconhecido', 'Desconhecido'], ['direto', 'Direto'], ['indireto', 'Indireto']]);
    const inicial = conhecimento.value;
    function mostrarNome() { nome.parentNode.hidden = escolha.value !== 'nome'; }
    escolha.onchange = mostrarNome;
    mostrarNome();
    return () => {
      sobre.pessoa = obrigatorio(pessoa);
      sobre.campo = obrigatorio(clausula);
      item.sobre = sobre;
      if (escolha.value === 'nome') {
        item.informante_nome = obrigatorio(nome);
        delete item.informante;
      } else {
        delete item.informante_nome;
        item.informante = escolha.value === 'ignorado' ? 'desconhecido' : escolha.value.slice(3);
      }
      if (conhecimento.value !== inicial) item.conhecimento = conhecimento.value;
      return item;
    };
  }

  function diagrama(box, par) {
    const rotulo = campo(box, 'Rótulo da comparação', par[0]);
    const leitura = campo(box, 'Texto comparado', par[1]);
    const inicial = [rotulo.value, leitura.value];
    return () => par.length && rotulo.value === inicial[0] && leitura.value === inicial[1]
      ? par : [obrigatorio(rotulo), obrigatorio(leitura)];
  }

  async function imagemDecodificavel(file, tipo) {
    const blob = new Blob([file], { type: 'image/' + (tipo === 'jpg' ? 'jpeg' : tipo) });
    try {
      if (globalThis.createImageBitmap) {
        const imagem = await createImageBitmap(blob);
        imagem.close();
      } else {
        const fonte = await new Promise((resolve, reject) => {
          const leitor = new FileReader();
          leitor.onload = () => resolve(leitor.result);
          leitor.onerror = reject;
          leitor.readAsDataURL(blob);
        });
        const imagem = new Image();
        imagem.src = fonte;
        await imagem.decode();
      }
    } catch {
      throw Error('O navegador não conseguiu ler essa imagem. Confira se o arquivo está íntegro.');
    }
  }

  function editarImagem(box, obj, chave, titulo) {
    const details = bloco(box, titulo);
    const original = obj[chave];
    const originalObjeto = original && typeof original === 'object';
    const legenda = campo(details, 'Legenda da imagem', originalObjeto ? original.legenda : '');
    const credito = campo(details, 'Crédito da imagem', originalObjeto ? original.credito : '');
    const escolha = campo(details, 'Arquivo de imagem', '', 'file');
    escolha.accept = 'image/jpeg,image/png,image/gif,image/webp';
    const acao = original ? campo(details, 'Imagem já vinculada', 'manter', 'select',
      [['manter', 'Conservar imagem'], ['remover', 'Remover vínculo com a imagem']]) : null;
    const releitura = obj.revisado_circulacao === true;
    const originalAprovada = (originalObjeto && Object.hasOwn(original, 'revisado_circulacao')
      ? original.revisado_circulacao === true : releitura) &&
      !(originalObjeto && (original.privado || original.privada));
    const revisao = campo(details, 'Imagem revisada para circulação familiar', original && originalAprovada ? 'sim' : 'nao', 'select', simNao);
    el(details, 'small', 'Revise a imagem inteira e seus metadados antes de autorizar a circulação.');
    const antes = [legenda.value, credito.value, revisao.value];
    escolha.onchange = () => {
      if (!escolha.files.length) return;
      if (acao) acao.value = 'manter';
      revisao.value = 'nao';
    };
    return async (mudancas, projeto) => {
      const arquivo = escolha.files[0];
      if (acao?.value === 'remover') return () => { delete obj[chave]; };
      const mudou = [legenda.value, credito.value, revisao.value].some((v, i) => v !== antes[i]);
      const fixar = releitura !== (obj.revisado_circulacao === true) &&
        (!originalObjeto || !Object.hasOwn(original, 'revisado_circulacao'));
      if (!arquivo && (!original || (!mudou && !fixar))) return null;
      const midia = originalObjeto ? { ...original } : { src: original };
      if (arquivo) {
        if (arquivo.size > Projeto.limites.arquivo) throw Error('Limite de 64 MiB por imagem excedido.');
        const img = Projeto.novaImagem(projeto, new Uint8Array(await arquivo.arrayBuffer()));
        await imagemDecodificavel(arquivo, img.nome.split('.').pop());
        mudancas.set(img.local, img.bytes);
        midia.src = img.nome;
      }
      if (legenda.value !== antes[0]) gravar(midia, 'legenda', legenda.value.trim());
      if (credito.value !== antes[1]) gravar(midia, 'credito', credito.value.trim());
      if (arquivo || fixar || revisao.value !== antes[2]) {
        midia.revisado_circulacao = revisao.value === 'sim';
        if (midia.revisado_circulacao) {
          delete midia.privado;
          delete midia.privada;
        }
      }
      return () => { obj[chave] = midia; };
    };
  }

  function editarPessoa(box, item, pessoas, locais, fontes, midias) {
    const nome = campo(box, 'Nome', item.nome);
    const priv = campo(box, 'Privacidade',
      item.privado || item.privada ? 'reservada' : item.vivo === false ? 'falecida' : Object.hasOwn(item, 'vivo') ? 'viva' : 'auto',
      'select', [['reservada', 'Ficha reservada'], ['viva', 'Pessoa viva · protegida'],
        ['auto', 'Situação desconhecida · aplicar regras de proteção'], ['falecida', 'Falecimento confirmado']]);
    const privInicial = priv.value;
    const auxiliares = [];
    const campos = [
      editarValor(box, item, 'evidencia_historica', 'Fundamento histórico para a situação da pessoa'),
      editarValor(box, item, 'resumo', 'Resumo da ficha', 'textarea'),
      editarLinhas(box, item, 'duvidas', 'Dúvidas da ficha · uma por linha'),
      editarLista(box, item, 'conjuges', 'Cônjuges', pessoas.filter(([id]) => id !== item.id)),
    ];
    for (const [key, label] of [['nasc', 'Nascimento'], ['morte', 'Falecimento']]) {
      const ev = { ...item[key] };
      auxiliares.push(ev);
      const aplicar = evento(box, ev, label, locais, fontes);
      campos.push(() => {
        aplicar();
        if (Object.keys(ev).length) item[key] = ev;
        else if (item[key] && Object.keys(item[key]).length) delete item[key];
      });
    }
    for (const [k, label] of [['pai', 'Pai'], ['mae', 'Mãe']]) {
      const row = el(box, 'div', '', 'linha'), chave = 'ligacao_' + k;
      const escolha = campo(row, label, item[k], 'select', [['', 'Sem vínculo'], ...pessoas.filter(([id]) => id !== item.id)]);
      const inicial = escolha.value, anterior = item[chave] || {};
      const nivel = el(row, 'div'), detalhes = el(box, 'div');
      let lerVinculo;
      function selecionar() {
        // A prova pertence ao par de IDs, mesmo quando os nomes são iguais.
        nivel.replaceChildren();
        detalhes.replaceChildren();
        const troca = escolha.value !== inicial;
        const rel = troca ? {} : { ...anterior };
        const restaurar = restaurador(rel);
        const grau = editarValor(nivel, rel, 'nivel', 'Nível do vínculo', 'select', niveis);
        if (troca && inicial && escolha.value) el(detalhes, 'small', 'Escolha o nível e confira as fontes do novo vínculo.').setAttribute('role', 'status');
        const motivo = editarValor(detalhes, rel, 'porque', 'Justificativa do vínculo com ' + label.toLowerCase());
        const refs = editarLista(detalhes, rel, 'docs', 'Fontes do vínculo com ' + label.toLowerCase(), fontes);
        const prova = afirmacoes(detalhes, rel, fontes, true);
        lerVinculo = () => {
          restaurar();
          for (const aplicar of [grau, motivo, refs, prova]) aplicar();
          if (troca && inicial && !rel.nivel) throw Error('Confirme o nível de evidência do novo vínculo com ' + label.toLowerCase() + '.');
          return rel;
        };
      }
      selecionar();
      escolha.onchange = selecionar;
      campos.push(() => {
        const troca = escolha.value !== inicial;
        const rel = escolha.value ? lerVinculo() : null;
        if (troca && inicial && Object.keys(anterior).length &&
            !confirm('O vínculo anterior será removido. Confira as fontes e a justificativa. Continuar?')) throw Error('Vínculo preservado.');
        if (troca || escolha.value) gravar(item, k, escolha.value);
        if (rel && Object.keys(rel).length) item[chave] = rel;
        else if (troca || (rel && Object.keys(anterior).length)) delete item[chave];
      });
    }

    const nomes = bloco(box, 'Nomes e grafias');
    campos.push(editarLinhas(nomes, item, 'outros_nomes', 'Outros nomes · um por linha'));
    campos.push(repetidos(nomes, item, 'grafias', 'Grafias com fonte', 'grafia', (b, x) => grafia(b, x, fontes)));
    const paralelo = { ...item.nome_paralelo };
    const pr = bloco(nomes, 'Nome paralelo na árvore');
    const nomeParalelo = editarValor(pr, paralelo, 'nome', 'Nome paralelo');
    const tipoParalelo = editarValor(pr, paralelo, 'tipo', 'Tipo do nome paralelo', 'select',
      [['', 'Sem classificação'], ['documentado', 'Documentado'], ['possivel', 'Possível']]);
    const fontesParalelo = editarLista(pr, paralelo, 'docs', 'Fontes do nome paralelo', fontes);
    campos.push(() => {
      for (const aplicar of [nomeParalelo, tipoParalelo, fontesParalelo]) aplicar();
      if (Object.keys(paralelo).length) item.nome_paralelo = paralelo;
      else if (item.nome_paralelo && Object.keys(item.nome_paralelo).length) delete item.nome_paralelo;
    });

    const mapa = bloco(box, 'Origem e mapa');
    const origemMapa = { ...item.origemMapa };
    const salvarMapa = evento(mapa, origemMapa, 'Origem no mapa', locais, fontes, true);
    const origem = { ...item.origem };
    const origemCampos = [
      editarValor(mapa, origem, 'codigo', 'Código do país de origem'),
      editarValor(mapa, origem, 'nota', 'Nota sobre o país de origem'),
      editarLista(mapa, origem, 'docs', 'Fontes do país de origem', fontes),
    ];
    campos.push(() => {
      salvarMapa();
      for (const aplicar of origemCampos) aplicar();
      if (Object.keys(origemMapa).length) item.origemMapa = origemMapa;
      else if (item.origemMapa && Object.keys(item.origemMapa).length) delete item.origemMapa;
      if (Object.keys(origem).length) item.origem = origem;
      else if (item.origem && Object.keys(item.origem).length) delete item.origem;
    });
    campos.push(repetidos(box, item, 'fatos', 'Outros fatos', 'fato', (b, x) => evento(b, x, 'Fato', locais, fontes)));
    midias.push(editarImagem(box, item, 'foto', 'Foto da ficha'));

    const restaurar = restaurador(...auxiliares, paralelo, origem, origemMapa);
    return () => {
      restaurar();
      item.nome = obrigatorio(nome);
      if (priv.value !== privInicial) {
        if (priv.value === 'reservada') item.privado = true;
        else {
          delete item.privado;
          delete item.privada;
          gravar(item, 'vivo', priv.value === 'auto' ? null : priv.value === 'viva');
        }
      }
      for (const fn of campos) fn();
    };
  }

  function editarLugar(box, item) {
    const nome = campo(box, 'Nome do lugar', item.nome);
    const campos = [
      editarValor(box, item, 'lat', 'Latitude', 'number', null, conversaoNumero),
      editarValor(box, item, 'lon', 'Longitude', 'number', null, conversaoNumero),
      editarValor(box, item, 'pais', 'Código do país'),
      editarValor(box, item, 'nota', 'Nota e jurisdição histórica', 'textarea'),
      editarSigilo(box, item),
    ];
    for (const input of box.querySelectorAll('input[type=number]')) input.step = 'any';
    return () => {
      item.nome = obrigatorio(nome);
      for (const aplicar of campos) aplicar();
      if (item.pais && !/^[a-z]{2}$/i.test(item.pais)) throw Error('Use duas letras no código do país.');
    };
  }

  function editarDocumento(box, item, pessoas, midias) {
    const titulo = campo(box, 'Título da fonte', item.titulo);
    const campos = [
      editarValor(box, item, 'acervo', 'Acervo'),
      editarValor(box, item, 'pais_nome', 'País do acervo'),
      editarValor(box, item, 'onde', 'Acervo, livro ou página'),
      editarValor(box, item, 'lido', 'Leitura do registro', 'textarea'),
      editarValor(box, item, 'transcricao', 'Transcrição', 'textarea'),
      editarValor(box, item, 'explicacao', 'Interpretação do documento', 'textarea'),
      editarValor(box, item, 'credito', 'Crédito do documento'),
      editarLista(box, item, 'pessoas', 'Pessoas mencionadas', pessoas),
      editarSigilo(box, item),
      repetidos(box, item, 'informantes', 'Informantes', 'informante', (b, x) => informante(b, x, pessoas)),
    ];
    const link = campo(box, 'URL do acervo', item.link, 'url');
    const inicial = link.value;
    campos.push(() => {
      if (link.value === inicial) return;
      const texto = link.value.trim();
      if (texto && (!link.checkValidity() || !/^https?:\/\//i.test(texto))) throw Error('Informe um endereço HTTP ou HTTPS.');
      gravar(item, 'link', texto);
    });
    campos.push(revisar(box, item, 'revisado_circulacao', 'Link e texto revisados para circulação familiar', link));
    midias.push(editarImagem(box, item, 'imagem', 'Imagem do documento'));
    return () => {
      item.titulo = obrigatorio(titulo);
      for (const aplicar of campos) aplicar();
    };
  }

  function editarCapitulo(box, item, pessoas, fontes, midias) {
    const titulo = campo(box, 'Título do capítulo', item.titulo);
    const inicial = (item.texto || []).join('\n');
    const corpo = campo(box, 'Texto · um parágrafo por linha', inicial, 'textarea');
    const paises = campo(box, 'Códigos dos países · separados por vírgula', (item.paises || []).join(', '));
    const inicialPaises = paises.value;
    const campos = [
      editarLista(box, item, 'fontes', 'Fontes do capítulo', fontes),
      editarValor(box, item, 'periodo', 'Período'),
      editarValor(box, item, 'ramo', 'Ramo'),
      editarValor(box, item, 'legenda', 'Legenda do capítulo'),
      editarValor(box, item, 'referencia', 'Referência do capítulo'),
      editarLista(box, item, 'pessoas', 'Pessoas mencionadas', pessoas),
      editarSigilo(box, item),
      revisar(box, item, 'revisado_circulacao', 'Texto e diagrama revisados para circulação familiar'),
      repetidos(box, item, 'diagrama', 'Diagrama comparativo', 'comparação', diagrama, () => []),
    ];
    midias.push(editarImagem(box, item, 'imagem', 'Imagem do capítulo'));
    midias.push(editarImagem(box, item, 'comparar', 'Imagem de comparação'));
    return () => {
      item.titulo = obrigatorio(titulo);
      if (corpo.value !== inicial) item.texto = corpo.value.split('\n').filter(x => x.trim());
      if (paises.value !== inicialPaises) gravar(item, 'paises', paises.value.split(',').map(x => x.trim()).filter(Boolean));
      for (const aplicar of campos) aplicar();
    };
  }

  function editarCapa(box, data, pessoas, midias) {
    const capa = data.capa ??= {};
    const title = campo(box, 'Título do livro', capa.titulo || data.titulo);
    const campos = [
      editarValor(box, capa, 'subtitulo', 'Subtítulo'),
      editarValor(box, data, 'assinatura', 'Assinatura da pesquisa'),
      revisar(box, data, 'assinatura_publica', 'Mostrar assinatura à família'),
      editarValor(box, data, 'raiz', 'Pessoa no centro da árvore', 'select', pessoas),
      revisar(box, data, 'fichas_pdf', 'Incluir todas as fichas da edição no PDF'),
    ];
    midias.push(editarImagem(box, capa, 'imagem', 'Imagem da capa'));
    return () => {
      capa.titulo = obrigatorio(title);
      for (const aplicar of campos) aplicar();
    };
  }

  function editar(sec = 'pessoas', index = 0) {
    const projeto = state.projeto;
    if (projeto?.perfil) throw Error('A edição vinculada precisa de revisão do perfil para alterar a matriz.');
    if (!projeto) return;
    const atual = ++abertura;
    const data = structuredClone(state.dados), box = abrir('Editar dados');
    const abas = el(box, 'div', '', 'botoes');
    for (const [k, titulo] of secoes) botao(abas, titulo, () => editar(k), k === sec ? 'selecionado' : 'contorno');
    const pessoas = data.pessoas.map(x => [x.id, x.nome + ' · ' + x.id]);
    const fontes = (data.documentos || []).map(x => [x.id, x.titulo + ' · ' + x.id]);
    const locais = (data.lugares || []).map(x => [x.id, x.nome + ' · ' + x.id]);
    const midias = [];
    let grava, restaurar;
    if (sec === 'capa') {
      grava = editarCapa(box, data, pessoas, midias);
      restaurar = restaurador(data, data.capa);
    } else {
      const colecao = data[sec] ??= [];
      let item = colecao[index];
      const row = el(box, 'div', '', 'linha');
      if (colecao.length) {
        const pick = campo(row, 'Registro', item ? String(index) : 'novo', 'select',
          [...colecao.map((x, i) => [String(i), [x.nome || x.titulo, x.id].filter(Boolean).join(' · ')]), ['novo', 'Adicionar…']]);
        pick.onchange = () => editar(sec, pick.value === 'novo' ? -1 : +pick.value);
      }
      const [, , singular, prefixo] = secoes.find(([k]) => sec === k);
      botao(row, '+ ' + singular, () => editar(sec, -1));
      if (!item) {
        item = prefixo ? { id: idNovo(colecao, prefixo) } : {};
        if (sec === 'pessoas') item.privado = true;
        colecao.push(item);
      }
      restaurar = restaurador(item);
      if (sec === 'pessoas') {
        if (colecao.length === 1 && !data.raiz) data.raiz = item.id;
        grava = editarPessoa(box, item, pessoas, locais, fontes, midias);
      } else if (sec === 'documentos') grava = editarDocumento(box, item, pessoas, midias);
      else if (sec === 'lugares') grava = editarLugar(box, item);
      else grava = editarCapitulo(box, item, pessoas, fontes, midias);
    }
    el(box, 'small', 'Aplique as mudanças antes de trocar de registro. Depois, baixe o projeto privado para guardar esta versão.');
    botao(box, 'Aplicar alterações', async ev => {
      const controle = ev.currentTarget;
      controle.disabled = true;
      try {
        restaurar();
        grava();
        const { erros } = Nucleo.conferir(data);
        if (erros.length) throw Error(erros.join('\n'));
        const mudancas = new Map(), aplicarMidias = [], arquivos = projetoAtivo();
        for (const aplicar of midias) {
          const atualizar = await aplicar(mudancas, arquivos);
          if (atualizar) aplicarMidias.push(atualizar);
        }
        if (atual !== abertura || projeto !== state.projeto || !controle.isConnected || !dialog.open) return;
        for (const aplicar of aplicarMidias) aplicar();
        if (sec === 'documentos' || sec === 'pessoas') Nucleo.reabrirAfirmacoes(state.dados, data);
        if (mudancas.size) registrar(mudancas);
        marcar();
        dialog.close();
        mostrar(Nucleo.preservarNomesReservados(state.dados, data));
      } finally {
        controle.disabled = false;
      }
    }, 'principal');
  }

  $('editar').onclick = Oficina.acao(() => editar());
})();
