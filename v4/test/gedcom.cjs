'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { File } = require('node:buffer');
const { createHash, webcrypto } = require('node:crypto');
const { mkdtempSync, copyFileSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
globalThis.crypto ??= webcrypto;
globalThis.fflate = require('../vendor/fflate.js');
require('../src/verificar.js');
require('../src/nucleo.js');
require('../src/projeto.js');
require('../src/gedcom.js');

const pasta = 'importacao/gedcom/';
const arquivo = (nome, bytes) => new File([bytes], nome);
const abrir = bytes => Projeto.abrir([arquivo('projeto-ficticio.zip', bytes)]);
const json = bytes => JSON.parse(new TextDecoder().decode(bytes));

function montador(versao) {
  return (miolo, { bom = '', quebra = '\n', codificacao = 'UTF-8', final = true } = {}) => {
    const cabecalho = ['0 HEAD', '1 GEDC', '2 VERS ' + versao];
    if (versao === '5.5.1' || codificacao !== 'UTF-8') cabecalho.push('1 CHAR ' + codificacao);
    return Buffer.from(bom + [...cabecalho, ...miolo.trim().split('\n'), '0 TRLR', ...(final ? [''] : [])].join(quebra));
  };
}

const trio = `
0 @I1@ INDI
1 NAME Zoë /Ávila/
1 SEX F
0 @I2@ INDI
1 NAME Lúcio /Ávila/
1 SEX M
0 @I3@ INDI
1 NAME Zoë /Ávila/
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I1@
1 CHIL @I3@`;

for (const versao of ['5.5.1', '7.0.5']) {
  const ged = montador(versao);
  const analisar = miolo => Gedcom.analisar(ged(miolo));
  const criar = async (miolo, i = 0) => {
    const a = analisar(miolo);
    return Gedcom.criar(a, a.pessoas[i].id);
  };

  test(versao + ' · IDs estáveis, homônimas separadas e escolha da raiz', async () => {
    const a = analisar(trio);
    assert.equal(a.versao, versao);
    assert.equal(a.pessoas[0].nome, 'Zoë Ávila');
    assert.equal(a.pessoas[2].nome, 'Zoë Ávila');
    assert.deepEqual(a.relatorio.homonimos, [[a.pessoas[0].id, a.pessoas[2].id]]);
    assert.ok(Object.isFrozen(a.relatorio.homonimos[0]));
    assert.notEqual(a.pessoas[0].id, a.pessoas[2].id);
    await assert.rejects(Gedcom.criar(a), /inicial/);
    await assert.rejects(Gedcom.criar(a, '@I3@'), /inicial/);
    await assert.rejects(Gedcom.criar({ ...a }, a.pessoas[2].id), /Analise/);
    const p = await Gedcom.criar(a, a.pessoas[2].id);
    const outro = await Gedcom.criar(a, a.pessoas[0].id);
    assert.notEqual(outro.indice.projeto, p.indice.projeto);
    assert.equal(p.dados.raiz, a.pessoas[2].id);
    const registrosInvertidos = trio.trim().split(/\n(?=0 @)/).reverse().join('\n');
    assert.deepEqual(analisar(registrosInvertidos).pessoas, a.pessoas);
    assert.deepEqual(Nucleo.conferir(p.dados).erros, []);
  });

  test(versao + ' · afiliações recíprocas com grau pista e proteção', async () => {
    const p = await criar(trio, 2);
    const [mae, pai, filha] = p.dados.pessoas;
    assert.equal(filha.pai, pai.id);
    assert.equal(filha.mae, mae.id);
    assert.equal(filha.ligacao_pai.nivel, 'pista');
    assert.equal(filha.ligacao_mae.nivel, 'pista');
    assert.ok(p.dados.pessoas.every(f => f.privado === true));
    assert.ok(p.dados.pessoas.every(Nucleo.reservado));
    assert.deepEqual(p.dados.pessoas.map(f => f.conjuges), [undefined, undefined, undefined]);
    const compartilhada = Nucleo.preparar(p.dados).dados;
    const privada = Nucleo.preparar(p.dados, true).dados;
    assert.ok(compartilhada.pessoas.every(f => f.nome === 'Pessoa reservada'));
    assert.ok(privada.pessoas.some(f => f.nome === 'Zoë Ávila'));
    assert.ok(!JSON.stringify(compartilhada).includes('@I'));
  });

  test(versao + ' · eventos, diacríticos, notas multilinha e datas incertas literais', async () => {
    const concatenacao = versao === '5.5.1' ? '\n3 CONC , até sábado' : '';
    const p = await criar(`
0 @I@ INDI
1 NAME Núria /João de Mello/
1 NAME Nüria Melló
1 BIRT
2 DATE 29 FEB 1904
2 PLAC São João, Maranhão, Brasil
2 NOTE É uma grafia de índice.
3 CONT Segunda linha${concatenacao}
3 CONT
3 CONT Última linha @jardim
1 DEAT Y
2 DATE BET 1940 AND 1950
1 OCCU Fotógrafa
2 DATE ABT 1930
1 NOTE @@Nota literal
2 CONT Outra linha`);
    const [f] = p.dados.pessoas;
    assert.equal(f.nome, 'Núria João de Mello');
    assert.deepEqual(f.outros_nomes, ['Nüria Melló']);
    assert.equal(f.nasc.ano, 1904);
    assert.equal(f.nasc.nivel, 'pista');
    assert.match(f.nasc.texto, /É uma grafia de índice\.\nSegunda linha.*\n\nÚltima linha @jardim/);
    if (concatenacao) assert.match(f.nasc.texto, /Segunda linha, até sábado/);
    assert.equal(p.dados.lugares.find(l => l.id === f.nasc.lugar).nome, 'São João, Maranhão, Brasil');
    assert.match(f.morte.texto, /BET 1940 AND 1950/);
    assert.equal(f.morte.ano, undefined);
    assert.match(f.fatos[0].texto, /Fotógrafa\nData GEDCOM: ABT 1930/);
    assert.match(f.fatos[1].texto, /@Nota literal\nOutra linha/);
    assert.deepEqual(Nucleo.conferir(p.dados).erros, []);
  });

  test(versao + ' · notas compartilhadas tornam-se documentos privados', async () => {
    const nota = versao === '5.5.1' ? 'NOTE' : 'SNOTE';
    const p = await criar(`
0 @I@ INDI
1 NAME Ágata /Fictícia/
1 DEAT
2 DATE 1890
2 ${nota} @N1@
0 @N1@ ${nota} Carta antiga
1 CONT Linha atribuída à carta`);
    const [doc] = p.dados.documentos;
    assert.deepEqual(p.dados.pessoas[0].morte.docs, [doc.id]);
    assert.equal(doc.transcricao, 'Carta antiga\nLinha atribuída à carta');
    assert.equal(doc.privado, true);
    assert.equal(Nucleo.preparar(p.dados).dados.documentos.length, 0);
  });

  test(versao + ' · membros da família e casamento com pista, sem promover fontes citadas', async () => {
    const p = await criar(trio + '\n1 MARR\n2 DATE 2 JAN 1905\n2 SOUR @S@\n3 PAGE Folha fictícia\n0 @S@ SOUR\n1 TITL Índice externo');
    const [a, b] = p.dados.pessoas;
    assert.equal(a.conjuges, undefined);
    assert.equal(b.conjuges, undefined);
    assert.ok(a.fatos.every(f => f.nivel === 'pista' && f.privado));
    assert.match(a.fatos[0].texto, /Par na família GEDCOM.*Lúcio Ávila/);
    assert.match(a.fatos[1].texto, /Casamento.*\n.*1905\nPar: Lúcio Ávila/);
    assert.match(b.fatos[1].texto, /Par: Zoë Ávila/);
    assert.deepEqual(p.dados.documentos, []);
    const a1 = analisar(trio + '\n1 MARR\n2 SOUR @S@\n3 PAGE Folha fictícia\n0 @S@ SOUR\n1 TITL Índice externo');
    assert.ok(a1.diagnosticos.some(d => d.tipo === 'perda' && d.tag === 'PAGE' && d.linha > 1));
    assert.ok(a1.diagnosticos.some(d => d.tipo === 'perda' && d.tag === 'SOUR'));
  });

  test(versao + ' · adoção e outras filiações ficam nas pistas, com linha de origem', async () => {
    const miolo = `
0 @I1@ INDI
1 NAME Filha /Fictícia/
1 FAMC @F1@
2 PEDI BIRTH
1 FAMC @F2@
2 PEDI ADOPTED
1 ADOP
2 FAMC @F2@
3 ADOP HUSB
0 @I2@ INDI
1 NAME Pessoa /Fictícia/
0 @I3@ INDI
1 NAME Outro /Fictício/
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 @F2@ FAM
1 HUSB @I3@
1 CHIL @I1@`;
    const a = analisar(miolo);
    const p = await Gedcom.criar(a, a.pessoas[0].id);
    const [filha, pai] = p.dados.pessoas;
    assert.equal(filha.pai, pai.id);
    assert.match(filha.fatos.find(f => f.texto.includes('Filiação')).texto, /PEDI ADOPTED\nADOP HUSB/);
    assert.ok(a.diagnosticos.some(d => d.tag === 'FAMC' && /fora da árvore/.test(d.mensagem)));
    const alternativa = await criar(miolo.replace('\n2 PEDI ADOPTED\n1 ADOP\n2 FAMC @F2@\n3 ADOP HUSB', ''));
    assert.equal(alternativa.dados.pessoas[0].pai, undefined);
    assert.equal(alternativa.dados.pessoas[0].fatos.filter(f => /Filiação/.test(f.texto)).length, 2);
  });

  test(versao + ' · informações conflitantes e extensão de adoção impedem preencher pai e mãe', async () => {
    const p = await criar(trio.replace('1 HUSB @I2@\n1 WIFE @I1@', '1 HUSB @I1@\n1 WIFE @I2@'));
    assert.equal(p.dados.pessoas[2].pai, undefined);
    assert.equal(p.dados.pessoas[2].mae, undefined);
    assert.match(p.dados.pessoas[2].fatos[0].texto, /HUSB: Zoë Ávila/);
    const extensao = await criar(trio + '\n2 _FREL Adopted');
    assert.equal(extensao.dados.pessoas[2].pai, undefined);
    assert.ok(analisar(trio + '\n2 _FREL Adopted').diagnosticos.some(d => d.tag === '_FREL' && d.tipo === 'perda'));
  });

  test(versao + ' · duplicatas de XREF, destinos pendentes e tipos de ponteiro inválidos', () => {
    assert.throws(() => analisar(trio + '\n0 @I3@ INDI'), /Linha \d+ · INDI.*duplicado/);
    assert.throws(() => analisar(trio.replace('1 WIFE @I1@', '1 WIFE @IAUSENTE@')), /Linha \d+ · WIFE.*pendente/);
    assert.throws(() => analisar(trio.replace('1 WIFE @I1@', '1 WIFE @F1@')), /Linha \d+ · WIFE.*INDI/);
    assert.throws(() => analisar(trio.replace('1 FAMC @F1@', '1 FAMC título inválido')), /Linha \d+ · FAMC.*inválido/);
    assert.throws(() => analisar(trio + '\n1 OBJE @OB@\n0 @OB@ SOUR'), /Linha \d+ · OBJE.*OBJE/);
  });

  test(versao + ' · ciclo direto e indireto recusados com linha e tag', () => {
    assert.throws(() => analisar(trio.replace('1 CHIL @I3@', '1 CHIL @I2@')), /Linha \d+ · CHIL.*Ciclo/);
    assert.throws(() => analisar(trio + '\n0 @F2@ FAM\n1 HUSB @I3@\n1 CHIL @I2@'), /Linha \d+ · (CHIL|FAMC).*Ciclo/);
  });

  test(versao + ' · hierarquia, fecho e codificação incompatíveis recusados', () => {
    assert.throws(() => analisar(trio.replace('1 SEX F', '3 SEX F')), /Linha \d+ · SEX.*nível/);
    assert.throws(() => Gedcom.analisar(ged(trio).subarray(0, -7)), /TRLR/);
    assert.throws(() => Gedcom.analisar(ged(trio, { codificacao: 'ANSEL' })), /Linha \d+ · CHAR.*UTF-8/);
    assert.throws(() => Gedcom.analisar(Buffer.concat([ged(trio), Buffer.from([0xff])])), /UTF-8/);
    assert.throws(() => analisar(trio + '\n0 @F2@ FAM\n1 HUSB @I2@\n1 WIFE @I2@'), /Linha \d+ · WIFE/);
  });

  test(versao + ' · perdas por linha sem caminhos executáveis ou mídia carregada', async () => {
    const miolo = trio + '\n0 @OBJ1@ OBJE\n1 FILE https://ficticio.invalid/foto.jpg\n2 _META Não executar\n0 @S1@ SOUR\n1 TITL Índice';
    const a = analisar(miolo);
    const original = ged(miolo).toString().split('\n');
    for (const tag of ['OBJE', 'FILE', '_META', 'SOUR', 'TITL']) {
      const d = a.diagnosticos.find(d => d.tag === tag && d.tipo === 'perda');
      assert.ok(d && original[d.linha - 1].includes(tag));
      assert.ok(a.avisos.some(aviso => aviso.startsWith('Linha ' + d.linha + ' · ' + tag)));
    }
    const p = await Gedcom.criar(a, a.pessoas[0].id);
    assert.ok(!JSON.stringify(p.dados).includes('ficticio.invalid'));
    assert.ok(![...p.arquivos.keys()].some(nome => nome.endsWith('.jpg')));
  });

  test(versao + ' · vazios, múltiplos eventos, datas impossíveis e cobertura de notas', async () => {
    const p = await criar(`
0 @I1@ INDI
1 BIRT
2 DATE 31 FEB 1920
1 BIRT
2 DATE EST 1930
1 DEAT
2 DATE AFT 2020
0 @I2@ INDI
1 NAME Nélida /Fictícia/
1 BIRT
2 DATE 1999
1 DEAT
2 DATE 1998`);
    const [a, b] = p.dados.pessoas;
    assert.match(a.nome, /Pessoa sem nome/);
    assert.equal(a.nasc, undefined);
    assert.equal(a.fatos.filter(f => f.texto.includes('Nascimento')).length, 2);
    assert.ok(a.fatos.every(f => f.ano === undefined));
    assert.ok(!Object.hasOwn(b.nasc, 'ano') && !Object.hasOwn(b.morte, 'ano'));
    assert.deepEqual(Nucleo.conferir(p.dados).erros, []);
  });

  test(versao + ' · ZIP privado reabre, preserva bytes, hash e mapa e recusa adulteração', async () => {
    const original = ged(trio, { bom: '\ufeff', quebra: '\r\n', final: false });
    const copia = Buffer.from(original);
    const analise = Gedcom.analisar(original);
    original.fill(0);
    const p = await Gedcom.criar(analise, analise.pessoas[1].id);
    const zip = await Projeto.salvar(p);
    const reaberto = await abrir(zip);
    const originalSalvo = reaberto.arquivos.get(pasta + 'original.ged');
    assert.deepEqual(Buffer.from(originalSalvo), copia);
    const hash = createHash('sha256').update(copia).digest('hex');
    const relatorio = json(reaberto.arquivos.get(pasta + 'relatorio.json'));
    const mapa = json(reaberto.arquivos.get(pasta + 'mapa.json'));
    assert.equal(relatorio.sha256, hash);
    assert.equal(mapa.sha256, hash);
    assert.equal(relatorio.gedcom, versao);
    assert.equal(relatorio.raiz, reaberto.dados.raiz);
    assert.deepEqual(relatorio.diagnosticos, analise.diagnosticos);
    assert.deepEqual(relatorio.familias, analise.relatorio.familias);
    assert.deepEqual(relatorio.referenciasResolvidas, analise.relatorio.referenciasResolvidas);
    assert.deepEqual(relatorio.parentescos, analise.relatorio.parentescos);
    assert.equal(relatorio.camposSemConversao, 2);
    assert.equal(relatorio.familias[0].xref, '@F1@');
    assert.equal(relatorio.referenciasResolvidas.length, 4);
    assert.ok(relatorio.referenciasResolvidas.every(ref => ref.linha > 1 && ref.linhaDestino > 1));
    assert.deepEqual(relatorio.parentescos.map(p => p.tipo), ['filiacao', 'par']);
    for (const [i, m] of mapa.registros.entries()) {
      assert.equal(m.xref, '@I' + (i + 1) + '@');
      assert.equal(m.id, analise.pessoas[i].id);
    }
    assert.equal(reaberto.indice.arquivos.find(a => a.nome === pasta + 'original.ged').sha256, hash);
    const anterior = await Projeto.anterior(reaberto);
    assert.deepEqual(anterior.dados, p.dados);
    const segundo = await abrir(await Projeto.salvar(reaberto));
    assert.deepEqual(segundo.arquivos.get(pasta + 'original.ged'), originalSalvo);
    const fora = fflate.unzipSync(zip);
    for (const nome of ['original.ged', 'mapa.json', 'relatorio.json']) {
      const caminho = pasta + nome;
      const alterado = { ...fora, [caminho]: Buffer.from('Adulterado') };
      await assert.rejects(abrir(fflate.zipSync(alterado)), /Falha de integridade/);
      await assert.rejects(Projeto.salvar(reaberto, reaberto.dados, new Map([[caminho, Buffer.from('Adulterado')]])),
        /Caminho protegido/);
    }
  });
}

test('GEDCOM 7 · VOID equivale a ausência e CONC fica diagnosticado', async () => {
  const a = Gedcom.analisar(montador('7.0')(`
0 @I@ INDI
1 NAME Rubi /Fictícia/
1 SNOTE @VOID@
0 @F@ FAM
1 WIFE @VOID@
1 CHIL @I@
1 _META primeira linha
2 CONC continuação não padronizada`));
  assert.ok(a.diagnosticos.some(d => d.tag === 'WIFE' && d.mensagem.includes('@VOID@')));
  assert.ok(a.diagnosticos.some(d => d.tag === 'CONC' && d.tipo === 'perda'));
  assert.equal((await Gedcom.criar(a, a.pessoas[0].id)).dados.pessoas[0].mae, undefined);
  assert.throws(() => Gedcom.analisar(montador('7.0')('0 @VOID@ INDI')), /Linha \d+ · INDI.*reservado/);
  assert.equal(Gedcom.analisar(montador('5.5.1')('0 @VOID@ INDI')).pessoas.length, 1);
});

test('GEDCOM 7 · PHRASE conserva a expressão de uma data incerta', async () => {
  const a = Gedcom.analisar(montador('7.0')(`
0 @I@ INDI
1 NAME Aurélia /Fictícia/
1 BIRT
2 DATE
3 PHRASE No segundo inverno em São Tomé
4 CONT segundo o relato
1 DEAT
2 DATE 1905
3 PHRASE Logo depois da colheita`));
  const [f] = (await Gedcom.criar(a, a.pessoas[0].id)).dados.pessoas;
  assert.equal(f.nasc.ano, undefined);
  assert.match(f.nasc.texto, /No segundo inverno em São Tomé\nsegundo o relato/);
  assert.equal(f.morte.ano, undefined);
  assert.match(f.morte.texto, /Data GEDCOM: 1905\nExpressão original: Logo depois da colheita/);
  assert.ok(!a.diagnosticos.some(d => d.tag === 'PHRASE' && d.tipo === 'perda'));
});

test('Limites de tamanho, níveis e linhas são aplicados antes de criar um projeto', () => {
  assert.throws(() => Gedcom.analisar(new Uint8Array(Gedcom.limites.bytes + 1)), /16 MiB/);
  const profundo = trio + '\n' + Array.from({ length: Gedcom.limites.profundidade }, (_, i) => (i + 2) + ' _X').join('\n');
  assert.throws(() => Gedcom.analisar(montador('7.0')(profundo)), /Limite.*níveis/);
  const extenso = trio + '\n1 _X'.repeat(Gedcom.limites.linhas);
  assert.throws(() => Gedcom.analisar(montador('7.0')(extenso)), /Limite.*linhas/);
});

test('O adaptador distribuído analisa e cria ZIPs com globals encapsulados', async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ancestrama-gedcom-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(path.join(__dirname, '../vendor/fflate.js'), path.join(dir, 'fflate.cjs'));
  const { adaptador } = require('../skill.cjs');
  writeFileSync(path.join(dir, 'adaptador.cjs'), adaptador());
  const ferramentas = require(path.join(dir, 'adaptador.cjs'));
  for (const versao of ['5.5.1', '7.0']) {
    const importador = ferramentas.Gedcom;
    assert.notEqual(importador, Gedcom);
    const a = importador.analisar(montador(versao)(trio));
    const p = await importador.criar(a, a.pessoas[0].id);
    const zip = await ferramentas.Projeto.salvar(p);
    const reaberto = await ferramentas.Projeto.abrir([arquivo('projeto.zip', zip)]);
    assert.equal(reaberto.dados.raiz, a.pessoas[0].id);
    assert.ok(reaberto.arquivos.has(pasta + 'original.ged'));
  }
});
