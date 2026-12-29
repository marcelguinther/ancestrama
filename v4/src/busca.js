// Consulta local de nomes, grafias para índices e transcrições. Nenhuma sugestão altera fichas.
(function () {
  'use strict';

  const idiomasPadrao = ['de', 'pl', 'pt', 'cs', 'la', 'ru'];
  const grupos = [
    { pt: 'Carlos', cs: 'Karel', de: 'Karl Carl', la: 'Carolus Karolus', pl: 'Karol', ru: 'Карл Карлъ' },
    { pt: 'Henrique', cs: 'Jindřich', de: 'Heinrich', la: 'Henricus', pl: 'Henryk', ru: 'Генрих Генрихъ' },
    { pt: 'Rosália Rosalia', cs: 'Rozálie Rozalie', de: 'Rosalia Rosalie', la: 'Rosalia', pl: 'Rozalia', ru: 'Розалия' },
    { pt: 'João', cs: 'Jan', de: 'Johann Johannes', la: 'Joannes Johannes Ioannes', pl: 'Jan', ru: 'Ян Янъ Иван Иванъ Иоанн Іоаннъ' },
    { pt: 'Josefa', cs: 'Josefa', de: 'Josefa Josepha', la: 'Josepha', pl: 'Józefa', ru: 'Юзефа Иосифа' },
    { pt: 'José', cs: 'Josef', de: 'Josef Joseph', la: 'Josephus', pl: 'Józef', ru: 'Иосиф Иосифъ Юзеф' },
    { pt: 'Estanislau Stanislau', cs: 'Stanislav', de: 'Stanislaus', la: 'Stanislaus', pl: 'Stanisław', ru: 'Станислав Станиславъ' },
    { pt: 'Maria', cs: 'Marie', de: 'Maria Marie', la: 'Maria', pl: 'Maria Marja', ru: 'Мария Марія' },
    { pt: 'Ana Anna', cs: 'Anna', de: 'Anna', la: 'Anna', pl: 'Anna', ru: 'Анна' },
    { pt: 'Francisco', cs: 'František', de: 'Franz', la: 'Franciscus', pl: 'Franciszek', ru: 'Франц Францъ' },
  ];
  const alemao = { ü: 'ue', ä: 'ae', ö: 'oe', Ü: 'Ue', Ä: 'Ae', Ö: 'Oe', ß: 'ss' };
  const separar = nome => nome.split(/[\p{White_Space}\u001c-\u001f]+/u).filter(Boolean);

  function simples(valor) {
    const dobrado = Array.from(valor, c => {
      if (c === 'ı') return c;
      if (c === 'ẞ') return 'ss';
      if (/[\u13a0-\u13ff\uab70-\uabbf]/u.test(c)) return c.toUpperCase();
      return c.toUpperCase().toLowerCase();
    }).join('');
    return dobrado.replaceAll('ł', 'l').normalize('NFD').replace(/\p{Mn}/gu, '');
  }

  function limpar(valor) {
    return (simples(valor).match(/[\p{L}\p{N}_]+/gu) || []).join(' ');
  }

  const porNome = new Map();
  for (const grupo of grupos) {
    for (const nomes of Object.values(grupo)) {
      for (const nome of nomes.split(' ')) porNome.set(simples(nome), grupo);
    }
  }

  function variantes(prenome, sobrenome, idiomas = idiomasPadrao, formas = []) {
    if (!Array.isArray(idiomas) || idiomas.some(i => !idiomasPadrao.includes(i))) {
      throw new Error('Escolha idiomas entre de, pl, pt, cs, la e ru.');
    }
    function buscar(nome) {
      const grupo = porNome.get(simples(nome));
      return grupo ? Object.fromEntries(idiomas.map(i => [i, grupo[i].split(' ')])) : {};
    }
    const familias = [sobrenome];
    if (idiomas.includes('de')) familias.push(sobrenome.replace(/[üäöÜÄÖß]/g, letra => alemao[letra]));
    if (idiomas.includes('pl') && /[sc]k[ia]$/i.test(sobrenome)) {
      familias.push(sobrenome.slice(0, -1) + (/i$/i.test(sobrenome) ? 'a' : 'i'));
    }
    return {
      entrada: [prenome, sobrenome],
      por_termo: separar(prenome).map(literal => ({ literal, buscar: buscar(literal) })),
      prenomes_para_busca: buscar(prenome),
      sobrenomes_para_busca: [...new Set([...familias, ...familias.map(simples)])],
      formas_informadas: [...formas],
      limite: 'A entrada é a leitura fornecida. As sugestões não identificam pessoas. Conferir escriba, assinatura, idioma, flexões e sobrenome local.',
    };
  }

  // A ordem das trocas e a busca em largura determinam quais opções cabem no limite.
  // Somente as regras fixas deste módulo geram expressões regulares.
  const regras = [
    'rn m', 'cl d', 'u n', 'i j y', 's z ss', 'ph f', 'c k ck', 'v w', 'th t', 'll l',
    'h ', 'ae ä', 'oe ö', 'ue ü', 'ski sky', 'cz tsch', 'sch sz', 'rz r', 'ch x', 'b v',
    'ei ey', 'nn n', 'ç ss', 'l i', 'ri n',
  ].flatMap(par => {
    const opcoes = par.split(' ');
    return opcoes.filter(Boolean).map(origem => ({
      padrao: new RegExp(origem.replaceAll('i', '[iİı]'), 'giu'),
      destinos: opcoes.filter(opcao => opcao !== origem),
    }));
  });

  function grafias(nome, duas = false, maximo = 40) {
    if (!Number.isSafeInteger(maximo)) throw new Error('Use um limite inteiro para as grafias.');
    if (maximo < 1) return [];
    const v = variantes(nome, nome);
    const fila = [], vistos = new Set();
    function incluir(valor, nivel) {
      if (!vistos.has(valor)) {
        vistos.add(valor);
        fila.push({ valor, nivel });
      }
      return vistos.size === maximo;
    }
    for (const n of [nome, ...v.sobrenomes_para_busca, ...Object.values(v.prenomes_para_busca).flat()]) {
      if (incluir(n, 0)) return [...vistos];
    }
    for (const { valor, nivel } of fila) {
      if (nivel >= (duas ? 2 : 1)) break;
      for (const { padrao, destinos } of regras) {
        for (const m of valor.matchAll(padrao)) {
          const maiuscula = /\p{Uppercase}/u.test(m[0][0]);
          for (const destino of destinos) {
            const substituto = maiuscula && destino ? destino[0].toUpperCase() + destino.slice(1) : destino;
            const proximo = valor.slice(0, m.index) + substituto + valor.slice(m.index + m[0].length);
            if (incluir(proximo, nivel + 1)) return [...vistos];
          }
        }
      }
    }
    return [...vistos];
  }

  function* formas(nome) {
    yield nome;
    const termos = separar(nome);
    if (termos.length < 2) return;
    const ultimo = termos.pop();
    yield termos[0] + ' ' + ultimo;
    yield Array.from(termos[0])[0] + '. ' + ultimo;
    for (const sobrenome of grafias(ultimo, false, 14)) yield [...termos, sobrenome].join(' ');
  }

  function quem(pessoas, nome, ano = null, trecho = false) {
    const termo = limpar(nome);
    if (!termo) return [];
    const consulta = ' ' + termo + ' ', resultados = [];
    for (const pessoa of pessoas) {
      const inicio = pessoa.nasceu ?? pessoa.nasc?.ano, fim = pessoa.morreu ?? pessoa.morte?.ano;
      if (ano && ((inicio && ano < inicio) || (fim && ano > fim))) continue;
      const nomes = [pessoa.nome, ...(pessoa.outros_nomes || []), ...(pessoa.formas || []),
        pessoa.nome_paralelo?.nome, ...(pessoa.grafias || []).map(g => g.nome)];
      encontrada: for (const n of nomes) {
        if (!n) continue;
        for (const forma of formas(n)) {
          const candidato = ' ' + limpar(forma) + ' ';
          if (consulta.includes(candidato) || (!trecho && candidato.includes(consulta))) {
            resultados.push({ id: pessoa.id, nome: pessoa.nome, forma });
            break encontrada;
          }
        }
      }
    }
    return resultados;
  }

  function texto(conteudo, termos, limite = 100) {
    if (typeof termos === 'string') termos = [termos];
    if (!Array.isArray(termos) || termos.some(t => typeof t !== 'string')) {
      throw new Error('Use termos de texto simples. Expressões regulares não são aceitas.');
    }
    if (!Number.isSafeInteger(limite)) throw new Error('Use um limite inteiro para os trechos.');
    const palavras = [...new Set(termos.map(limpar).filter(Boolean))].map(t => ' ' + t + ' ');
    if (!palavras.length || limite <= 0) return [];
    const resultados = [];
    const paginas = conteudo.replace(/\r\n?/g, '\n').split('\f');
    for (const [p, original] of paginas.entries()) {
      const pagina = original.replace(/([\p{L}\p{N}_])-[\p{White_Space}\u001c-\u001f]*\n(?=[\p{L}\p{N}_])/gu, '$1');
      for (const [i, trecho] of pagina.split(/[\n\v\u001c-\u001e\u0085\u2028\u2029]/u).entries()) {
        const linha = ' ' + limpar(trecho) + ' ';
        if (palavras.some(t => linha.includes(t))) {
          resultados.push({ pagina: p + 1, linha: i + 1, trecho });
          if (resultados.length === limite) return resultados;
        }
      }
    }
    return resultados;
  }

  globalThis.Busca = Object.freeze({ variantes, grafias, quem, texto, limpar });
})();
