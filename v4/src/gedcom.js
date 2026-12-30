(function () {
  'use strict';

  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const analises = new WeakMap();
  const limites = Object.freeze({ bytes: 16 * 1024 * 1024, linhas: 200000, profundidade: 32 });
  const caminhos = Object.freeze({
    original: 'importacao/gedcom/original.ged',
    mapa: 'importacao/gedcom/mapa.json',
    relatorio: 'importacao/gedcom/relatorio.json',
  });
  const linhaGed = /^(0|[1-9][0-9]?) (?:(@[A-Za-z0-9_.:-]{1,128}@) )?([A-Z][A-Z0-9_]*|_[A-Z0-9_]+)(?: ([^\r\n]*))?$/u;
  const xref = /^@[A-Za-z0-9_.:-]{1,128}@$/;
  const alvos = new Map(Object.entries({
    FAMC: 'FAM', FAMS: 'FAM', HUSB: 'INDI', WIFE: 'INDI', CHIL: 'INDI', ALIA: 'INDI',
    ASSO: 'INDI', ANCI: 'SUBM', DESI: 'SUBM', SUBM: 'SUBM', SUBN: 'SUBN',
    SOUR: 'SOUR', REPO: 'REPO', OBJE: 'OBJE', SNOTE: 'SNOTE',
  }));
  const ancestrais = [['HUSB', 'pai', 'M'], ['WIFE', 'mae', 'F']];
  const eventosIndi = new Map(Object.entries({
    BIRT: 'Nascimento', DEAT: 'Óbito', BAPM: 'Batismo', CHR: 'Batismo', BURI: 'Sepultamento',
    ADOP: 'Adoção', RESI: 'Residência', OCCU: 'Ocupação', IMMI: 'Imigração', EMIG: 'Emigração',
    EVEN: 'Evento', CENS: 'Censo', NATU: 'Naturalização', CREM: 'Cremação',
  }));
  const eventosFam = new Map(Object.entries({
    MARR: 'Casamento', DIV: 'Divórcio', ENGA: 'Noivado', EVEN: 'Evento familiar', RESI: 'Residência familiar',
  }));

  const filhos = (no, tag) => no.filhos.filter(f => f.tag === tag);
  const local = no => `Linha ${no.linha} · ${no.tag}`;
  function falha(no, mensagem) {
    throw new Error(`${local(no)} — ${mensagem}`);
  }
  function unico(no, tag, obrigatorio = false) {
    const lista = filhos(no, tag);
    if (lista.length > 1) falha(lista[1], 'Estrutura repetida.');
    if (obrigatorio && !lista.length) falha(no, `Estrutura ${tag} ausente.`);
    return lista[0];
  }

  function ler(original) {
    let texto;
    try { texto = decoder.decode(original); }
    catch { throw new Error('GEDCOM inválido. Exporte GEDCOM 5.5.1 ou 7 em UTF-8.'); }
    const registros = [], linhas = [], pilha = [], registrosPorXref = new Map();
    const separar = /([^\r\n]*)(?:\r\n|\r|\n|$)/g;
    for (const [trecho, linha] of texto.matchAll(separar)) {
      if (!trecho) break;
      const pos = linhas.length + 1;
      const dados = linhaGed.exec(linha);
      if (!dados || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(linha)) {
        falha({ linha: pos, tag: dados?.[3] || 'GEDCOM' }, 'Sintaxe ou caractere de controle inválido.');
      }
      const [, nivel, chave, tag, valor = ''] = dados;
      const prof = Number(nivel);
      const no = { linha: pos, chave, tag, valor, filhos: [], pai: pilha[prof - 1] };
      if (tag.length > 99) falha({ linha: pos, tag: 'GEDCOM' }, 'Tag excede o limite de 99 caracteres.');
      if (pos > limites.linhas || prof > limites.profundidade) falha(no, 'Limite de linhas ou níveis excedido.');
      if (prof > pilha.length) falha(no, 'O nível pulou uma geração de estruturas.');
      if (chave && prof) falha(no, 'XREF de registro deve estar no nível zero.');
      if (chave) {
        if (registrosPorXref.has(chave)) falha(no, 'XREF duplicado.');
        registrosPorXref.set(chave, no);
      }
      if (no.pai) no.pai.filhos.push(no);
      else registros.push(no);
      linhas.push(no);
      pilha.length = prof;
      pilha.push(no);
    }
    return { registros, registrosPorXref, linhas };
  }

  function validar(lido) {
    const { registros, linhas, registrosPorXref } = lido;
    const cab = registros[0], fim = registros.at(-1);
    if (cab?.tag !== 'HEAD' || cab.chave || cab.valor) falha(cab || { linha: 1, tag: 'HEAD' }, 'Cabeçalho HEAD ausente ou inválido.');
    if (fim.tag !== 'TRLR' || fim.chave || fim.valor || fim.filhos.length) falha(fim, 'Fechamento TRLR ausente ou inválido.');
    for (const no of registros.slice(1, -1)) {
      if (no.tag === 'HEAD' || no.tag === 'TRLR') falha(no, 'Cabeçalho ou fechamento em posição inválida.');
      if (['INDI', 'FAM', 'NOTE', 'SNOTE', 'SOUR', 'OBJE', 'REPO', 'SUBM', 'SUBN'].includes(no.tag) && !no.chave) {
        falha(no, 'Registro sem identificador XREF.');
      }
      if ((no.tag === 'INDI' || no.tag === 'FAM') && no.valor) falha(no, 'O registro não aceita valor na linha inicial.');
    }
    const gedc = unico(cab, 'GEDC', true);
    const vers = unico(gedc, 'VERS', true);
    const versao = vers.valor.trim();
    if (versao !== '5.5.1' && !/^7(?:\.0(?:\.[0-9]+)?)?$/.test(versao)) falha(vers, 'Versão fora do subconjunto GEDCOM 5.5.1 e 7.0.');
    const v7 = versao !== '5.5.1', char = unico(cab, 'CHAR', !v7);
    if (v7 && registrosPorXref.has('@VOID@')) falha(registrosPorXref.get('@VOID@'), 'XREF reservado no GEDCOM 7.0.');
    if (char && char.valor.trim().toUpperCase() !== 'UTF-8') falha(char, 'Codificação incompatível. Exporte em UTF-8.');
    for (const no of [cab, gedc, vers, char, fim].filter(Boolean)) no.usado = true;

    for (const no of linhas) {
      if (!no.pai) continue;
      const ponteiro = xref.test(no.valor);
      const nota = no.tag === 'NOTE' && !v7;
      const tipo = no.pai === cab && no.tag === 'SOUR' ? undefined : alvos.get(no.tag) ?? (nota ? 'NOTE' : undefined);
      const campoDeFamilia = no.pai.tag === 'FAM' && ['HUSB', 'WIFE', 'CHIL'].includes(no.tag);
      if ((campoDeFamilia || ['FAMC', 'FAMS', 'ALIA', 'SNOTE'].includes(no.tag)) && !ponteiro) {
        falha(no, 'Ponteiro XREF inválido.');
      }
      if (!ponteiro || (v7 && no.tag === 'NOTE')) continue;
      if (v7 && no.valor === '@VOID@') {
        no.vazio = true;
        continue;
      }
      const destino = registrosPorXref.get(no.valor);
      if (!destino) falha(no, `Ponteiro pendente ${no.valor}.`);
      if (tipo && tipo !== destino.tag) falha(no, `Ponteiro para ${destino.tag}. O destino deve ser ${tipo}.`);
      no.destino = destino;
    }
    return versao;
  }

  function textoDo(no, v7) {
    no.usado = true;
    const desescapar = texto => v7 ? texto.replace(/^@@/, '@') : texto.replace(/@@/g, '@');
    let texto = desescapar(no.valor);
    for (const f of no.filhos) {
      if (f.tag === 'CONT' || (f.tag === 'CONC' && !v7)) {
        f.usado = true;
        texto += (f.tag === 'CONT' ? '\n' : '') + desescapar(f.valor);
      }
    }
    return texto;
  }

  function nomeDo(no, v7) {
    const texto = textoDo(no, v7).trim();
    return texto.replace(/ *\/([^/]*)\/ */g, (trecho, sobrenome, i) =>
      (i ? ' ' : '') + sobrenome + (i + trecho.length < texto.length ? ' ' : '')).trim();
  }

  function anoExato(texto) {
    const partes = /^(?:([0-9]{1,2}) )?(?:(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC) )?([0-9]{1,4})$/i.exec(texto);
    if (!partes) return undefined;
    const [, dia, mes, ano] = partes, a = Number(ano);
    if (!a) return undefined;
    if (dia) {
      const bissexto = a % 4 === 0 && (a % 100 !== 0 || a % 400 === 0);
      const dias = { JAN: 31, FEB: bissexto ? 29 : 28, MAR: 31, APR: 30, MAY: 31, JUN: 30,
        JUL: 31, AUG: 31, SEP: 30, OCT: 31, NOV: 30, DEC: 31 };
      if (!mes || Number(dia) < 1 || Number(dia) > dias[mes.toUpperCase()]) return undefined;
    }
    return a;
  }

  function rotuloDaPessoa({ ficha: { nome, id } }) {
    return `${nome.length <= 120 ? nome : nome.slice(0, 119) + '…'} (${id})`;
  }

  function conferirCiclos(grafo) {
    const ativos = new Set(), visitados = new Set();
    for (const inicio of grafo.keys()) {
      if (visitados.has(inicio)) continue;
      const pilha = [{ pessoa: inicio, elos: (grafo.get(inicio) ?? []).values() }];
      ativos.add(inicio);
      while (pilha.length) {
        const estado = pilha.at(-1), proximo = estado.elos.next();
        if (proximo.done) {
          ativos.delete(estado.pessoa);
          visitados.add(estado.pessoa);
          pilha.pop();
          continue;
        }
        const { ascendente, origem } = proximo.value;
        if (ativos.has(ascendente)) falha(origem, 'Ciclo de filiação no arquivo.');
        if (visitados.has(ascendente)) continue;
        ativos.add(ascendente);
        pilha.push({ pessoa: ascendente, elos: (grafo.get(ascendente) ?? []).values() });
      }
    }
  }

  function converter(lido, versao, avisar, mapa, parentescos) {
    const v7 = versao !== '5.5.1';
    const pessoas = new Map(), lugares = new Map(), documentos = [];
    const familias = new Map();
    const registrosDe = tag => [...lido.registrosPorXref.values()].filter(no => no.tag === tag);
    function atribuirIds(registros, prefixo, registrar) {
      registros.sort((a, b) => a.chave < b.chave ? -1 : a.chave === b.chave ? 0 : 1);
      for (const [i, no] of registros.entries()) {
        const id = `ged-${prefixo}${i + 1}`;
        mapa.push({ xref: no.chave, id, linha: no.linha, tag: no.tag });
        no.usado = true;
        registrar(no, id);
      }
    }
    atribuirIds(registrosDe(v7 ? 'SNOTE' : 'NOTE'), 'n', (no, id) => {
      no.documento = id;
      documentos.push({ id, titulo: 'Nota compartilhada do GEDCOM', privado: true, transcricao: textoDo(no, v7) });
    });
    atribuirIds(registrosDe('INDI'), 'p', (no, id) => {
      const nomes = filhos(no, 'NAME').map(nome => nomeDo(nome, v7)).filter(Boolean);
      if (!nomes.length) avisar(no, 'revisao', 'Ficha sem nome. Foi usado um rótulo para seleção.');
      const sexo = unico(no, 'SEX');
      if (sexo) {
        sexo.usado = true;
        avisar(sexo, 'perda', 'A matriz não tem campo de sexo. A informação permanece no original.');
      }
      const ficha = { id, nome: nomes[0] || `Pessoa sem nome (${id})`, privado: true, fatos: [] };
      if (nomes.length > 1) ficha.outros_nomes = [...new Set(nomes.slice(1))].filter(nome => nome !== ficha.nome);
      pessoas.set(no, { ficha, sexo: sexo?.valor, familias: new Map(), adocoes: new Map() });
    });
    if (!pessoas.size) falha(lido.registros[0], 'O arquivo precisa conter pelo menos um registro INDI.');

    function notas(no, alvo) {
      const textos = [], docs = [];
      for (const nota of no.filhos.filter(f => f.tag === 'NOTE' || (v7 && f.tag === 'SNOTE'))) {
        if (nota.destino?.documento || nota.vazio) {
          nota.usado = true;
          if (nota.destino?.documento) docs.push(nota.destino.documento);
        } else if (!nota.destino) {
          const texto = textoDo(nota, v7);
          if (texto) textos.push(texto);
        }
      }
      if (docs.length) alvo.docs = [...new Set(docs)];
      return textos;
    }
    function evento(no, rotulo) {
      const resultado = { nivel: 'pista', privado: true };
      const texto = textoDo(no, v7);
      const partes = [rotulo];
      if (texto && texto !== 'Y') partes.push(texto);
      const data = unico(no, 'DATE');
      if (data) {
        const literal = textoDo(data, v7);
        const frase = v7 && unico(data, 'PHRASE');
        const fraseLiteral = frase && textoDo(frase, v7);
        if (literal || fraseLiteral) {
          if (literal) partes.push('Data GEDCOM: ' + literal);
          if (fraseLiteral) partes.push('Expressão original: ' + fraseLiteral);
          const ano = fraseLiteral ? undefined : anoExato(literal);
          if (ano !== undefined) resultado.ano = ano;
          else avisar(data, 'revisao', 'Data mantida como texto, sem ano atribuído.');
        }
      }
      const lugar = unico(no, 'PLAC');
      if (lugar) {
        const nome = textoDo(lugar, v7);
        if (nome.trim()) {
          if (!lugares.has(nome)) lugares.set(nome, { id: `ged-l${lugares.size + 1}`, nome, privado: true });
          resultado.lugar = lugares.get(nome).id;
        }
      }
      partes.push(...notas(no, resultado));
      resultado.texto = partes.join('\n');
      return resultado;
    }
    function vincular(pessoa, familia, no) {
      if (!familia) return;
      if (!pessoa.familias.has(familia)) pessoa.familias.set(familia, []);
      pessoa.familias.get(familia).push(no);
    }
    function membros(familia) {
      return ancestrais.map(([tag, campo, sexo]) => ({ campo, sexo, no: familia[tag], pessoa: pessoas.get(familia[tag]?.destino) }))
        .filter(elo => elo.pessoa);
    }
    for (const no of registrosDe('FAM')) {
      no.usado = true;
      const familia = { no, HUSB: unico(no, 'HUSB'), WIFE: unico(no, 'WIFE') };
      familias.set(no, familia);
      for (const ref of [familia.HUSB, familia.WIFE].filter(Boolean)) ref.usado = true;
      if (familia.HUSB?.destino && familia.HUSB.destino === familia.WIFE?.destino) {
        falha(familia.WIFE, 'A mesma pessoa ocupa os dois papéis da família.');
      }
      for (const ref of filhos(no, 'CHIL')) {
        ref.usado = true;
        const pessoa = pessoas.get(ref.destino);
        if (!pessoa) continue;
        if (pessoa.familias.has(familia)) avisar(ref, 'revisao', 'Referência CHIL repetida.');
        vincular(pessoa, familia, ref);
      }
      const parceiros = membros(familia);
      if (parceiros.length === 2) {
        const [a, b] = parceiros.map(p => p.pessoa);
        parentescos.push({
          tipo: 'par', nivel: 'pista', familia: no.chave, linha: no.linha, tag: no.tag,
          pessoas: [a.ficha.id, b.ficha.id],
        });
        for (const [pessoa, par] of [[a, b], [b, a]]) {
          pessoa.ficha.fatos.push({
            nivel: 'pista', privado: true,
            texto: `Par na família GEDCOM ${no.chave}: ${rotuloDaPessoa(par)}`,
          });
        }
      }
      for (const ocorrencia of no.filhos.filter(f => eventosFam.has(f.tag))) {
        if (!parceiros.length) {
          ocorrencia.usado = true;
          avisar(ocorrencia, 'perda', 'Evento familiar sem parceiro cadastrado. Permanece no GEDCOM original.');
          continue;
        }
        const fato = evento(ocorrencia, eventosFam.get(ocorrencia.tag));
        for (const { pessoa } of parceiros) {
          const outro = parceiros.find(p => p.pessoa !== pessoa)?.pessoa;
          pessoa.ficha.fatos.push(outro ? { ...fato, texto: fato.texto + '\nPar: ' + rotuloDaPessoa(outro) } : fato);
        }
      }
    }

    for (const [no, pessoa] of pessoas) {
      const { ficha } = pessoa;
      for (const ref of filhos(no, 'FAMC')) {
        ref.usado = true;
        const familia = familias.get(ref.destino);
        const anterior = pessoa.familias.get(familia);
        if (anterior?.some(f => f.tag === 'FAMC')) falha(ref, 'Referência FAMC repetida para a mesma família.');
        if (familia && !anterior) avisar(ref, 'revisao', 'Filiação indicada só pelo registro individual.');
        vincular(pessoa, familia, ref);
      }
      for (const ref of filhos(no, 'FAMS')) {
        ref.usado = true;
        const familia = familias.get(ref.destino);
        if (familia && familia.HUSB?.destino !== no && familia.WIFE?.destino !== no) {
          avisar(ref, 'perda', 'Papel conjugal ausente no registro FAM. Revise as duas referências.');
        }
      }
      for (const tag of ['BIRT', 'DEAT']) {
        const ocorrencias = filhos(no, tag);
        if (!ocorrencias.length) continue;
        const fatos = ocorrencias.map(ocorrencia => evento(ocorrencia, eventosIndi.get(tag)));
        if (ocorrencias.length === 1) ficha[tag === 'BIRT' ? 'nasc' : 'morte'] = fatos[0];
        else {
          ocorrencias.forEach(ocorrencia => avisar(ocorrencia, 'revisao', 'Evento repetido. Alternativas mantidas em fatos.'));
          ficha.fatos.push(...fatos);
        }
      }
      if (ficha.nasc?.ano > ficha.morte?.ano) {
        avisar(filhos(no, 'DEAT')[0], 'revisao', 'Óbito anterior ao nascimento pelos anos informados. Datas mantidas como texto.');
        delete ficha.nasc.ano;
        delete ficha.morte.ano;
      }
      for (const ocorrencia of no.filhos.filter(f => eventosIndi.has(f.tag) && !f.usado)) {
        ficha.fatos.push(evento(ocorrencia, eventosIndi.get(ocorrencia.tag)));
        if (ocorrencia.tag !== 'ADOP') continue;
        for (const ref of filhos(ocorrencia, 'FAMC')) {
          const familia = familias.get(ref.destino);
          if (!familia) continue;
          ref.usado = true;
          const papel = unico(ref, 'ADOP');
          if (papel) papel.usado = true;
          if (!pessoa.adocoes.has(familia)) pessoa.adocoes.set(familia, []);
          pessoa.adocoes.get(familia).push({ ref, papel: papel?.valor });
          vincular(pessoa, familia, ref);
        }
      }
      const nota = { nivel: 'pista', privado: true };
      const textos = notas(no, nota);
      if (textos.length || nota.docs) ficha.fatos.push({ ...nota, texto: ['Nota GEDCOM', ...textos].join('\n') });
    }

    const grafo = new Map();
    for (const pessoa of pessoas.values()) {
      const linhas = [];
      const opcoes = [];
      for (const [familia, refs] of pessoa.familias) {
        const ref = refs.find(f => f.pai.tag === 'INDI') ?? refs[0];
        const pedi = unico(ref, 'PEDI'), stat = unico(ref, 'STAT');
        const adocoes = pessoa.adocoes.get(familia) ?? [];
        const extensoes = refs.some(f => f.filhos.some(c => /^_[FM]REL$/.test(c.tag)));
        for (const f of [pedi, stat].filter(Boolean)) f.usado = true;
        const tipo = pedi?.valor.toUpperCase();
        const opiniao = stat?.valor.toUpperCase();
        const elos = membros(familia);
        for (const { pessoa: ascendente } of elos) linhas.push({ ascendente, origem: ref });
        const papeisCompativeis = elos.every(elo => !elo.pessoa.sexo || ['U', elo.sexo].includes(elo.pessoa.sexo));
        const alternativa = (tipo && tipo !== 'BIRTH') || (opiniao && opiniao !== 'PROVEN') || adocoes.length ||
          extensoes || !papeisCompativeis;
        opcoes.push({ ref, elos, tipo, opiniao, adocoes, alternativa, familia });
      }
      grafo.set(pessoa, linhas);
      const candidatas = opcoes.filter(opcao => !opcao.alternativa);
      const principal = candidatas.length === 1 ? candidatas[0] : undefined;
      for (const opcao of opcoes) {
        const { ref, elos, tipo, opiniao, adocoes, familia } = opcao;
        const naArvore = opcao === principal && elos.length > 0;
        const qualificadores = [tipo && `PEDI ${tipo}`, opiniao && `STAT ${opiniao}`,
          ...adocoes.map(a => `ADOP${a.papel ? ' ' + a.papel : ''}`)].filter(Boolean);
        parentescos.push({
          tipo: naArvore ? 'filiacao' : 'filiacao-em-revisao', nivel: 'pista', familia: familia.no.chave,
          linha: ref.linha, tag: ref.tag, pessoa: pessoa.ficha.id, qualificadores,
          ascendentes: elos.map(elo => ({ papel: naArvore ? elo.campo : elo.no.tag, id: elo.pessoa.ficha.id })),
        });
        if (!naArvore) {
          const papeis = elos.map(({ no, pessoa: asc }) => `${no.tag}: ${rotuloDaPessoa(asc)}`);
          pessoa.ficha.fatos.push({
            nivel: 'pista', privado: true,
            texto: [`Filiação a revisar · ${familia.no.chave}`, ...qualificadores, ...papeis].join('\n'),
          });
          avisar(ref, 'revisao', 'Filiação mantida como pista em fatos, fora da árvore.');
          continue;
        }
        for (const { campo, pessoa: asc } of elos) {
          pessoa.ficha[campo] = asc.ficha.id;
          pessoa.ficha[`ligacao_${campo}`] = {
            nivel: 'pista', porque: `GEDCOM · linha ${ref.linha} · ${ref.tag}. Filiação a verificar.`,
          };
        }
      }
    }
    conferirCiclos(grafo);
    return {
      titulo: 'Projeto importado de GEDCOM',
      pessoas: [...pessoas.values()].map(pessoa => pessoa.ficha),
      lugares: [...lugares.values()],
      documentos,
      livro: [],
    };
  }

  function analisar(bytes) {
    const entrada = bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes;
    if (!(entrada instanceof Uint8Array) || !entrada.length) throw new Error('Escolha um GEDCOM UTF-8 com conteúdo.');
    if (entrada.length > limites.bytes) throw new Error('O GEDCOM excede o limite de 16 MiB.');
    const original = new Uint8Array(entrada);
    const lido = ler(original);
    const versao = validar(lido);
    const diagnosticos = [], mapa = [], parentescos = [], familias = [], referenciasResolvidas = [];
    const avisar = (no, tipo, mensagem) => diagnosticos.push({ linha: no.linha, tag: no.tag, tipo, mensagem });
    const dados = converter(lido, versao, avisar, mapa, parentescos);
    for (const no of lido.linhas) {
      if (!no.pai && no.tag === 'FAM') familias.push({ xref: no.chave, linha: no.linha });
      if (no.destino) referenciasResolvidas.push({
        linha: no.linha, tag: no.tag, xref: no.destino.chave, destino: no.destino.tag, linhaDestino: no.destino.linha,
      });
      if (no.vazio) avisar(no, 'revisao', 'Ponteiro @VOID@. Nenhuma pessoa ou referência foi criada.');
      if (!no.usado) {
        const midia = ['OBJE', 'FILE', 'BLOB'].includes(no.tag);
        avisar(no, 'perda', midia ? 'Mídia mantida apenas no original. Nenhum destino foi aberto.' :
          'Estrutura fora do subconjunto importado. Permanece no original.');
      }
    }
    diagnosticos.sort((a, b) => a.linha - b.linha);
    diagnosticos.forEach(Object.freeze);
    const pessoas = dados.pessoas.map(({ id, nome }) => Object.freeze({ id, nome }));
    // Agrupamento linear. Só nomes principais, sem concluir identidade.
    const porNome = new Map();
    for (const {id, nome} of pessoas) {
      const chave = nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/gu, ' ').trim();
      if (!chave) continue;
      if (!porNome.has(chave)) porNome.set(chave, []);
      porNome.get(chave).push(id);
    }
    const homonimos = Object.freeze([...porNome.values()].filter(ids => ids.length > 1).map(Object.freeze));
    const avisos = diagnosticos.map(d => `${local(d)} — ${d.mensagem}`);
    parentescos.sort((a, b) => a.linha - b.linha);
    for (const p of parentescos) {
      if (p.pessoas) Object.freeze(p.pessoas);
      if (p.ascendentes) {
        p.ascendentes.forEach(Object.freeze);
        Object.freeze(p.ascendentes);
      }
      if (p.qualificadores) Object.freeze(p.qualificadores);
      Object.freeze(p);
    }
    const relatorio = Object.freeze({
      versao: 1, gedcom: versao, codificacao: 'UTF-8', pessoas: pessoas.length,
      camposSemConversao: diagnosticos.filter(d => d.tipo === 'perda').length,
      familias: Object.freeze(familias.map(Object.freeze)),
      referenciasResolvidas: Object.freeze(referenciasResolvidas.map(Object.freeze)),
      homonimos, parentescos: Object.freeze(parentescos), diagnosticos: Object.freeze(diagnosticos),
    });
    const analise = Object.freeze({
      versao, pessoas: Object.freeze(pessoas), diagnosticos: relatorio.diagnosticos, avisos: Object.freeze(avisos), relatorio,
    });
    analises.set(analise, { original, dados, mapa });
    return analise;
  }

  async function criar(analise, raiz) {
    const importacao = analises.get(analise);
    if (!importacao) throw new Error('Analise o GEDCOM antes de criar um projeto.');
    if (!analise.pessoas.some(p => p.id === raiz)) throw new Error('Escolha uma pessoa inicial da prévia GEDCOM.');
    const { original, dados, mapa } = importacao;
    const sha256 = [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', original))]
      .map(b => b.toString(16).padStart(2, '0')).join('');
    const json = valor => encoder.encode(JSON.stringify(valor, null, 2) + '\n');
    const arquivos = new Map([
      ['genealogia.json', json({ versao: 1, base: 'familia.json', diario: 'diario' })],
      ['familia.json', json({ ...dados, raiz })],
      [caminhos.original, original],
      [caminhos.mapa, json({ versao: 1, sha256, registros: mapa })],
      [caminhos.relatorio, json({
        ...analise.relatorio, original: caminhos.original, sha256, tamanho: original.length, raiz,
      })],
    ]);
    return globalThis.Projeto.abrir([...arquivos].map(([name, bytes]) => ({
      name, size: bytes.length, arrayBuffer: async () => bytes.slice().buffer,
    })));
  }

  globalThis.Gedcom = Object.freeze({ analisar, criar, limites });
})();
