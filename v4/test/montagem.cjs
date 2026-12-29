// node --test v4/test/montagem.cjs
// A oficina recebe um acervo fictício em memória, no ponto posterior à abertura.
// A autenticação do pacote e a prova de parágrafos têm suítes próprias.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
require('../src/verificar.js');

const oficina = pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href;
const sentinela = 'EXECUTOU_LEITOR_FICTICIO';
const tipos = ['familiar', 'privada'];
const normal = texto => texto.normalize('NFC').replace(/\s+/g, '');
const marcas = { familiar: 'SOMENTE_FAMILIAR', privada: 'SOMENTE_PRIVADA' };

async function exercitar({ sentinela, tipos, marcas }) {
  const matriz = {
    titulo: 'Viagem fictícia', raiz: 'filha', livro: [], lugares: [],
    pessoas: [
      { id: 'filha', nome: 'Ana Luar', vivo: false, pai: 'pai', mae: 'mae',
        ligacao_pai: { nivel: 'provado', docs: ['termo'] }, ligacao_mae: { nivel: 'familia', porque: 'Relato oral.' } },
      { id: 'pai', nome: 'Caio Antigo', vivo: false, nasc: { ano: 1887 } },
      { id: 'mae', nome: 'Lia Sigilosa', vivo: true, outros_nomes: ['Lya Protegida'] },
    ],
    documentos: [{ id: 'termo', titulo: 'Termo 29', pessoas: ['filha', 'pai'] }],
  };
  const acervo = {
    matriz, edicoes: {}, selo: { perfil: 'a'.repeat(64) },
    perfil: { versao: 1, data: '12/04/2024', pares: {}, bandeiras: {}, quadros: [] },
  };
  function criarPDF(tipo, poster, opcoes = {}) {
    const marca = marcas[tipo], mae = tipo === 'privada' ? 'Lia Sigilosa' : 'Pessoa reservada';
    const arvore = 'Árvore aprovada da família fictícia do vale. A primeira geração inclui Ana Luar, Caio Antigo e ' + mae + '.';
    const pdf = new PDFDocument({ autoFirstPage: false, margin: 0, info: { Title: 'Prova ' + marca } });
    const partes = [];
    const pronto = new Promise((resolve, reject) => {
      pdf.on('data', b => partes.push(b));
      pdf.on('error', reject);
      pdf.on('end', async () => resolve(new Uint8Array(await new Blob(partes).arrayBuffer())));
    });
    const tamanho = poster ? [1240, 1120] : [620, 560];
    const fonte = Uint8Array.from(atob(FONTES.Arimo400), c => c.charCodeAt(0)).buffer;
    pdf.registerFont('Amostra', fonte);
    if (!poster) {
      pdf.addPage({ size: tamanho });
      pdf.font('Amostra').fontSize(16).text(tipo === 'privada' ? 'EDIÇÃO PRIVADA' : 'EDIÇÃO DA FAMÍLIA', 30, 40);
      pdf.text(marca, 30, 80, { link: 'https://acervo.invalid/' + (opcoes.link || marca) });
    }
    pdf.addPage({ size: tamanho });
    pdf.font('Amostra').fontSize(12).text(arvore + (opcoes.divergente ? ' Outra árvore.' : ''), 30, 80, { width: 520 });
    if (opcoes.anotacao) pdf.link(30, 80, 50, 10, 'https://acervo.invalid/arvore');
    if (opcoes.anexo) pdf.file(new TextEncoder().encode('SOMENTE_PRIVADA'), { name: 'anotacao.txt' });
    pdf.end();
    return pronto;
  }
  for (const tipo of tipos) {
    const d = structuredClone(matriz);
    d.capa = { privada: tipo === 'privada', titulo: marcas[tipo] };
    d.documentos[0].link = 'https://acervo.invalid/' + marcas[tipo];
    if (tipo === 'familiar') d.pessoas[2] = { id: 'mae', nome: 'Pessoa reservada', vivo: true };
    else d.documentos[0].imagem = {
      src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==',
      legenda: 'SOMENTE_PRIVADA fotografia',
    };
    acervo.edicoes[tipo] = {
      d, dados: JSON.stringify(d),
      inicio: '<html><head><script>console.info("' + sentinela + '");/* svg.palco capArv */ const raios={};</script>' +
        '</head><body><script type="application/json" id="dados">',
      meio: '</script><script id="pdf-integral" type="application/octet-stream">', fim: '</script></body></html>',
      pdf: await criarPDF(tipo, false), poster: await criarPDF(tipo, true),
    };
  }

  async function ler(p) {
    const imagens = [];
    const livro = await Extrair.paginas(p.pdf, imagens, true);
    const folhas = await Extrair.paginas(p.poster, null, true);
    const estruturas = [];
    for (const bytes of [p.pdf, p.poster]) {
      const tarefa = await Extrair.abrir(bytes);
      try {
        const doc = await tarefa.promise;
        const pag = await doc.getPage(bytes === p.pdf ? 2 : 1);
        estruturas.push(await pag.getStructTree());
      } finally { await tarefa.destroy(); }
    }
    return {
      estruturas, d: p.d, html: Acervo.compor(p), pdf: Livro.base64(p.pdf), poster: Livro.base64(p.poster),
      livro: [...livro], folhas: [...folhas], extras: JSON.stringify([livro.extras, folhas.extras]),
      imagens: [...imagens], pagina: p.pagina, mudou: p.mudou, prova: p.prova, atualizada: p.atualizada,
    };
  }
  async function analisar(par) {
    return { familiar: await ler(par.familiar), privada: await ler(par.privada) };
  }
  const antes = await analisar(acervo.edicoes);
  const nova = structuredClone(matriz);
  nova.pessoas[1].nome = 'Célio Prado';
  const refeita = await analisar(await Montagem.recompor(acervo, nova));
  const outra = structuredClone(matriz);
  outra.pessoas[0].resumo = 'O termo recebeu nova leitura.';
  outra.pessoas.push({ id: 'restrita', nome: 'Nina Oculta', vivo: true });
  const mantida = await analisar(await Montagem.recompor(acervo, outra));

  const recusas = {};
  async function recusar(caso, alterar, revisao = nova) {
    const a = structuredClone(acervo);
    await alterar(a);
    try { await Montagem.recompor(a, revisao); recusas[caso] = ''; }
    catch (e) { recusas[caso] = e.message; }
  }
  await recusar('pôster diferente do livro privado', async a => {
    a.edicoes.privada.poster = await criarPDF('privada', true, { divergente: true });
  });
  await recusar('link na árvore a substituir', async a => {
    a.edicoes.familiar.poster = await criarPDF('familiar', true, { anotacao: true });
  });
  await recusar('anexo inesperado no PDF familiar', async a => {
    a.edicoes.familiar.pdf = await criarPDF('familiar', false, { anexo: true });
  });
  await recusar('novo nome reservado só no link da capa preservada', async a => {
    a.edicoes.familiar.pdf = await criarPDF('familiar', false, { link: 'Nina%20Oculta' });
  }, outra);
  await recusar('novo nome reservado codificado no leitor familiar', a => {
    a.edicoes.familiar.fim += '<a href="https://acervo.invalid/Nina%20Oculta">Índice</a>';
  }, outra);
  const semAno=structuredClone(outra);
  delete semAno.pessoas.at(-1).vivo;
  await recusar('novo nome sem ano nem óbito em trecho fixo', a=>{
    a.edicoes.familiar.fim += '<p>Nina Oculta</p>';
  },semAno);
  for(const espaco of ['&nbsp;','&#32;','&#x20;']){
    await recusar('novo nome alternativo reservado com '+espaco,a=>{
      a.matriz.pessoas.push({id:'nr',nome:'Flora da Colina'});
      a.edicoes.privada.d.pessoas.push(structuredClone(a.matriz.pessoas.at(-1)));
      a.edicoes.familiar.fim+='<p>Nina'+espaco+'Oculta</p>';
    },{...matriz,pessoas:[...matriz.pessoas,{id:'nr',nome:'Flora da Colina',outros_nomes:['Nina Oculta']}]});
  }
  await recusar('perfil sem comprovante', a => { delete a.selo.perfil; });
  await recusar('pôster ausente', a => { delete a.edicoes.privada.poster; });
  await recusar('matriz inalterada', () => {}, matriz);
  const intactos = tipos.every(t => {
    const p = acervo.edicoes[t];
    return antes[t].html === Acervo.compor(p) && antes[t].poster === Livro.base64(p.poster) &&
      JSON.stringify(antes[t].d) === p.dados;
  });
  return { antes, refeita, mantida, recusas, intactos };
}

test('montagem das duas edições no Chrome sem rede', { timeout: 120000 }, async t => {
  const navegador = await chromium.launch({ channel: 'chrome' });
  t.after(() => navegador.close());
  const contexto = await navegador.newContext({ offline: true });
  const problemas = [];
  await contexto.route(/^https?:/i, rota => { problemas.push('Tentativa de rede'); return rota.abort(); });
  const p = await contexto.newPage();
  contexto.on('page', () => problemas.push('Nova aba'));
  contexto.on('console', m => { if (m.text().includes(sentinela)) problemas.push('Leitor executado'); });
  p.on('pageerror', e => problemas.push(e.message));
  await p.goto(oficina);
  p.on('frameattached', () => problemas.push('Leitor inserido na página'));
  const { antes, refeita, mantida, recusas, intactos } = await p.evaluate(exercitar, { sentinela, tipos, marcas });
  assert.equal(intactos, true, 'Os originais precisam permanecer intactos.');
  assert.deepEqual(problemas, []);

  for (const tipo of tipos) {
    const original = antes[tipo], privada = tipo === 'privada';
    for (const [mudou, par] of [[true, refeita[tipo]], [false, mantida[tipo]]]) {
      await t.test(tipo + (mudou ? ' recompõe a árvore nas duas escalas' : ' preserva livro e pôster byte a byte'), () => {
        assert.equal(par.prova, true);
        assert.equal(par.atualizada, true);
        assert.equal(par.mudou, mudou);
        assert.equal(par.pagina, 2);
        assert.equal(par.livro.length, 2);
        assert.equal(par.folhas.length, 1);
        assert.equal(normal(par.livro[1]), normal(par.folhas[0]));
        assert.equal(par.livro[0], original.livro[0]);
        // Ao marcar a página, a oficina descreve o link sem rótulo do original.
        // Todo o restante, incluindo pixels, posição, URL e título, deve coincidir.
        const capa = JSON.parse(original.imagens[0]);
        const links = capa.at(-1);
        assert.equal(links.length, 1);
        assert.deepEqual(links[0].slice(-2), ['', null]);
        if (mudou) links[0][links[0].length - 2] = 'Abrir link em acervo.invalid';
        assert.deepEqual(JSON.parse(par.imagens[0]), capa, 'Pixels ou link da capa divergiram.');
        assert.ok(par.extras.includes('https://acervo.invalid/' + marcas[tipo]));
        assert.equal(par.pdf === original.pdf, !mudou);
        assert.equal(par.poster === original.poster, !mudou);
        const esperado = structuredClone(original.d);
        if (mudou) {
          for (const estrutura of par.estruturas) {
            const texto = JSON.stringify(estrutura);
            assert.match(texto, /Árvore radial/);
            assert.match(texto, /Pai de Ana Luar, Célio Prado/);
            assert.doesNotMatch(texto, /Caio Antigo/);
            assert.equal(texto.includes('Lia Sigilosa'), privada);
            assert.equal(texto.includes('Pessoa reservada'), !privada);
          }
          esperado.pessoas[1].nome = 'Célio Prado';
          assert.match(normal(par.folhas[0]), /CélioPrado/);
          assert.doesNotMatch(normal(par.folhas[0]), /CaioAntigo/);
          assert.notEqual(par.imagens[1], original.imagens[1]);
        } else {
          esperado.pessoas[0].resumo = 'O termo recebeu nova leitura.';
          if (privada) esperado.pessoas.push({ id: 'restrita', nome: 'Nina Oculta', vivo: true });
        }
        const dados = par.html.match(/<script type="application\/json" id="dados">([^<]+)<\/script>/)[1];
        assert.deepEqual(JSON.parse(dados), esperado);
        assert.deepEqual(par.d, esperado);
        assert.ok(Buffer.from(Verificar.incorporado(par.html)).equals(Buffer.from(par.pdf, 'base64')));
        const conteudo = normal([par.html, par.extras, ...par.livro, ...par.folhas].join(' '));
        assert.ok(conteudo.includes(marcas[tipo]));
        assert.equal(par.html.includes(antes.privada.d.documentos[0].imagem.src), privada);
        if (privada) {
          assert.doesNotMatch(conteudo, /SOMENTE_FAMILIAR/);
          assert.match(normal(par.folhas[0]), /LiaSigilosa/);
          assert.match(dados, /Lya Protegida/);
        } else {
          assert.doesNotMatch(conteudo, /SOMENTE_PRIVADA|LiaSigilosa|LyaProtegida|NinaOculta/);
          assert.match(normal(par.folhas[0]), /Pessoareservada/);
        }
      });
    }
  }
  for (const [caso, erro] of Object.entries(recusas)) await t.test('recusa ' + caso, () => {
    assert.ok(erro, 'A composição indevida foi aceita.');
    assert.doesNotMatch(erro, /Lia Sigilosa|Nina Oculta|undefined|is not a function/);
    if (caso.startsWith('novo nome')) assert.match(erro, /nome reservado/i);
    if (caso.startsWith('pôster diferente')) assert.match(erro, /pôster/i);
    if (caso.startsWith('anexo')) assert.match(erro, /anexo/i);
  });
});
