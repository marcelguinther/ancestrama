// Diário e índices privados. Só produz alterações para uma nova versão do projeto.
(function () {
  'use strict';
  const utf8 = new TextEncoder();
  const dec = new TextDecoder('utf-8', { fatal: true });
  const marca = '<!-- ancestrama:indice-v1 -->';
  const marcas = [marca, '<!-- genealogia-com-fontes:indice-v1 -->', '<!-- genealogia-autonoma:indice-v1 -->'];
  const contextoBusca = ['lugar', 'tipo', 'anos', 'leu', 'quem'];
  const camposCobertura = ['unidade', 'total_imagens', 'imagens_vistas', 'imagens_bloqueadas',
    'lacunas', 'retomada', 'escopo'];
  const notas = {
    "README.md": "# Projeto privado de genealogia\n\nComece pela [retomada](RETOMADA.md). [Decisões](DECISOES.md) · [Próximos testes](PENDENCIAS.md) · [Entregas](ENTREGAS.md)\n\n[Base e cobertura](indices/RESUMO.md) · [Pessoas](indices/PESSOAS.md) · [Fontes](indices/FONTES.md) · [Grafias](indices/GRAFIAS.md) · [Campanhas](indices/CAMPANHAS.md)\n",
    "RETOMADA.md": "# Retomada\n\n## Pergunta atual e ramo\n\n## Última conclusão e fontes\n\n## Divergências que mudam a resposta\n\n## Próxima consulta e condição de parada\n\n## Preferências e limites da família\n",
    "DECISOES.md": "# Decisões por afirmação\n\nAcrescente uma entrada por mudança. Preserve decisões anteriores e indique qual foi superada.\n\n| Data | Pessoa e afirmação | Grau de certeza | Fontes e ato comum | Hipótese rival | Motivo e revisão |\n|---|---|---|---|---|---|\n",
    "PENDENCIAS.md": "# Próximos testes\n\n| Prioridade | Pessoa ou ramo | Pergunta | Cobertura anterior | Próximo teste | O que muda ou encerra a busca |\n|---|---|---|---|---|---|\n",
    "ENTREGAS.md": "# Entregas por edição\n\n| Versão | Público | Fonte dos dados | Arquivos | Conferências e limites |\n|---|---|---|---|---|\n",
  };

  function exigir(ok, mensagem) {
    if (!ok) throw new Error(mensagem);
  }

  const caminho = nome => Projeto.caminho(nome);

  function pasta(projeto) {
    return caminho(projeto.manifesto.diario) + '/';
  }

  function conteudo(projeto, nome) {
    try { return dec.decode(projeto.arquivos.get(caminho(nome))); }
    catch { throw new Error('Confira o caminho e a codificação UTF-8 do arquivo privado.'); }
  }

  function objeto(item) {
    return item !== null && typeof item === 'object' && !Array.isArray(item);
  }

  function ler(projeto, nome) {
    exigir(caminho(nome).startsWith(pasta(projeto)) && nome.endsWith('.jsonl') &&
      nome !== projeto.manifesto.base, 'Use um arquivo JSONL da pasta do diário.');
    const resultado = [];
    for (const [i, linha] of conteudo(projeto, nome).split(/\r\n?|\n/).entries()) {
      if (!linha.trim()) continue;
      try {
        const item = JSON.parse(linha);
        if (!objeto(item)) throw new Error();
        resultado.push(item);
      } catch {
        throw new Error('Registro inválido no diário, linha ' + (i + 1) + '.');
      }
    }
    return resultado;
  }

  function adicionar(projeto, nome, registro) {
    ler(projeto, nome); // Recusar a alteração se o histórico já estiver ilegível.
    return anexar(projeto, nome, registro);
  }

  function anexar(projeto, nome, registro) {
    exigir(objeto(registro), 'Informe um registro para o diário.');
    const anterior = projeto.arquivos.get(nome) || new Uint8Array();
    const separador = anterior.length && anterior.at(-1) !== 10 ? '\n' : '';
    const linha = utf8.encode(separador + JSON.stringify(registro) + '\n');
    const saida = new Uint8Array(anterior.length + linha.length);
    saida.set(anterior);
    saida.set(linha, anterior.length);
    return saida;
  }

  function intervalosNumericos(valor) {
    if (!valor) return [];
    const intervalos = [];
    for (const trecho of String(valor).split(/[,;]/)) {
      const partes = /^\s*(\d+)(?:\s*[-–—]\s*(\d+))?\s*$/.exec(trecho);
      if (!partes) return null;
      const inicio = Number(partes[1]), fim = Number(partes[2] ?? partes[1]);
      if (inicio < 1 || inicio > fim || !Number.isSafeInteger(fim)) return null;
      intervalos.push([inicio, fim]);
    }
    return agruparIntervalos(intervalos);
  }

  function agruparIntervalos(intervalos) {
    intervalos.sort(([a], [b]) => a - b);
    const uniao = [];
    for (const [inicio, fim] of intervalos) {
      const anterior = uniao.at(-1);
      if (anterior && inicio - anterior[1] <= 1) anterior[1] = Math.max(anterior[1], fim);
      else uniao.push([inicio, fim]);
    }
    return uniao;
  }

  function primeiraBloqueada(vistas, bloqueadas) {
    let i = 0;
    for (const [inicio, fim] of bloqueadas) {
      while (vistas[i] && vistas[i][1] < inicio) i++;
      const vista = vistas[i];
      if (!vista || vista[0] > inicio) return inicio;
      if (vista[1] < fim) return vista[1] + 1;
    }
    return null;
  }

  function retomadaNumerica(registro, anteriores) {
    const { imagens_vistas, imagens_bloqueadas, total_imagens } = registro;
    if (!imagens_vistas && !imagens_bloqueadas && !total_imagens) return '';
    const vistasAgora = intervalosNumericos(imagens_vistas), bloqueadasAgora = intervalosNumericos(imagens_bloqueadas);
    if (!vistasAgora || !bloqueadasAgora) return '';
    const total = total_imagens ?? anteriores.findLast(item => Number.isSafeInteger(item.total_imagens))?.total_imagens;
    const historico = anteriores.filter(item => !total || !item.total_imagens || item.total_imagens === total);
    const reunir = (chave, atuais) => agruparIntervalos([...atuais, ...historico.flatMap(item => intervalosNumericos(item[chave]) ?? [])]);
    const vistas = reunir('imagens_vistas', vistasAgora), bloqueadas = reunir('imagens_bloqueadas', bloqueadasAgora);
    const intervalos = [...vistas, ...bloqueadas].sort(([a], [b]) => a - b);
    const ultima = Math.max(vistas.at(-1)?.[1] || 0, bloqueadas.at(-1)?.[1] || 0);
    if (total && ultima > total) return '';
    let proxima = total ? 1 : (intervalos[0]?.[0] ?? 1);
    for (const [inicio, fim] of intervalos) {
      if (inicio > proxima) break;
      proxima = Math.max(proxima, fim + 1);
    }
    const passos = [];
    if (Number.isSafeInteger(proxima) && (!total || proxima <= total)) {
      const ressalva = !total && proxima > ultima ? ' se houver' : '';
      passos.push('Tentar imagem ' + proxima + ressalva + '.');
    }
    const bloqueio = primeiraBloqueada(vistas, bloqueadas);
    if (bloqueio !== null) passos.push('Buscar cópia alternativa para a imagem ' + bloqueio + '.');
    return passos.join(' ');
  }

  const normalizar = valor => Busca.limpar(String(valor ?? ''));

  function chaveConsulta(item) {
    return JSON.stringify([...contextoBusca, 'unidade'].map(chave => normalizar(item[chave])));
  }

  function chaveImagens(item) {
    return JSON.stringify(['imagens_vistas', 'imagens_bloqueadas'].map(chave =>
      intervalosNumericos(item[chave]) ?? normalizar(item[chave])));
  }

  function preencherCobertura(registro, campos, anteriores) {
    const extras = [...camposCobertura, 'justificativa_repeticao'];
    for (const chave of extras) {
      const valor = campos[chave];
      if (valor == null || valor === '') continue;
      exigir(typeof valor === 'string' || Number.isFinite(valor), 'Confira o campo ' + chave + ' do diário.');
      const texto = String(valor).trim();
      if (texto) registro[chave] = texto;
    }
    if (registro.total_imagens) {
      const total = Number(registro.total_imagens);
      exigir(/^\d+$/.test(registro.total_imagens) && Number.isSafeInteger(total) && total > 0,
        'Informe um total de imagens inteiro e positivo.');
      registro.total_imagens = total;
    }
    if (normalizar(campos.resultado) === 'negativo' || /^negativo(?: |$)/.test(Busca.limpar(registro.achou))) {
      exigir(typeof campos.controle === 'string' && campos.controle.trim(),
        'Negativo exige controle positivo no mesmo acervo e método.');
      exigir(registro.escopo, 'Informe o escopo efetivamente conferido para registrar o negativo.');
      registro.resultado = 'negativo';
    }
    const consulta = chaveConsulta(registro);
    const coincidentes = anteriores.filter(item => chaveConsulta(item) === consulta);
    if (!registro.justificativa_repeticao) {
      const imagens = chaveImagens(registro);
      exigir(!coincidentes.some(item => chaveImagens(item) === imagens),
        'Essa busca já foi registrada. Informe uma justificativa para repetir a consulta.');
    }
    if (!registro.retomada) {
      const sugestao = retomadaNumerica(registro, registro.unidade ? coincidentes : []);
      if (sugestao) registro.retomada = sugestao;
    }
  }

  function registrar(projeto, tipo, campos) {
    exigir((tipo === 'busca' || tipo === 'pagina') && objeto(campos), 'Informe uma busca ou página.');
    const busca = tipo === 'busca';
    const chaves = busca ? [...contextoBusca, 'achou'] : ['livro', 'numero', 'texto'];
    const hoje = new Date();
    const dia = [hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate()].map(x => String(x).padStart(2, '0')).join('-');
    const registro = { dia };
    for (const chave of chaves) {
      const valor = campos[chave];
      exigir((typeof valor === 'string' || Number.isFinite(valor)) && String(valor).trim(),
        'Preencha o campo ' + chave + ' do diário.');
      registro[chave] = String(valor);
    }
    const nome = pasta(projeto) + (busca ? 'buscas.jsonl' : 'paginas.jsonl');
    const anteriores = ler(projeto, nome);
    if (busca) {
      registro.controle = campos.controle == null ? null : String(campos.controle);
      // Chamadas anteriores ao diário por intervalo mantêm o contrato sem os campos novos.
      if ([...camposCobertura, 'resultado', 'justificativa_repeticao'].some(chave => Object.hasOwn(campos, chave))) {
        preencherCobertura(registro, campos, anteriores);
      }
    }
    return new Map([[nome, anexar(projeto, nome, registro)]]);
  }

  function consultar(projeto, lugar, ano = null) {
    const termo = Busca.limpar(lugar);
    if (ano === '') ano = null;
    exigir(ano === null || Number.isInteger(Number(ano)), 'Informe um ano inteiro.');
    const resultados = [];
    for (const arquivo of ['buscas.jsonl', 'paginas.jsonl']) {
      for (const item of ler(projeto, pasta(projeto) + arquivo)) {
        if (!Busca.limpar(Object.values(item).join(' ')).includes(termo)) continue;
        const anos = String(item.anos || '').match(/(?<![\p{L}\p{N}_])\d{4}(?![\p{L}\p{N}_])/gu);
        if (ano && anos && !(anos.some(a => +a <= +ano) && anos.some(a => +a >= +ano))) continue;
        resultados.push(item);
      }
    }
    return resultados;
  }

  function texto(valor) {
    return String(valor || '').trim().replace(/\s+/g, ' ').replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '&#124;')
      .replaceAll('[', '&#91;').replaceAll(']', '&#93;');
  }

  const url = nome => nome.split('/').map(parte =>
    encodeURIComponent(parte).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');
  const link = (nome, rotulo) => '[' + texto(rotulo) + '](../' + url(nome) + ')';

  function tabela(titulo, campos, linhas) {
    return marca + '\n# ' + titulo + '\n\nPrivado · [Início](../README.md) · Gerado da base e do diário. Registre interpretações nas notas do projeto.\n\n' +
      [campos, campos.map(() => '---'), ...linhas].map(l => l.join(' | ') + '\n').join('');
  }

  function campanhas(projeto) {
    const filas = [];
    const prefixo = pasta(projeto) + 'campanhas/';
    for (const nome of [...projeto.arquivos.keys()].sort()) {
      if (!nome.startsWith(prefixo) || !/^[^/]+\/fila\.json$/.test(nome.slice(prefixo.length))) continue;
      let fila;
      try { fila = JSON.parse(conteudo(projeto, nome)); }
      catch { throw new Error('JSON inválido na fila de campanha.'); }
      exigir(Array.isArray(fila?.tarefas), 'Confira as tarefas da campanha.');
      const log = nome.slice(0, -'fila.json'.length) + 'decisoes.jsonl';
      const decisoes = ler(projeto, log);
      const ultimo = new Map(), contagem = new Map();
      for (const { id, resultado } of decisoes) {
        exigir(id && typeof resultado === 'string', 'Confira as decisões da campanha.');
        ultimo.set(id, resultado);
      }
      for (const r of ultimo.values()) contagem.set(r, (contagem.get(r) || 0) + 1);
      const resumo = [...contagem.keys()].sort().map(k => k + ' (' + contagem.get(k) + ')').join(' · ');
      filas.push([link(nome, nome.split('/').at(-2)), texto(fila.objetivo), String(fila.tarefas.length),
        decisoes.length ? link(log, decisoes.length) : '0', texto(resumo)]);
    }
    return filas;
  }

  function indices(projeto, dados = projeto.dados) {
    const base = projeto.manifesto.base == null ? null : caminho(projeto.manifesto.base);
    const pessoas = dados.pessoas, docs = dados.documentos || [];
    for (const itens of [pessoas, docs]) {
      exigir(Array.isArray(itens) && itens.every(x => x?.id) && new Set(itens.map(x => x.id)).size === itens.length,
        'Há IDs ausentes ou repetidos na base.');
    }
    const nomes = new Map(pessoas.map(p => [p.id, p.nome]));
    const fichas = [], grafias = [], fontes = [], filas = campanhas(projeto);
    for (const p of pessoas) {
      function lado(chave) {
        const id = p[chave], ligacao = p['ligacao_' + chave] || {};
        if (!id) return '—';
        return texto(id + ' ' + (nomes.get(id) ?? 'ID ausente') + ' · ' +
          (ligacao.nivel ?? 'sem classificação') + ' ' + (ligacao.docs || []).join(' '));
      }
      fichas.push([texto(p.id), texto(p.nome), lado('pai'), lado('mae')]);
      function forma(tipo, nome, doc) {
        grafias.push([p.id, p.nome, tipo, nome, doc || '—'].map(texto));
      }
      for (const g of p.grafias || []) forma(g.tipo, g.nome, g.doc);
      const paralelo = p.nome_paralelo;
      if (paralelo) forma(paralelo.tipo, paralelo.nome, (paralelo.docs || []).join(', '));
      for (const n of p.outros_nomes || []) forma('Outra forma cadastrada, verificar', n);
      for (const n of p.variantes_busca || []) forma('Busca', n);
    }
    for (const d of docs) {
      let ref = texto(d.titulo);
      if (/^https?:\/\/[^\s<>]+$/i.test(d.link)) {
        ref = '[' + ref + '](' + d.link.replaceAll('(', '%28').replaceAll(')', '%29') + ')';
      }
      fontes.push([texto(d.id), ref, texto(d.onde), texto(d.lido), texto((d.pessoas || []).join(', '))]);
    }
    const soma = projeto.indice?.arquivos?.find(a => a.nome === base)?.sha256;
    const original = soma && projeto.arquivos.has(base) && JSON.stringify(dados) === JSON.stringify(JSON.parse(conteudo(projeto, base)));
    const resumo = marca + '\n# Cobertura da pesquisa privada\n\n[Início](../README.md) · [Retomada](../RETOMADA.md)\n\n' +
      (base ? 'Base ' + link(base, 'abrir JSON') + ' · `' + base + '`' : 'Sem base definida. Registre o caminho em genealogia.json quando existir.') + '\n\n' +
      '- [Pessoas](PESSOAS.md) · ' + fichas.length + ' fichas, incluindo hipóteses e colaterais\n' +
      '- [Fontes](FONTES.md) · ' + fontes.length + ' referências, inclusive cópias e índices\n' +
      '- [Grafias](GRAFIAS.md) · ' + grafias.length + ' entradas\n' +
      '- [Campanhas](CAMPANHAS.md) · ' + filas.length + ' filas\n' +
      '- Livro · ' + (dados.livro || []).length + ' capítulos\n' +
      (!base ? '' : original ? '\nSHA-256 da base · `' + soma + '`\n' : '\nPrévia · a soma da base ainda não foi conferida.\n');
    return new Map([
      ['indices/RESUMO.md', resumo],
      ['indices/PESSOAS.md', tabela('Pessoas e vínculos', ['ID', 'Nome', 'Pai e vínculo', 'Mãe e vínculo'], fichas)],
      ['indices/FONTES.md', tabela('Fontes e localizadores', ['ID', 'Referência', 'Onde', 'Leitura', 'Pessoas relacionadas'], fontes)],
      ['indices/GRAFIAS.md', tabela('Nomes por fonte e hipótese', ['ID', 'Ficha', 'Uso', 'Grafia', 'Fonte'], grafias)],
      ['indices/CAMPANHAS.md', tabela('Histórico de campanhas', ['Fila', 'Pergunta', 'Tarefas', 'Registros', 'Último resultado por tarefa, sem reavaliar dependências'], filas)]
    ]);
  }

  function sincronizar(projeto, dados, conferir) {
    const alteracoes = new Map();
    const pendentes = [];
    for (const [nome, esperado] of indices(projeto, dados)) {
      let atual;
      if (projeto.arquivos.has(nome)) {
        atual = conteudo(projeto, nome).replace(/\r\n?/g, '\n');
        const cabecalho = atual.split('\n', 1)[0];
        exigir(marcas.includes(cabecalho), 'Preservado arquivo manual em ' + nome + '.');
        if (conferir) atual = marca + atual.slice(cabecalho.length);
      }
      if (atual !== esperado) {
        pendentes.push(nome);
        if (!conferir) alteracoes.set(nome, utf8.encode(esperado));
      }
    }
    for (const [nome, padrao] of Object.entries(notas)) {
      if (projeto.arquivos.has(nome)) continue;
      pendentes.push(nome);
      if (!conferir) alteracoes.set(nome, utf8.encode(padrao));
    }
    exigir(!conferir || !pendentes.length, 'Ausentes ou desatualizados · ' + pendentes.join(', '));
    return alteracoes;
  }

  function atualizar(projeto, dados = projeto.dados) {
    return sincronizar(projeto, dados, false);
  }

  function retomar(projeto) {
    sincronizar(projeto, projeto.dados, true);
    return 'Base ativa do manifesto · ' + (projeto.manifesto.base || 'a definir') +
      '\nDiário ativo · ' + projeto.manifesto.diario +
      '\nNotas manuais · confira a edição citada com o manifesto acima.\n\n' + conteudo(projeto, 'RETOMADA.md');
  }

  function buscar(projeto, termo, dados = projeto.dados) {
    exigir(termo.trim(), 'Informe o termo.');
    const normal = s => s.toLowerCase().replaceAll('ł', 'l').replaceAll('ß', 'ss').normalize('NFKD').replace(/\p{Mn}/gu, '');
    const chave = normal(termo.trim());
    const resultados = [];
    for (const [nome, md] of indices(projeto, dados)) {
      for (const linha of md.split('\n')) {
        if (linha.includes(' | ') && normal(linha).includes(chave)) resultados.push({ nome, linha });
      }
    }
    return resultados;
  }

  globalThis.Memoria = Object.freeze({ ler, adicionar, registrar, consultar, indices, atualizar, retomar, buscar });
})();
