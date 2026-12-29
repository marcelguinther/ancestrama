// Enxerto vetorial para PDFs com uma tabela xref clássica, sem revisões incrementais.
// As páginas do original e do doador começam em 1. A primeira folha de uma
// substituição mantém a referência original para os destinos já existentes.
'use strict';
globalThis.Enxerto = (() => {
  const exigir = (ok, msg = 'Estrutura do PDF incompatível com o enxerto.') => {
    if (!ok) throw Error(msg);
  };
  const branco = c => c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32;
  const separador = c => branco(c) || [37, 40, 41, 47, 60, 62, 91, 93, 123, 125].includes(c);
  const eol = c => c === 10 || c === 13;
  const digitoHex = /^[0-9a-fA-F]$/;
  const numero = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
  const natural = /^\d+$/;
  const ref = (id, gen = 0) => ({id, gen});
  const referencia = v => v != null && Number.isInteger(v.id) && Number.isInteger(v.gen);
  const mesmaRef = (a, b) => referencia(a) && referencia(b) && a.id === b.id && a.gen === b.gen;

  function texto(bytes, ini, fim) {
    let s = '';
    for (let i = ini; i < fim; i += 8192) {
      s += String.fromCharCode(...bytes.subarray(i, Math.min(i + 8192, fim)));
    }
    return s;
  }

  class Leitor {
    constructor(bytes, ini, fim = bytes.length) {
      this.b = bytes;
      this.i = ini;
      this.fim = fim;
    }
    pular() {
      while (this.i < this.fim) {
        const c = this.b[this.i];
        if (branco(c)) this.i++;
        else if (c === 37) {
          do this.i++; while (this.i < this.fim && !eol(this.b[this.i]));
        } else break;
      }
    }
    palavra() {
      this.pular();
      const ini = this.i;
      while (this.i < this.fim && !separador(this.b[this.i])) this.i++;
      return texto(this.b, ini, this.i);
    }
    natural() {
      const s = this.palavra();
      exigir(natural.test(s) && Number.isSafeInteger(+s));
      return +s;
    }
    valor(nivel = 0) {
      exigir(nivel <= 100);
      this.pular();
      const ini = this.i, c = this.b[ini], proximo = this.b[ini + 1];
      exigir(ini < this.fim);
      if (c === 91) {
        this.i++;
        const lista = [];
        this.pular();
        while (this.b[this.i] !== 93) {
          lista.push(this.valor(nivel + 1));
          this.pular();
        }
        this.i++;
        return lista;
      }
      if (c === 60 && proximo === 60) {
        this.i += 2;
        const mapa = new Map();
        this.pular();
        while (this.b[this.i] !== 62 || this.b[this.i + 1] !== 62) {
          exigir(this.b[this.i] === 47);
          const chave = this.valor(nivel + 1);
          exigir(!mapa.has(chave), 'Chave duplicada no PDF.');
          mapa.set(chave, this.valor(nivel + 1));
          this.pular();
        }
        this.i += 2;
        return mapa;
      }
      if (c === 47) {
        this.i++;
        while (this.i < this.fim && !separador(this.b[this.i])) this.i++;
        return texto(this.b, ini, this.i).replace(/#([\da-fA-F]{2})/g, (_, h) => {
          const byte = parseInt(h, 16);
          return separador(byte) || byte === 35 ? '#' + h.toUpperCase() : String.fromCharCode(byte);
        });
      }
      if (c === 40) {
        this.i++;
        let abertos = 1;
        while (abertos && this.i < this.fim) {
          const atual = this.b[this.i++];
          if (atual === 92) this.i++;
          if (atual === 40) abertos++;
          if (atual === 41) abertos--;
        }
        exigir(!abertos && this.i <= this.fim);
        return texto(this.b, ini, this.i);
      }
      if (c === 60) {
        this.i++;
        while (this.i < this.fim && this.b[this.i] !== 62) {
          const atual = this.b[this.i++];
          exigir(branco(atual) || digitoHex.test(String.fromCharCode(atual)));
        }
        exigir(this.i < this.fim);
        return texto(this.b, ini, ++this.i);
      }
      const token = this.palavra();
      exigir(numero.test(token) || ['true', 'false', 'null'].includes(token));
      if (natural.test(token)) {
        const fim = this.i, geracao = this.palavra();
        if (natural.test(geracao) && this.palavra() === 'R') {
          exigir(Number.isSafeInteger(+token) && +token > 0 && +geracao <= 65534);
          return ref(+token, +geracao);
        }
        this.i = fim;
      }
      return token;
    }
  }

  function dicionario(valor) {
    exigir(valor instanceof Map);
    return valor;
  }
  function lista(valor) {
    exigir(Array.isArray(valor));
    return valor;
  }

  function abrir(bytes) {
    exigir(bytes instanceof Uint8Array, 'Forneça o PDF em Uint8Array.');
    const versao = texto(bytes, 0, 12).match(/^%PDF-(\d\.\d)[\r\n]/)?.[1];
    const ultimo = texto(bytes, Math.max(0, bytes.length - 1024), bytes.length);
    const inicio = Number(ultimo.match(/startxref[\r\n\t ]+(\d+)[\r\n\t ]+%%EOF[\r\n\t ]*$/)?.[1]);
    exigir(versao && inicio > 0 && inicio < bytes.length);
    const x = new Leitor(bytes, inicio);
    exigir(x.palavra() === 'xref' && x.natural() === 0, 'A tabela xref do PDF precisa ser clássica.');
    const total = x.natural(), entradas = new Map();
    exigir(total > 1 && total <= (bytes.length - inicio) / 14);
    for (let id = 0; id < total; id++) {
      const offset = x.natural(), gen = x.natural(), situacao = x.palavra();
      exigir(gen <= 65535 && (situacao === 'f' || (situacao === 'n' && gen < 65535)));
      if (id === 0) exigir(situacao === 'f');
      if (situacao === 'n') {
        exigir(offset >= 9 && offset < inicio);
        entradas.set(id, {offset, gen});
      }
    }
    exigir(x.palavra() === 'trailer');
    const trailer = dicionario(x.valor());
    exigir(trailer.get('/Size') === String(total) && referencia(trailer.get('/Root')));
    exigir(!['/Encrypt', '/Prev', '/XRefStm'].some(k => trailer.has(k)), 'PDF cifrado, híbrido ou incremental.');
    exigir(x.palavra() === 'startxref' && x.natural() === inicio);
    const ordem = [...entradas.values()].sort((a, b) => a.offset - b.offset);
    ordem.forEach((e, i) => {
      e.fim = ordem[i + 1]?.offset ?? inicio;
      exigir(e.offset < e.fim);
    });

    const objetos = new Map(), lendo = new Set();
    function objeto(r) {
      const entrada = entradas.get(r.id);
      exigir(entrada?.gen === r.gen && !lendo.has(r.id), 'Referência inválida no PDF.');
      if (objetos.has(r.id)) return objetos.get(r.id);
      lendo.add(r.id);
      const o = new Leitor(bytes, entrada.offset, entrada.fim);
      exigir(o.natural() === r.id && o.natural() === r.gen && o.palavra() === 'obj');
      const valor = o.valor();
      let fim = o.palavra(), dados;
      if (fim === 'stream') {
        const n = resolver(dicionario(valor).get('/Length'));
        exigir(typeof n === 'string' && natural.test(n) && eol(bytes[o.i]));
        if (bytes[o.i++] === 13 && bytes[o.i] === 10) o.i++;
        const ate = o.i + Number(n);
        exigir(Number.isSafeInteger(ate) && ate < entrada.fim);
        dados = bytes.subarray(o.i, ate);
        o.i = ate;
        exigir(o.palavra() === 'endstream');
        fim = o.palavra();
      }
      exigir(fim === 'endobj');
      const registro = {valor, dados, bruto: bytes.subarray(entrada.offset, o.i)};
      objetos.set(r.id, registro);
      lendo.delete(r.id);
      return registro;
    }
    function resolver(valor) {
      let passos = 0;
      while (referencia(valor)) {
        exigir(passos++ < 100, 'Referência circular no PDF.');
        valor = objeto(valor).valor;
      }
      return valor;
    }

    const catalogo = dicionario(resolver(trailer.get('/Root')));
    exigir(catalogo.get('/Type') === '/Catalog');
    const paginas = [], porId = new Map(), vistos = new Set();
    const herdadas = ['/Resources', '/MediaBox', '/CropBox', '/Rotate'];
    function percorrer(r, pai, atributos, nivel) {
      exigir(nivel <= 100 && referencia(r) && !vistos.has(r.id), 'Árvore de páginas inválida.');
      vistos.add(r.id);
      const pg = dicionario(objeto(r).valor);
      if (pai) exigir(mesmaRef(pg.get('/Parent'), pai));
      const atual = new Map(atributos);
      for (const k of herdadas) if (pg.has(k)) atual.set(k, pg.get(k));
      if (pg.get('/Type') === '/Page') {
        exigir(pai && atual.has('/MediaBox'));
        const folha = {r, pg, atributos: atual, indice: paginas.length};
        paginas.push(folha);
        porId.set(r.id, folha);
      } else {
        exigir(pg.get('/Type') === '/Pages');
        const inicio = paginas.length;
        for (const filho of lista(resolver(pg.get('/Kids')))) percorrer(filho, r, atual, nivel + 1);
        exigir(Number(pg.get('/Count')) === paginas.length - inicio);
      }
    }
    percorrer(catalogo.get('/Pages'), null, new Map(), 0);
    return {versao, total, trailer, catalogo, paginas, porId, objeto, resolver};
  }

  function paresArvore(doc, raiz, chave) {
    const pares = [], visitados = new Set();
    function coletar(v, nivel) {
      const no = dicionario(doc.resolver(v));
      exigir(nivel <= 100 && !visitados.has(no));
      visitados.add(no);
      if (no.has(chave)) {
        const dados = lista(doc.resolver(no.get(chave)));
        exigir(dados.length % 2 === 0);
        for (let i = 0; i < dados.length; i += 2) pares.push([dados[i], dados[i + 1]]);
      }
      if (no.has('/Kids')) {
        for (const filho of lista(doc.resolver(no.get('/Kids')))) coletar(filho, nivel + 1);
      }
    }
    if (raiz) coletar(raiz, 0);
    return pares;
  }

  function nome(valor) {
    exigir(typeof valor === 'string');
    if (valor.startsWith('/')) return valor.slice(1).replace(/#([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    if (valor.startsWith('<')) {
      const hex = valor.slice(1, -1).replace(/[\t\n\f\r \0]/g, '');
      return (hex + (hex.length % 2 ? '0' : '')).replace(/../g, h => String.fromCharCode(parseInt(h, 16)));
    }
    exigir(valor.startsWith('('));
    return valor.slice(1, -1).replace(/\\(?:([0-7]{1,3})|\r\n|[\s\S])|\r\n?/g, (s, octal) => {
      if (octal) return String.fromCharCode(parseInt(octal, 8) & 255);
      if (s[0] !== '\\') return '\n';
      const c = s[1];
      if (c === '\r' || c === '\n') return '';
      return ({n: '\n', r: '\r', t: '\t', b: '\b', f: '\f'})[c] ?? c;
    });
  }

  function destinos(doc) {
    const nomes = doc.resolver(doc.catalogo.get('/Names'));
    const arvore = nomes && dicionario(nomes).get('/Dests');
    const antigos = doc.resolver(doc.catalogo.get('/Dests'));
    const pares = [...(antigos ? dicionario(antigos) : []), ...paresArvore(doc, arvore, '/Names')];
    return new Map(pares.map(([chave, valor]) => [nome(doc.resolver(chave)), valor]));
  }

  function destino(doc, valor) {
    let alvo = doc.resolver(valor);
    if (alvo instanceof Map) alvo = doc.resolver(alvo.get('/D'));
    const itens = lista(alvo);
    const r = itens[0];
    exigir(referencia(r) && mesmaRef(doc.porId.get(r.id)?.r, r) && itens.length >= 2, 'Destino local ausente no PDF.');
    return itens;
  }

  function gravarValor(valor) {
    if (referencia(valor)) return valor.id + ' ' + valor.gen + ' R';
    if (Array.isArray(valor)) return '[' + valor.map(gravarValor).join(' ') + ']';
    if (valor instanceof Map) {
      return '<<\n' + [...valor].map(([k, v]) => k + ' ' + gravarValor(v)).join('\n') + '\n>>';
    }
    return valor;
  }

  function gravar(original, versao, alterados, descartados, revisar = obj => obj) {
    const partes = [], offsets = new Map(), fila = [], visitados = new Map();
    let tamanho = 0, total = original.total;
    function bloco(dados) {
      if (typeof dados === 'string') dados = Uint8Array.from(dados, c => c.charCodeAt(0));
      partes.push(dados);
      tamanho += dados.length;
    }
    function encontrar(v) {
      if (referencia(v)) {
        if (visitados.has(v.id)) {
          exigir(visitados.get(v.id) === v.gen, 'Gerações incompatíveis no PDF.');
          return;
        }
        exigir(!descartados.has(v.id), 'Conteúdo antigo ainda referenciado no PDF.');
        visitados.set(v.id, v.gen);
        fila.push(v);
      } else if (Array.isArray(v)) v.forEach(encontrar);
      else if (v instanceof Map) v.forEach(encontrar);
    }
    const trailer = new Map(original.trailer);
    trailer.delete('/Size');
    encontrar(trailer);
    bloco('%PDF-' + versao + '\n%\xE2\xE3\xCF\xD3\n');
    // Alcance a partir do trailer, sem copiar bytes de objetos que ficaram órfãos.
    for (let i = 0; i < fila.length; i++) {
      const r = fila[i];
      const obj = revisar(alterados.get(r.id) ?? original.objeto(r));
      offsets.set(r.id, [tamanho, r.gen]);
      total = Math.max(total, r.id + 1);
      encontrar(obj.valor);
      if (obj.bruto) bloco(obj.bruto);
      else {
        bloco(r.id + ' ' + r.gen + ' obj\n' + gravarValor(obj.valor) + '\n');
        if (obj.dados) {
          bloco('stream\n');
          bloco(obj.dados);
          bloco('\nendstream\n');
        }
        bloco('endobj');
      }
      bloco('\n');
    }
    const xref = tamanho, tabela = new Array(total);
    let proxLivre = 0;
    for (let i = total - 1; i > 0; i--) {
      const linha = offsets.get(i);
      tabela[i] = linha
        ? String(linha[0]).padStart(10, '0') + ' ' + String(linha[1]).padStart(5, '0') + ' n \n'
        : String(proxLivre).padStart(10, '0') + ' 00000 f \n';
      if (!linha) proxLivre = i;
    }
    tabela[0] = String(proxLivre).padStart(10, '0') + ' 65535 f \n';
    bloco('xref\n0 ' + total + '\n' + tabela.join(''));
    trailer.set('/Size', String(total));
    bloco('trailer\n' + gravarValor(trailer) + '\nstartxref\n' + xref + '\n%%EOF\n');
    const resultado = new Uint8Array(tamanho);
    let pos = 0;
    for (const p of partes) {
      resultado.set(p, pos);
      pos += p.length;
    }
    return resultado;
  }

  function retirarTags(doc, trocas, alterados) {
    const raiz = doc.catalogo.get('/StructTreeRoot');
    if (!raiz || !trocas.size) return;
    exigir(referencia(raiz));
    const estrutura = new Map(dicionario(doc.resolver(raiz)));
    const removidos = new Set(), chaves = new Set(), vistos = new Set();
    for (const {pg} of trocas.keys()) {
      if (pg.has('/StructParents')) chaves.add(doc.resolver(pg.get('/StructParents')));
      if (pg.has('/Annots')) {
        for (const a of lista(doc.resolver(pg.get('/Annots')))) {
          const annot = dicionario(doc.resolver(a));
          if (annot.has('/StructParent')) chaves.add(doc.resolver(annot.get('/StructParent')));
        }
      }
    }
    const saiu = r => referencia(r) && trocas.has(doc.porId.get(r.id));
    function aparar(v, pagina, nivel) {
      exigir(nivel <= 100);
      const no = doc.resolver(v);
      if (Array.isArray(no)) {
        const filhos = no.map(f => aparar(f, pagina, nivel + 1)).filter(f => f !== undefined);
        return filhos.length === no.length && filhos.every((f, i) => f === no[i]) ? v : filhos;
      }
      if (!(no instanceof Map)) return saiu(pagina) ? undefined : v;
      if (referencia(v)) {
        exigir(!vistos.has(v.id));
        vistos.add(v.id);
      }
      const local = no.get('/Pg') ?? pagina, antiga = saiu(local);
      const anterior = no.get('/K');
      const filhos = anterior === undefined ? undefined : aparar(anterior, local, nivel + 1);
      const listaFilhos = doc.resolver(filhos);
      const sobrou = Array.isArray(listaFilhos) ? listaFilhos.length > 0 : filhos !== undefined;
      if ((antiga || anterior !== filhos) && !sobrou) {
        if (referencia(v)) removidos.add(v.id);
        return undefined;
      }
      if (!antiga && anterior === filhos) return v;
      const atualizado = new Map(no);
      if (no.has('/K')) atualizado.set('/K', filhos);
      if (antiga) {
        for (const k of ['/Pg', '/ActualText', '/Alt', '/E', '/T']) atualizado.delete(k);
      }
      if (!referencia(v)) return atualizado;
      alterados.set(v.id, {valor: atualizado});
      return v;
    }
    if (estrutura.has('/K')) {
      const aparada = aparar(estrutura.get('/K'), undefined, 0);
      if (aparada !== undefined) estrutura.set('/K', aparada);
      else estrutura.delete('/K');
    }
    if (!estrutura.has('/K') || (Array.isArray(estrutura.get('/K')) && !estrutura.get('/K').length)) {
      const catalogo = new Map(doc.catalogo);
      catalogo.delete('/StructTreeRoot');
      const info = doc.resolver(catalogo.get('/MarkInfo'));
      if (info) {
        const ajustado = new Map(dicionario(info));
        ajustado.delete('/Marked');
        if (ajustado.size) catalogo.set('/MarkInfo', ajustado);
        else catalogo.delete('/MarkInfo');
      }
      alterados.set(doc.trailer.get('/Root').id, {valor: catalogo});
      return;
    }
    if (estrutura.has('/ParentTree')) {
      const numeros = paresArvore(doc, estrutura.get('/ParentTree'), '/Nums')
        .filter(([k]) => !chaves.has(doc.resolver(k)))
        .map(([k, v]) => {
          const item = doc.resolver(v);
          if (Array.isArray(item)) {
            return [k, item.map(r => referencia(r) && removidos.has(r.id) ? 'null' : r)];
          }
          return [k, referencia(v) && removidos.has(v.id) ? 'null' : v];
        });
      estrutura.set('/ParentTree', new Map([['/Nums', numeros.flat()]]));
    }
    if (estrutura.has('/IDTree')) {
      const ids = paresArvore(doc, estrutura.get('/IDTree'), '/Names')
        .filter(([, v]) => !(referencia(v) && removidos.has(v.id)));
      estrutura.set('/IDTree', new Map([['/Names', ids.flat()]]));
    }
    alterados.set(raiz.id, {valor: estrutura});
  }

  function conteudosOrfaos(doc, trocas) {
    const ids = new Set(), compartilhados = new Set();
    for (const pagina of doc.paginas) {
      const v = pagina.pg.get('/Contents');
      if (!v) continue;
      const folhas = trocas.has(pagina) ? ids : compartilhados;
      const resolvido = doc.resolver(v);
      if (referencia(v)) folhas.add(v.id);
      if (Array.isArray(resolvido)) {
        for (const f of resolvido) if (referencia(f)) folhas.add(f.id);
      }
    }
    for (const id of compartilhados) ids.delete(id);
    return ids;
  }

  function atualizarArvore(base, sequencias, alterados, trocas = new Map()) {
    function atualizar(r) {
      const no = dicionario(base.objeto(r).valor);
      if (no.get('/Type') === '/Page') {
        const refs = sequencias.get(r.id) ?? [r];
        const trocada = trocas.has(base.porId.get(r.id));
        return {refs, acrescimo: refs.length - 1, trocada, herdaRecursos: !trocada && !no.has('/Resources')};
      }
      const filhos = lista(base.resolver(no.get('/Kids'))).map(atualizar);
      const acrescimo = filhos.reduce((n, filho) => n + filho.acrescimo, 0);
      const trocada = filhos.some(filho => filho.trocada);
      const herdaRecursos = filhos.some(filho => filho.herdaRecursos);
      const removerRecursos = trocada && !herdaRecursos && no.has('/Resources');
      if (acrescimo || removerRecursos) {
        const atualizado = new Map(no);
        if (acrescimo) {
          atualizado.set('/Count', String(Number(no.get('/Count')) + acrescimo));
          atualizado.set('/Kids', filhos.flatMap(filho => filho.refs));
        }
        if (removerRecursos) atualizado.delete('/Resources');
        alterados.set(r.id, {valor: atualizado});
      }
      return {refs: [r], acrescimo, trocada, herdaRecursos: herdaRecursos && !no.has('/Resources')};
    }
    atualizar(base.catalogo.get('/Pages'));
  }

  function textoUnicodePDF(s) {
    let hex = 'FEFF';
    for (let i = 0; i < s.length; i++) hex += s.charCodeAt(i).toString(16).padStart(4, '0');
    return '<' + hex + '>';
  }

  function acrescentarMarcadores(base, novos, posicoes, ancoras, alterados, reservar) {
    if (!novos.length) return;
    const raiz = base.trailer.get('/Root');
    const catalogo = new Map(alterados.get(raiz.id)?.valor ?? base.catalogo);
    const anterior = catalogo.get('/Outlines');
    const r = referencia(anterior) ? anterior : reservar();
    const arvore = anterior ? new Map(dicionario(base.resolver(anterior))) : new Map([['/Type', '/Outlines']]);
    const marcadores = [], visitados = new Set();
    function posicao(item) {
      const acao = base.resolver(item.get('/A'));
      const acaoLocal = acao instanceof Map && acao.get('/S') === '/GoTo';
      let alvo = base.resolver(item.get('/Dest') ?? (acaoLocal ? acao.get('/D') : undefined));
      if (typeof alvo === 'string' && /^[(/<]/.test(alvo)) alvo = base.resolver(ancoras.get(nome(alvo)));
      if (alvo instanceof Map) alvo = base.resolver(alvo.get('/D'));
      return Array.isArray(alvo) ? posicoes.get(alvo[0]?.id) : undefined;
    }
    novos.sort((a, b) => posicoes.get(a.alvo.id) - posicoes.get(b.alvo.id));
    let proximo = 0;
    function inserir({titulo, alvo}) {
      const item = new Map([['/Title', textoUnicodePDF(titulo)], ['/Parent', r], ['/Dest', [alvo, '/Fit']]]);
      marcadores.push({r: reservar(), item, novo: true});
    }
    for (let itemRef = arvore.get('/First'); itemRef; ) {
      exigir(referencia(itemRef) && !visitados.has(itemRef.id), 'Lista de marcadores inválida no PDF.');
      visitados.add(itemRef.id);
      const item = dicionario(base.resolver(itemRef)), pos = posicao(item);
      while (proximo < novos.length && posicoes.get(novos[proximo].alvo.id) < pos) inserir(novos[proximo++]);
      marcadores.push({r: itemRef, item});
      itemRef = item.get('/Next');
    }
    while (proximo < novos.length) inserir(novos[proximo++]);

    for (const [i, {r: ir, item, novo}] of marcadores.entries()) {
      const prev = marcadores[i - 1]?.r, next = marcadores[i + 1]?.r;
      if (!novo && referencia(anterior) && (mesmaRef(item.get('/Prev'), prev) || !item.has('/Prev') && !prev) &&
          (mesmaRef(item.get('/Next'), next) || !item.has('/Next') && !next)) continue;
      const atualizado = new Map(item);
      atualizado.set('/Parent', r);
      if (prev) atualizado.set('/Prev', prev);
      else atualizado.delete('/Prev');
      if (next) atualizado.set('/Next', next);
      else atualizado.delete('/Next');
      alterados.set(ir.id, {valor: atualizado});
    }
    arvore.set('/First', marcadores[0].r);
    arvore.set('/Last', marcadores.at(-1).r);
    const visiveis = marcadores.reduce((n, {item}) => n + 1 + Math.max(0, Number(item.get('/Count')) || 0), 0);
    arvore.set('/Count', String(visiveis));
    alterados.set(r.id, {valor: arvore});
    if (!referencia(anterior)) {
      catalogo.set('/Outlines', r);
      if (!catalogo.has('/PageMode')) catalogo.set('/PageMode', '/UseOutlines');
      alterados.set(raiz.id, {valor: catalogo});
    }
  }

  function editarEstrutura(original, novo, blocos, links, alinhar) {
    exigir(Array.isArray(blocos) && Array.isArray(links), 'Informe os blocos de páginas e links para o enxerto.');
    if (!blocos.length && !links.length) {
      exigir(original instanceof Uint8Array);
      return new Uint8Array(original);
    }
    const base = abrir(original), fonte = blocos.length ? abrir(novo) : null;
    const trocas = new Map(), saida = new Map(), grupos = new Map(), marcadores = [];
    const ancoras = fonte && destinos(fonte), ancorasOriginais = destinos(base);
    const alterados = new Map(), importados = new Map();
    let seguinte = base.total;
    const reservar = () => ref(seguinte++);
    for (const bloco of blocos) {
      exigir(bloco && typeof bloco === 'object', 'Bloco de páginas inválido.');
      const {pagina, substituir = false, folhas, titulo} = bloco;
      exigir(typeof substituir === 'boolean' && Number.isSafeInteger(pagina) && Array.isArray(folhas) &&
        folhas.length && folhas.every(Number.isSafeInteger), 'Bloco de páginas inválido.');
      exigir(titulo === undefined || typeof titulo === 'string' && titulo.trim(), 'Título de marcador inválido.');
      const fim = !substituir && pagina === base.paginas.length + 1;
      const alvo = base.paginas[pagina - (fim ? 2 : 1)];
      exigir(alvo && !(substituir && trocas.has(alvo)), 'Página ausente ou repetida no enxerto.');
      const pai = alvo.pg.get('/Parent');
      const refs = folhas.map((n, i) => {
        const doadora = fonte.paginas[n - 1];
        exigir(doadora && !saida.has(doadora.r.id), 'Página ausente ou repetida no enxerto.');
        const r = substituir && !i ? alvo.r : reservar();
        saida.set(doadora.r.id, {r, pai});
        return r;
      });
      if (!grupos.has(alvo)) grupos.set(alvo, {antes: [], depois: []});
      const grupo = grupos.get(alvo);
      if (substituir) {
        trocas.set(alvo, refs);
      } else {
        (fim ? grupo.depois : grupo.antes).push(...refs);
      }
      if (titulo) marcadores.push({titulo, alvo: refs[0]});
    }
    const sequencias = new Map();
    for (const [alvo, {antes, depois}] of grupos) {
      sequencias.set(alvo.r.id, [...antes, ...(trocas.get(alvo) ?? [alvo.r]), ...depois]);
    }
    function importar(v, nivel = 0) {
      exigir(nivel <= 100);
      if (referencia(v)) {
        if (fonte.porId.has(v.id)) {
          exigir(saida.has(v.id), 'Referência a página doadora sem correspondência.');
          return saida.get(v.id).r;
        }
        if (importados.has(v.id)) return importados.get(v.id);
        const r = reservar(), obj = fonte.objeto(v);
        importados.set(v.id, r);
        alterados.set(r.id, {valor: importar(obj.valor, nivel + 1), dados: obj.dados});
        return r;
      }
      if (Array.isArray(v)) return v.map(item => importar(item, nivel + 1));
      if (v instanceof Map) {
        exigir(!['/Page', '/Pages', '/Catalog', '/ObjStm', '/XRef'].includes(v.get('/Type')));
        return new Map([...v].map(([k, item]) => [k, importar(item, nivel + 1)]));
      }
      return v;
    }
    function importarDestino(valor) {
      const cru = fonte.resolver(valor);
      const nomeado = typeof cru === 'string' ? nome(cru) : null;
      const originalNomeado = ancorasOriginais.get(nomeado);
      if (nomeado !== null && !ancoras.has(nomeado) && originalNomeado) return destino(base, originalNomeado);
      const d = destino(fonte, nomeado === null ? cru : ancoras.get(nomeado)), [pagina, ...posicao] = d;
      let alvo = saida.get(pagina.id)?.r;
      if (!alvo && originalNomeado) return destino(base, originalNomeado);
      if (!alvo && alinhar && base.paginas.length === fonte.paginas.length) {
        const antiga = base.paginas[fonte.porId.get(pagina.id).indice];
        if (!trocas.has(antiga)) alvo = antiga.r;
      }
      exigir(alvo, 'Link interno do enxerto sem uma página de destino correspondente.');
      return [alvo, ...posicao.map(v => importar(v))];
    }
    function importarAnotacao(v, pagina) {
      const origem = dicionario(fonte.resolver(v)), anotacao = new Map();
      exigir(origem.get('/Subtype') === '/Link' && !origem.has('/AA'), 'Anotação doadora incompatível com o enxerto.');
      for (const [k, item] of origem) {
        if (!['/A', '/Dest', '/P', '/StructParent'].includes(k)) anotacao.set(k, importar(item));
      }
      anotacao.set('/P', pagina);
      if (origem.has('/Dest')) anotacao.set('/Dest', importarDestino(origem.get('/Dest')));
      if (origem.has('/A')) {
        const acao = dicionario(fonte.resolver(origem.get('/A'))), tipo = acao.get('/S');
        exigir(!origem.has('/Dest') && !acao.has('/Next') && ['/GoTo', '/URI'].includes(tipo),
          'Ação doadora incompatível com o enxerto.');
        if (tipo === '/GoTo') {
          anotacao.set('/A', new Map([['/S', tipo], ['/D', importarDestino(acao.get('/D'))]]));
        } else anotacao.set('/A', importar(acao));
      }
      exigir(anotacao.has('/A') || anotacao.has('/Dest'), 'Link doador sem destino.');
      const r = reservar();
      alterados.set(r.id, {valor: anotacao});
      return r;
    }

    retirarTags(base, trocas, alterados);
    atualizarArvore(base, sequencias, alterados, trocas);
    for (const [id, {r, pai}] of saida) {
      const doadora = fonte.porId.get(id);
      const {pg, atributos} = doadora;
      const v = new Map([['/Type', '/Page'], ['/Parent', pai]]);
      v.set('/MediaBox', importar(atributos.get('/MediaBox')));
      v.set('/CropBox', importar(atributos.get('/CropBox') ?? atributos.get('/MediaBox')));
      v.set('/Rotate', importar(atributos.get('/Rotate') ?? '0'));
      v.set('/Resources', importar(atributos.get('/Resources') ?? new Map()));
      for (const k of ['/UserUnit', '/BleedBox', '/TrimBox', '/ArtBox', '/Group', '/Contents']) {
        if (pg.has(k)) v.set(k, importar(pg.get(k)));
      }
      if (pg.has('/Annots')) {
        const anotacoes = lista(fonte.resolver(pg.get('/Annots')));
        v.set('/Annots', anotacoes.map(a => importarAnotacao(a, r)));
      }
      alterados.set(r.id, {valor: v});
    }

    function obterPagina({pagina, folha}) {
      exigir((pagina === undefined) !== (folha === undefined) && Number.isSafeInteger(pagina ?? folha),
        'Informe a página original ou a folha doadora do link.');
      const r = pagina === undefined ? saida.get(fonte?.paginas[folha - 1]?.r.id)?.r : base.paginas[pagina - 1]?.r;
      exigir(r, 'Página do link ausente no enxerto.');
      return r;
    }
    const novosLinks = new Map();
    for (const link of links) {
      exigir(link && typeof link === 'object', 'Link inválido no enxerto.');
      const r = obterPagina(link), {rect, destino, url} = link;
      exigir(Array.isArray(rect) && rect.length === 4 && rect.every(n => Number.isFinite(n) && Math.abs(n) <= 1e9),
        'Retângulo de link inválido no enxerto.');
      const coords = rect.map(n => Number(n.toFixed(6)));
      exigir(coords[0] < coords[2] && coords[1] < coords[3], 'Retângulo de link vazio no enxerto.');
      exigir((destino === undefined) !== (url === undefined), 'Informe um destino local ou uma URL para o link.');
      const anotacao = new Map([['/Type', '/Annot'], ['/Subtype', '/Link'], ['/P', r],
        ['/Rect', coords.map(String)], ['/Border', ['0', '0', '0']]]);
      if (destino !== undefined) {
        exigir(destino && typeof destino === 'object', 'Destino local inválido no enxerto.');
        anotacao.set('/Dest', [obterPagina(destino), '/Fit']);
      } else {
        exigir(typeof url === 'string' && /^(https?:\/\/|mailto:)/i.test(url) && !/[\x00-\x20\x7f]/.test(url),
          'URL de link inválida no enxerto.');
        let endereco;
        try {
          endereco = new URL(url).href.replace(/[^\x21-\x7e]/gu, encodeURIComponent);
        } catch {
          throw Error('URL de link inválida no enxerto.');
        }
        const hex = Array.from(endereco, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
        anotacao.set('/A', new Map([['/S', '/URI'], ['/URI', '<' + hex + '>']]));
      }
      const a = reservar();
      alterados.set(a.id, {valor: anotacao});
      if (!novosLinks.has(r.id)) novosLinks.set(r.id, {r, refs: []});
      novosLinks.get(r.id).refs.push(a);
    }
    for (const {r, refs} of novosLinks.values()) {
      const atualizado = alterados.get(r.id);
      const pg = new Map(atualizado?.valor ?? base.objeto(r).valor);
      const anterior = pg.get('/Annots') ?? [];
      pg.set('/Annots', [...lista(atualizado ? anterior : base.resolver(anterior)), ...refs]);
      alterados.set(r.id, {valor: pg});
    }

    if (marcadores.length) {
      const posicoes = new Map();
      for (const antiga of base.paginas) {
        for (const r of sequencias.get(antiga.r.id) ?? [antiga.r]) posicoes.set(r.id, posicoes.size);
      }
      acrescentarMarcadores(base, marcadores, posicoes, ancorasOriginais, alterados, reservar);
    }
    const versao = fonte?.versao > base.versao ? fonte.versao : base.versao;
    return gravar(base, versao, alterados, conteudosOrfaos(base, trocas));
  }

  // Links adicionais usam retângulos em pontos com origem no canto inferior esquerdo.
  async function editar(original, novo, blocos, links = []) {
    return editarEstrutura(original, novo, blocos, links, false);
  }

  async function substituir(original, novo, paginas) {
    exigir(Array.isArray(paginas), 'Informe os pares de páginas para o enxerto.');
    const blocos = paginas.map(par => {
      exigir(Array.isArray(par) && par.length === 2 && par.every(Number.isSafeInteger), 'Par de páginas inválido.');
      return {pagina: par[0], substituir: true, folhas: [par[1]]};
    });
    return editarEstrutura(original, novo, blocos, [], true);
  }
  // Cada folha original fica no mesmo objeto e na mesma posição relativa.
  // As continuações entram logo depois dela, no mesmo nó da árvore de páginas.
  function reorganizar(base, planos) {
    const alterados = new Map(), folhas = new Map(), trocas = new Map();
    let seguinte = base.total;
    const reservar = () => ref(seguinte++);
    for (const [numero, plano] of planos) {
      const antiga = base.paginas[numero - 1];
      exigir(antiga && plano.partes.length && !trocas.has(antiga), 'Página repetida ou ausente na repaginação.');
      trocas.set(antiga, plano);
      folhas.set(antiga.r.id, {plano, refs: plano.partes.map((_, i) => i ? reservar() : antiga.r)});
    }
    retirarTags(base, trocas, alterados);
    atualizarArvore(base, new Map([...folhas].map(([id, {refs}]) => [id, refs])), alterados);
    const chavesPagina = new Set(['/Type', '/Parent', '/Resources', '/MediaBox', '/CropBox',
      '/Rotate', '/UserUnit', '/BleedBox', '/TrimBox', '/ArtBox', '/Group']);
    for (const [antiga, plano] of trocas) {
      const refs = folhas.get(antiga.r.id).refs;
      const anotacoes = lista(base.resolver(antiga.pg.get('/Annots') ?? [])), usadas = new Set();
      for (const [i, parte] of plano.partes.entries()) {
        const pagina = i ? new Map([...antiga.pg].filter(([k]) => chavesPagina.has(k))) : new Map(antiga.pg);
        pagina.delete('/StructParents');
        pagina.delete('/Annots');
        const fluxo = reservar();
        alterados.set(fluxo.id, {valor: new Map([['/Length', String(parte.dados.length)], ['/Filter', '/FlateDecode']]), dados: parte.dados});
        pagina.set('/Contents', fluxo);
        const links = [];
        for (const {indice, dy} of parte.links) {
          const fonte = anotacoes[indice], link = new Map(dicionario(base.resolver(fonte)));
          exigir(link.get('/Subtype') === '/Link' && Number.isFinite(dy), 'Anotação incompatível com a repaginação.');
          const r = !usadas.has(indice) && referencia(fonte) ? fonte : reservar();
          usadas.add(indice);
          link.delete('/StructParent');
          link.set('/P', refs[i]);
          for (const k of ['/Rect', '/QuadPoints']) if (dy && link.has(k)) {
            const coords = lista(base.resolver(link.get(k)));
            exigir(coords.every(v => Number.isFinite(Number(v))));
            link.set(k, coords.map((v, j) => j % 2 ? String(Number((Number(v) + dy).toFixed(6))) : v));
          }
          alterados.set(r.id, {valor: link});
          links.push(r);
        }
        if (links.length) pagina.set('/Annots', links);
        alterados.set(refs[i].id, {valor: pagina});
      }
      exigir(usadas.size === anotacoes.length, 'Anotação perdida na repaginação.');
    }

    // Destinos de capítulo sem coordenada ficam na folha original. Coordenadas
    // de destinos em conteúdo deslocado acompanham os links, nomes e marcadores.
    const coordenadas = new Map([['/XYZ', [3]], ['/FitH', [2]], ['/FitBH', [2]], ['/FitR', [3, 5]]]);
    function atualizarDestinos(valor) {
      if (Array.isArray(valor)) {
        const pos = coordenadas.get(valor[1]), alvo = referencia(valor[0]) && folhas.get(valor[0].id);
        if (pos && alvo && pos.every(i => valor[i] !== 'null' && Number.isFinite(Number(valor[i])))) {
          const local = alvo.plano.destino(Math.max(...pos.map(i => Number(valor[i]))));
          if (!local.folha && !local.dy) return valor;
          const copia = [...valor];
          copia[0] = alvo.refs[local.folha];
          for (const i of pos) copia[i] = String(Number((Number(valor[i]) + local.dy).toFixed(6)));
          return copia;
        }
        const itens = valor.map(atualizarDestinos);
        return itens.some((item, i) => item !== valor[i]) ? itens : valor;
      }
      if (valor instanceof Map) {
        const pares = [...valor].map(([k, v]) => [k, atualizarDestinos(v)]);
        if (pares.some(([k, v]) => v !== valor.get(k))) return new Map(pares);
      }
      return valor;
    }
    return gravar(base, base.versao, alterados, conteudosOrfaos(base, trocas), obj => {
      const valor = atualizarDestinos(obj.valor);
      return valor === obj.valor ? obj : {valor, dados: obj.dados};
    });
  }
  function textoEstrutura(s) {
    let hex = 'feff';
    for (let i = 0; i < s.length; i++) hex += s.charCodeAt(i).toString(16).padStart(4, '0');
    return '<' + hex + '>';
  }

  function lerEstrutura(base, documento, raiz) {
    const vistos = new Set();
    const indice = pg => {
      if (pg === undefined) return undefined;
      const pagina = base.porId.get(pg?.id);
      exigir(mesmaRef(pagina?.r, pg));
      return pagina.indice;
    };
    function ler(r, pai, pgPai, nivel) {
      exigir(nivel <= 100 && referencia(r) && !vistos.has(r.id));
      vistos.add(r.id);
      const no = dicionario(base.resolver(r));
      const tipo = no.get('/S');
      exigir(tipo?.startsWith('/') && mesmaRef(no.get('/P'), pai));
      const pg = no.get('/Pg') ?? pgPai;
      const k = no.get('/K');
      const dados = base.resolver(k);
      const filhos = (Array.isArray(dados) ? dados : k === undefined ? [] : [k]).map(f => {
        const item = base.resolver(f);
        if (item instanceof Map && item.has('/S')) return ler(f, r, pg, nivel + 1);
        const tipo = item instanceof Map ? item.get('/Type') : null;
        exigir(natural.test(typeof item === 'string' ? item : '') || ['/MCR', '/OBJR'].includes(tipo));
        const n = indice(tipo ? item.get('/Pg') ?? pg : pg);
        exigir(n !== undefined && base.paginas[n].pg.has('/StructParents'));
        return {r: f, inicio: n, fim: n};
      });
      let inicio = indice(no.get('/Pg')) ?? Infinity, fim = -Infinity, anterior = -Infinity;
      if (inicio !== Infinity) fim = inicio;
      for (const filho of filhos) {
        if (filho.inicio === Infinity) continue;
        exigir(anterior <= filho.inicio);
        anterior = filho.fim;
        inicio = Math.min(inicio, filho.inicio);
        fim = Math.max(fim, filho.fim);
      }
      return {r, no, tipo, filhos, inicio, fim};
    }
    return ler(documento, raiz, undefined, 0);
  }

  function fluxoSemMcid(base, pagina, verificar) {
    const conteudo = pagina.pg.get('/Contents');
    const resolvido = base.resolver(conteudo);
    const fluxos = Array.isArray(resolvido) ? resolvido : conteudo === undefined ? [] : [conteudo];
    const recursos = base.resolver(pagina.atributos.get('/Resources'));
    const props = base.resolver(recursos?.get('/Properties'));
    if (props) for (const item of dicionario(props).values()) exigir(!base.resolver(item)?.has('/MCID'));
    for (const r of fluxos) verificar(r);
    return fluxos;
  }

  function estruturar(bytes, descricoes) {
    if (!(descricoes instanceof Map)) return bytes;
    try {
      const base = abrir(bytes);
      const folhas = base.paginas.filter(({pg}) => !pg.has('/StructParents'));
      if (!folhas.length) return bytes;
      const alterados = new Map(), catalogo = new Map(base.catalogo), pais = new Map();
      let proximo = base.total, arvore, documento;
      const reservar = () => ref(proximo++);
      const guardar = (r, valor, dados) => { alterados.set(r.id, {valor, dados}); return r; };
      const no = (r, tipo, pai, campos = []) => guardar(r, new Map([
        ['/Type', '/StructElem'], ['/S', tipo], ['/P', pai], ...campos
      ]));
      let raiz = catalogo.get('/StructTreeRoot');
      if (raiz !== undefined) {
        exigir(referencia(raiz));
        arvore = new Map(dicionario(base.resolver(raiz)));
        const k = arvore.get('/K'), filhos = base.resolver(k);
        const doc = Array.isArray(filhos) ? filhos.length === 1 && filhos[0] : k;
        documento = lerEstrutura(base, doc, raiz);
        exigir(documento.tipo === '/Document' && !documento.no.has('/Pg'));
        for (const [chave, valor] of paresArvore(base, arvore.get('/ParentTree'), '/Nums')) {
          const n = base.resolver(chave);
          exigir(natural.test(n) && Number.isSafeInteger(+n) && !pais.has(+n));
          pais.set(+n, valor);
        }
      } else {
        exigir(folhas.length === base.paginas.length);
        raiz = reservar();
        const r = no(reservar(), '/Document', raiz);
        documento = {r, no: alterados.get(r.id).valor, filhos: []};
        arvore = new Map([['/Type', '/StructTreeRoot'], ['/K', [r]]]);
        catalogo.set('/StructTreeRoot', raiz);
      }
      let chave = Number(base.resolver(arvore.get('/ParentTreeNextKey')) ?? 0);
      exigir(Number.isSafeInteger(chave) && chave >= 0);
      for (const n of pais.keys()) chave = Math.max(chave, n + 1);
      const registrar = valor => {
        exigir(Number.isSafeInteger(chave + 1));
        pais.set(chave, valor);
        return String(chave++);
      };
      const anotacoes = new Set(), compartilhadas = new Set(), modificado = new Set();
      for (const {pg} of base.paginas) {
        for (const a of lista(base.resolver(pg.get('/Annots')) ?? [])) if (referencia(a)) {
          if (anotacoes.has(a.id)) compartilhadas.add(a.id);
          anotacoes.add(a.id);
        }
        if (pg.has('/StructParents')) exigir(pais.has(Number(base.resolver(pg.get('/StructParents')))));
      }
      let nomes;
      function rotuloLink(link) {
        const acao = base.resolver(link.get('/A'));
        if (acao?.get('/S') === '/URI') {
          const uri = nome(base.resolver(acao.get('/URI')));
          try { return 'Abrir link em ' + new URL(uri).hostname; } catch { return 'Abrir link externo'; }
        }
        let valor = base.resolver(link.get('/Dest') ?? acao?.get('/D'));
        if (typeof valor === 'string') {
          nomes ??= destinos(base);
          valor = base.resolver(nomes.get(nome(valor)));
        }
        if (valor instanceof Map) valor = base.resolver(valor.get('/D'));
        const alvo = Array.isArray(valor) && base.porId.get(valor[0]?.id);
        return alvo ? 'Ir à página ' + (alvo.indice + 1) : 'Ir para o destino no documento';
      }
      const permiteSecao = new Set(['/Part', '/Art', '/Sect', '/Div', '/NonStruct']);
      function inserir(grupo, novo, indice) {
        const dentro = grupo.filhos.find(f => f.inicio < indice && indice < f.fim);
        if (dentro) {
          exigir(permiteSecao.has(dentro.tipo) && !dentro.no.has('/Pg'));
          return inserir(dentro, novo, indice);
        }
        const depois = grupo.filhos.findIndex(f => f.inicio !== Infinity && f.inicio > indice);
        grupo.filhos.splice(depois < 0 ? grupo.filhos.length : depois, 0, {r: novo, inicio: indice, fim: indice});
        modificado.add(grupo);
        return grupo.r;
      }
      // O array Contents da página é um fluxo para as marcas (ISO 32000, 14.6).
      const verificados = new Set(), limite = 4 * 1024 * 1024;
      let temporario;
      function verificar(r) {
        exigir(referencia(r));
        if (verificados.has(r.id)) return;
        const {valor, dados} = base.objeto(r);
        const f = base.resolver(valor.get('/Filter'));
        const filtros = Array.isArray(f) ? f : f === undefined ? [] : [f];
        const duplo = filtros.join(' ') === '/ASCII85Decode /FlateDecode';
        exigir(dados && !valor.has('/StructParents') && !valor.has('/DecodeParms') &&
          (filtros.length === 0 || filtros.join(' ') === '/FlateDecode' || duplo));
        if (filtros.length && !temporario) temporario = new Uint8Array(limite);
        const bruto = filtros.length ? fflate.unzlibSync(duplo ? Acabamento.ascii85(dados) : dados, {out: temporario}) : dados;
        exigir(bruto.length < limite);
        const operadores = texto(bruto, 0, bruto.length).replace(/#([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
        exigir(!operadores.includes('/MCID'));
        verificados.add(r.id);
      }
      function emitir(s) {
        const dados = Uint8Array.from(s, c => c.charCodeAt(0));
        return guardar(reservar(), new Map([['/Length', String(dados.length)]]), dados);
      }
      const inicioP = emitir('/P << /MCID 0 >> BDC\n'), fim = emitir('\nEMC\n');
      let inicioFigura;
      for (const pagina of folhas) {
        const n = pagina.indice + 1;
        const {titulo, alternativa} = descricoes.get(n) ?? {};
        exigir(typeof titulo === 'string' && titulo.trim() && titulo.length <= 16000);
        exigir(alternativa === undefined || typeof alternativa === 'string' && alternativa.trim() && alternativa.length <= 16000);
        const fluxos = fluxoSemMcid(base, pagina, verificar), pg = new Map(pagina.pg);
        const r = pagina.r, secao = reservar(), corpo = reservar(), itens = [corpo];
        const pai = inserir(documento, secao, pagina.indice);
        const campos = [['/Pg', r], ['/K', '0']];
        if (alternativa) {
          campos.push(['/Alt', textoEstrutura(alternativa)]);
          inicioFigura ??= emitir('/Figure << /MCID 0 >> BDC\n');
        }
        no(corpo, alternativa ? '/Figure' : '/P', secao, campos);
        pg.set('/StructParents', registrar([corpo]));
        pg.set('/Tabs', '/S');
        pg.set('/Contents', [alternativa ? inicioFigura : inicioP, ...fluxos, fim]);
        if (pg.has('/Annots')) pg.set('/Annots', lista(base.resolver(pg.get('/Annots'))).map(a => {
          const link = new Map(dicionario(base.resolver(a)));
          exigir(link.get('/Subtype') === '/Link' && !link.has('/StructParent') && !compartilhadas.has(a?.id));
          const anotacao = referencia(a) ? a : reservar(), elemento = reservar();
          const contents = base.resolver(link.get('/Contents'));
          if (typeof contents !== 'string' || !/^[<(]/.test(contents) || !nome(contents).trim()) {
            link.set('/Contents', textoEstrutura(rotuloLink(link)));
          }
          link.set('/P', r);
          link.set('/StructParent', registrar(elemento));
          guardar(anotacao, link);
          no(elemento, '/Link', secao, [['/Pg', r], ['/K', [new Map([['/Type', '/OBJR'], ['/Obj', anotacao], ['/Pg', r]])]]]);
          itens.push(elemento);
          return anotacao;
        }));
        no(secao, '/Sect', pai, [['/Pg', r], ['/T', textoEstrutura(titulo)], ['/K', itens]]);
        guardar(r, pg);
      }
      for (const grupo of modificado) {
        const no = new Map(grupo.no);
        no.set('/K', grupo.filhos.map(f => f.r));
        guardar(grupo.r, no);
      }
      const nums = [...pais].sort(([a], [b]) => a - b).flatMap(([k, v]) => [String(k), v]);
      arvore.set('/ParentTree', guardar(reservar(), new Map([['/Nums', nums]])));
      arvore.set('/ParentTreeNextKey', String(chave));
      guardar(raiz, arvore);
      const marca = new Map(base.resolver(catalogo.get('/MarkInfo')));
      marca.set('/Marked', 'true');
      catalogo.set('/MarkInfo', marca);
      if (!catalogo.has('/Lang')) catalogo.set('/Lang', '(pt-BR)');
      guardar(base.trailer.get('/Root'), catalogo);
      return gravar(base, base.versao < '1.7' ? '1.7' : base.versao, alterados, new Set());
    } catch {
      // Uma prova parcialmente estruturada pode alterar a ordem de leitura original.
      return bytes;
    }
  }
  return Object.freeze({editar, substituir, abrir, gravar, reorganizar, estruturar});
})();
if (typeof module === 'object' && module.exports) module.exports = globalThis.Enxerto;
