(function (global) {
  'use strict';

  const temas = Object.freeze(["filiacao", "identidade", "casamento", "origem", "migracao", "nacionalidade"]);
  const resultados = Object.freeze(["pista", "conflito", "inconclusivo", "negativo", "bloqueado", "suspenso", "inspecionar", "confirmado", "refutado", "dispensado", "reabrir"]);
  const fins = new Set(['confirmado', 'refutado', 'dispensado']);
  const condicoes = ['apos', 'depende', 'alternativa'];
  const rotas = new Map([
    ["acervo", {
      temas: ["*"], canal: "local", impacto: 5,
      acao: "Conferir a última base privada, relato, anexos, anotações e diários. Agrupar cópias do mesmo ato.",
      teste: "Qual elo recente muda a resposta? Separar o que a pessoa confirmou do que está no papel.",
    }],
    ["jurisdicao", {
      temas: ["*"], canal: "catalogo", impacto: 5,
      acao: "Reconstruir distrito, município, paróquia, confissão, cartório e sucessores na data do evento.",
      teste: "Localizar série, intervalo, lacunas, imagens e índice por letra ou por ano. Confirmar se a localidade pertencia à série.",
    }],
    ["original", {
      temas: ["*"], canal: "familysearch", impacto: 5,
      acao: "Conferir o ato integral, abertura, continuação, margens e verso. Procurar em imagens não indexadas e duplicatas.",
      teste: "Quem declarou o quê, sobre quem? Distinguir registrado, pais, avós e testemunhas, ato, livro e data.",
    }],
    ["rivais", {
      temas: ["*"], canal: "local", impacto: 5,
      acao: "Comparar cronologias separadas do candidato e do homônimo. Procurar evidência contrária na origem e no destino.",
      teste: "Comparar cônjuges, filhos, pais, idade possível, residência e reaparecimentos incompatíveis. Isolar o elo mais fraco.",
    }],
    ["variantes", {
      temas: ["*"], canal: "local", impacto: 4,
      acao: "Comparar texto, assinatura e índice. Pesquisar o prenome local e estrangeiro nos dois sentidos, também para pais e irmãos. Testar fonética, flexões, iniciais, sobrenome de solteira e formas latinas ou transliteradas. Repetir sem o campo incerto.",
      teste: "Comparar com nome-controle e com grafia da própria página. Registrar hipóteses de busca separadas das leituras.",
    }],
    ["folhear", {
      temas: ["*"], canal: "familysearch", impacto: 4,
      acao: "Confrontar resultados automáticos com índice manuscrito e páginas vizinhas. Registrar faixa, omissões, páginas sem OCR e ponto de retomada.",
      teste: "Um ato conhecido surge com esse método e nesse recorte? A amostra parcial só delimita o que foi visto.",
    }],
    ["descendentes", {
      temas: ["filiacao", "casamento", "identidade", "origem", "nacionalidade"], canal: "civil", impacto: 5,
      acao: "Ler nascimentos e casamentos dos filhos e netos, inclusive o primeiro e o último. Extrair avós, residência e data do casamento dos pais.",
      teste: "Os quatro avós pertencem às colunas corretas? Separar o sobrenome de casada da identificação da noiva.",
    }],
    ["irmaos", {
      temas: ["*"], canal: "familysearch", impacto: 4,
      acao: "Reconstruir o conjunto dos irmãos, incluindo óbitos infantis, nomes reutilizados e registros tardios.",
      teste: "Buscar filho que cite o casamento dos pais ou irmão declarante. Conferir se é irmão pleno ou unilateral.",
    }],
    ["paroquia", {
      temas: ["filiacao", "casamento", "identidade", "origem", "migracao"], canal: "diocese", impacto: 5,
      acao: "Buscar batismo, casamento, óbito, crisma e livros de capelas e visitas da paróquia-mãe.",
      teste: "Verificar filiação explícita, padrinhos e residência. Separar data do sacramento e data do fato.",
    }],
    ["habilitacao", {
      temas: ["casamento", "filiacao", "identidade", "origem", "nacionalidade"], canal: "arquivo-civil", impacto: 5,
      acao: "Distinguir certidão, inteiro teor, habilitação, proclamas, anexos, livro de justificações e índice de processos.",
      teste: "Localizar o processo certo pela serventia e noivos. Conferir se o número citado é do casamento ou de outro ato.",
    }],
    ["matrimonial", {
      temas: ["casamento", "filiacao", "identidade", "origem"], canal: "curia", impacto: 4,
      acao: "Pesquisar banhos, licenças, dispensas e processos matrimoniais da igreja de residência e da cerimônia.",
      teste: "Conferir anexos de batismo, naturalidade e testemunhas. Duas paróquias podem registrar uma mesma união.",
    }],
    ["viuvez", {
      temas: ["casamento", "identidade", "origem"], canal: "civil", impacto: 4,
      acao: "Quando houver indício de viuvez, ordenar uniões, óbito anterior, sepultamento, inventário e justificação.",
      teste: "Distinguir a anotação de viúvo, a identidade da pessoa falecida e a ordem das uniões.",
    }],
    ["obito", {
      temas: ["*"], canal: "civil", impacto: 4,
      acao: "Ler óbitos, talões, sepultamentos e averbações dos dois cônjuges. Cruzar informantes com filhos, genros e noras.",
      teste: "Conferir casamento, residência e filhos nomeados. Número de filhos ou nome do declarante isolado não prova parentesco.",
    }],
    ["rede", {
      temas: ["*"], canal: "local", impacto: 4,
      acao: "Montar rede de padrinhos, vizinhos, parteiras, testemunhas e declarantes. Buscar pelos nomes menos comuns.",
      teste: "Há repetição de um grupo em fatos independentes? Distinguir testemunha de ofício e parentesco declarado.",
    }],
    ["imprensa", {
      temas: ["*"], canal: "hemeroteca", impacto: 3,
      acao: "Buscar proclamas, notícias de colônia, falecimentos e agradecimentos, inclusive na língua da comunidade e diários oficiais.",
      teste: "Conferir a página, zona do cartório, edição, variantes e vizinhos. Separar republicações e anúncios de homônimos.",
    }],
    ["inventario", {
      temas: ["filiacao", "casamento", "identidade", "origem"], canal: "judicial", impacto: 3,
      acao: "Pesquisar inventários, partilhas, tutela, testamentos, procurações e reconhecimento de filhos.",
      teste: "Ler a relação de herdeiros, idade e representação. Não inferir filiação de presença em escritura.",
    }],
    ["terras", {
      temas: ["identidade", "origem", "migracao", "nacionalidade"], canal: "arquivo-estadual", impacto: 3,
      acao: "Cruzar linha colonial, lote, planta, títulos, vizinhos e mudanças de ocupante.",
      teste: "Distinguir localização no inventário do fundo, titular do lote e morador no ano certo.",
    }],
    ["tempo", {
      temas: ["origem", "migracao", "casamento", "identidade"], canal: "local", impacto: 4,
      acao: "Reconciliar idade em cada evento, calendários duplos, ano do livro e eventuais datas de registro tardio.",
      teste: "Produzir intervalos e buscar anos adjacentes. Não explicar uma diferença de ano sem demonstrar a conversão.",
    }],
    ["exterior", {
      temas: ["origem", "migracao", "nacionalidade", "identidade"], canal: "arquivo-origem", impacto: 5,
      acao: "Localizar aldeias homônimas e circunscrições históricas. Ler livros civis e confessionais da origem, incluindo línguas e alfabetos pertinentes.",
      teste: "Procurar um vínculo direto com o destino e conferir se o casal permaneceu na origem. Nacionalidade não se deduz do idioma.",
    }],
    ["saida", {
      temas: ["migracao", "origem"], canal: "arquivo-origem", impacto: 4,
      acao: "Comparar passaportes, licenças de saída, listas de emigrantes, residência e acompanhantes até o último evento local.",
      teste: "Distinguir naturalidade, procedência e porto. Verificar se a família viajou junta ou em etapas.",
    }],
    ["passagem", {
      temas: ["migracao", "origem"], canal: "portos", impacto: 4,
      acao: "Reconstruir partida, trânsito, chegada e deslocamentos internos por listas de bordo, jornais portuários e hospedarias.",
      teste: "Conferir classe do registro, idades, passageiros e navio. Embarque doméstico ou tripulação não provam travessia.",
    }],
    ["colonia", {
      temas: ["migracao", "origem"], canal: "arquivo-estadual", impacto: 4,
      acao: "Cruzar códices de entrada, mapas de população, listas de passageiros, matrícula de colonos e assentamento.",
      teste: "Decifrar abreviações e notas. Comparar a idade da criança viajante à dos filhos nascidos depois da chegada.",
    }],
    ["estrangeiros", {
      temas: ["migracao", "origem", "nacionalidade"], canal: "arquivo-nacional", impacto: 4,
      acao: "Buscar registro de estrangeiros, naturalização, matrícula consular, alistamento e declarações de nacionalidade conforme a época.",
      teste: "Confirmar pessoa, autoridade, requisito e data. Distinguir nacionalidade declarada, cidadania e lugar de nascimento.",
    }],
    ["escolas", {
      temas: ["nacionalidade", "origem"], canal: "arquivo-escolar", impacto: 3,
      acao: "Mapear escola, professor e idade escolar pela residência. Buscar matrículas, presença, exames e relatórios consulares.",
      teste: "Há matrícula individual com filiação ou responsável e informação relevante? Existência da escola não basta.",
    }],
    ["associacoes", {
      temas: ["nacionalidade", "origem", "migracao"], canal: "associacoes", impacto: 3,
      acao: "Procurar atas, mensalidades, listas de sócios, cooperativas, arquivos comunitários e diretórios.",
      teste: "Confirmar papel, ano e identificação. Participação cultural não equivale a declaração de nacionalidade.",
    }],
    ["norma", {
      temas: ["nacionalidade"], canal: "oficial", impacto: 5,
      acao: "Conferir legislação e instruções consulares oficiais atuais para o requerente e a jurisdição.",
      teste: "Registrar data, artigo, geração e critério de cada via. Separar cartão, visto, residência e cidadania.",
    }],
    ["matriz", {
      temas: ["nacionalidade"], canal: "local", impacto: 5,
      acao: "Comparar gerações e vias alternativas, inclusive pedido direto e por outro requerente se pertinentes.",
      teste: "Para cada requisito, distinguir documento aceito, prova de parentesco, prova nacional, lacuna e efeito de mudar o requerente.",
    }],
    ["custodia", {
      temas: ["*"], canal: "catalogo", impacto: 3,
      acao: "Se faltar um volume, identificar custódia, transferência, segunda via, arquivo judicial, eclesiástico ou livro paralelo.",
      teste: "Anotar cota, cobertura e o que a via alternativa realmente preserva. Preparar minuta sem enviar se faltar autorização.",
    }],
  ]);
  const pivos = new Map([
    ["pista", ["original", "descendentes", "irmaos", "rede", "exterior"]],
    ["conflito", ["rivais", "original", "tempo", "descendentes", "viuvez", "inventario"]],
    ["inconclusivo", ["jurisdicao", "variantes", "folhear", "rede", "irmaos"]],
    ["negativo", ["jurisdicao", "paroquia", "descendentes", "imprensa", "inventario"]],
    ["bloqueado", ["custodia", "irmaos", "matrimonial", "descendentes", "imprensa"]],
    ["suspenso", ["acervo", "custodia", "rede", "jurisdicao"]],
    ["refutado", ["rivais", "tempo", "jurisdicao", "variantes"]],
  ]);

  const espaco = /[\p{White_Space}\u001c-\u001f]+/gu;
  const tem = (obj, chave) => Object.prototype.hasOwnProperty.call(obj, chave);
  const objeto = valor => valor !== null && typeof valor === 'object' && !Array.isArray(valor);
  const texto = valor => typeof valor === 'string' && valor.replace(espaco, '') !== '';
  const copiar = valor => JSON.parse(JSON.stringify(valor));

  function exigir(condicao, mensagem) {
    if (!condicao) throw new Error(mensagem);
  }

  function dobrarCaixa(valor) {
    return valor.replace(/[\u0000-\u007f]+|[^\u0000-\u007f]/gu, trecho => {
      if (trecho === 'ı') return trecho;
      if (trecho === 'ẞ') return 'ss';
      if (/[\u13a0-\u13ff\uab70-\uabbf]/u.test(trecho)) return trecho.toUpperCase();
      return trecho.toUpperCase().toLowerCase();
    });
  }

  function normalizar(valor) {
    return dobrarCaixa(valor).replace(espaco, ' ').replace(/^ | $/g, '');
  }

  function referencias(tarefa) {
    if (tem(tarefa, 'qualquer')) return tarefa.qualquer;
    const condicao = condicoes.find(campo => tem(tarefa, campo));
    return condicao ? [tarefa[condicao]] : [];
  }

  function validarReferencias(itens, erroAusente, erroCiclo) {
    const visitados = new Set();
    const ativos = new Set();

    for (const inicio of itens.keys()) {
      if (visitados.has(inicio)) continue;
      const pilha = [{ id: inicio, apontadores: referencias(itens.get(inicio)), pos: 0 }];
      ativos.add(inicio);
      while (pilha.length) {
        const atual = pilha[pilha.length - 1];
        if (atual.pos === atual.apontadores.length) {
          visitados.add(atual.id);
          ativos.delete(atual.id);
          pilha.pop();
          continue;
        }
        const alvo = atual.apontadores[atual.pos++];
        exigir(itens.has(alvo), erroAusente + String(alvo));
        exigir(!ativos.has(alvo), erroCiclo + String(alvo));
        if (visitados.has(alvo)) continue;
        pilha.push({ id: alvo, apontadores: referencias(itens.get(alvo)), pos: 0 });
        ativos.add(alvo);
      }
    }
  }

  function gerar(opcoes) {
    exigir(objeto(opcoes), 'Informe temas válidos, objetivo, recorte e ramo.');
    const { objetivo, temas: escolhidos, ramo, recorte, vinculos = [] } = opcoes;
    exigir(Array.isArray(escolhidos) && escolhidos.length && escolhidos.every(tema => temas.includes(tema)) &&
      [objetivo, recorte, ramo].every(texto), 'Informe temas válidos, objetivo, recorte e ramo.');
    const itens = new Map();
    for (const [id, rota] of rotas) {
      if (!rota.temas.includes('*') && !escolhidos.some(tema => rota.temas.includes(tema))) continue;
      const tarefa = {
        id, estrategia: id, ramo, canal: rota.canal, impacto: rota.impacto,
        pergunta: `${objetivo} / ${id}`, acao: `${rota.acao} Recorte — ${recorte}`, teste: rota.teste,
      };
      if (id !== 'acervo') tarefa.apos = 'acervo';
      itens.set(id, tarefa);
    }
    const erroVinculo = 'Use --vincular destino=via1,via2 com IDs do plano e sem repetição.';
    exigir(Array.isArray(vinculos) && vinculos.every(vinculo => typeof vinculo === 'string'), erroVinculo);
    for (const vinculo of vinculos) {
      const pos = vinculo.indexOf('=');
      exigir(pos >= 0, erroVinculo);
      const tarefa = itens.get(vinculo.slice(0, pos));
      const alvos = vinculo.slice(pos + 1).split(',');
      exigir(tarefa && tem(tarefa, 'apos') && alvos.every(alvo => alvo !== ''), erroVinculo);
      delete tarefa.apos;
      if (alvos.length === 1) tarefa.depende = alvos[0];
      else tarefa.qualquer = alvos;
    }
    validarReferencias(itens, 'Vínculo ausente ou circular: ', 'Vínculo ausente ou circular: ');
    return { objetivo, temas: escolhidos.slice(), recorte, tarefas: Array.from(itens.values()) };
  }

  function plano(fila) {
    exigir(objeto(fila) && texto(fila.objetivo) &&
      Array.isArray(fila.tarefas) && fila.tarefas.length, 'Defina objetivo e tarefas');
    const itens = new Map();
    const consultas = new Set();
    for (const original of fila.tarefas) {
      exigir(objeto(original), 'Cada tarefa exige um objeto');
      const tarefa = copiar(original);
      for (const campo of ['id', 'ramo', 'canal', 'pergunta', 'acao', 'teste']) {
        exigir(texto(tarefa[campo]), 'Campo obrigatório ' + campo);
      }
      // A chave de duplicidade normaliza também espaços internos. O canal exibido
      // mantém a grafia normalizada de `strip().casefold()` da fila original.
      tarefa.canal = dobrarCaixa(original.canal.replace(/^[\p{White_Space}\u001c-\u001f]+|[\p{White_Space}\u001c-\u001f]+$/gu, ''));
      const { id, impacto } = tarefa;
      exigir(!itens.has(id), 'ID repetido ' + id);
      const consulta = JSON.stringify(['canal', 'pergunta', 'acao'].map(campo => normalizar(tarefa[campo])));
      exigir(!consultas.has(consulta), 'Consulta duplicada ' + id);
      consultas.add(consulta);
      exigir(Number.isInteger(impacto) && impacto >= 1 && impacto <= 5, 'Impacto de 1 a 5 em ' + id);
      const restricoes = condicoes.filter(campo => tem(tarefa, campo));
      exigir(restricoes.length <= 1, 'Use uma condição por tarefa');
      if (tem(tarefa, 'estrategia')) exigir(rotas.has(tarefa.estrategia), 'Estratégia desconhecida em ' + id);
      if (tem(tarefa, 'qualquer')) {
        exigir(Array.isArray(tarefa.qualquer) && tarefa.qualquer.length && tarefa.qualquer.every(texto),
          'qualquer exige uma lista de IDs');
        exigir(!restricoes.length, 'Use uma condição por tarefa');
      }
      itens.set(id, tarefa);
    }
    validarReferencias(itens, 'ID ausente ', 'Ciclo na fila em ');
    return { objetivo: fila.objetivo, itens };
  }

  function historico(itens, registros) {
    const estado = new Map();
    const invalidados = new Map();
    exigir(Array.isArray(registros), 'Histórico incompatível com a fila');
    const dependentes = new Map();
    for (const [filho, tarefa] of itens) {
      const vias = tarefa.qualquer ?? (tem(tarefa, 'depende') ? [tarefa.depende] : []);
      for (const alvo of new Set(vias)) {
        if (!dependentes.has(alvo)) dependentes.set(alvo, []);
        dependentes.get(alvo).push(filho);
      }
    }
    for (const evento of registros) {
      exigir(objeto(evento) && itens.has(evento.id) && resultados.includes(evento.resultado),
        'Histórico incompatível com a fila');
      if (evento.resultado === 'reabrir') {
        const revisar = [evento.id];
        const vistos = new Set();
        while (revisar.length) {
          const alvo = revisar.pop();
          if (vistos.has(alvo)) continue;
          vistos.add(alvo);
          for (const filho of dependentes.get(alvo) ?? []) {
            if (estado.has(filho) && estado.get(filho).resultado !== 'suspenso') {
              invalidados.set(filho, evento.id);
              estado.delete(filho);
            }
            revisar.push(filho);
          }
        }
      }
      invalidados.delete(evento.id);
      estado.set(evento.id, evento);
    }
    return { estado, invalidados };
  }

  function recortar(itens, ramo) {
    exigir(ramo === null || typeof ramo === 'string', 'Ramo não encontrado');
    const escopo = new Set();
    const ramoNormalizado = ramo ? dobrarCaixa(ramo) : null;
    for (const [id, tarefa] of itens) {
      if (!ramo || dobrarCaixa(tarefa.ramo) === ramoNormalizado) escopo.add(id);
    }
    exigir(escopo.size, 'Ramo não encontrado');
    const anteriores = Array.from(escopo);
    while (anteriores.length) {
      for (const id of referencias(itens.get(anteriores.pop()))) {
        if (escopo.has(id)) continue;
        escopo.add(id);
        anteriores.push(id);
      }
    }
    return escopo;
  }

  function tarefasDoRamo(fila, ramo) {
    const { itens } = plano(fila);
    const escopo = recortar(itens, ramo);
    return Array.from(itens.values()).filter(t => escopo.has(t.id));
  }

  function motivoPausa(tarefa, status, suspensos) {
    if (tem(tarefa, 'qualquer') && !tarefa.qualquer.some(id => status.get(id) === 'confirmado')) {
      return 'aguarda confirmação de uma via em ' + tarefa.qualquer.join(', ');
    }
    const condicao = condicoes.find(campo => tem(tarefa, campo));
    if (condicao) {
      const anterior = tarefa[condicao];
      const resultado = status.get(anterior);
      if (!resultado || resultado === 'inspecionar' ||
        (condicao === 'depende' && resultado !== 'confirmado') ||
        (condicao === 'alternativa' && fins.has(resultado))) {
        return `${condicao} ${anterior} (${resultado || 'pendente'})`;
      }
    }
    return suspensos.has(tarefa.canal) ? 'canal suspenso' : null;
  }

  function separarTarefas(itens, escopo, estado, status, suspensos, projeto) {
    const livres = [];
    const pausas = new Map();
    const revisoes = [];
    for (const [id, tarefa] of itens) {
      if (!escopo.has(id)) continue;
      if (status.has(id)) {
        if (status.get(id) === 'inspecionar') {
          if (suspensos.has(tarefa.canal) && projeto) pausas.set(id, 'canal suspenso');
          else revisoes.push({ ...tarefa, evidencia: copiar(estado.get(id)) });
        }
        continue;
      }
      const pausa = motivoPausa(tarefa, status, suspensos);
      if (pausa) pausas.set(id, pausa);
      else livres.push(tarefa);
    }
    return { livres, pausas, revisoes };
  }

  function formarLote(livres, itens, escopo, status, limite) {
    const razoes = new Map();
    for (const tarefa of livres) {
      const motivos = [];
      for (const [id, resultado] of status) {
        if (escopo.has(id) && itens.get(id).ramo === tarefa.ramo &&
            pivos.get(resultado)?.includes(tarefa.estrategia)) motivos.push(id);
      }
      if (motivos.length) razoes.set(tarefa.id, motivos);
    }
    const lote = [];
    const canais = new Set();
    function ordenar(a, b) {
      const bonusA = Number(razoes.has(a.id));
      const bonusB = Number(razoes.has(b.id));
      return (b.impacto + bonusB) - (a.impacto + bonusA) || bonusB - bonusA || b.impacto - a.impacto;
    }
    for (const tarefa of livres.slice().sort(ordenar)) {
      if (lote.length === limite) break;
      if (canais.has(tarefa.canal)) continue;
      lote.push(tarefa);
      canais.add(tarefa.canal);
    }
    return { lote, razoes };
  }

  function sugerirRotas(itens, escopo, status, suspensos) {
    const aplicadas = new Map();
    for (const tarefa of itens.values()) {
      if (!aplicadas.has(tarefa.ramo)) aplicadas.set(tarefa.ramo, new Set());
      aplicadas.get(tarefa.ramo).add(tarefa.estrategia);
    }
    const sugestoes = new Map();
    for (const [id, resultado] of status) {
      if (!escopo.has(id) || !pivos.has(resultado) || resultado === 'refutado') continue;
      const anteriores = aplicadas.get(itens.get(id).ramo);
      const caminhos = pivos.get(resultado).filter(rota => !anteriores.has(rota) && !suspensos.has(rotas.get(rota).canal));
      if (caminhos.length) sugestoes.set(id, caminhos);
    }
    return sugestoes;
  }

  function compararUnicode(a, b) {
    const aa = Array.from(a, letra => letra.codePointAt(0));
    const bb = Array.from(b, letra => letra.codePointAt(0));
    for (let i = 0; i < Math.min(aa.length, bb.length); i++) {
      if (aa[i] !== bb[i]) return aa[i] - bb[i];
    }
    return aa.length - bb.length;
  }

  // Conferir todas as campanhas abertas no projeto, sem misturar os IDs locais das filas.
  const canalProjeto = canal => normalizar(canal).normalize('NFC');

  function suspensoes(campanhas) {
    const canais = new Set();
    for (const { fila, registros } of campanhas) {
      const { itens } = plano(fila);
      const { estado } = historico(itens, registros);
      for (const [id, evento] of estado) {
        if (evento.resultado === 'suspenso') canais.add(canalProjeto(itens.get(id).canal));
      }
    }
    return Array.from(canais).sort(compararUnicode);
  }

  function avaliar(objetivo, itens, historicoAtual, limite, ramo, canaisProjeto) {
    const { estado, invalidados } = historicoAtual;
    const status = new Map(Array.from(estado, ([id, evento]) => [id, evento.resultado])
      .filter(([, resultado]) => resultado !== 'reabrir'));
    const suspensos = new Set(canaisProjeto);
    if (canaisProjeto) {
      for (const tarefa of itens.values()) tarefa.canal = canalProjeto(tarefa.canal);
    }
    for (const [id, resultado] of status) {
      if (resultado === 'suspenso') suspensos.add(itens.get(id).canal);
    }
    const escopo = recortar(itens, ramo);
    const { livres, pausas, revisoes } = separarTarefas(itens, escopo, estado, status, suspensos, canaisProjeto);
    const { lote, razoes } = formarLote(livres, itens, escopo, status, limite);
    const sugestoes = sugerirRotas(itens, escopo, status, suspensos);
    const pendencias = [];
    const concluidas = [];
    for (const [id, resultado] of status) {
      if (!escopo.has(id)) continue;
      (fins.has(resultado) ? concluidas : pendencias).push([id, resultado]);
    }
    const alertas = [];
    for (const [id, pausa] of pausas) {
      const anterior = itens.get(id).alternativa;
      if (pausa === 'canal suspenso' ||
          (anterior && suspensos.has(itens.get(anterior).canal) && !status.has(anterior))) alertas.push(id);
    }
    const estrategias = Array.from(new Set(Array.from(sugestoes.values()).flat())).sort();
    let decisao = 'sintetizar';
    if (revisoes.length) decisao = 'revisar';
    else if (lote.length) decisao = 'investigar';
    else if (alertas.length || sugestoes.size) decisao = 'avaliar_rotas';
    let balanco = 'conferir alcance e condicionais';
    if (lote.length || revisoes.length) balanco = 'em andamento';
    else if (pendencias.length || alertas.length) balanco = 'reavaliar lacunas e rotas independentes';
    return {
      invalidados: Object.fromEntries(Array.from(invalidados).filter(([id]) => escopo.has(id))),
      objetivo, ramo, decisao,
      prioridade_por_obstaculo: Object.fromEntries(lote.filter(tarefa => razoes.has(tarefa.id))
        .map(tarefa => [tarefa.id, razoes.get(tarefa.id)])),
      canais_suspensos: Array.from(suspensos).sort(compararUnicode),
      bloqueios_a_rever: alertas,
      rotas_a_conferir: Object.fromEntries(sugestoes),
      balanco,
      estrategias: Object.fromEntries(estrategias.map(id => {
        const { acao, teste } = rotas.get(id);
        return [id, { acao, teste }];
      })),
      revisoes, lote,
      aguardam_outro_lote: livres.length - lote.length,
      condicionais: Object.fromEntries(pausas),
      pendencias: Object.fromEntries(pendencias),
      concluidas: Object.fromEntries(concluidas),
    };
  }

  function decidir(fila, registros = [], limite = 3, ramo = null, canaisProjeto = null) {
    exigir(Number.isInteger(limite) && limite > 0, 'Limite positivo');
    const { objetivo, itens } = plano(fila);
    return avaliar(objetivo, itens, historico(itens, registros), limite, ramo, canaisProjeto);
  }

  // O ID pertence à sua campanha. Um canal externo só recebe uma tarefa por
  // rodada. A leitura local pode ocorrer em paralelo em ramos independentes.
  function paralelas(campanhas, limite = 4) {
    exigir(campanhas instanceof Map && Number.isSafeInteger(limite) && limite > 0 && limite <= 12,
      'Use um mapa de campanhas e limite de 1 a 12 ramos.');
    const suspensos = suspensoes(campanhas.values());
    const jaFeitas = new Set(), candidatos = [], repetidas = [], alternativas = [];
    const chave = t => JSON.stringify([t.canal, t.pergunta, t.acao].map(canalProjeto));
    for (const [nome, {fila, registros}] of campanhas) {
      const {itens, objetivo} = plano(fila);
      const atual = historico(itens, registros);
      for (const [id, evento] of atual.estado) {
        if (!['reabrir', 'dispensado'].includes(evento.resultado)) jaFeitas.add(chave(itens.get(id)));
      }
      const planoAtual = avaliar(objetivo, itens, atual, itens.size, null, suspensos);
      for (const [id, rotas] of Object.entries(planoAtual.rotas_a_conferir)) {
        alternativas.push({nome, objetivo, id, ramo: itens.get(id).ramo,
          rotas: rotas.map(rota => ({id: rota, ...planoAtual.estrategias[rota]}))});
      }
      for (const tarefa of itens.values()) {
        const id = tarefa.id;
        if (tem(planoAtual.condicionais, id) || tem(planoAtual.pendencias, id) ||
            tem(planoAtual.concluidas, id)) continue;
        candidatos.push({nome, objetivo, tarefa, prioridade: tarefa.impacto +
          Number(tem(planoAtual.prioridade_por_obstaculo, id))});
      }
    }
    const ramos = new Map(), consultas = new Set();
    for (const item of candidatos.sort((a, b) => b.prioridade - a.prioridade)) {
      const t = item.tarefa, ramo = canalProjeto(t.ramo), consulta = chave(t);
      if (jaFeitas.has(consulta) || consultas.has(consulta)) {
        repetidas.push({nome:item.nome, id:t.id, ramo:t.ramo, registrada:jaFeitas.has(consulta)});
        continue;
      }
      consultas.add(consulta);
      if (!ramos.has(ramo)) ramos.set(ramo, []);
      ramos.get(ramo).push(item);
    }
    // Se um ramo só tem um canal, realocar outro ramo para sua segunda via.
    const vagas = new Map();
    function alocar(ramo, vistos) {
      for (const item of ramos.get(ramo)) {
        const canal = item.tarefa.canal;
        const vaga = canal === 'local' ? ramo : null;
        const id = JSON.stringify([canal, vaga]);
        if (vistos.has(id)) continue;
        vistos.add(id);
        const anterior = vagas.get(id);
        if (!anterior || alocar(canalProjeto(anterior.tarefa.ramo), vistos)) {
          vagas.set(id, item);
          return true;
        }
      }
      return false;
    }
    for (const ramo of ramos.keys()) {
      if (vagas.size >= limite) break;
      alocar(ramo, new Set());
    }
    return {lote:[...vagas.values()], repetidas, alternativas, suspensos};
  }

  function dataLocal() {
    const agora = new Date();
    const fuso = agora.getTimezoneOffset();
    const local = new Date(agora.getTime() - fuso * 60000).toISOString().slice(0, 19);
    const horas = String(Math.floor(Math.abs(fuso) / 60)).padStart(2, '0');
    const minutos = String(Math.abs(fuso) % 60).padStart(2, '0');
    return `${local}${fuso > 0 ? '-' : '+'}${horas}:${minutos}`;
  }

  function registrar(fila, registros, entrada, canaisProjeto = null) {
    const { objetivo, itens } = plano(fila);
    const historicoAtual = historico(itens, registros);
    exigir(objeto(entrada), 'Confira ID, resultado e justificativa');
    const { id, resultado, nota, fonte = '', controle = '', revisao = '' } = entrada;
    exigir(itens.has(id) && resultados.includes(resultado) && texto(nota), 'Confira ID, resultado e justificativa');
    const atual = historicoAtual.estado.get(id)?.resultado;
    if (resultado === 'reabrir') {
      exigir(atual !== undefined && atual !== 'reabrir', 'Nada para reabrir');
    } else {
      exigir(atual === undefined || atual === 'reabrir' || atual === 'inspecionar',
        'Já registrado. Só reabra com informação nova.');
      if (canaisProjeto && resultado !== 'dispensado') {
        exigir(!canaisProjeto.includes(canalProjeto(itens.get(id).canal)), 'Canal suspenso no projeto.');
      }
      if (atual !== 'inspecionar' && resultado !== 'dispensado') {
        const { condicionais } = avaliar(objetivo, itens, historicoAtual, 3, null, canaisProjeto);
        exigir(!tem(condicionais, id), 'Condição pendente ou canal suspenso');
      }
      if (['confirmado', 'refutado'].includes(resultado)) {
        exigir(atual === 'inspecionar' && texto(revisao),
          'Antes registre inspecionar e faça a revisão independente');
      }
      if (resultado === 'negativo') exigir(texto(controle), 'Negativo exige controle positivo no mesmo método e recorte');
      if (resultado !== 'dispensado') exigir(texto(fonte), 'Informe acervo e localização ou registro do bloqueio');
    }
    return { id, resultado, nota, fonte, controle, revisao, data: dataLocal() };
  }

  global.Campanhas = Object.freeze({ gerar, decidir, registrar, paralelas, suspensoes, tarefasDoRamo, temas, resultados });
})(globalThis);
