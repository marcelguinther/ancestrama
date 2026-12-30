// node --test v4/test/prova-publico.cjs
// Após o build, node v4/test/prova-publico.cjs --navegador também confere os dois pares.
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
require('../src/nucleo.js');
require('../src/projecao.js');

const foto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPQz2/4DwAEDQIe2gOy/gAAAABJRU5ErkJggg==';
function matriz() {
  return {
    titulo: 'Registros do campo', fichas_pdf: true, raiz: 'filha',
    pessoas: [
      { id: 'filha', nome: 'Luz do Campo', nasc: { ano: 1880 }, pai: 'pai',
        ligacao_pai: { nivel: 'provado', docs: ['termo', 'indice'], porque: 'O termo corrige o índice.' } },
      { id: 'pai', nome: 'Rio do Campo', nasc: { ano: 1855 } },
      { id: 'recente', nome: 'NevoaParticular', nasc: { ano: 2001 }, morte: { texto: 'Talvez seja uma homônima.' },
        foto: { src: foto, legenda: 'RetratoParticular', revisado_circulacao: true },
        grafias: [{ nome: 'GrafiaParticular', tipo: 'documentado', doc: 'ficha' }] },
    ],
    documentos: [
      { id: 'termo', titulo: 'TermoParticular', privado: true, lido: 'O pai é Rio do Campo.',
        link: 'https://example.invalid/LinkParticular', revisado_circulacao: true },
      { id: 'indice', titulo: 'IndiceComum', lido: 'O pai é outro. Consta Sol do Campo.',
        link: 'https://example.invalid/LinkComum', revisado_circulacao: true },
      { id: 'ficha', titulo: 'FichaParticular' },
    ],
    livro: [{ titulo: 'Leituras', texto: ['Dois registros discordam.'], pessoas: ['filha'], fontes: ['indice', 'termo'] }],
  };
}
const projetar = (dados, privada) => Projecao.preparar({ dados }, privada).dados;
const restritos = ['NevoaParticular', 'GrafiaParticular', 'RetratoParticular', 'FichaParticular', 'TermoParticular', 'LinkParticular'];

test('sem discriminar as provas, a fonte contrária restante não basta para conservar a certeza', () => {
  for (const nivel of ['provado', 'certo', 'provavel', 'familia', 'pista']) {
    const base = matriz();
    const ficha = base.pessoas[0];
    ficha.vivo = false; // Isola o filtro de citações do nível variável da idade.
    const prova = { nivel, docs: ['termo', 'indice', 'indice'] };
    ficha.nasc = { ano: 1880, ...prova };
    ficha.morte = { ano: 1940, ...prova };
    ficha.fatos = [{ texto: 'Mudança de residência.', ...prova }];
    ficha.ligacao_pai = { ...ficha.ligacao_pai, ...prova };
    const antes = structuredClone(base);
    const p = projetar(base, false).pessoas[0];
    for (const item of [p.ligacao_pai, p.nasc, p.morte, p.fatos[0]]) {
      assert.deepEqual([...new Set(item.docs)], ['indice']);
      assert.equal(item.nivel, ['provado', 'certo'].includes(nivel) ? 'pista' : nivel);
    }
    assert.deepEqual(projetar(base, true).pessoas[0], antes.pessoas[0]);
    assert.deepEqual(base, antes);
  }
});

test('sem perda, conserva o nível e não exige migrar registros antigos', () => {
  const base = matriz();
  delete base.documentos[0].privado;
  const p = base.pessoas[0];
  p.fatos = [{ nivel: 'certo', texto: 'Confirmação anotada no termo.' }, { docs: ['indice'] }];
  assert.deepEqual(projetar(base, false).pessoas[0], p);
});

test('retirada indireta da fonte favorável protege também o vínculo que a cita', () => {
  const base = matriz();
  delete base.documentos[0].privado;
  base.documentos[0].pessoas = ['recente'];
  const familiar = projetar(base, false);
  assert.equal(familiar.pessoas[0].ligacao_pai.nivel, 'pista');
  assert.deepEqual(familiar.pessoas[0].ligacao_pai.docs, ['indice']);
  assert.deepEqual(familiar.documentos.map(d => d.id), ['indice']);
  const privada = projetar(base, true);
  for (const termo of [...restritos, foto]) {
    assert.ok(!JSON.stringify(familiar).includes(termo), termo);
    assert.ok(JSON.stringify(privada).includes(termo), termo);
  }
});

if (process.argv.includes('--navegador')) test('JSON do leitor, PDF incorporado, texto acessível e links mantêm o recorte', async t => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const pagina = await browser.newPage({ offline: true });
  await pagina.goto(pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href);
  for (const privada of [false, true]) await t.test(privada ? 'privada' : 'familiar', async () => {
    const base = matriz();
    const resultado = await pagina.evaluate(async ({ base, privada, restritos }) => {
      const { dados } = Projecao.preparar({ dados: base }, privada);
      Livro.midia(dados, {});
      const { pdf, html } = await Livro.gerar(dados);
      const anexo = Verificar.incorporado(html);
      const paginas = await Extrair.paginas(anexo, null, true);
      return {
        erros: Verificar.par(dados, html, pdf),
        dados: Verificar.lerDados(new DOMParser().parseFromString(html, 'text/html').getElementById('dados').textContent),
        presentes: restritos.filter(termo => html.includes(termo)),
        texto: paginas.join(' ').replace(/\s/g, ''),
        extras: JSON.stringify(paginas.extras),
      };
    }, { base, privada, restritos });
    assert.deepEqual(resultado.erros, []);
    assert.deepEqual(resultado.dados, projetar(base, privada));
    assert.deepEqual(resultado.presentes, privada ? restritos : []);
    assert.equal(resultado.dados.pessoas[2].foto?.src, privada ? foto : undefined);
    assert.match(resultado.texto, /IndiceComum/);
    assert.match(resultado.extras, /LinkComum/);
    assert.equal(resultado.extras.includes('LinkParticular'), privada);
    assert.match(resultado.texto, privada ? /Documentado/ : /Pista/);
    if (privada) {
      for (const termo of ['NevoaParticular', 'GrafiaParticular', 'FichaParticular', 'TermoParticular'])
        assert.ok(resultado.texto.includes(termo), termo);
    } else {
      assert.doesNotMatch(resultado.texto, /Documentado/);
      for (const termo of restritos) assert.ok(!(resultado.texto + resultado.extras).includes(termo), termo);
    }
  });
});

function citacao(doc, papel, trecho) {
  return { doc, papel, trecho, localizador: 'Folha 12', origem: 'AtoParticular', informante: 'NomeParticular' };
}

test('uma citação contrária ou reaberta, sozinha, não comprova óbito nem idade histórica', () => {
  for (const [evento, campo] of [['morte', 'data'], ['morte', 'local'], ['nasc', 'data']]) {
    for (const rever of [false, true]) {
      const base = matriz();
      const pessoa = base.pessoas[2];
      pessoa[evento] = {
        ...(evento === 'nasc' ? { ano: 1800 } : {}),
        docs: ['ficha'],
        afirmacoes: [{ campo, nivel: 'pista', texto: 'Identidade incerta', motivo: 'Há homônimas.', rever,
          citacoes: [citacao('ficha', rever ? 'apoio' : 'contraria', 'Outra pessoa com o mesmo nome.')] }],
      };
      const caso = [evento, campo, rever].join(' · ');
      assert.equal(projetar(base, false).pessoas[2].nome, 'Pessoa reservada', caso);
      assert.deepEqual(projetar(base, true).pessoas[2][evento], pessoa[evento], caso);
    }
  }
});

test('revisão inválida não pode autorizar uma afirmação para circulação', () => {
  for (const rever of ['sim', 1, true]) {
    const base = matriz();
    base.pessoas[0].nasc.afirmacoes = [{ campo: 'data', nivel: 'pista', texto: 'PendenteParticular',
      motivo: 'Resta verificar.', citacoes: [], revisado_circulacao: true, rever }];
    assert.throws(() => projetar(base, false), /afirmação|conclusão|revis/i);
  }
});

if (process.argv.includes('--navegador')) test('o leitor e o PDF preservam a afirmação revisada e isolam citações retiradas', async t => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const pagina = await browser.newPage({ offline: true });
  await pagina.goto(pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href);
  const base = matriz();
  base.fichas_pdf = false;
  base.pessoas[0].vivo = false; // A validação aqui é dos recortes de afirmações da mesma pessoa.
  base.documentos.push({ id: 'extra', titulo: 'FonteDoTrecho' });
  base.pessoas[0].nasc = {
    ano: 1880, docs: ['extra', 'indice', 'termo'],
    afirmacoes: [
      { campo: 'data', texto: 'DataComum', nivel: 'provavel', motivo: 'ConflitoComum', proximo: 'ConsultaComum',
        revisado_circulacao: true,
        citacoes: [citacao('extra', 'apoio', 'LeituraComum'), citacao('indice', 'contraria', 'DivergenciaComum')] },
      { campo: 'local', texto: 'LugarParticular', nivel: 'pista', motivo: 'ConflitoParticular',
        revisado_circulacao: true,
        citacoes: [citacao('extra', 'contexto', 'ContextoParticular'), citacao('termo', 'apoio', 'LeituraParticular')] },
      { campo: 'fato', texto: 'PendenteParticular', nivel: 'pista', motivo: 'Sem revisão.',
        citacoes: [citacao('extra', 'contexto', 'TrechoPendenteParticular')] },
    ],
  };
  for (const privada of [false, true]) await t.test(privada ? 'privada' : 'familiar', async () => {
    const resultado = await pagina.evaluate(async ({ base, privada }) => {
      const { dados } = Projecao.preparar({ dados: base }, privada);
      Livro.midia(dados, {});
      const { pdf, html } = await Livro.gerar(dados);
      const paginas = await Extrair.paginas(Verificar.incorporado(html), null, true);
      return { erros: Verificar.par(dados, html, pdf), html, texto: paginas.join('').replace(/\s/g, ''),
        extras: JSON.stringify(paginas.extras) };
    }, { base, privada });
    assert.deepEqual(resultado.erros, []);
    const leitor = await browser.newPage({ offline: true });
    leitor.setDefaultTimeout(5000);
    try {
      await leitor.setContent(resultado.html);
      await leitor.locator('#busca').fill('Luz do Campo');
      await leitor.locator('#achados [data-id="filha"]').click();
      await leitor.locator('#painel .fundamentos summary').click();
      const painel = leitor.locator('#painel .fundamentos');
      const conteudo = await painel.innerText();
      for (const m of ['DataComum', 'ConflitoComum', 'ConsultaComum', 'LeituraComum', 'DivergenciaComum', 'Apoia', 'Contradiz']) {
        assert.ok(conteudo.includes(m), m);
        assert.ok(resultado.texto.includes(m), m);
      }
      for (const m of ['LugarParticular', 'ConflitoParticular', 'ContextoParticular', 'LeituraParticular',
        'PendenteParticular', 'TrechoPendenteParticular']) {
        assert.equal(conteudo.includes(m), privada, m);
        assert.equal(resultado.texto.includes(m), privada, m);
      }
      assert.match(resultado.texto, /FonteDoTrecho/);
      for (const m of ['AtoParticular', 'NomeParticular']) assert.equal(resultado.html.includes(m), privada, m);
      if (!privada) for (const s of [resultado.html, resultado.texto, resultado.extras]) assert.doesNotMatch(s, /Particular/);
      await painel.locator('[data-ref="extra"]').first().click();
      assert.match(await leitor.locator('#painel').innerText(), /FonteDoTrecho/);
    } finally { await leitor.close(); }
  });
});

if (process.argv.includes('--navegador')) test('dez percursos da ficha à fonte em dois cliques', async t => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({channel:'chrome'});
  t.after(() => browser.close());
  const p = await browser.newPage({offline:true});
  await p.goto(pathToFileURL(resolve(__dirname, '../dist/Ancestrama.html')).href);
  const base = matriz();
  const alvos = ['nasc','morte','ligacao_pai','ligacao_mae','fato'];
  base.pessoas[0].mae='mae';
  base.pessoas.push({id:'mae',nome:'Rosa do Campo',vivo:false});
  for(const [i,chave] of alvos.entries()){
    const campo = chave.startsWith('ligacao')?'vinculo':chave==='fato'?'fato':'data';
    const doc='doc'+i;
    base.documentos.push({id:doc,titulo:'Documento '+i});
    const ev={docs:[doc],nivel:'provado',afirmacoes:[{campo,nivel:'provado',texto:'Conclusão '+i,
      motivo:'Termo identificado',revisado_circulacao:true,citacoes:[citacao(doc,'apoio','Trecho '+i)]}]};
    if(chave==='fato')base.pessoas[0].fatos=[{...ev,texto:'Viagem'}];
    else base.pessoas[0][chave]={...base.pessoas[0][chave],...ev};
  }
  for(const privada of [false,true]){
    const html=await p.evaluate(async ({base,privada})=>{
      const {dados}=Projecao.preparar({dados:base},privada);
      Livro.midia(dados,{});
      return (await Livro.gerar(dados)).html;
    },{base,privada});
    const leitor=await browser.newPage({offline:true});
    leitor.setDefaultTimeout(4000);
    await leitor.setContent(html);
    for(const [i,chave] of alvos.entries())await t.test((privada?'privada ':'familiar ')+chave,async()=>{
      await leitor.setViewportSize({width:[320,390,768,1024,1366][i],height:840});
      await leitor.locator('#busca').fill('Luz do Campo');
      await leitor.locator('#achados [data-id="filha"]').click();
      await leitor.locator('#painel .fundamentos summary').click();
      assert.ok((await leitor.locator('#painel .fundamentos').innerText()).includes('Trecho '+i));
      await leitor.locator('#painel .fundamentos [data-ref="doc'+i+'"]').click();
      assert.ok((await leitor.locator('#painel').innerText()).includes('Documento '+i));
      await leitor.keyboard.press('Escape');
      await leitor.locator('#busca').fill('');
    });
    await leitor.close();
  }
});
