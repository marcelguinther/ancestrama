// Conferência textual das edições Atlântico v1 criadas pelo Python.
(() => {
  'use strict';

  const publicos = ['familiar', 'privada'];
  const digest = /^[a-f0-9]{64}$/;
  const entradas = objeto => objeto instanceof Map;
  const unicodeValido = texto => !/[\uD800-\uDFFF]/u.test(texto);

  function exigir(ok, mensagem) {
    if (!ok) throw Error(mensagem);
  }

  class Numero {
    constructor(texto) {
      this.valor = /[.eE]/.test(texto) ? Number(texto) : BigInt(texto);
    }
  }

  // Preserva a ordem dos membros e a distinção entre inteiro e float do JSON.
  function lerOrdenado(texto) {
    Verificar.lerDados(texto);
    let posicao = 0;
    const numero = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

    function ignorarEspacos() {
      while (posicao < texto.length && ' \n\r\t'.includes(texto[posicao])) posicao++;
    }

    function lerString() {
      const inicio = posicao++;
      while (posicao < texto.length) {
        const fim = texto.indexOf('"', posicao);
        let anterior = fim - 1;
        while (texto[anterior] === '\\') anterior--;
        posicao = fim + 1;
        if ((fim - anterior) % 2 === 1) return JSON.parse(texto.slice(inicio, posicao));
      }
      throw Error();
    }

    function lerColecao(fim, item) {
      posicao++;
      ignorarEspacos();
      while (texto[posicao] !== fim) {
        item();
        ignorarEspacos();
        if (texto[posicao] === fim) break;
        posicao++;
        ignorarEspacos();
      }
      posicao++;
    }

    function lerValor() {
      ignorarEspacos();
      const primeiro = texto[posicao];
      if (primeiro === '"') return lerString();
      if (primeiro === '[') {
        const lista = [];
        lerColecao(']', () => lista.push(lerValor()));
        return lista;
      }
      if (primeiro === '{') {
        const objeto = new Map();
        lerColecao('}', () => {
          const chave = lerString();
          ignorarEspacos();
          posicao++;
          objeto.set(chave, lerValor());
        });
        return objeto;
      }
      if (primeiro === 'n' || primeiro === 't' || primeiro === 'f') {
        posicao += primeiro === 'f' ? 5 : 4;
        return primeiro === 'n' ? null : primeiro === 't';
      }
      numero.lastIndex = posicao;
      const literal = numero.exec(texto)[0];
      posicao += literal.length;
      return new Numero(literal);
    }

    return lerValor();
  }

  async function lerVerificado(bytes, esperado, nome) {
    exigir(bytes instanceof Uint8Array && bytes.length, 'Selecione ' + nome + '.');
    const original = new Uint8Array(bytes);
    exigir(typeof esperado === 'string' && digest.test(esperado) && await Acervo.sha(original) === esperado,
      'Confira ' + nome + '. O SHA-256 diverge da soma aprovada.');
    let valor;
    try {
      valor = lerOrdenado(Acervo.texto(original).replace(/^\uFEFF/, ''));
    } catch {
      throw Error('Confira ' + nome + '. O arquivo precisa conter JSON em UTF-8 com chaves únicas.');
    }
    exigir(entradas(valor), 'Confira a estrutura de ' + nome + '.');
    return valor;
  }

  function numeroPython(x, permiteNaoFinito) {
    if (typeof x === 'bigint') return x.toString();
    if (!Number.isFinite(x)) {
      exigir(permiteNaoFinito, 'Número fora do intervalo de floats do perfil.');
      return x < 0 ? '-Infinity' : 'Infinity';
    }
    const [mantissa, e] = x.toExponential().split('e');
    const expoente = Number(e);
    if (expoente < -4 || expoente >= 16) {
      return mantissa + 'e' + (expoente < 0 ? '-' : '+') + String(Math.abs(expoente)).padStart(2, '0');
    }
    const decimal = Object.is(x, -0) ? '-0' : String(x);
    return decimal.includes('.') ? decimal : decimal + '.0';
  }

  function stringPython(valor) {
    exigir(unicodeValido(valor), 'O perfil contém caracteres Unicode inválidos.');
    return JSON.stringify(valor);
  }

  function serializar(valor, permiteNaoFinito = false) {
    if (valor instanceof Numero) return numeroPython(valor.valor, permiteNaoFinito);
    if (Array.isArray(valor)) return '[' + valor.map(v => serializar(v, permiteNaoFinito)).join(', ') + ']';
    if (entradas(valor)) {
      return '{' + [...valor].map(([k, v]) => stringPython(k) + ': ' + serializar(v, permiteNaoFinito)).join(', ') + '}';
    }
    return typeof valor === 'string' ? stringPython(valor) : JSON.stringify(valor);
  }

  const jsonScript = (valor, permiteNaoFinito = false) => serializar(valor, permiteNaoFinito).replaceAll('<', '\\u003c');

  function numerico(valor) {
    if (valor instanceof Numero) return valor.valor;
    if (typeof valor === 'boolean') return valor ? 1n : 0n;
    return null;
  }

  function igual(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => igual(v, b[i]));
    if (entradas(a)) return entradas(b) && a.size === b.size && [...a].every(([k, v]) => b.has(k) && igual(v, b.get(k)));
    const x = numerico(a), y = numerico(b);
    if (x === null || y === null) return false;
    if (typeof x === typeof y) return x === y;
    const [inteiro, float] = typeof x === 'bigint' ? [x, y] : [y, x];
    return Number.isInteger(float) && BigInt(float) === inteiro;
  }

  function referencias(perfil) {
    const grupos = perfil.get('grupos'), links = perfil.get('links');
    exigir(Array.isArray(grupos) && entradas(links), 'Confira os grupos e links do caderno.');
    const ids = new Set(), refs = [];
    for (const g of grupos) {
      exigir(entradas(g) && typeof g.get('country') === 'string' && typeof g.get('heading') === 'string' &&
        Array.isArray(g.get('items')), 'Grupo do caderno inválido.');
      for (const item of g.get('items')) {
        exigir(Array.isArray(item) && item.length === 3 && typeof item[0] === 'string', 'Item do caderno inválido.');
        const [id, titulo, nota] = item;
        exigir(!ids.has(id), 'O caderno deve cobrir cada referência citada uma vez.');
        ids.add(id);
        refs.push(new Map(Object.entries({
          id, titulo, nota, grupo: g.get('country') + ' · ' + g.get('heading'), link: links.get(id) ?? null,
        })));
      }
    }
    exigir([...links].every(([id, url]) => ids.has(id) && typeof url === 'string' && url.startsWith('https://')),
      'Revise as referências e os links HTTPS do caderno.');
    return { ids, refs };
  }

  function conferirEdicao(dados, matriz, perfil, ids, tipo) {
    const privada = tipo === 'privada', capa = dados.get('capa');
    exigir(entradas(capa) && capa.get('privada') === privada, 'Público incompatível na edição ' + tipo + '.');
    const capitulos = dados.get('livro'), ramos = perfil.get('ramos'), livro = matriz.get('livro');
    exigir(Array.isArray(capitulos) && Array.isArray(ramos) && Array.isArray(livro) &&
      capitulos.length === ramos.length && capitulos.length === livro.length,
    'Confira os capítulos e ramos na edição ' + tipo + '.');
    exigir(!privada || igual(livro, capitulos), 'Capítulos da matriz privada alterados.');
    const fontes = new Set();
    for (const c of capitulos) {
      exigir(entradas(c) && Array.isArray(c.get('fontes')) && c.get('fontes').every(f => typeof f === 'string'),
        'Confira as fontes dos capítulos na edição ' + tipo + '.');
      for (const fonte of c.get('fontes')) fontes.add(fonte);
    }
    exigir(fontes.size === ids.size && [...fontes].every(f => ids.has(f)),
      'O caderno deve cobrir cada referência citada uma vez na edição ' + tipo + '.');
    const pessoas = dados.get('pessoas'), pares = perfil.get('pares');
    exigir(Array.isArray(pessoas) && pessoas.every(p => entradas(p) && typeof p.get('id') === 'string') && entradas(pares),
      'Confira os IDs das pessoas e nomes paralelos na edição ' + tipo + '.');
    const fichas = new Set(pessoas.map(p => p.get('id')));
    exigir([...pares.keys()].every(id => fichas.has(id)), 'Nome paralelo sem pessoa na edição ' + tipo + '.');
  }

  function tokenUnico(texto, token) {
    const i = texto.indexOf(token);
    return i >= 0 && !texto.includes(token, i + token.length);
  }

  function modeloAnterior(modelo, ramos) {
    const original = 'const bookGroup=n=>(@@RAMOS@@)[n-1];';
    if (!tokenUnico(modelo, original) || !ramos.length || !ramos.every(par =>
      Array.isArray(par) && par.length === 2 && par.every(x => typeof x === 'string'))) return null;
    const faixas = [];
    for (const [i, [nome, cor]] of ramos.entries()) {
      const anterior = faixas.at(-1);
      if (anterior?.nome === nome && anterior.cor === cor) anterior.fim = i + 1;
      else faixas.push({ nome, cor, fim: i + 1 });
    }
    const escapes = { '\\': '\\\\', "'": "\\'", '\n': '\\n', '\r': '\\r', '<': '\\u003c',
      '\u2028': '\\u2028', '\u2029': '\\u2029' };
    const literal = s => "'" + s.replace(/[\\'\n\r<\u2028\u2029]/g, c => escapes[c]) + "'";
    const expressao = faixas.map(({ nome, cor, fim }, i) =>
      (i === faixas.length - 1 ? '' : 'n<=' + fim + '?') +
      '[' + literal(nome) + ',' + literal(cor) + ']').join(':');
    return modelo.replace(original, () => 'const bookGroup=n=> ' + expressao + ';');
  }

  function confereHtml(modelo, perfil, dados, refs, pdf, recursos, esperado) {
    const assinatura = perfil.get('assinatura'), quadros = perfil.get('quadros');
    exigir(typeof assinatura === 'string' && Array.isArray(quadros), 'Confira a assinatura e os quadros do perfil.');
    const escapar = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
    const tokens = new Map(Object.entries({
      BASE: dados, FONTES: refs, PARES: perfil.get('pares'), RAMOS: perfil.get('ramos'),
    }).map(([k, v]) => [k, jsonScript(v)]));
    tokens.set('ASSINATURA', assinatura.replace(/[&<>"']/g, c => escapar[c]));
    exigir(typeof modelo === 'string' && [...tokens.keys(), 'PDF'].every(k => tokenUnico(modelo, '@@' + k + '@@')),
      'Modelo editorial incompleto ou com marcadores repetidos.');
    const preencher = texto => texto.replace(/@@([A-Z]+)@@/g, (original, k) => tokens.get(k) ?? original);
    let html = preencher(modelo);
    const blocoPdf = Livro.base64(pdf);
    function confere(texto) {
      exigir(tokenUnico(texto, '@@PDF@@'), 'A posição do download no modelo editorial é inválida.');
      const completo = texto.replace('@@PDF@@', () => blocoPdf);
      exigir(unicodeValido(completo), 'O modelo editorial contém caracteres Unicode inválidos.');
      return completo === esperado;
    }
    html = html.replace('</head>', () => '<style media="screen">' + recursos.css + '</style></head>');
    html = html.replace('</body>', () => '<script id="quadros-editoriais" type="application/json">' +
      jsonScript(quadros, true) + '</script></body>');
    html = html.replace('</body>', () => '<script>' + recursos.atalhos + '</script></body>');
    html = html.replace('</head>', () => recursos.marca + '</head>');
    if (confere(html)) return true;
    const anterior = modeloAnterior(modelo, perfil.get('ramos'));
    if (anterior === null) return false;
    const chaves = ['id', 'grupo', 'titulo', 'nota', 'link'];
    const refsAnteriores = refs.map(ref => new Map(chaves.map(k => [k, ref.get(k)])));
    tokens.set('FONTES', jsonScript(refsAnteriores));
    return confere(preencher(anterior));
  }

  async function validar(baseBytes, perfilBytes, chaveExterna, pares) {
    exigir(typeof chaveExterna === 'string' && digest.test(chaveExterna), 'Informe o SHA-256 externo do perfil aprovado.');
    const perfil = await lerVerificado(perfilBytes, chaveExterna, 'o perfil Atlântico');
    const versao = perfil.get('versao');
    exigir(versao instanceof Numero && (versao.valor === 1n || versao.valor === 1), 'Versão de perfil editorial incompatível.');
    const matriz = await lerVerificado(baseBytes, perfil.get('sha256'), 'a matriz privada');
    const edicoes = perfil.get('edicoes');
    exigir(entradas(edicoes), 'O perfil precisa das edições familiar e privada.');
    const recursos = globalThis.RECURSOS?.legado;
    exigir(recursos && ['css', 'marca', 'atalhos'].every(k => typeof recursos[k] === 'string'),
      'Recursos da identidade Atlântico v1 indisponíveis.');
    const { ids, refs } = referencias(perfil);
    for (const tipo of publicos) {
      const edicao = edicoes.get(tipo);
      exigir(entradas(edicao) && edicao.get('revisado') === true, 'A edição ' + tipo + ' ainda precisa de revisão.');
      exigir(typeof edicao.get('arquivo') === 'string' && !!edicao.get('arquivo'), 'Arquivo ausente no perfil da edição ' + tipo + '.');
      const { html, pdf, dados: dadosBytes } = pares?.[tipo] ?? {};
      exigir(typeof html === 'string' && pdf instanceof Uint8Array && pdf.length,
        'Selecione o HTML e o PDF da edição ' + tipo + '.');
      const dados = await lerVerificado(dadosBytes, edicao.get('sha256'), 'os dados da edição ' + tipo);
      conferirEdicao(dados, matriz, perfil, ids, tipo);
      exigir(confereHtml(edicao.get('modelo'), perfil, dados, refs, pdf, recursos, html),
        'HTML da edição ' + tipo + ' diverge do modelo aprovado e do PDF fornecido.');
    }
    return true;
  }

  globalThis.LegadoEditorial = Object.freeze({ validar });
})();
