// Índice privado da edição 3, transcrições e busca isolada por expressão regular.
(function () {
  'use strict';
  const texto = v => typeof v === 'string' && v.trim() !== '';
  const exigir = (ok, erro) => { if (!ok) throw Error(erro) };
  const valido = v => v == null || Number.isSafeInteger(v);

  function validar(lista) {
    exigir(Array.isArray(lista), 'Selecione um índice de nomes da edição 3.');
    const ids = new Set();
    for (const p of lista) {
      exigir(texto(p?.id) && texto(p.nome) && !ids.has(p.id), 'Confira nomes e IDs únicos no índice.');
      ids.add(p.id);
      for (const k of ['formas', 'outros_nomes']) {
        exigir(!Object.hasOwn(p, k) || Array.isArray(p[k]) && p[k].every(texto), 'Confira a lista de grafias do índice.');
      }
      exigir(valido(p.nasceu) && valido(p.morreu), 'Use anos inteiros no índice.');
    }
    return lista;
  }

  // Somente o bloco de dados do leitor é interpretado. Nenhuma criação de DOM ou navegação.
  function ler(conteudo) {
    if (conteudo.trimStart().startsWith('<')) {
      const blocos = [...conteudo.matchAll(/<script\b[^>]*>/gi)].filter(([tag]) =>
        /\sid\s*=\s*(?:"dados"|'dados'|dados(?=[\s>]))/i.test(tag));
      exigir(blocos.length === 1, 'O HTML precisa de um único bloco de dados.');
      const [bloco] = blocos;
      const inicio = bloco.index + bloco[0].length;
      const fim = conteudo.indexOf('<', inicio);
      exigir(fim >= inicio && /^<\/script\s*>/i.test(conteudo.slice(fim, fim + 64)), 'Bloco de dados inválido no leitor.');
      conteudo = conteudo.slice(inicio, fim);
    }
    try { return Verificar.lerDados(conteudo) }
    catch { throw Error('JSON inválido ou com campos repetidos.') }
  }

  function montar(base, anteriores = []) {
    const dados = typeof base === 'string' ? ler(base) : base;
    const lista = structuredClone(validar(anteriores));
    const porId = new Map(lista.map(p => [p.id, p]));
    for (const p of validar(dados?.pessoas)) {
      let alvo = porId.get(p.id);
      if (!alvo) {
        alvo = { id: p.id };
        lista.push(alvo);
      }
      alvo.nome = p.nome;
      alvo.outros_nomes = [...(p.outros_nomes || []), ...(p.formas || []),
        p.nome_paralelo?.nome, ...(p.grafias || []).map(g => g.nome)].filter(Boolean);
      alvo.nasceu = p.nasc?.ano ?? null;
      alvo.morreu = p.morte?.ano ?? null;
    }
    return validar(lista);
  }

  function anotar(anteriores, { nome, quem = '', formas = [], ...detalhes }) {
    const lista = structuredClone(validar(anteriores));
    const candidatos = lista.filter(p => quem ? p.id === quem : p.nome === nome);
    exigir(candidatos.length <= 1, 'Há homônimos. Escolha pelo ID.');
    let alvo = candidatos[0];
    if (!alvo) {
      exigir(texto(nome), 'Informe o nome da pessoa.');
      alvo = { nome, id: quem || 'nota-' + (lista.length + 1) };
      lista.push(alvo);
    }
    exigir(Array.isArray(formas) && formas.every(texto), 'Confira as grafias informadas.');
    alvo.formas = [...(alvo.formas || []), ...formas];
    for (const k of ['sexo', 'nasceu', 'morreu', 'lugar', 'pai_ou_mae', 'conjuge', 'ramo']) {
      const v = detalhes[k];
      if (v == null || v === '') continue;
      exigir(['nasceu', 'morreu'].includes(k) ? valido(v) : texto(v), 'Confira o campo ' + k + '.');
      alvo[k] = v;
    }
    return validar(lista);
  }

  function formas(nome) {
    const termos = nome.split(/[\p{White_Space}\u001c-\u001f]+/u).filter(Boolean);
    if (termos.length < 2) return [nome];
    const ultimo = termos.pop();
    return [...new Set([nome, termos[0] + ' ' + ultimo, Array.from(termos[0])[0] + '. ' + ultimo,
      ...Busca.grafias(ultimo, false, 14).map(s => [...termos, s].join(' '))])];
  }

  // Unicode 16.0 do CPython 3.14. As tabelas evitam depender da versão Unicode do navegador.
  // Classes de str.isalnum (+ "_"), str.isdecimal e str.isspace.
  // Caixa de _sre.unicode_tolower e re._casefix, em pares compactados e grupos de 3 ou 4.
  // Em base 36, faixas guardam salto e extensão. Pares guardam início, quantidade, passo e distância.
  function dadosPython() {
    const palavra = `
      1c.9 7.p 4.0 1.p 1b.0 7.1 1.0 3.1 1.2 1.m 1.u 1.cp 4.b e.4 7.0 1.0 3l.4 1.1 2.3 1.0 6.0 1.2 1.0 1.j
      1.2a 1.3u 8.4l 1.11 2.0 6.14 1z.q 4.3 19.16 l.9 4.1 1.2q 1.0 f.1 7.e 2.0 g.0 1.t t.2g b.0 e.16 9.1 4.0
      5.l 4.0 9.0 3.0 n.o 7.a 5.n 1.5 h.15 1m.1h 3.0 i.0 7.9 4.9 1.f 4.7 2.1 2.l 1.6 1.0 3.3 3.0 g.0 d.1 1.2
      4.b 2.5 2.0 8.5 4.1 2.l 1.6 1.1 1.1 1.1 v.3 1.0 7.9 2.2 g.8 1.2 1.l 1.6 1.1 1.4 3.0 i.0 f.1 4.9 9.0
      b.7 2.1 2.l 1.6 1.1 1.4 3.0 u.1 1.2 4.9 1.6 b.0 1.5 3.2 1.3 3.1 1.0 1.1 3.1 3.2 3.b m.0 l.c i.7 1.2
      1.m 1.f 3.0 q.2 2.0 2.1 4.9 8.6 1.0 4.7 1.2 1.m 1.9 1.4 3.0 v.1 1.1 4.9 1.1 h.8 1.2 1.14 2.0 g.0 5.2
      1.9 4.i 1.5 5.h 3.n 1.8 1.0 2.6 v.9 h.1b 1.1 c.6 9.9 13.1 1.0 1.4 1.n 1.0 1.9 1.1 9.0 2.4 1.0 9.9 2.3
      w.0 v.j c.7 1.z r.4 37.16 k.a 6.5 4.3 3.0 3.1 7.2 4.c c.0 1.9 6.11 1.0 5.0 2.16 1.98 1.3 2.6 1.0 1.3
      2.14 1.3 2.w 1.3 2.6 1.0 1.3 2.e 1.1k 1.3 2.1u e.j 3.f g.2d 2.5 3.h7 2.g 1.p 5.22 3.a 7.h d.i e.h e.c
      1.2 f.1f z.0 4.0 3.9 6.9 m.9 6.2g 7.4 2.x 1.0 5.1x a.u 13.13 2.4 b.17 4.p 6.a 11.m 9.1g 17.9 6.9 d.0
      2l.1a h.7 3.9 15.t d.1j q.z s.9 3.1c 2.a 5.16 2.2 15.3 1.5 1.1 3.0 5.5b 1s.7p 2.5 2.11 2.5 2.7 1.0 1.0
      1.0 1.u 2.1g 1.6 1.0 3.2 1.6 3.3 2.5 4.c 5.2 1.6 37.1 2.5 5.a 6.c 2t.0 4.0 2.9 1.0 3.4 6.0 1.0 1.0 1.3
      1.a 2.3 5.4 4.0 1.1l k6.1n 26.l hi.t vg.6c 6.3 3.1 9.0 2.11 1.0 5.0 2.1j 7.0 g.m 9.6 1.6 1.6 1.6 1.6
      1.6 1.6 1.6 28.0 d1.2 p.8 7.4 2.4 4.2d 6.2 1.2h 1.3 5.16 1.2l 3.3 a.v 1c.f w.9 u.7 1.e w.9 13.e 8w.533
      1s.h3g 1v.19 2.7g 3.r k.1a g.u 2.27 13.8 2.2u 2.1u 2.1 1.0 1.7 l.f 1.2 1.3 1.m d.5 a.1f e.1d s.9 o.5
      3.0 1.1 1.11 a.m p.s 7.1a s.a 6.4 1.o 1.14 n.2 1.7 4.9 6.m 3.0 3.1d 1.0 3.1 2.4 2.0 1.0 o.2 2.a 7.2
      c.5 2.5 2.5 9.6 1.6 1.16 1.d 6.36 d.9 6.8mb c.m 4.1c 6is.a5 2.2x 12.6 c.4 5.0 1.9 1.c 1.4 1.0 1.1 1.1
      1.2z x.a2 i.1r 2.1h 14.b 38.4 1.3q j.9 7.p 6.p b.2g 3.5 2.5 2.5 2.2 z.b 1.p 1.i 1.1 1.e 2.d y.3e c.18
      c.1k h.1 6s.s 3.1c g.q 4.z 9.t 5.11 a.t 2.z 4.7 1.4 16.4d 2.9 6.z 4.z 4.13 8.1f c.a 1.e 1.6 1.1 1.a
      1.e 1.6 1.1 3.1f c.8m 9.l a.7 o.5 1.15 1.8 1x.5 2.0 1.17 1.1 3.0 2.m 2.u 2.11 8.8 1c.i 1.1 5.w 4.p
      1y.1j 4.j 2.1a f.3 1.2 1.s a.8 n.u 1.v w.7 1.r 6.4 g.1h a.l 2.q 5.p n.6 28.20 1j.1e d.1e 7.15 c.9 6.11
      9.m 62.u 1.15 6.1 g.2 1n.13 8.l b.3 r.h 1a.r k.m c.1g q.t 1.1 2.0 d.18 w.o 7.9 9.z f.9 4.0 2.0 8.y 3.0
      c.1b e.3 b.a 1.0 4.j b.h 1.o j.1 1r.6 1.0 1.3 1.e 1.9 7.1a h.9 b.7 2.1 2.l 1.6 1.1 1.4 3.0 i.0 c.4 u.9
      1.0 2.0 1.11 1.0 p.0 1.0 18.1g i.3 5.9 5.2 u.1b k.1 1.0 8.9 4m.1a 15.3 10.1b k.0 b.9 12.16 d.0 7.9 6.j
      s.q l.b 4.6 55.17 38.2a c.7 2.0 2.7 1.1 1.n f.0 1.0 e.9 1y.7 2.12 g.0 1.0 s.0 a.13 7.0 l.0 b.19 j.0
      i.20 5j.w f.9 6.8 1.10 h.0 f.s 5.t 34.6 1.1 1.11 l.0 9.9 6.5 1.1 1.v e.0 7.9 8m.i f.0 1.c 1.x s.9 2e.0
      f.k 17.pl 2u.32 h.5f 218.2o f.tr h.5 p.32y 5.g6 5a1.t i.9 1c6.fs 7.u 1.9 6.26 1.9 6.t i.1b g.3 c.9 1.6
      1.k 5.i c0.18 3.9 5i.2e 2x.22 5.0 1u.c 1s.1 1.0 s.4qf 8.yd 15.9 6w7.3 1.6 1.1 1.82 f.0 t.2 2.0 e.3
      8.az 1s4.2y 5.c 3.8 7.9 386.9 152.j c.j 30.o 3r.2c 1.1y 1.1 2.0 2.1 2.3 1.b 1.0 1.6 1.1s 1.3 2.7 1.6
      1.r 1.3 1.4 1.0 3.6 1.9f 2.o 1.o 1.u 1.o 1.u 1.o 1.u 1.o 1.u 1.o 1.7 2.1d 1ds.u 6.5 79.1p 42.18 a.6
      2.9 4.0 8x.t i.17 4.9 d2.r 4.9 5y.t 2.a dh.6 1.3 1.1 1.e 1.5g 2.8 1c.1v 7.0 4.9 lz.1m 1.2 1.3 24.18
      1.e 5e.3 1.q 1.1 1.0 2.0 1.9 1.3 1.0 1.0 6.0 4.0 1.0 1.0 1.2 1.1 1.0 2.0 1.0 1.0 1.0 1.0 1.1 1.0 2.3
      1.6 1.3 1.3 1.0 1.9 1.g 5.2 1.4 1.g g4.c 25f.9 sm.wyn w.37d 6.65 2.4g1 e.5rk f.h9 1wi.f1 15u.3t6 5.38f
    `;
    const digito = `
      1c.9 17q.9 3q.9 5i.9 bg.9 3a.9 3a.9 3a.9 3a.9 3a.9 3a.9 3a.9 3a.9 3a.9 2o.9 3a.9 1y.9 7q.9 1y.9 1fq.9
      12.9 8c.9 3k.9 4m.9 6.9 52.9 2e.9 3q.9 6.9 r7q.9 iu.9 12.9 5i.9 m.9 2e.9 ba.9 geu.9 13a.9 1om.9 6.9
      m4.9 3k.9 1o.9 40.9 7q.9 9i.9 3a.9 ae.9 2u.9 6.j 24.9 bq.9 2u.9 ie.9 2e.9 6u.9 1y.9 bq.9 d06.9 1t2.9
      2e.9 3q.9 eu.9 iuu.9 250.1d 1ts.9 bq.9 dy.9 6v.9 np.9 3o6.9
    `;
    const espaco = `
      9.4 e.4 2s.0 q.0 4bj.0 1vj.a t.1 5.0 1b.0 334.0
    `;
    const pares = `
      1t.8.1.w 22.2.2.w 25.6.1.w 2c.7.1.w 5c.5.1.w 5i.h.1.w 60.7.1.w 67.1.1.5vj 73.1.1.3d 74.o.2.1 8i.3.2.1
      8p.8.2.1 96.n.2.1 ah.3.2.1 ao.1.1.5f ap.1.1.5u aq.2.2.1 au.1.1.5q av.1.1.1 ax.2.1.5p az.1.1.1
      b2.1.1.27 b3.1.1.5m b4.1.1.5n b5.1.1.1 b7.1.1.5p b8.1.1.5r b9.1.1.2p ba.1.1.5v bb.1.1.5t bc.1.1.1
      be.1.1.4j bf.1.1.wu9 bg.1.1.5v bh.1.1.5x bi.1.1.3m bj.1.1.5y bk.3.2.1 bq.1.1.62 br.1.1.1 bt.1.1.62
      bw.1.1.1 by.1.1.62 bz.1.1.1 c1.2.1.61 c3.2.2.1 c7.1.1.63 c8.2.4.1 cf.1.1.1k ct.8.2.1 da.9.2.1 dw.2.4.1
      e2.j.2.1 f6.9.2.1 fu.1.1.8bv fv.1.1.1 fy.1.1.8bs fz.2.1.8cf g1.1.1.1 g4.1.1.1x g5.1.1.1z g6.5.2.1
      gg.1.1.8bj gh.1.1.8bg gi.1.1.8bi gs.1.1.wnj gx.1.1.wnf h0.1.1.wo7 h1.1.1.wmg h2.2.4.wn8 h7.1.1.8af
      h8.1.1.wn5 hd.1.1.8al hp.1.1.89z hu.1.1.wn7 hz.1.1.wmi il.1.1.wlx im.1.1.wlu og.2.2.1 om.1.1.1
      or.3.1.3m ov.1.1.38 p2.1.1.12 p4.3.1.11 p8.1.1.1s pa.2.1.1r pc.1.1.5kz pd.2.2.w pg.2.2.w pj.2.4.w
      pp.3.1.w pw.2.1.w pz.2.1.w q2.2.1.w q8.1.1.5kj r3.1.1.8 rc.c.2.1 s2.1.1.7 s7.2.3.1 sg.g.1.28 sw.2.1.w
      sz.2.2.w t2.8.1.w tb.2.1.w tf.7.1.w tn.5.1.w v4.2.4.1 va.e.2.1 wa.r.2.1 xs.1.1.f xt.7.2.1 y8.1c.2.1
      10x.12.1.1c 3a8.12.1.5ls 3bb.2.6.5ls 3bk.17.1.2bk 3ct.3.1.2bk 3vk.28.1.tzk 3xs.6.1.8 5mx.1.1.1
      5tl.1.1.r9g 5tp.1.1.2xy 5u6.1.1.raw 5xc.1c.2.1 602.q.2.1 61s.1c.2.1 64g.8.1.8 64w.6.1.8 65c.8.1.8
      65s.8.1.8 668.6.1.8 66p.4.2.8 674.8.1.8 67k.2.1.22 67m.4.1.2e 67q.2.1.2s 67s.2.1.3k 67u.2.1.34
      67w.2.1.3i 680.8.1.8 68g.8.1.8 68w.8.1.8 69c.2.1.8 69f.2.g.9 6a8.2.1.8 6ao.2.1.8 6at.1.1.7 6b7.1.1.9
      6k2.1.1.s 6lc.g.1.g 6mb.1.1.1 792.q.1.q 8ow.1c.1.1c 8rk.2.7.1 8rt.2.2.1 8s2.2.3.1 8sg.1e.2.1 8vf.2.2.1
      8vm.2.nym.1 wua.4.2.1 wuk.h.2.1 ww0.e.2.1 x0i.7.2.1 x0y.v.2.1 x2x.2.2.1 x32.5.2.1 x3f.2.5.1 x3m.1.1.1
      x3o.1.1.1c x3q.a.2.1 x4j.1.1.ps x4k.8.2.1 x53.2.2.1 x58.2.4.1 x5i.3.2.1 x6d.2.geo.1 1ee9.q.1.w
      1fcw.14.1.14 1fhs.10.1.14 1fn4.b.1.13 1fng.f.1.13 1fnw.7.1.13 1fo4.2.1.13 1h1c.1f.1.1s 1h74.m.1.w
      1jfk.w.1.w 20cg.w.1.w 2olc.y.1.y
    `;
    const extras = `
      21.2x.8g.8h 23.2z.6ju 2b.37.an 51.po.qk 5h.6d.6jv ck.cl.cm cn.co.cp cq.cr.cs dt.du.dv n9.pl.qh.69q
      pe.qa.r4 ph.qd.s5 pk.qg.r5.s4 pm.qi.s0 ps.qo.ra pt.qp.s1 pv.qq.qr py.qu.r9 q1.qx.6jq sy.tu.5mo
      t0.tw.5mp ta.u6.5mq td.u9.5mr te.ua.5ms.5mt tm.ui.5mu v6.v7.5mv 5mw.wui.wuj 600.601.61n
    `;
    const numeros = s => s.trim().split(/\s+/).map(parte => parte.split('.').map(n => parseInt(n, 36)));
    function faixas(s) {
      let anterior = -1;
      return numeros(s).map(([salto, tamanho]) => {
        const inicio = anterior + 1 + salto;
        anterior = inicio + tamanho;
        return [inicio, anterior];
      });
    }
    const classes = { w: faixas(palavra), d: faixas(digito), s: faixas(espaco) };
    function caixas() {
      const grupos = numeros(extras);
      for (const [inicio, quantidade, passo, distancia] of numeros(pares)) {
        for (let i = 0; i < quantidade; i++) {
          const ponto = inicio + i * passo;
          grupos.push([ponto, ponto + distancia]);
        }
      }
      return grupos;
    }
    return { classes, caixas };
  }

  function pontoRegex(ponto) {
    return '\\u{' + ponto.toString(16) + '}';
  }

  function classeRegex(faixas, negar = false) {
    return (negar ? '[^' : '[') + faixas.map(([a, b]) =>
      a === b ? pontoRegex(a) : pontoRegex(a) + '-' + pontoRegex(b)).join('') + ']';
  }

  function hifenPython() {
    const { classes } = dadosPython();
    const palavra = classeRegex(classes.w);
    return new RegExp('(' + palavra + ')-' + classeRegex(classes.s) + '*\\n(?=' + palavra + ')', 'gu');
  }

  function* paginas(arquivos) {
    const hifen = hifenPython();
    for (const { arquivo, texto } of arquivos) {
      const partes = texto.replace(/\r\n?/g, '\n').split('\f');
      for (const [i, original] of partes.entries()) {
        const pagina = original.replace(hifen, '$1');
        yield { arquivo, pagina: i + 1, texto: pagina };
      }
    }
  }

  function* linhas(arquivos) {
    for (const { arquivo, pagina, texto } of paginas(arquivos)) {
      const partes = texto.split(/[\n\v\u001c-\u001e\u0085\u2028\u2029]/u);
      // splitlines() não cria uma linha a mais no fim da página.
      if (partes.at(-1) === '') partes.pop();
      for (const [i, trecho] of partes.entries()) yield { arquivo, pagina, linha: i + 1, trecho };
    }
  }

  function mencoes(lista, arquivos, { ano = null, so = '', procurava = '', limite = 100 } = {}) {
    exigir(Number.isSafeInteger(limite) && limite >= 0 && valido(ano), 'Confira o ano e o limite.');
    const candidatos = validar(lista).filter(p => !so || [p.id, p.nome, p.ramo].includes(so));
    const encontrados = [];
    if (!limite || !candidatos.length) return encontrados;
    for (const { arquivo, pagina, texto } of paginas(arquivos)) {
      for (const x of Busca.quem(candidatos, texto, ano, true)) {
        const tipo = [x.id, x.nome].includes(procurava) ? 'alvo' : 'menção';
        encontrados.push({ arquivo, pagina, ...x, tipo });
        if (encontrados.length === limite) return encontrados;
      }
    }
    return encontrados;
  }

  function compilarPython(regex) {
    const caracteres = Array.from(regex);
    const { classes, caixas } = dadosPython();
    const gruposCaixa = caixas();
    const porPonto = new Map(gruposCaixa.flatMap(grupo => grupo.map(ponto => [ponto, grupo])));
    const grupos = [], nomes = new Set(), saida = [];
    const classeUnicode = new Map();
    const ancorasLinha = { A: '^', Z: '$', z: '$' };
    let i = 0, quantificavel = false, tamanho = 0;

    function falhar(motivo, inicio = i) {
      throw Error('Expressão incompatível com o modo Python na posição ' + (inicio + 1) + '. ' + motivo + ' Busca pendente.');
    }

    function emitir(fonte, podeRepetir) {
      tamanho += fonte.length;
      if (tamanho > 512 * 1024) falhar('A expressão expandida excede o limite.');
      saida.push(fonte);
      quantificavel = podeRepetir;
    }

    function categoria(tipo) {
      if (!classeUnicode.has(tipo)) {
        const minuscula = tipo.toLowerCase();
        classeUnicode.set(tipo, classeRegex(classes[minuscula], tipo !== minuscula));
      }
      return classeUnicode.get(tipo);
    }

    function fronteira(negar) {
      const w = categoria('w');
      return negar
        ? '(?:(?<=' + w + ')(?=' + w + ')|(?<!' + w + ')(?!' + w + '))'
        : '(?:(?<=' + w + ')(?!' + w + ')|(?<!' + w + ')(?=' + w + '))';
    }

    function literal(ponto) {
      const grupo = porPonto.get(ponto);
      return grupo ? classeRegex(grupo.map(x => [x, x])) : pontoRegex(ponto);
    }

    function escape(emClasse) {
      const inicio = i++;
      const tipo = caracteres[i++];
      if (tipo === undefined) falhar('Faltou o caractere depois da barra invertida.', inicio);
      if ('wWdDsS'.includes(tipo)) return { categoria: tipo };
      if (!emClasse && 'AbBZz'.includes(tipo)) return { ancora: tipo };
      const controles = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13 };
      if (Object.hasOwn(controles, tipo)) return { ponto: controles[tipo] };
      if ('xuU'.includes(tipo)) {
        const largura = { x: 2, u: 4, U: 8 }[tipo];
        const hex = caracteres.slice(i, i + largura).join('');
        const ponto = parseInt(hex, 16);
        if (hex.length !== largura || !/^[0-9a-fA-F]+$/.test(hex) || ponto > 0x10ffff) {
          falhar('Use um escape hexadecimal Unicode completo.', inicio);
        }
        if (ponto >= 0xd800 && ponto <= 0xdfff) falhar('Use o ponto de código Unicode completo.', inicio);
        i += largura;
        return { ponto };
      }
      if (/^[0-9]$/.test(tipo)) falhar('Referências a grupos e escapes octais estão fora do subconjunto.', inicio);
      if (/^[a-zA-Z]$/.test(tipo)) falhar('Esse escape está fora do subconjunto Python.', inicio);
      return { ponto: tipo.codePointAt(0) };
    }

    function itemClasse() {
      if (caracteres[i] === '\\') return escape(true);
      return { ponto: caracteres[i++].codePointAt(0) };
    }

    function classe() {
      const inicio = i++;
      const negar = caracteres[i] === '^';
      if (negar) i++;
      const intervalos = [], categorias = new Set();
      let primeiro = true;
      while (i < caracteres.length) {
        if (!primeiro && caracteres[i] === ']') break;
        primeiro = false;
        const a = itemClasse();
        if (caracteres[i] === '-' && caracteres[i + 1] !== ']' && i + 1 < caracteres.length) {
          i++;
          const b = itemClasse();
          if (a.ponto === undefined || b.ponto === undefined || a.ponto > b.ponto) {
            falhar('Intervalo inválido na classe de caracteres.', inicio);
          }
          intervalos.push([a.ponto, b.ponto]);
        } else if (a.categoria) categorias.add(a.categoria);
        else intervalos.push([a.ponto, a.ponto]);
      }
      if (caracteres[i++] !== ']') falhar('Faltou fechar a classe de caracteres.', inicio);
      const incluido = ponto => intervalos.some(([a, b]) => a <= ponto && ponto <= b);
      const caixa = gruposCaixa.filter(grupo => grupo.some(incluido));
      const equivalentes = caixa.flatMap(grupo => grupo.filter(ponto => !incluido(ponto)).map(ponto => [ponto, ponto]));
      const faixas = intervalos.concat(equivalentes);
      if (!categorias.size) return classeRegex(faixas, negar);
      const partes = [...categorias].map(categoria);
      if (faixas.length) partes.push(classeRegex(faixas));
      const uniao = partes.join('|');
      return negar ? '(?:(?!' + uniao + ')[\\s\\S])' : '(?:' + uniao + ')';
    }

    function abrirGrupo() {
      const inicio = i++;
      // A pesquisa só usa a existência da ocorrência, então os grupos dispensam captura.
      let prefixo = '(?:', sufixo = ')';
      if (caracteres[i] === '?') {
        const tipo = caracteres[++i];
        if (tipo === ':') i++;
        else if (tipo === '=' || tipo === '!') {
          i++;
          prefixo = '(?:(?' + tipo;
          sufixo = '))';
        } else if (tipo === 'P' && caracteres[i + 1] === '<') {
          const inicioNome = i + 2;
          const fim = caracteres.indexOf('>', inicioNome);
          const nome = caracteres.slice(inicioNome, fim).join('');
          if (fim < 0 || !/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(nome) || nomes.has(nome)) {
            falhar('Use um nome ASCII válido e único no grupo.', inicio);
          }
          nomes.add(nome);
          i = fim + 1;
        } else {
          falhar('Use um grupo comum, não capturante, nomeado (?P<nome>...) ou uma antecipação (?=...) ou (?!...).', inicio);
        }
      }
      grupos.push({ inicio, sufixo });
      emitir(prefixo, false);
    }

    function repetir(repeticao, largura) {
      if (!quantificavel) falhar('O quantificador precisa de um item anterior.');
      i += largura;
      const preguicoso = caracteres[i] === '?';
      if (preguicoso) i++;
      if (caracteres[i] === '+') falhar('Quantificadores possessivos estão fora do subconjunto.');
      emitir(repeticao + (preguicoso ? '?' : ''), false);
    }

    function intervaloRepeticao() {
      const trecho = caracteres.slice(i).join('');
      const exata = /^\{([0-9]+)\}/.exec(trecho);
      const intervalo = /^\{([0-9]*),([0-9]*)\}/.exec(trecho);
      if (!exata && !intervalo) {
        emitir(literal(caracteres[i++].codePointAt(0)), true);
        return;
      }
      const [, a, b] = exata || intervalo;
      const minimo = Number(a), maximo = b ? Number(b) : null;
      if (minimo >= 0xffffffff || maximo >= 0xffffffff || (maximo !== null && maximo < minimo)) {
        falhar('Confira os limites da repetição.');
      }
      repetir('{' + minimo + (intervalo ? ',' + (maximo ?? '') : '') + '}', (exata || intervalo)[0].length);
    }

    while (caracteres.slice(i, i + 4).join('') === '(?i)') i += 4;
    while (i < caracteres.length) {
      const c = caracteres[i];
      if (c === '(') abrirGrupo();
      else if (c === ')') {
        if (!grupos.length) falhar('Faltou abrir o grupo.');
        i++;
        emitir(grupos.pop().sufixo, true);
      } else if (c === '[') emitir(classe(), true);
      else if (c === '\\') {
        const item = escape(false);
        if (item.categoria) emitir(categoria(item.categoria), true);
        else if (item.ancora) {
          emitir(ancorasLinha[item.ancora] || fronteira(item.ancora === 'B'), false);
        } else emitir(literal(item.ponto), true);
      } else if ('*+?'.includes(c)) repetir(c, 1);
      else if (c === '{') intervaloRepeticao();
      else {
        i++;
        if ('^$|'.includes(c)) emitir(c, false);
        else emitir(c === '.' ? '[^\\n]' : literal(c.codePointAt(0)), true);
      }
    }
    if (grupos.length) falhar('Faltou fechar o grupo.', grupos.at(-1).inicio);
    try { return new RegExp(saida.join(''), 'gu') }
    catch { return falhar('O navegador não pôde compilar o padrão.') }
  }

  function testarPython(padrao, trecho) {
    // Alguns motores tentam posições internas de pares UTF-16 em buscas sem consumo.
    padrao.lastIndex = 0;
    for (let achado; (achado = padrao.exec(trecho));) {
      const posicao = achado.index;
      const atual = trecho.charCodeAt(posicao), anterior = trecho.charCodeAt(posicao - 1);
      if (!(atual >= 0xdc00 && atual <= 0xdfff && anterior >= 0xd800 && anterior <= 0xdbff)) return true;
      padrao.lastIndex = posicao + 1;
    }
    return false;
  }

  // O padrão e os arquivos entram por mensagem, nunca como código no Blob.
  function motor() {
    self.onmessage = ({ data: { arquivos, regex, motorRegex, limite } }) => {
      let padrao;
      try {
        padrao = motorRegex === 'python' ? compilarPython(regex) : new RegExp(regex, 'iu');
      } catch (erro) {
        self.postMessage({ erro: motorRegex === 'python' ? erro.message :
          'Expressão incompatível com JavaScript. A busca ficou pendente.' });
        return;
      }
      try {
        const testar = motorRegex === 'python' ? trecho => testarPython(padrao, trecho) : trecho => padrao.test(trecho);
        const acertos = [];
        let n = 0;
        for (const { trecho } of linhas(arquivos)) {
          if (testar(trecho)) acertos.push(n);
          if (acertos.length === limite) break;
          n++;
        }
        self.postMessage({ acertos });
      } catch {
        self.postMessage({ erro: 'Falhou a execução da expressão. Busca pendente.' });
      }
    };
  }

  function regular(arquivos, regex, motorRegex, limite, prazo, sinal) {
    exigir(typeof Worker === 'function', 'Este navegador não permite isolar expressões regulares. Busca pendente.');
    exigir(typeof regex === 'string' && regex.length <= 2048 && (motorRegex === 'python' || texto(regex)),
      'Use uma expressão de até 2048 caracteres.');
    const fonte = [dadosPython, pontoRegex, classeRegex, hifenPython, paginas, linhas, compilarPython, testarPython]
      .map(fn => fn.toString()).concat('(' + motor.toString() + ')();');
    const url = URL.createObjectURL(new Blob([fonte.join('\n')], { type: 'text/javascript' }));
    let worker, relogio, cancelar;
    return new Promise((resolve, reject) => {
      cancelar = () => reject(Error('Busca cancelada. O resultado ficou pendente.'));
      if (sinal?.aborted) return cancelar();
      sinal?.addEventListener('abort', cancelar, { once: true });
      relogio = setTimeout(() => reject(Error('Tempo da expressão esgotado. Busca pendente.')), prazo);
      worker = new Worker(url);
      worker.onerror = () => reject(Error('Falhou a busca isolada. Resultado pendente.'));
      worker.onmessage = ({ data }) => data.erro ? reject(Error(data.erro)) : resolve(new Set(data.acertos));
      worker.postMessage({ arquivos, regex, motorRegex, limite });
    }).finally(() => {
      clearTimeout(relogio);
      sinal?.removeEventListener('abort', cancelar);
      worker?.terminate();
      URL.revokeObjectURL(url);
    });
  }

  async function localizar(arquivos, { termos = [], modo = 'normal', regex = '', motorRegex = 'javascript', limite = 100, prazo = 2000, sinal } = {}) {
    exigir(['literal', 'normal', 'grafias'].includes(modo), 'Escolha o modo de pesquisa.');
    exigir(['python', 'javascript'].includes(motorRegex), 'Escolha o motor da expressão.');
    exigir(Array.isArray(termos) && termos.every(texto), 'Confira os termos da lista.');
    exigir(Number.isSafeInteger(limite) && limite >= 0, 'Use um limite inteiro não negativo.');
    exigir(Number.isSafeInteger(prazo) && prazo >= 1 && prazo <= 10000, 'Confira o tempo de busca.');
    const trechos = [], avisos = [];
    if (!limite) return { trechos, avisos };
    const opcoes = modo === 'grafias' ? termos.flatMap(t => Busca.grafias(t)) : termos;
    const literal = modo === 'literal';
    const palavras = [...new Set(literal ? opcoes : opcoes.map(Busca.limpar).filter(Boolean).map(t => ' ' + t + ' '))];
    exigir(palavras.length || regex, 'Informe um termo ou uma expressão.');
    const acertos = regex ? await regular(arquivos, regex, motorRegex, limite, prazo, sinal) : null;
    if (regex && motorRegex === 'javascript') avisos.push('Expressão JavaScript com Unicode, caixa ignorada e limites de palavra do JavaScript.');
    let n = 0;
    for (const item of linhas(arquivos)) {
      const aceitoPeloPadrao = acertos?.has(n);
      const linha = palavras.length && !aceitoPeloPadrao ?
        (literal ? item.trecho : ' ' + Busca.limpar(item.trecho) + ' ') : '';
      if (aceitoPeloPadrao || palavras.some(t => linha.includes(t))) trechos.push(item);
      if (trechos.length === limite) break;
      n++;
    }
    return { trechos, avisos };
  }

  globalThis.Nomes = Object.freeze({ validar, ler, montar, anotar, formas, paginas, mencoes, localizar });
})();
