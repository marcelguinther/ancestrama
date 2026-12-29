// Conferência parcial do leitor padrão. O chamador fornece a projeção independente
// do público, com rótulos e mídias resolvidos. Não avalia o texto visível, o código
// do leitor nem o conteúdo das páginas do PDF. Um resultado vazio só cobre os dados
// e a correspondência do anexo com os bytes fornecidos.
(() => {
  'use strict';

  const dadosTag = '<script type="application/json" id="dados">';
  const pdfTag = '<script id="pdf-integral" type="application/octet-stream">';
  const fechar = '<\/script>';
  const campos = new Set((
    'pessoas documentos lugares livro capa edicao titulo raiz id nome pai mae ' +
    'nasc obito ano data lugar nivel docs ligacao_pai ligacao_mae fatos origem ' +
    'nome_paralelo tipo rotulo grafias doc onde lido texto fontes ramo legenda ' +
    'imagem foto comparar src pais lat lon diagrama periodo'
  ).split(' '));

  function comparar(a, b, caminho, erros) {
    if (a === b || erros.length >= 50) return;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
        Array.isArray(a) !== Array.isArray(b)) {
      erros.push(caminho + ' diverge.');
      return;
    }
    if (Array.isArray(a)) {
      if (a.length !== b.length) erros.push(caminho + ' tem tamanho diferente.');
      for (let i = 0; i < Math.min(a.length, b.length) && erros.length < 50; i++) {
        comparar(a[i], b[i], caminho + '[' + i + ']', erros);
      }
      return;
    }
    // As próprias chaves podem conter nomes, caminhos e outros dados privados.
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (erros.length >= 50) return;
      const campo = caminho + '.' + (campos.has(k) ? k : '*');
      if (!Object.hasOwn(a, k)) erros.push(campo + ' inesperado.');
      else if (!Object.hasOwn(b, k)) erros.push(campo + ' ausente.');
      else comparar(a[k], b[k], campo, erros);
    }
  }

  function lerDados(texto) {
    // JSON.parse descarta silenciosamente valores anteriores de chaves repetidas.
    // Cada membro original tem um ":" fora de strings. Conte os que sobreviveram.
    let membros = 0;
    let emString = false;
    for (let i = 0; i < texto.length; i++) {
      if (emString && texto[i] === '\\') i++;
      else if (texto[i] === '"') emString = !emString;
      else if (!emString && texto[i] === ':') membros++;
    }
    const dados = JSON.parse(texto, (_, valor) => {
      if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
        membros -= Object.keys(valor).length;
      }
      return valor;
    });
    if (membros !== 0) throw new Error();
    return dados;
  }

  function mesmoPDF(base64, pdf) {
    if (!(pdf instanceof Uint8Array) || !pdf.length ||
        base64.length !== 4 * Math.ceil(pdf.length / 3)) return false;
    // Limita as cópias temporárias. Cada bloco é múltiplo de quatro caracteres.
    for (let i = 0, j = 0; i < base64.length; i += 65536) {
      const bloco = base64.slice(i, i + 65536);
      const bytes = atob(bloco);
      if (btoa(bytes) !== bloco) return false;
      for (let k = 0; k < bytes.length; k++) {
        if (bytes.charCodeAt(k) !== pdf[j++]) return false;
      }
      if (i + bloco.length === base64.length) return j === pdf.length;
      if (bloco.endsWith('=')) return false;
    }
    return false;
  }

  function par(esperado, html, pdf) {
    if (!esperado || !Array.isArray(esperado.pessoas) || typeof html !== 'string') {
      return ['Projeção ou HTML ausente ou inválido.'];
    }
    // Formato fechado de modelo/livro.html. Nunca cria DOM, carrega URLs ou
    // executa a marcação recebida. Recusa blocos duplicados ou fora de ordem.
    const tags = [...html.matchAll(/<script(?=[\s/>])/gi)].map(m => m.index);
    const leitura = pdf === null ? 1 : 2;
    if (!html.startsWith(dadosTag, tags[0]) ||
        (pdf !== null && !html.startsWith(pdfTag, tags[1])) ||
        !html.startsWith('<script id="leitura">', tags[leitura]) ||
        tags.length < leitura + 1 || tags.length > leitura + 2 ||
        (tags.length === leitura + 2 && !html.startsWith('<script>', tags[leitura + 1]))) {
      return ['Blocos do leitor ausentes, duplicados ou incompatíveis com a edição.'];
    }
    function extrair(i, tag) {
      const bloco = html.slice(tags[i] + tag.length, tags[i + 1]).trimEnd();
      if (!bloco.endsWith(fechar) || bloco.indexOf('<') !== bloco.length - fechar.length) {
        throw new Error();
      }
      return bloco.slice(0, -fechar.length);
    }
    const erros = [];
    try {
      comparar(esperado, lerDados(extrair(0, dadosTag)), 'dados', erros);
    } catch {
      return ['JSON do leitor inválido ou impossível de comparar.'];
    }
    if (pdf !== null) {
      try {
        if (!mesmoPDF(extrair(1, pdfTag), pdf)) erros.push('PDF incorporado diverge.');
      } catch {
        erros.push('PDF incorporado inválido.');
      }
    }
    return erros;
  }

  function incorporado(html, legado = false) {
    // Ler como texto, sem interpretar scripts ou importar recursos.
    const tags = [...html.matchAll(/<script\b[^>]*>/gi)].filter(([tag]) =>
      /\sid\s*=\s*(?:"pdf-integral"|'pdf-integral'|pdf-integral(?=[\s>]))/i.test(tag));
    if (tags.length > 1) throw Error('PDF incorporado duplicado.');
    let conteudo;
    if (tags.length) {
      const i = tags[0].index + tags[0][0].length;
      const fim = html.indexOf('<', i);
      if (fim < i || !/^<\/script\s*>/i.test(html.slice(fim, fim + 64))) throw Error('Bloco de PDF incompleto.');
      conteudo = html.slice(i, fim).replace(/\s/g, '');
    } else if (legado) {
      const partes = html.match(/(?<![a-zA-Z0-9+/])JVBERi0[a-zA-Z0-9+/]*={0,2}/g) || [];
      if (partes.length > 1) throw Error('PDF incorporado duplicado.');
      if (!partes.length) return null;
      conteudo = partes[0];
    } else return null;
    try {
      const bin = atob(conteudo);
      if (!bin.startsWith('%PDF-') || btoa(bin) !== conteudo) throw Error();
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    } catch { throw Error('Base64 ou cabeçalho do PDF inválido.'); }
  }

  globalThis.Verificar = Object.freeze({ par, lerDados, incorporado, comparar });
})();
