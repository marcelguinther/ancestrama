// O relatório de versões e os nomes de arquivos são privados. Apenas os erros
// da conferência de texto podem ser reproduzidos sem os valores da edição.
(() => {
  'use strict';

  function iguais(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
        Array.isArray(a) !== Array.isArray(b)) return false;
    const chaves = Object.keys(a);
    return chaves.length === Object.keys(b).length &&
      chaves.every(k => Object.hasOwn(b, k) && iguais(a[k], b[k]));
  }

  // sorted() do Python ordena por ponto de código, não por unidade UTF-16.
  function ordenar(ids) {
    return [...ids].sort((a, b) => {
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const diferenca = a.codePointAt(i) - b.codePointAt(i);
        if (diferenca) return diferenca;
      }
      return a.length - b.length;
    });
  }

  function mapa(itens = []) {
    const porId = new Map();
    for (const item of itens) {
      if (typeof item?.id !== 'string' || !item.id || porId.has(item.id)) {
        throw new Error('ID inválido ou duplicado na comparação de versões.');
      }
      porId.set(item.id, item);
    }
    return porId;
  }

  function comparar(antes, depois) {
    const alterados = {};
    for (const campo of ['pessoas', 'lugares', 'documentos']) {
      const a = mapa(antes[campo]), b = mapa(depois[campo]);
      const ids = new Set([...a.keys(), ...b.keys()]);
      alterados[campo] = ordenar([...ids].filter(id => !iguais(a.get(id), b.get(id))));
    }
    const rever = new Set(alterados.pessoas);
    const docs = new Set(alterados.documentos), lugares = new Set(alterados.lugares);
    const contem = (lista, ids) => Array.isArray(lista) && lista.some(id => ids.has(id));
    function afetado(item) {
      if (!item || typeof item !== 'object') return false;
      return docs.has(item.doc) || contem(item.docs, docs) || lugares.has(item.lugar) ||
        Object.values(item).some(afetado);
    }

    // Manter os vínculos das duas matrizes, inclusive os que foram removidos.
    const filhos = new Map();
    for (const base of [antes, depois]) {
      for (const doc of base.documentos || []) {
        if (docs.has(doc.id)) for (const id of doc.pessoas || []) rever.add(id);
      }
      for (const pessoa of base.pessoas) {
        if (afetado(pessoa)) rever.add(pessoa.id);
        for (const id of [pessoa.pai, pessoa.mae]) {
          if (!id) continue;
          if (!filhos.has(id)) filhos.set(id, new Set());
          filhos.get(id).add(pessoa.id);
        }
      }
    }
    // O iterador de Set também visita os descendentes incluídos durante o laço.
    for (const id of rever) {
      for (const filho of filhos.get(id) || []) rever.add(filho);
    }
    const afirmacoes = [];
    for (const p of depois.pessoas || []) {
      const eventos = [['nasc',p.nasc],['morte',p.morte],['ligacao_pai',p.ligacao_pai],
        ['ligacao_mae',p.ligacao_mae],...(p.fatos||[]).map((f,i)=>['fatos['+i+']',f])];
      for (const [evento,ev] of eventos) for (const a of ev?.afirmacoes || []) {
        if (a.rever || a.citacoes.some(c => docs.has(c.doc)))
          afirmacoes.push({pessoa:p.id,evento,campo:a.campo});
      }
    }
    const capitulos = [];
    for (const [i, c] of (depois.livro || []).entries()) {
      if (contem(c.pessoas, rever) || contem(c.fontes, docs) ||
          contem(c.lugares, lugares) || docs.has(c.imagem?.documento)) {
        capitulos.push({ numero: i + 1, titulo: c.titulo ?? null });
      }
    }
    return {
      ...(afirmacoes.length ? {afirmacoes_a_rever:afirmacoes} : {}),
      alterados, caminhos_a_rever: ordenar(rever), capitulos_a_reler: capitulos,
      livro_mudou: !iguais(antes.livro ?? null, depois.livro ?? null),
    };
  }

  // FileList da seleção ou Map<caminho, Uint8Array> do projeto já aberto.
  // Processar um arquivo de cada vez, preservando a ordem e os grupos unitários.
  async function anexos(files) {
    const grupos = new Map();
    const entradas = files instanceof Map ? files :
      Array.from(files, f => [f.webkitRelativePath || f.name, f]);
    for (const [nome, arquivo] of entradas) {
      const bytes = arquivo instanceof Uint8Array ? arquivo : await arquivo.arrayBuffer();
      const soma = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).join(',');
      if (!grupos.has(soma)) grupos.set(soma, []);
      grupos.get(soma).push(nome);
    }
    return [...grupos.values()];
  }

  function limpar(texto) {
    // Comparar sem separadores ou acentos, inclusive palavras partidas em linhas.
    return texto.replace(/[\x00-\x7f]+|[^\x00-\x7f]/gu, letra => {
      if (letra === 'ı') return letra;
      if (letra === 'ẞ') return 'ss';
      if (/[\u13a0-\u13ff\uab70-\uabbf]/u.test(letra)) return letra.toUpperCase();
      return letra.toUpperCase().toLowerCase();
    }).replaceAll('ł', 'l').normalize('NFKD').replace(/[^\p{L}\p{N}_]/gu, '');
  }

  // paginas contém o texto extraído de cada página, nunca o texto do gerador.
  // Esta etapa não confere imagens, metadados, posição ou os bytes do anexo.
  function texto(dados, paginas, exigir = [], restrito = []) {
    if (!Array.isArray(paginas) || !paginas.length ||
        Array.from(paginas).some(p => typeof p !== 'string')) {
      return ['Extração de texto do PDF ausente ou incompleta.'];
    }
    const erros = [], livro = dados.livro || [];
    const docs = new Set((dados.documentos || []).map(d => d.id));
    exigir.forEach((id, i) => {
      if (!docs.has(id) || !livro.some(c => c.fontes?.includes(id))) {
        erros.push('Documento exigido ' + (i + 1) + ' ausente da base ou das fontes dos capítulos.');
      }
    });

    // Um parágrafo pode ter quebras de linha, mas não atravessar uma página.
    const conteudo = paginas.map(limpar).join('\n');
    if (!conteudo.trim()) erros.push('PDF sem texto extraível.');
    let cursor = 0;
    livro.forEach((c, i) => {
      const inicio = cursor;
      for (const trecho of [c.titulo, ...(c.texto || [])]) {
        const alvo = limpar(trecho);
        if (!alvo) continue;
        const pos = conteudo.indexOf(alvo, cursor);
        if (pos < 0) {
          erros.push('Capítulo ' + (i + 1) + ' divergente, repartido ou sem texto extraível no PDF');
          cursor = inicio;
          break;
        }
        cursor = pos + alvo.length;
      }
    });

    // Um marcador privado também pode atravessar páginas.
    if (restrito.length) {
      // Até uma URI impressa é texto visível. Não excluir trechos como no HTML.
      const amostra = conteudo.replaceAll('\n', '');
      restrito.forEach((termo, i) => {
        const alvo = limpar(termo);
        if (alvo && amostra.includes(alvo)) erros.push('Termo reservado ' + (i + 1) + ' no PDF');
      });
    }
    return erros;
  }

  globalThis.Reconciliar = Object.freeze({ comparar, anexos, texto });
})();
