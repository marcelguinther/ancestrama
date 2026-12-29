// Perfil editorial recebido é dado. Somente modelos internos entram no leitor.
(function () {
  'use strict';

  const utf8 = new TextDecoder('utf-8', { fatal: true });
  const digest = /^[a-f0-9]{64}$/;
  const publicos = ['familiar', 'privada'];
  const modelo = Object.freeze({
    miolo: 'atlantico', poster: 'radial', capa: 'atlantico', mapa: 'atlantico',
    estilo: 'atlantico', caderno: 'por-pais', pdf: 'download',
  });
  // Modelo exato da prova fictícia v1. Novos modelos exigem conversores revisados.
  const modeloLegado = '<html><head></head><body>@@BASE@@ @@PARES@@ @@RAMOS@@ @@FONTES@@ @@PDF@@ @@ASSINATURA@@</body></html>';
  const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const texto = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 10000 && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(x);
  const lista = (x, teste) => Array.isArray(x) && x.every(teste);
  const tabela = (x, teste) => objeto(x) && Object.entries(x).every(([k, v]) =>
    texto(k) && !['__proto__', 'constructor', 'prototype'].includes(k) && teste(v, k));

  function exigir(ok, mensagem, codigo = 'PERFIL_INVALIDO') {
    if (!ok) throw Object.assign(new Error(mensagem), { code: codigo });
  }

  function igual(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object' ||
        Array.isArray(a) !== Array.isArray(b)) return false;
    return Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(k => Object.hasOwn(b, k) && igual(a[k], b[k]));
  }

  function congelar(x) {
    if (x && typeof x === 'object' && !Object.isFrozen(x)) {
      Object.values(x).forEach(congelar);
      Object.freeze(x);
    }
    return x;
  }

  function ler(bytes) {
    try { return (globalThis.Verificar?.lerDados || JSON.parse)(utf8.decode(bytes)); }
    catch { throw Object.assign(new Error('JSON ou UTF-8 inválido no perfil editorial.'), { code: 'PERFIL_INVALIDO' }); }
  }

  function conferirHash(somas, nome, esperado) {
    exigir(typeof esperado === 'string' && digest.test(esperado) && somas.get(nome) === esperado,
      'O perfil editorial aponta para um arquivo ausente ou alterado. Confira os arquivos originais e as somas SHA-256.');
  }

  function resolver(origem, destino, legado, caminho) {
    exigir(typeof destino === 'string' && destino.endsWith('.json'), 'Caminho de edição inválido no perfil.');
    const partes = origem.split('/').slice(0, -1);
    for (const segmento of destino.split('/')) {
      if (segmento === '..' && legado && partes.length) partes.pop();
      else partes.push(caminho(segmento));
    }
    const relativo = caminho(partes.join('/'));
    const raizLegada = origem.split('/').slice(0, -2).join('/');
    exigir(!legado || !raizLegada || relativo.startsWith(raizLegada + '/'),
      'Caminho externo ao diretório do perfil legado.');
    return relativo;
  }

  function url(link) {
    if (!texto(link) || !/^https:\/\//.test(link) || /[\s\\]/.test(link)) return false;
    try {
      const u = new URL(link);
      return !!u.hostname && !u.username && !u.password;
    } catch { return false; }
  }

  function bandeira(src) {
    if (typeof src !== 'string' || src.length > 300000 ||
        !/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+={0,2}$/.test(src)) return false;
    try {
      const bytes = atob(src.slice(src.indexOf(',') + 1));
      return src.startsWith('data:image/png') ? bytes.startsWith('\x89PNG\r\n\x1a\n') : bytes.startsWith('\xff\xd8\xff');
    } catch { return false; }
  }

  function conferirMidias(edicao, somas, caminho, origem, aprovacoes) {
    const pasta = origem.slice(0, origem.lastIndexOf('/') + 1);
    exigir(tabela(aprovacoes, (v, k) => caminho(k) && typeof v === 'string' && digest.test(v)),
      'Somas de mídia incompatíveis na edição.');
    function verificar(obj) {
      if (!obj || typeof obj !== 'object') return;
      for (const [k, v] of Object.entries(obj)) {
        if (!['foto', 'imagem', 'comparar', 'src'].includes(k) || typeof v !== 'string') verificar(v);
        else if (v.startsWith('data:')) {
          exigir(/^data:image\/(png|jpeg|gif|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(v),
            'Imagem incorporada incompatível na edição.');
        } else {
          conferirHash(somas, pasta + caminho(v), aprovacoes[v]);
        }
      }
    }
    verificar(edicao);
  }

  function conferirEditorial(e, dados, nomeModelo) {
    exigir(objeto(e) && texto(e.assinatura) && typeof e.data === 'string' && /^[\p{L}0-9 .\/-]+$/u.test(e.data) &&
      e.data.length <= 100 && lista(e.ramos, texto) && e.ramos.length === dados.livro.length,
    'Revise data, assinatura, capítulos e ramos do perfil.');

    const pessoas = new Set(dados.pessoas.map(p => p.id));
    const fontes = new Set(dados.livro.flatMap(c => c.fontes));
    exigir(tabela(e.links, (v, k) => fontes.has(k) && url(v)), 'Revise as referências e links HTTPS do caderno.');
    exigir(tabela(e.pares, (v, k) => pessoas.has(k) && (texto(v) || (lista(v, texto) && v.length === 2))),
      'Nome paralelo sem pessoa ou com formato incompatível.');
    exigir(tabela(e.bandeiras, (v, k) => /^[a-z]{2}$/.test(k) && bandeira(v)),
      'Bandeira inválida no caderno. Use PNG ou JPEG incorporado.');

    const capitulos = new Map();
    for (const [i, c] of dados.livro.entries()) {
      for (const id of c.fontes) {
        if (!capitulos.has(id)) capitulos.set(id, new Set());
        capitulos.get(id).add(i + 1);
      }
    }
    const referencias = new Map();
    exigir(Array.isArray(e.grupos) && e.grupos.length > 0, 'O caderno precisa de grupos de referências.');
    for (const g of e.grupos) {
      exigir(objeto(g) && texto(g.country) && texto(g.heading) && texto(g.chap) && texto(g.desc) &&
        lista(g.countries, c => Object.hasOwn(e.bandeiras, c)) && g.countries.length >= 1 && g.countries.length <= 2 &&
        lista(g.items, i => lista(i, texto) && i.length === 3) && g.items.length > 0,
      'Grupo do caderno incompleto. Confira países, bandeiras, capítulo e referências.');
      const declarados = g.chap.split(/[ ,.·/]+/).map(Number);
      const citados = new Set(g.items.flatMap(([id]) => [...(capitulos.get(id) || [])]));
      exigir(/^\d+(?:[ ,.·/]+\d+)*$/.test(g.chap) && declarados.length === citados.size &&
        new Set(declarados).size === citados.size && declarados.every(i => citados.has(i)),
      'Grupo do caderno vinculado a capítulos incompatíveis.');
      for (const [id, titulo, nota] of g.items) {
        exigir(fontes.has(id) && !referencias.has(id), 'O caderno deve cobrir cada referência citada uma vez.');
        referencias.set(id, { id, titulo, nota, grupo: g.country + ' · ' + g.heading, link: e.links[id] });
      }
    }
    exigir(referencias.size === fontes.size, 'O caderno deve cobrir cada referência citada uma vez.');
    exigir(lista(e.quadros, q => objeto(q) && ['ramo', 'titulo', 'linha', 'fonte', 'rotulo'].every(k => texto(q[k])) &&
      /^#[a-f0-9]{6}$/i.test(q.cor) && lista(q.intro, texto) && q.intro.length <= 2 &&
      lista(q.nos, n => lista(n, texto) && n.length === 3) && q.nos.length === 4 &&
      lista(q.texto, texto) && q.texto.length <= 6 && (!Object.hasOwn(q, 'uniao') || q.uniao === '' || texto(q.uniao))),
    'Quadro incompatível. Confira os textos, a cor e os quatro nós.');

    const { assinatura, data, ramos, links, pares, bandeiras } = e;
    const grupos = e.grupos.map(({ country, heading, chap, desc, countries, items }) =>
      ({ country, heading, chap, desc, countries, items }));
    const quadros = e.quadros.map(({ ramo, titulo, linha, fonte, rotulo, cor, intro, nos, texto, uniao }) =>
      ({ ramo, titulo, linha, fonte, rotulo, cor, intro, nos, texto, uniao }));
    return { assinatura, data, ramos, links, pares, bandeiras, grupos, quadros, modelo: nomeModelo,
      referencias: [...referencias.values()] };
  }

  function conferirEdicao(dados, matriz, publico) {
    const privado = publico === 'privada';
    exigir(objeto(dados) && dados.capa?.privada === privado, 'Público incompatível no perfil editorial.');
    exigir(lista(dados.pessoas, p => objeto(p) && texto(p.id)) &&
      lista(dados.documentos, d => objeto(d) && texto(d.id)) &&
      lista(dados.livro, c => objeto(c) && texto(c.titulo) && lista(c.fontes, texto)) &&
      Array.isArray(matriz.livro) && matriz.livro.length === dados.livro.length,
    'Confira os capítulos, pessoas e fontes do perfil.');
    exigir(!privado || igual(dados.livro, matriz.livro), 'Capítulos privados da matriz alterados.');
    const fontes = new Set(dados.documentos.map(d => d.id));
    exigir(dados.livro.every(c => c.fontes.every(f => fontes.has(f))), 'Capítulo cita referência ausente na edição.');
    if (privado) {
      exigir(['raiz', 'pessoas', 'documentos', 'lugares'].every(k => igual(dados[k] ?? [], matriz[k] ?? [])),
        'O recorte privado diverge das fichas, documentos ou lugares da matriz.');
    } else {
      const esperado = Nucleo.preparar(matriz, false).dados;
      esperado.capa = { ...esperado.capa, privada: false };
      exigir(igual(dados, esperado), 'O recorte familiar diverge dos dados que a matriz libera para circulação.');
    }
  }

  function abrir({ arquivos, base, manifesto, itens, dados: matriz, chave, caminho }) {
    const perfis = [...arquivos.keys()].filter(n => !n.startsWith('historico/') && /(?:\.atlantico|(?:^|\/)edicao)\.json$/i.test(n));
    const vizinho = base?.replace(/(?:\.[^./]+)?$/, '.atlantico.json');
    const nome = Object.hasOwn(manifesto, 'perfil') ? caminho(manifesto.perfil) :
      arquivos.has(vizinho) ? vizinho : arquivos.has('edicao.json') ? 'edicao.json' : null;
    if (!nome) {
      exigir(!perfis.length, 'Perfil editorial personalizado sem conversor compatível. Use a edição 3.5.');
      exigir(!chave, 'Perfil editorial ausente.');
      return null;
    }
    exigir(base && arquivos.has(nome) && perfis.every(n => n === nome),
      'Perfil editorial ausente, ambíguo ou incompatível. Preserve os arquivos originais.');
    const somas = new Map(itens.map(x => [x.nome, x.sha256]));
    const sha256 = somas.get(nome);
    exigir(typeof chave === 'string' && digest.test(chave) && chave === sha256,
      'Revise o perfil editorial e informe a soma SHA-256 dos bytes originais, obtida fora deste projeto.', 'PERFIL_REVISAO');
    const p = ler(arquivos.get(nome));
    exigir(p?.versao === 1 || p?.versao === 2, 'Versão do perfil editorial incompatível.');
    conferirHash(somas, base, p.sha256);
    exigir(objeto(p.edicoes) && Object.keys(p.edicoes).length === publicos.length,
      'O perfil precisa de uma edição familiar e uma privada.');
    const edicoes = {};
    for (const publico of publicos) {
      const e = p.edicoes[publico];
      exigir(e?.revisado === true, 'A edição ainda precisa de revisão.');
      const legado = p.versao === 1;
      exigir(legado ? e.modelo === modeloLegado : igual(e.modelo, modelo),
        'Modelo editorial sem conversor compatível. Preserve o original e use a edição 3.5.');
      const arquivo = resolver(nome, e.arquivo, legado, caminho);
      conferirHash(somas, arquivo, e.sha256);
      const dados = ler(arquivos.get(arquivo));
      conferirEdicao(dados, matriz, publico);
      conferirMidias(dados, somas, caminho, base, e.arquivos ?? {});
      const editorial = conferirEditorial(legado ? p : e.editorial, dados, modelo);
      edicoes[publico] = { dados, modelo, editorial, arquivo };
    }
    return congelar({ versao: 2, origem: p.versao, nome, sha256, edicoes, ...edicoes.familiar.editorial });
  }

  function paraPublico(perfil, publico) {
    exigir(perfil && publicos.includes(publico) && perfil.edicoes[publico], 'Escolha o público autorizado do perfil.');
    const { dados, editorial } = perfil.edicoes[publico];
    return JSON.parse(JSON.stringify({ dados, editorial }));
  }

  globalThis.Perfil = Object.freeze({ abrir, paraPublico });
})();
