'use strict';
// As coordenadas são as da folha impressa pelo Chromium. O texto e os
// elementos vetoriais continuam usando os recursos incorporados à página.
globalThis.Paginacao = (() => {
  const dec = new TextDecoder('ascii'), enc = new TextEncoder();
  const numero = '[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)';
  const escala = new RegExp('^(' + numero + ') 0 0 -(' + numero + ') 0 (' + numero + ') cm$');
  const matriz = new RegExp('^(' + numero + ') 0 0 (' + numero + ') ' + numero + ' (' + numero + ') cm$');
  const painel = new RegExp('^BT\\n(/[^ \\n]+) (' + numero + ') Tf\\n1 0 0 -1 (' + numero + ') (' + numero + ') Tm\\n([\\s\\S]*)\\nET *$');
  const rgb = new RegExp('(?:^| )(' + numero + ' ' + numero + ' ' + numero + ') rg$');
  const mostra = /(?:<[\da-f]+> Tj|[\d.+ -]+ 0 Td)\s*/gi;
  const ponto = n => String(Number(n.toFixed(5)));
  const normal = s => s.normalize('NFC').replace(/[\s\u00ad]+/gu, '');
  const exigir = (ok, msg = 'A página não tem a geometria de capítulo compatível com a repaginação.') => {
    if (!ok) throw Error(msg);
  };

  function fluxo(doc, ref) {
    exigir(Number.isSafeInteger(ref?.id), 'A repaginação exige um fluxo individual na página e na fonte.');
    const {valor, dados} = doc.objeto(ref);
    const filtro = doc.resolver(valor.get('/Filter'));
    exigir(dados && !valor.has('/DecodeParms') && (filtro === '/FlateDecode' || filtro === undefined));
    const bytes = filtro ? fflate.unzlibSync(dados, {out: new Uint8Array(4 * 1024 * 1024)}) : dados;
    exigir(bytes.length < 4 * 1024 * 1024 && bytes.every(c => c < 128));
    return dec.decode(bytes);
  }

  function fonte(doc, folha, chave) {
    const recursos = doc.resolver(folha.atributos.get('/Resources'));
    const font = doc.resolver(doc.resolver(recursos?.get('/Font'))?.get(chave));
    exigir(font?.get('/Subtype') === '/Type0' && font.get('/Encoding') === '/Identity-H' &&
      /ArialMT$/.test(font.get('/BaseFont')), 'A fonte do parágrafo não é compatível com a repaginação.');
    const cmap = fluxo(doc, font.get('/ToUnicode')), decodificacao = new Map(), codificacao = new Map();
    const unicode = s => s.match(/.{4}/g).map(n => String.fromCharCode(parseInt(n, 16))).join('');
    const mapear = (id, texto) => {
      if (!id) return;
      decodificacao.set(id, texto);
      if (!codificacao.has(texto)) codificacao.set(texto, id);
    };
    for (const [, bloco] of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const [, id, glifo] of bloco.matchAll(/<([\da-f]{4})>\s+<((?:[\da-f]{4})+)>/gi)) {
        mapear(parseInt(id, 16), unicode(glifo));
      }
    }
    for (const [, bloco] of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      for (const [, inicio, fim, unico, array] of bloco.matchAll(/<([\da-f]{4})>\s+<([\da-f]{4})>\s+(?:<([\da-f]{4})>|\[([\s\S]*?)\])/gi)) {
        const a = parseInt(inicio, 16), b = parseInt(fim, 16);
        exigir(a <= b && b - a < 4096);
        const glifos = array === undefined ? null : [...array.matchAll(/<((?:[\da-f]{4})+)>/gi)].map(m => unicode(m[1]));
        exigir(!glifos || glifos.length === b - a + 1);
        for (let i = a; i <= b; i++) mapear(i, glifos ? glifos[i - a] : String.fromCharCode(parseInt(unico, 16) + i - a));
      }
    }
    const cid = doc.resolver(doc.resolver(font.get('/DescendantFonts'))[0]);
    const larguras = new Map(), lista = doc.resolver(cid.get('/W') ?? []), padrao = Number(doc.resolver(cid.get('/DW') ?? '1000'));
    for (let i = 0; i < lista.length;) {
      const a = Number(doc.resolver(lista[i++])), b = doc.resolver(lista[i++]);
      if (Array.isArray(b)) b.forEach((w, j) => larguras.set(a + j, Number(doc.resolver(w))));
      else {
        const w = Number(doc.resolver(lista[i++]));
        exigir(Number(b) >= a && Number(b) - a < 65536);
        for (let j = a; j <= Number(b); j++) larguras.set(j, w);
      }
    }
    function ids(texto) {
      return Array.from(texto, c => {
        const id = codificacao.get(c);
        exigir(id, 'Há caracteres ausentes na fonte incorporada. Revise a proposta.');
        return id;
      });
    }
    return {
      extrair(s) {
        return [...s.matchAll(/<((?:[\da-f]{4})+)> Tj/gi)].map(m => m[1].match(/.{4}/g)
          .map(g => decodificacao.get(parseInt(g, 16)) ?? '\uFFFD').join('')).join('');
      },
      medir: (s, tamanho) => ids(s).reduce((n, id) => n + (larguras.get(id) ?? padrao), 0) * tamanho / 1000,
      emitir: s => '<' + ids(s).map(id => id.toString(16).padStart(4, '0')).join('') + '> Tj'
    };
  }

  function lerOperacoes(stream) {
    const ops = [], transformacoes = [];
    let transformacao, cor, caminho = [];
    const limpar = () => {
      ops.push(...caminho.map(v => ({v})));
      caminho = [];
    };
    for (const m of stream.matchAll(/^BT\n[\s\S]*?^ET *(?=\n|$)|^[^\n]+/gm)) {
      const v = m[0].trim(), ultima = v.split(' ').at(-1);
      if (v === 'EMC' || /(?:\s|>)B(?:D)?C$/.test(v)) continue;
      if (['m', 'l', 'c', 'v', 'y', 're', 'h'].includes(ultima)) {
        caminho.push(v);
        continue;
      }
      if (['f', 'F', 'f*', 'S', 's', 'B', 'B*', 'b', 'b*'].includes(v)) {
        const formas = caminho.map(linha => linha.split(/ +/));
        const alturas = formas.flatMap(([...p]) => {
          const tipo = p.pop();
          if (tipo === 're') return [+p[1], +p[1] + +p[3]];
          if (tipo === 'h') return [];
          return p.filter((_, j) => j % 2).map(Number);
        });
        const conhecido = alturas.length && alturas.every(Number.isFinite) && matriz.test(transformacao?.[1]);
        const desenho = {v: [...caminho, v].join('\n'), desenho: true, transformacao};
        if (conhecido && ['f', 'f*'].includes(v) && formas.length === 1 && formas[0].at(-1) === 're' &&
          Number(formas[0][2]) >= 230 && Number(formas[0][3]) <= 60) desenho.corFaixa = cor;
        if (conhecido) {
          desenho.a = Math.min(...alturas);
          desenho.b = Math.max(...alturas);
          desenho.mover = dy => formas.map((forma, i) => {
            const tipo = forma.at(-1);
            if (tipo === 'h') return caminhoOrig[i];
            return forma.map((p, j) => j % 2 && j < forma.length - 1 && (tipo !== 're' || j === 1) ? ponto(+p + dy) : p).join(' ');
          }).concat(v).join('\n');
        }
        const caminhoOrig = caminho;
        ops.push(desenho);
        caminho = [];
        continue;
      }
      if (caminho.length) limpar();
      if (v === 'q') transformacoes.push([transformacao, cor]);
      else if (v === 'Q') {
        exigir(transformacoes.length);
        [transformacao, cor] = transformacoes.pop();
      }
      else if (ultima === 'cm') {
        transformacao = transformacao === undefined ? v : [transformacao, v];
      }
      if (v.startsWith('BT\n')) {
        const mat = v.match(painel), op = {v, desenho: true};
        if (mat && matriz.test(transformacao?.[1])) {
          const [, f, tamanho, x, y, corpo] = mat;
          Object.assign(op, {f, tamanho: +tamanho, x: +x, y: +y, corpo, a: +y - +tamanho, b: +y + +tamanho * .24, transformacao});
          op.mover = dy => v.replace(mat[3] + ' ' + mat[4] + ' Tm', mat[3] + ' ' + ponto(+y + dy) + ' Tm');
        }
        ops.push(op);
      } else if (['Do', 'sh'].includes(ultima)) ops.push({v, desenho: true});
      else ops.push({v, clipe: /^W\*?(?: |$)/.test(v) && matriz.test(transformacao?.[1])});
      if (ultima === 'rg') cor = v.match(rgb)?.[1];
      if (['g', 'k', 'sc', 'scn', 'cs'].includes(ultima)) cor = undefined;
    }
    if (caminho.length) limpar();
    exigir(transformacoes.length === 0);
    return ops;
  }

  function comporFaixas(pinturas, links, topo, fim, limite) {
    const moveis = [...pinturas, ...links].filter(p => !p.fixo && !p.anterior).sort((a, b) => a.a - b.a);
    const grupos = [], paragrafos = [];
    for (const p of moveis) {
      const anterior = grupos.at(-1);
      if (anterior && p.a < anterior.b - .01) anterior.b = Math.max(anterior.b, p.b);
      else grupos.push({a: p.a, b: p.b});
      if (!p.tamanho) continue;
      const par = paragrafos.at(-1), linha = par?.at(-1);
      if (linha && linha.mudanca === p.mudanca && p.a - linha.a <= p.tamanho * 1.65) par.push(p);
      else paragrafos.push([p]);
    }
    const manter = [];
    for (const linhas of paragrafos) {
      if (linhas.length <= 4) manter.push([linhas[0].a, linhas.at(-1).b]);
      else {
        manter.push([linhas[0].a, linhas[1].b]);
        manter.push([linhas.at(-2).a, linhas.at(-1).b]);
      }
    }
    const ultima = paragrafos.at(-1);
    const final = grupos.at(-1)?.b;
    if (ultima && final > ultima.at(-1).b + 2) {
      const altura = fim - topo - 26;
      const linha = ultima.slice(-3).find(l => final - l.a <= altura);
      if (linha) manter.push([linha.a, final]);
    }
    const faixas = [{desde: -Infinity, dy: 0}];
    let inicial = -1;
    for (const [i, g] of grupos.entries()) {
      const atual = faixas.at(-1);
      if (g.b + atual.dy <= fim) continue;
      let j = i;
      while (j > inicial && manter.some(([a, b]) => grupos[j].a > a + .01 && grupos[j].a < b - .01)) j--;
      exigir(j > inicial, 'Um bloco do capítulo não cabe inteiro numa página.');
      const desde = grupos[j].a, dy = topo + 26 - desde;
      exigir(g.b + dy <= fim && desde >= limite - 2 && faixas.length < 1500, 'Um bloco do capítulo não cabe inteiro numa página.');
      faixas.push({desde, dy});
      inicial = j;
    }
    return faixas;
  }

  function folhas(doc, folha, alteracoes) {
    const ops = lerOperacoes(fluxo(doc, folha.pg.get('/Contents')));
    const linhaCorpo = op => op.x === 26 && Math.abs(op.tamanho - 17.1) < .02;
    const base = ops.find(linhaCorpo)?.transformacao;
    exigir(base);
    const [principal, miolo] = [base[0].match(escala), base[1].match(matriz)];
    const caixa = doc.resolver(folha.atributos.get('/MediaBox')).map(Number);
    const crop = doc.resolver(folha.atributos.get('/CropBox'))?.map(Number);
    exigir(principal && miolo && principal[1] === principal[2] && miolo[1] === miolo[2] &&
      caixa[0] === 0 && caixa[1] === 0 && Number(folha.atributos.get('/Rotate') ?? 0) === 0 &&
      (!crop || crop.every((n, i) => n === caixa[i])) && !folha.pg.has('/UserUnit'));
    const escalaPts = Number(principal[1]) * Number(miolo[1]);
    const alturaPts = Number(principal[3]), deslocPts = Number(miolo[3]) * Number(principal[1]);
    exigir(Math.abs(escalaPts - .75) < .001 && Math.abs(alturaPts - caixa[3]) < .01 && Math.abs(caixa[2] / escalaPts - 460) < 1);
    const yBruto = yPts => (alturaPts - yPts - deslocPts) / escalaPts;
    const topo = yBruto(alturaPts), rodape = yBruto(0) - 47, fim = rodape - 3;
    const largura = 407;
    const fontes = new Map();
    for (const op of ops.filter(op => op.mover)) {
      const local = op.transformacao[1].match(matriz), raiz = op.transformacao[0];
      if (raiz !== base[0] || local[1] !== miolo[1] || local[2] !== miolo[2]) {
        delete op.mover;
        continue;
      }
      const delta = (Number(local[3]) - Number(miolo[3])) / Number(miolo[1]);
      op.a += delta;
      op.b += delta;
      if (op.y !== undefined) op.y += delta;
      op.delta = delta;
    }
    const corpo = op => op.mover && linhaCorpo(op) && op.y < rodape && op.y > topo;
    for (const op of ops.filter(corpo)) {
      if (!fontes.has(op.f)) fontes.set(op.f, fonte(doc, folha, op.f));
      op.texto = fontes.get(op.f).extrair(op.corpo);
    }
    const edicoes = [], ocupadas = new Set();
    for (const c of alteracoes) {
      exigir(typeof c.antigo === 'string' && typeof c.texto === 'string' && normal(c.antigo) &&
        normal(c.texto) && c.texto.length <= 4000 && !/[<>\u0000-\u001f]/.test(c.texto), 'Revise o novo texto do parágrafo.');
      const alvo = normal(c.antigo), candidatos = [];
      for (const [i, op] of ops.entries()) {
        if (!op.texto || !alvo.startsWith(normal(op.texto))) continue;
        const faixa = [];
        let lido = '';
        for (let j = i; j < ops.length; j++) {
          const linha = ops[j];
          if (!linha.desenho) continue;
          if (!linha.texto || linha.f !== op.f || linha.tamanho !== op.tamanho || (faixa.length && linha.y <= faixa.at(-1).y)) break;
          faixa.push(linha);
          lido += normal(linha.texto);
          if (lido === alvo) { candidatos.push(faixa); break; }
          if (!alvo.startsWith(lido)) break;
        }
      }
      exigir(candidatos.length === 1, 'O parágrafo não tem correspondência única no PDF aprovado.');
      const faixa = candidatos[0], inicial = faixa[0], ultima = faixa.at(-1), tipo = fontes.get(inicial.f);
      exigir(faixa.every(op => !ocupadas.has(op) && !op.corpo.replace(mostra, '').trim()), 'Propostas sobrepostas ou com formatação especial.');
      faixa.forEach(op => ocupadas.add(op));
      const novas = [];
      let linha = '';
      for (const palavra of c.texto.normalize('NFC').trim().split(/\s+/u)) {
        const prox = linha ? linha + ' ' + palavra : palavra;
        if (tipo.medir(prox, inicial.tamanho) > largura) {
          exigir(linha && tipo.medir(palavra, inicial.tamanho) <= largura, 'Palavra longa demais para a coluna.');
          novas.push(linha);
          linha = palavra;
        } else linha = prox;
      }
      novas.push(linha);
      const entre = faixa.length > 1 ? (ultima.y - inicial.y) / (faixa.length - 1) : Math.round(inicial.tamanho * 1.33);
      exigir(entre >= inicial.tamanho && entre <= inicial.tamanho * 2 && faixa.every((op, i) => Math.abs(op.y - (inicial.y + i * entre)) < 2));
      edicoes.push({faixa, inicial, ultima, tipo, novas, entre, delta: (novas.length - 1) * entre - (ultima.y - inicial.y)});
    }
    edicoes.sort((a, b) => a.inicial.y - b.inicial.y);
    const limite = edicoes[0].inicial.a;
    const fixos = edicoes.every(c => c.novas.length <= c.faixa.length);
    const porOp = new Map(edicoes.map(c => [c.inicial, c]));
    const pinturas = [], anotacoes = doc.resolver(folha.pg.get('/Annots') ?? []);
    const primeiro = ops.indexOf(edicoes[0].inicial);
    function virtual(y) {
      if (fixos || y >= rodape) return y;
      let delta = 0;
      for (const c of edicoes) {
        if (y < c.inicial.a) break;
        if (y <= c.ultima.b) return c.inicial.y + delta + Math.min(y - c.inicial.y, (c.novas.length - 1) * c.entre);
        delta += c.delta;
      }
      return y + delta;
    }
    for (const [indice, op] of ops.entries()) {
      if (!op.desenho) continue;
      const mudanca = porOp.get(op);
      if (mudanca) {
        const {novas, tipo, entre} = mudanca, x = op.x;
        const yInicial = virtual(op.y);
        op.pinturas = novas.map((texto, i) => {
          const y = fixos ? mudanca.faixa[i].y : yInicial + i * entre;
          return {a: y - op.tamanho, b: y + op.tamanho * .24, texto, mudanca, tamanho: op.tamanho,
            emitir: dy => 'BT\n' + op.f + ' ' + op.tamanho + ' Tf\n1 0 0 -1 ' + x + ' ' + ponto(y + dy - op.delta) + ' Tm\n' + tipo.emitir(texto) + '\nET'};
        });
      } else if (ocupadas.has(op)) op.pinturas = [];
      else {
        if (!fixos && indice >= primeiro) exigir(op.mover, 'O capítulo tem arte ou texto com geometria incompatível depois do parágrafo.');
        const delta = op.a === undefined || op.a < limite || op.a >= rodape ? 0 : virtual(op.y ?? op.a) - (op.y ?? op.a);
        op.pinturas = [{a: op.a + delta, b: op.b + delta, fixo: op.a >= rodape, tamanho: corpo(op) ? op.tamanho : 0,
          // O Chromium pode pintar a régua de fontes antes do primeiro
          // parágrafo. A posição na folha determina se ela acompanha o texto.
          anterior: (op.mover ? op.a < limite : indice < primeiro) && !(op.a >= rodape), emitir: dy => delta || dy ? op.mover(delta + dy) : op.v}];
      }
      pinturas.push(...op.pinturas);
    }
    if (!fixos) exigir(!ops.slice(primeiro).some(op => op.clipe), 'O capítulo tem recorte incompatível depois do parágrafo.');
    const links = anotacoes.map((link, indice) => {
      const rect = doc.resolver(doc.resolver(link).get('/Rect')).map(Number);
      exigir(rect.length === 4 && rect.every(Number.isFinite));
      const [a, b] = [yBruto(rect[3]), yBruto(rect[1])];
      exigir(!edicoes.some(c => a < c.ultima.b && b > c.inicial.a), 'Há links dentro do parágrafo a repaginar.');
      const delta = virtual(a) - a;
      return {indice, a: a + delta, b: b + delta, delta, fixo: a >= rodape, anterior: b < limite};
    });
    const faixas = fixos ? [{desde: -Infinity, dy: 0}] : comporFaixas(pinturas, links, topo, fim, limite);
    const faixa = ops.find(op => {
      if (!op.corFaixa || op.a < topo - 1 || op.b > limite) return false;
      const canais = op.corFaixa.split(' ').map(Number);
      return canais.every(v => v >= 0 && v <= 1) && Math.max(...canais) - Math.min(...canais) >= .04;
    });
    function localizar(y) {
      let folha = faixas.length - 1;
      while (faixas[folha].desde > y) folha--;
      return {folha, dy: faixas[folha].dy};
    }
    const emFolha = (p, i) => p.fixo || (p.anterior ? i === 0 : localizar(p.a).folha === i);
    const partes = faixas.map(({dy}, i) => {
      const resultado = [];
      for (const op of ops) {
        if (!op.desenho) { resultado.push(op.v); continue; }
        for (const p of op.pinturas) if (emFolha(p, i)) resultado.push(p.emitir(p.fixo || p.anterior ? 0 : dy));
      }
      if (i && faixa) {
        // A faixa e os traços ficam na margem de continuação, acima do corpo.
        const unidade = Number(miolo[1]), traços = Math.min(i, 8);
        resultado.push('q', faixa.corFaixa + ' rg', [26, 12, 407, 1].map(v => ponto(v * unidade)).join(' ') + ' re f');
        for (let j = 0; j < traços; j++) resultado.push([429 - j * 6, 17, 4, 1.5].map(v => ponto(v * unidade)).join(' ') + ' re f');
        resultado.push('Q');
      }
      const trecho = new Map();
      for (const p of pinturas) if (p.mudanca && emFolha(p, i)) {
        if (!trecho.has(p.mudanca)) trecho.set(p.mudanca, []);
        trecho.get(p.mudanca).push(p.texto);
      }
      return {dados: fflate.zlibSync(enc.encode(resultado.join('\n') + '\n')),
        trechos: [...trecho.values()].map(v => v.join(' ')),
        links: links.filter(p => emFolha(p, i)).map(p => ({
          indice: p.indice, dy: -(p.delta + (p.fixo || p.anterior ? 0 : dy)) * escalaPts
        }))};
    });
    return {partes, destino(y) {
      const original = yBruto(y), novo = virtual(original);
      if (original < limite || original >= rodape) return {folha: 0, dy: 0};
      const local = localizar(novo);
      return {folha: local.folha, dy: -(novo - original + local.dy) * escalaPts};
    }};
  }
  return Object.freeze({folhas});
})();
