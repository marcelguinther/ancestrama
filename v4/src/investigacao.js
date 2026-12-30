// Revisão da matriz privada. Os achados são sugestões e deixam a ficha intacta.
(() => {
  'use strict';

  const limite = 300;
  const tipos = ['contradicao_documental', 'citacao_contraria', 'cronologia', 'homonimos', 'grafias_historicas'];
  const lista = valor => Array.isArray(valor) ? valor : [];
  const texto = valor => typeof valor === 'string' ? valor.trim() : '';
  const ids = valores => [...new Set(valores.filter(id => texto(id)))];
  const caixa = valor => texto(valor).normalize('NFC').toLowerCase().replace(/\s+/gu, ' ');
  const semAcentos = valor => caixa(valor).normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ł', 'l');
  const completo = valor => caixa(valor).replace(/[’‘]/gu, "'");
  const rotulos = { nasc: 'nascimento', morte: 'óbito', ligacao_pai: 'vínculo com o pai', ligacao_mae: 'vínculo com a mãe' };
  const campos = { data: 'data', local: 'local', fato: 'fato', vinculo: 'vínculo' };

  const meses = [
    ['jan', 'janeiro'], ['feb', 'fev', 'fevereiro'], ['mar', 'março'], ['apr', 'abr', 'abril'],
    ['may', 'mai', 'maio'], ['jun', 'junho'], ['jul', 'julho'], ['aug', 'ago', 'agosto'],
    ['sep', 'set', 'setembro'], ['oct', 'out', 'outubro'], ['nov', 'novembro'], ['dec', 'dez', 'dezembro'],
  ];
  const porMes = new Map(meses.flatMap((nomes, mes) => nomes.map(nome => [semAcentos(nome), mes + 1])));
  const anoValido = ano => Number.isInteger(ano) && ano >= 1 && ano <= 9999;
  const ordinal = (ano, mes, dia) => ano * 10000 + mes * 100 + dia;
  function trechoData(ano, mes, dia) {
    if (!anoValido(ano)) return null;
    if (mes === undefined) return [ordinal(ano, 1, 1), ordinal(ano, 12, 31)];
    if (!Number.isInteger(mes) || mes < 1 || mes > 12) return null;
    const bissexto = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
    const ultimo = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
    if (dia === undefined) return [ordinal(ano, mes, 1), ordinal(ano, mes, ultimo)];
    if (!Number.isInteger(dia) || dia < 1 || dia > ultimo) return null;
    const data = ordinal(ano, mes, dia);
    return [data, data];
  }

  function dataExata(valor) {
    let m;
    if (/^\d{4}$/.test(valor)) return trechoData(+valor);
    if ((m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(valor))) {
      return trechoData(+m[1], +m[2], m[3] === undefined ? undefined : +m[3]);
    }
    if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(valor))) return trechoData(+m[3], +m[2], +m[1]);
    m = /^(?:(\d{1,2})(?: de)? )?([a-z]+)(?: de)? (\d{4})$/.exec(valor);
    if (!m || !porMes.has(m[2])) return null;
    return trechoData(+m[3], porMes.get(m[2]), m[1] === undefined ? undefined : +m[1]);
  }

  function intervalo(valor) {
    const literal = semAcentos(valor);
    const faixa = /^(?:bet (.+) and (.+)|from (.+) to (.+)|entre (.+) e (.+))$/.exec(literal);
    if (faixa) {
      const [inicio, fim] = faixa.slice(1).filter(Boolean).map(dataExata);
      return inicio && fim && inicio[0] <= fim[1] ? [inicio[0], fim[1]] : null;
    }
    const aberto = /^(bef|aft|from|to|antes de|depois de) (.+)$/.exec(literal);
    if (aberto) {
      const data = dataExata(aberto[2]);
      if (!data) return null;
      if (['bef', 'antes de'].includes(aberto[1])) return [-Infinity, data[0] - 1];
      if (['aft', 'depois de'].includes(aberto[1])) return [data[1] + 1, Infinity];
      if (aberto[1] === 'from') return [data[0], Infinity];
      return [-Infinity, data[1]];
    }
    return dataExata(literal);
  }

  function dataIncerta(valor) {
    const literal = semAcentos(valor);
    return /\b(?:abt|cal|est|int|circa|cerca|aproximad\w*|incert\w*|talvez|entre|antes|depois)\b|[?~]/u.test(literal) ||
      /\d{4}\s*(?:[–—/\-]|ou)\s*\d{1,4}\b/u.test(literal);
  }

  function dataEvento(ev) {
    const literal = texto(ev?.texto);
    const linhas = literal.split(/\r?\n/);
    if (linhas.some(linha => linha.startsWith('Expressão original:'))) return null;
    const gedcom = linhas.find(linha => linha.startsWith('Data GEDCOM:'));
    if (gedcom) return intervalo(gedcom.slice('Data GEDCOM:'.length));

    const declarada = trechoData(ev?.ano);
    const escrita = intervalo(literal);
    if (escrita && declarada) {
      if (escrita[1] < declarada[0] || declarada[1] < escrita[0]) return null;
      return escrita;
    }
    if (escrita) return escrita;
    // Um ano isolado pode ter sido preenchido junto de uma data expressamente aproximada.
    if (dataIncerta(literal)) return null;
    return declarada;
  }

  function dataVital(pessoa, chave, fatos) {
    const evento = pessoa[chave];
    const alternativas = evento ? [evento] : fatos;
    let limites;
    for (const alternativa of alternativas) {
      const data = dataEvento(alternativa);
      if (!data) return null;
      const afirmacao = lista(alternativa.afirmacoes).find(a => a?.campo === 'data');
      const escrita = intervalo(afirmacao?.texto);
      if (!escrita && dataIncerta(afirmacao?.texto)) return null;
      // Se a data do campo discorda do resumo, ambos continuam no conjunto de possibilidades.
      const inferior = escrita ? Math.min(escrita[0], data[0]) : data[0];
      const superior = escrita ? Math.max(escrita[1], data[1]) : data[1];
      limites = limites ? [Math.min(limites[0], inferior), Math.max(limites[1], superior)] : [inferior, superior];
    }
    return limites && { limites, alternativas };
  }

  const gruposGrafia = [
    { pt: 'João', de: 'Johann Johannes', it: 'Giovanni', pl: 'Jan' },
    { pt: 'José', de: 'Josef Joseph', it: 'Giuseppe', pl: 'Józef' },
    { pt: 'Josefa', de: 'Josepha', it: 'Giuseppa', pl: 'Józefa' },
    { pt: 'Francisco', de: 'Franz', it: 'Francesco', pl: 'Franciszek' },
    { pt: 'Carlos', de: 'Karl Carl', it: 'Carlo', pl: 'Karol' },
    { pt: 'Henrique', de: 'Heinrich', it: 'Enrico', pl: 'Henryk' },
    { pt: 'Luís Luiz', de: 'Ludwig', it: 'Luigi', pl: 'Ludwik' },
    { pt: 'Antônio António', de: 'Anton', it: 'Antonio', pl: 'Antoni' },
    { pt: 'Pedro', de: 'Peter', it: 'Pietro', pl: 'Piotr' },
    { pt: 'Estevão Estêvão', de: 'Stephan', it: 'Stefano', pl: 'Stefan' },
    { pt: 'Estanislau Stanislau', de: 'Stanislaus', it: 'Stanislao', pl: 'Stanisław' },
    { pt: 'Ana', de: 'Anna', it: 'Anna', pl: 'Anna' },
    { pt: 'Maria', de: 'Marie', it: 'Maria', pl: 'Maria Marja' },
    { pt: 'Rosália', de: 'Rosalia Rosalie', it: 'Rosalia', pl: 'Rozalia' },
    { pt: 'Eulália', de: 'Eulalia', it: 'Eulalia', pl: 'Eulalia' },
    { pt: 'Manuel Manoel', it: 'Manuele' },
    { pt: 'Teresa Thereza', de: 'Theresia', it: 'Teresa', pl: 'Teresa' },
    { pt: 'Isabel', de: 'Elisabeth', it: 'Elisabetta', pl: 'Elżbieta' },
  ];
  const grafiasPorPrenome = new Map();
  for (const grupo of gruposGrafia) {
    const variantes = Object.entries(grupo).flatMap(([idioma, nomes]) => nomes.split(' ').map(nome => ({ idioma, nome })));
    for (const { nome } of variantes) grafiasPorPrenome.set(semAcentos(nome), variantes);
  }
  const alemao = { ü: 'ue', ä: 'ae', ö: 'oe', Ü: 'Ue', Ä: 'Ae', Ö: 'Oe', ß: 'ss', ẞ: 'SS' };

  function sugerirGrafias(pessoa) {
    const nome = texto(pessoa.nome).normalize('NFC');
    const [primeiro, ...resto] = nome.split(/\s+/u);
    if (!resto.length) return [];
    const vistos = new Set([nome, pessoa.nome_paralelo?.nome, ...lista(pessoa.outros_nomes),
      ...lista(pessoa.grafias).map(g => g?.nome)].map(completo));
    const variantes = [];
    function incluir(alternativa, idioma) {
      const chave = completo(alternativa);
      if (vistos.has(chave)) return;
      vistos.add(chave);
      variantes.push({ nome: alternativa, idioma });
    }
    for (const v of grafiasPorPrenome.get(semAcentos(primeiro)) || []) {
      incluir([v.nome, ...resto].join(' '), v.idioma);
    }
    const juntos = resto.join(' ');
    const transliterado = juntos.replace(/[üäöÜÄÖßẞ]/gu, letra => alemao[letra]);
    if (transliterado !== juntos) incluir(primeiro + ' ' + transliterado, 'de');
    if (/[sc]k[ia]$/iu.test(juntos)) {
      const troca = { i: 'a', a: 'i', I: 'A', A: 'I' };
      incluir(primeiro + ' ' + juntos.slice(0, -1) + troca[juntos.at(-1)], 'pl');
    }
    return variantes;
  }

  function* alvos(pessoa) {
    for (const evento of Object.keys(rotulos)) if (pessoa[evento]) yield [evento, pessoa[evento]];
    for (const [indice, fato] of lista(pessoa.fatos).entries()) if (fato) yield ['fatos[' + indice + ']', fato];
  }

  function analisar(dados) {
    const grupos = new Map(tipos.map(tipo => [tipo, []]));
    const documentos = new Set(lista(dados?.documentos).map(d => d?.id).filter(id => texto(id)));
    const porNome = new Map(), usados = new Set();
    const porPessoa = new Map();
    const pessoas = lista(dados?.pessoas).filter(p => texto(p?.id));
    let total = 0;

    const fontesValidas = valores => ids(valores).filter(id => documentos.has(id));
    const fontesEventos = eventos => fontesValidas(eventos.flatMap(ev => [
      ...lista(ev.docs), ...lista(ev.afirmacoes).filter(a => a?.campo === 'data')
        .flatMap(a => lista(a.citacoes).filter(c => c?.papel === 'apoio' || c?.papel === 'contraria').map(c => c.doc)),
    ]));
    function registrar(tipo, titulo, motivo, pessoas, fontes, teste, detalhes = {}) {
      total++;
      const grupo = grupos.get(tipo);
      if (grupo.length < limite) grupo.push({
        tipo, titulo, motivo, pessoas, fontes, proximosTestes: [{ texto: teste, fontes: [...fontes] }], ...detalhes,
      });
    }

    for (const pessoa of pessoas) {
      if (usados.has(pessoa.id)) continue;
      usados.add(pessoa.id);
      const eventosVitais = { nasc: [], morte: [] };
      for (const [evento, ev] of alvos(pessoa)) {
        if (evento.startsWith('fatos[')) {
          const primeiraLinha = texto(ev.texto).split(/\r?\n/, 1)[0];
          if (primeiraLinha === 'Nascimento') eventosVitais.nasc.push(ev);
          if (primeiraLinha === 'Óbito') eventosVitais.morte.push(ev);
        }
        const rotulo = rotulos[evento] || 'fato ' + (Number(evento.slice(6, -1)) + 1);
        for (const a of lista(ev.afirmacoes)) {
          if (!Object.hasOwn(campos, a?.campo)) continue;
          const citacoes = lista(a.citacoes).filter(c => documentos.has(c?.doc));
          const apoio = citacoes.filter(c => c.papel === 'apoio');
          const contra = citacoes.filter(c => c.papel === 'contraria');
          const chaveOrigem = c => caixa(c.origem) ? 'origem:' + caixa(c.origem) : 'doc:' + c.doc;
          const origensContra = new Set(contra.map(chaveOrigem));
          const papeisOpostos = apoio.length && contra.length &&
            (origensContra.size > 1 || apoio.some(c => !origensContra.has(chaveOrigem(c))));
          const origemComum = !papeisOpostos && apoio.length && contra.length;
          const detalhes = { evento, campo: a.campo };
          const descricao = campos[a.campo] + ' · ' + rotulo;
          if (contra.length) {
            registrar(papeisOpostos ? 'contradicao_documental' : 'citacao_contraria',
              papeisOpostos ? 'Citações em conflito sobre ' + descricao : 'Citação contrária sobre ' + descricao,
              papeisOpostos ? 'O mesmo campo tem citações de apoio e contrárias. Verifique se os documentos reproduzem o mesmo ato.' :
                origemComum ? 'A mesma origem registrada reúne leituras com papéis opostos.' : 'Uma fonte foi marcada como contrária a esta afirmação.',
              [pessoa.id], fontesValidas([...apoio, ...contra].map(c => c.doc)),
              'Compare os termos completos, localizadores e imagens adjacentes. Identifique o ato e quem forneceu cada informação.', detalhes);
          }
          if (a.campo !== 'data' || !apoio.length) continue;
          const data = intervalo(a.texto);
          const resumo = dataEvento(ev);
          if (data && resumo && (data[1] < resumo[0] || resumo[1] < data[0])) {
            registrar('contradicao_documental', 'Datas divergentes · ' + rotulo,
              'A data da afirmação apoiada por fonte e a data registrada no evento ocupam intervalos disjuntos.',
              [pessoa.id], fontesValidas([...apoio.map(c => c.doc), ...lista(ev.docs)]),
              'Compare a data do evento com o termo citado e confira se uma das datas pertence ao registro, à cerimônia ou à emissão.', detalhes);
          }
        }
      }
      const nasc = dataVital(pessoa, 'nasc', eventosVitais.nasc);
      const morte = dataVital(pessoa, 'morte', eventosVitais.morte);
      porPessoa.set(pessoa.id, { pessoa, nasc });
      if (morte && nasc && morte.limites[1] < nasc.limites[0]) {
        registrar('cronologia', 'Óbito anterior ao nascimento',
          'Mesmo a data mais tardia possível do óbito precede a data mais antiga possível do nascimento.',
          [pessoa.id], fontesEventos([...nasc.alternativas, ...morte.alternativas]),
          'Confira as datas nos termos completos e os vínculos com a mesma pessoa.', { evento: 'morte', campo: 'data' });
      }
      const nome = semAcentos(completo(pessoa.nome));
      if (nome.split(' ').filter(palavra => /\p{L}{2}/u.test(palavra)).length >= 2 &&
          !/^pessoa sem nome \(/u.test(nome)) {
        if (!porNome.has(nome)) porNome.set(nome, []);
        porNome.get(nome).push(pessoa);
      }
    }

    for (const { pessoa, nasc } of porPessoa.values()) {
      if (!nasc) continue;
      for (const lado of ['pai', 'mae']) {
        const ascendente = porPessoa.get(pessoa[lado]);
        const relacao = pessoa['ligacao_' + lado];
        // Só com vínculo confirmado e sem indicação explícita de uma relação não biológica.
        const descricao = semAcentos(relacao?.porque);
        if (!['provado', 'certo'].includes(relacao?.nivel) ||
            /adot|adoc|socioafet|padrast|madrast|tutor/u.test(descricao) ||
            lista(relacao.afirmacoes).some(a => a?.rever || lista(a?.citacoes).some(c => c?.papel === 'contraria'))) continue;
        if (ascendente?.nasc && nasc.limites[1] < ascendente.nasc.limites[0]) {
          registrar('cronologia', 'Nascimento do ascendente posterior ao do descendente',
            'Os intervalos dos dois nascimentos estão em ordem incompatível com a filiação biológica indicada.',
            [pessoa.id, ascendente.pessoa.id],
            fontesValidas([...fontesEventos([...nasc.alternativas, ...ascendente.nasc.alternativas]), ...lista(relacao.docs)]),
            'Compare a identidade de cada pessoa, os termos de nascimento e a natureza do vínculo.',
            { evento: 'ligacao_' + lado, campo: 'vinculo' });
        }
      }
    }

    for (const fichas of porNome.values()) {
      if (fichas.length < 2) continue;
      registrar('homonimos', 'Nome completo compartilhado por ' + fichas.length + ' fichas',
        'Os nomes completos coincidem na busca sem distinção de caixa ou diacríticos.', fichas.map(p => p.id),
        fontesEventos(fichas.flatMap(p => [p.nasc, p.morte].filter(Boolean))),
        'Compare as cronologias, lugares, filiação e cônjuges de cada ficha antes de atribuir um documento.');
    }

    for (const { pessoa } of porPessoa.values()) {
      const variantes = sugerirGrafias(pessoa);
      if (!variantes.length) continue;
      registrar('grafias_historicas', 'Grafias para testar nos índices',
        'Use uma forma por busca. A semelhança não comprova identidade, idioma ou origem.',
        [pessoa.id], fontesValidas([...lista(pessoa.nome_paralelo?.docs), ...lista(pessoa.grafias).map(g => g?.doc)]),
        'Compare a forma registrada, a assinatura, a filiação e o lugar no termo encontrado.',
        { variantes });
    }

    const achados = [...grupos.values()].flat().slice(0, limite);
    return { achados, total, truncado: total > achados.length };
  }

  globalThis.Investigacao = Object.freeze({ analisar });
})();
