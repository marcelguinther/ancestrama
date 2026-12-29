'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const raiz = resolve(__dirname, '../..');
const fonte = readFileSync(resolve(raiz, 'v4/src/campanhas.js'), 'utf8');
const fixo = 1739358000000;
class RelogioFixo extends Date {
  constructor(...args) {
    super(...(args.length ? args : [fixo]));
  }
}
const contexto = vm.createContext({ Date: RelogioFixo });
vm.runInContext(fonte, contexto);
const simplificar = valor => JSON.parse(JSON.stringify(valor));
const api = contexto.Campanhas;
const temas = simplificar(api.temas);
const resultados = simplificar(api.resultados);
const gerar = opcoes => simplificar(api.gerar(opcoes));
const decidir = (...args) => simplificar(api.decidir(...args));
const registrar = (...args) => simplificar(api.registrar(...args));

const parametros = {
  objetivo: 'Conferir a procedência da noiva fictícia',
  ramo: 'Vale',
  recorte: '1880–1900, Distrito do Vale fictício',
  temas,
};

function anotacao(id, resultado, extras = {}) {
  return { id, resultado, nota: 'Conferida a leitura no exemplo', fonte: 'Livro B, folha 17', ...extras };
}

function filaManual() {
  const reg = readFileSync(resolve(raiz, 'referencias/11-operacao.md'), 'utf8');
  return JSON.parse(reg.split('```json')[1].split('```')[0]);
}

function refPython(cenarios) {
  const comando = spawnSync('python3', ['-B', '-c', `
import datetime
import json
from pathlib import Path
import sys
import tempfile
sys.path.insert(0, "ferramentas")
import estrategias, orquestrar

class Relogio(datetime.datetime):
    @classmethod
    def now(cls):
        return cls.fromtimestamp(1739358000)

orquestrar.datetime.datetime = Relogio
respostas = []
for cenario in json.load(sys.stdin):
    with tempfile.TemporaryDirectory() as pasta:
        pasta = Path(pasta)
        opcoes = cenario.get("opcoes")
        fila = cenario.get("fila")
        try:
            if opcoes:
                fila = estrategias.gerar(**opcoes)
        except ValueError as erro:
            respostas.append({"erro": str(erro)})
            continue
        (pasta / "fila.json").write_text(json.dumps(fila), encoding="utf8")
        diario = pasta / "decisoes.jsonl"
        if "registros" in cenario:
            diario.write_text("\\n".join(json.dumps(e) for e in cenario["registros"]), encoding="utf8")
        passos = []
        for passo in cenario.get("passos", []):
            try:
                if "entrada" in passo:
                    entrada = passo["entrada"]
                    orquestrar.registrar(pasta, entrada["id"], entrada["resultado"], entrada["nota"],
                        entrada.get("fonte", ""), entrada.get("controle", ""), entrada.get("revisao", ""))
                    passos.append(list(orquestrar.ler_jsonl(diario))[-1])
                else:
                    passos.append(orquestrar.decidir(pasta, **passo))
            except ValueError as erro:
                passos.append({"erro": str(erro)})
        respostas.append({"fila": fila, "passos": passos})
print(json.dumps({
    "temas": estrategias.TEMAS, "resultados": orquestrar.RESULTADOS, "cenarios": respostas,
}, ensure_ascii=False))
`], { cwd: raiz, input: JSON.stringify(cenarios), encoding: 'utf8' });
  assert.ifError(comando.error);
  assert.equal(comando.status, 0, comando.stderr);
  return JSON.parse(comando.stdout);
}

function executar(cenario) {
  let fila = cenario.fila;
  try {
    if (cenario.opcoes) fila = gerar(cenario.opcoes);
  } catch (erro) {
    return { erro: erro.message };
  }
  const registros = (cenario.registros ?? []).slice();
  const passos = [];
  for (const passo of cenario.passos ?? []) {
    try {
      if (passo.entrada) {
        const evento = registrar(fila, registros, passo.entrada);
        registros.push(evento);
        passos.push(evento);
      } else {
        passos.push(decidir(fila, registros, passo.limite, passo.ramo));
      }
    } catch (erro) {
      passos.push({ erro: erro.message });
    }
  }
  return { fila, passos };
}

test('gera as estratégias da referência em script clássico sem Node ou acesso ao disco', () => {
  assert.equal(typeof contexto.require, 'undefined');
  const retorno = api.gerar(parametros);
  assert.equal(retorno.then, undefined);
  assert.equal(retorno.tarefas[0].id, 'acervo');
  assert.equal(retorno.tarefas[1].apos, 'acervo');
  assert.equal(retorno.tarefas.length, 28);
  assert.ok(!gerar({ ...parametros, temas: ['casamento'] }).tarefas.some(tarefa => tarefa.id === 'norma'));
  const cenarios = [
    ...temas.map(tema => ({ opcoes: { ...parametros, temas: [tema] }, passos: [{}] })),
    { opcoes: parametros, passos: [{}, { limite: 1 }] },
    { opcoes: { ...parametros, temas: ['inexistente'] } },
    { opcoes: { ...parametros, vinculos: ['paroquia=exterior', 'exterior=paroquia'] } },
    { opcoes: { ...parametros, vinculos: ['original=nao-existe'] } },
    { opcoes: { ...parametros, vinculos: ['original='] } },
    { opcoes: { ...parametros, vinculos: ['original=paroquia', 'original=exterior'] } },
  ];
  const python = refPython(cenarios);
  assert.deepEqual(temas, python.temas);
  assert.deepEqual(resultados, python.resultados);
  assert.deepEqual(cenarios.map(executar), python.cenarios);
});

test('compara todos os campos após conflito, revisão, suspensão e reabertura em cadeia', () => {
  const cenarios = [
    {
      opcoes: { ...parametros, vinculos: ['exterior=original,paroquia', 'saida=exterior'] },
      passos: [
        {}, { entrada: anotacao('acervo', 'pista') }, {},
        { entrada: anotacao('original', 'conflito') }, {},
        { entrada: anotacao('exterior', 'inspecionar') },
        { entrada: anotacao('paroquia', 'inspecionar') }, {},
        { entrada: anotacao('paroquia', 'confirmado') },
        { entrada: anotacao('paroquia', 'confirmado', { revisao: 'Ato e controle' }) }, {},
        { entrada: anotacao('exterior', 'inspecionar') },
        { entrada: anotacao('exterior', 'confirmado', { revisao: 'Ato e verso' }) },
        { entrada: anotacao('saida', 'inspecionar') },
        { entrada: anotacao('saida', 'confirmado', { revisao: 'Ato e segunda imagem' }) }, {},
        { entrada: anotacao('paroquia', 'reabrir', { fonte: '' }) }, {},
        { entrada: anotacao('saida', 'inspecionar') },
      ],
    },
    {
      opcoes: parametros,
      passos: [
        { entrada: anotacao('acervo', 'pista', { fonte: '' }) },
        { entrada: anotacao('acervo', 'pista') },
        { entrada: anotacao('acervo', 'pista') },
        { entrada: anotacao('original', 'suspenso') }, { limite: 10 },
        { entrada: anotacao('folhear', 'pista') },
        { entrada: anotacao('folhear', 'dispensado', { fonte: '' }) }, {},
        { entrada: anotacao('original', 'reabrir') }, { ramo: 'VALE', limite: 1 },
        { entrada: anotacao('original', 'negativo') },
        { entrada: anotacao('original', 'negativo', { controle: 'Ato 7 comprovado no mesmo recorte' }) }, {},
      ],
    },
  ];
  const real = cenarios.map(executar);
  assert.deepEqual(real, refPython(cenarios).cenarios);
  assert.deepEqual(real[0].passos.at(-2).invalidados, { exterior: 'paroquia', saida: 'paroquia' });
  assert.ok(real[1].passos[4].bloqueios_a_rever.includes('folhear'));
});

test('mantém foco, vias alternativas, ordem do lote e importação de decisões incompletas', () => {
  const fila = filaManual();
  const [origem] = fila.tarefas;
  fila.tarefas.push(
    { ...origem, id: 'irmao', ramo: 'Externo', pergunta: 'Irmão?', canal: ' FamilySearch ', impacto: 2 },
    { ...origem, id: 'jornal', ramo: 'Externo', pergunta: 'Aviso?', canal: 'imprensa', impacto: 1 },
  );
  fila.tarefas.find(tarefa => tarefa.id === 'origem').ramo = 'Externo';
  const cenarios = [
    { fila, passos: [{}, { ramo: 'eXTERNO' }, { ramo: 'inexistente' }, { limite: 0 }] },
    { fila, registros: [{ id: 'ato', resultado: 'suspenso' }], passos: [{}, { ramo: 'Externo' }] },
    { fila, registros: [{ id: 'ato', resultado: 'bloqueado' }], passos: [
      {}, { entrada: anotacao('bat', 'inconclusivo') },
      { entrada: anotacao('jornal', 'dispensado', { fonte: '' }) },
      {},
    ] },
    { fila, registros: [{ id: 'ato', resultado: 'inspecionar' }], passos: [
      {}, { entrada: anotacao('ato', 'refutado', { revisao: 'Ato integral' }) }, {},
    ] },
    { fila, registros: [{ id: 'desconhecido', resultado: 'inspecionar' }], passos: [{}] },
  ];
  assert.deepEqual(cenarios.map(executar), refPython(cenarios).cenarios);
  assert.equal(decidir(fila, [{ id: 'ato', resultado: 'bloqueado' },
    { id: 'bat', resultado: 'inconclusivo' }, { id: 'jornal', resultado: 'dispensado' },
    { id: 'irmao', resultado: 'dispensado' }]).decisao, 'avaliar_rotas');
});

test('valida duplicatas, pré-requisitos e normalização de caixa do legado', () => {
  const base = filaManual();
  const primaria = base.tarefas[0];
  const cenarios = [
    { fila: { ...base, tarefas: [...base.tarefas, { ...primaria, id: 'duplicada' }] }, passos: [{}] },
    { fila: { ...base, tarefas: [...base.tarefas, primaria] }, passos: [{}] },
    { fila: { ...base, tarefas: [{ ...primaria, apos: 'ausente' }] }, passos: [{}] },
    { fila: { ...base, tarefas: [{ ...primaria, depende: primaria.id }] }, passos: [{}] },
    { fila: { ...base, tarefas: [{ ...primaria, qualquer: [] }] }, passos: [{}] },
    { fila: { ...base, tarefas: [{ ...primaria, estrategia: 'indefinida' }] }, passos: [{}] },
    { fila: { ...base, tarefas: [{ ...primaria, impacto: 7 }] }, passos: [{}] },
    { fila: { ...base, tarefas: [{ ...primaria, canal: '  Straße   Civil  ', ramo: 'Straße' }] },
      passos: [{ ramo: 'STRASSE' }] },
  ];
  assert.deepEqual(cenarios.map(executar), refPython(cenarios).cenarios);
});

test('cada chamada mantém a matriz e o histórico intactos, inclusive IDs especiais', () => {
  const fila = gerar(parametros);
  fila.tarefas[0].id = '__proto__';
  for (const tarefa of fila.tarefas.slice(1)) tarefa.apos = '__proto__';
  const registros = [{ id: '__proto__', resultado: 'inspecionar', fonte: { detalhe: 'Livro C' } }];
  const congelar = valor => {
    for (const item of Object.values(valor)) if (item && typeof item === 'object') congelar(item);
    return Object.freeze(valor);
  };
  congelar(fila);
  congelar(registros);
  const retorno = api.decidir(fila, registros);
  retorno.revisoes[0].evidencia.fonte.detalhe = 'alterado';
  assert.equal(registros[0].fonte.detalhe, 'Livro C');
  const evento = registrar(fila, registros, anotacao('__proto__', 'confirmado', { revisao: 'Registro' }));
  assert.match(evento.data, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
  assert.equal(registros.length, 1);
  assert.equal(decidir(fila, [...registros, evento]).concluidas.__proto__, 'confirmado');
});

test('suspensão em outra campanha bloqueia consulta, revisão e registro até a reabertura na origem', () => {
  const origem = filaManual(), outra = filaManual();
  origem.tarefas[0].canal = '  Straße  CIVIL ';
  outra.tarefas[0].canal = 'STRASSE civil';
  outra.tarefas.push({ ...outra.tarefas[0], id: 'livre', canal: 'Arquivo', pergunta: 'Há cópia?' });
  const log = [anotacao('ato', 'suspenso')];
  function canais() {
    return simplificar(api.suspensoes([{ fila: origem, registros: log }, { fila: outra, registros: [] }]));
  }
  assert.deepEqual(canais(), ['strasse civil']);
  const pendente = decidir(outra, [], 3, null, canais());
  assert.equal(pendente.condicionais.ato, 'canal suspenso');
  assert.deepEqual(pendente.lote.map(t => t.id), ['livre']);
  assert.throws(() => registrar(outra, [], anotacao('ato', 'pista'), canais()), /suspenso/);
  const inspecao = [anotacao('ato', 'inspecionar')];
  assert.deepEqual(decidir(outra, inspecao, 3, null, canais()).revisoes, []);
  assert.throws(() => registrar(outra, inspecao, anotacao('ato', 'confirmado', { revisao: 'Verso' }), canais()), /suspenso/);
  assert.equal(registrar(outra, [], anotacao('livre', 'pista'), canais()).id, 'livre');
  log.push(registrar(origem, log, anotacao('ato', 'reabrir'), canais()));
  assert.deepEqual(canais(), []);
  assert.equal(registrar(outra, [], anotacao('ato', 'pista'), canais()).id, 'ato');
  log.push(registrar(origem, log, anotacao('ato', 'bloqueado'), canais()));
  assert.deepEqual(canais(), []);
  assert.equal(decidir(outra, [], 3, null, canais()).lote.length, 2);
});

test('o seletor de tarefas por ramo inclui os pré-requisitos e preserva a ordem original', () => {
  const fila = filaManual();
  fila.tarefas[2].ramo = 'Externo';
  const tarefas = simplificar(api.tarefasDoRamo(fila, 'externo'));
  assert.deepEqual(tarefas.map(t => t.id), ['ato', 'origem']);
  assert.deepEqual(simplificar(api.tarefasDoRamo(fila, null)).map(t => t.id), ['ato', 'bat', 'origem']);
  assert.throws(() => api.tarefasDoRamo(fila, 'ausente'), /Ramo/);
});
