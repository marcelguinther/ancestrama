'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { exemplo } = require('./perfil.cjs');
require('../src/projecao.js');
require('../src/reconciliar.js');

function amostra() {
  const citacao = {doc:'b', papel:'apoio', trecho:'No dia seis', localizador:'Livro 2, folha 18',
    origem:'OrigemParticular', informante:'InformanteParticular'};
  return {raiz:'p',pessoas:[{id:'p', nome:'Ana do Campo', vivo:false, nasc:{
    ano:1891, texto:'Maio de 1891', nivel:'provavel', docs:['b','o'],
    afirmacoes:[
      {campo:'data', texto:'6 de maio', nivel:'provado', motivo:'Ato contemporâneo.', revisado_circulacao:true,
        citacoes:[citacao]},
      {campo:'local', texto:'LugarIncerto', nivel:'pista', motivo:'Apenas o índice.',
        proximo:'Verificar imagem.', citacoes:[{...citacao,doc:'o',papel:'contexto',trecho:'NotaParticular'}]}
    ]}}],
    documentos:[{id:'b',titulo:'Registro de 1891',onde:'Livro 2, folha 18',lido:'No dia seis'},
      {id:'o',titulo:'Índice particular',privado:true}],
    livro:[{titulo:'Uma data',texto:['Um registro fictício.'],fontes:['b'],pessoas:['p']}]};
}
module.exports = {amostra};
if (require.main === module) {
  test('data e lugar têm graus distintos e somente trechos revistos circulam', () => {
    const base=amostra(), antes=structuredClone(base);
    const f=Nucleo.preparar(base).dados;
    assert.deepEqual(f.pessoas[0].nasc.afirmacoes.map(a=>a.nivel),['provado']);
    assert.doesNotMatch(JSON.stringify(f),/Particular|LugarIncerto/);
    assert.deepEqual(Nucleo.conferir(f).erros,[]);
    assert.deepEqual(Nucleo.preparar(base,true).dados.pessoas,antes.pessoas);
    assert.deepEqual(base,antes);
  });
  test('a referência restante deve apoiar o fato e ter revisão', () => {
    const base=amostra(), ev=base.pessoas[0].nasc;
    ev.nivel='provado';ev.afirmacoes.pop();
    assert.equal(Nucleo.preparar(base).dados.pessoas[0].nasc.nivel,'provado');
    ev.afirmacoes[0].revisado_circulacao=false;
    assert.equal(Nucleo.preparar(base).dados.pessoas[0].nasc.nivel,'pista');
    ev.afirmacoes[0].citacoes[0].papel='contraria';
    assert.throws(()=>Nucleo.preparar(base),/apoio/);
  });
  test('cópias do mesmo ato, papéis e referências inválidos', () => {
    const base=amostra(), a=base.pessoas[0].nasc.afirmacoes[0];
    a.citacoes.push({...a.citacoes[0],doc:'o'});
    assert.match(Nucleo.conferir(base).avisos.join(' '),/mesma origem/);
    assert.equal(Nucleo.preparar(base).dados.pessoas[0].nasc.afirmacoes,undefined);
    for(const mudanca of [{papel:'inexistente'},{localizador:''},{origem:''},{doc:'desconhecida'}]){
      a.citacoes[1]={...a.citacoes[0],...mudanca};
      assert.throws(()=>Nucleo.preparar(base),/citação inválida/);
    }
  });
  test('reabre só as afirmações dependentes e conserva o histórico no ZIP', async () => {
    const base=amostra(), projeto=await Projeto.novo(base), corrigida=structuredClone(base);
    corrigida.documentos[0].lido='No dia sete';
    Nucleo.reabrirAfirmacoes(base,corrigida);
    const ev=corrigida.pessoas[0].nasc;
    assert.equal(ev.afirmacoes[0].rever,true);
    assert.equal(ev.afirmacoes[1].rever,undefined);
    assert.equal(ev.afirmacoes[0].nivel,'pista');
    assert.doesNotMatch(JSON.stringify(Nucleo.preparar(corrigida).dados),/No dia seis/);
    const r=Reconciliar.comparar(base,corrigida);
    assert.deepEqual(r.afirmacoes_a_rever,[{pessoa:'p',evento:'nasc',campo:'data'}]);
    assert.equal(r.capitulos_a_reler.length,1);
    const zip=await Projeto.salvar(projeto,corrigida);
    const volta=await Projeto.abrir([new File([zip],'novo.zip')]);
    assert.equal(volta.manifesto.versao,2);
    assert.deepEqual(volta.dados, corrigida);
    assert.deepEqual((await Projeto.anterior(volta)).dados,base);
  });
  test('perfil revisto com referências filtradas recusa recorte desatualizado', async () => {
    for(const desatualizado of [true,false]){
      const {arquivos,chave}=exemplo(2,({matriz,familiar,privada})=>{
        for(const alvo of [matriz,privada]){
          alvo.pessoas[0].nasc={ano:1890,nivel:'provado',docs:['livro','oculto']};
          alvo.documentos.push({id:'oculto',titulo:'Registro de acesso restrito',privado:true});
          alvo.pessoas.push({id:'j',nome:'Teste Jovem',nasc:{ano:2007},morte:{texto:'Em dúvida'}});
        }
        Object.assign(familiar,Nucleo.preparar(matriz).dados);
        familiar.capa.privada=false;
        if(desatualizado) familiar.pessoas[0].nasc.nivel='provado';
      });
      const abrir=()=>Projeto.abrir([new File([fflate.zipSync(arquivos)],'p.zip')],chave);
      if(desatualizado) await assert.rejects(abrir(),/recorte familiar/);
      else {
        const p=await abrir();
        assert.doesNotMatch(JSON.stringify(Projecao.preparar(p,false).dados),/Teste Jovem|Registro de acesso restrito/);
        assert.match(JSON.stringify(Projecao.preparar(p,true).dados),/Teste Jovem/);
      }
    }
  });
}

if (require.main === module) test('mudança de imagem, ano ou filiação invalida só a conclusão correspondente', () => {
  const original = amostra(), p = original.pessoas[0];
  original.pessoas.push({id:'m', nome:'Maria'}, {id:'n',nome:'Nina'});
  p.mae='m';
  p.ligacao_mae={docs:['b'],nivel:'provado',afirmacoes:[{...p.nasc.afirmacoes[0],campo:'vinculo'}]};
  for(const tipo of ['imagem','ano','mae']){
    const atual=structuredClone(original), ficha=atual.pessoas[0];
    if(tipo==='imagem') atual.documentos[0].imagem='troca.jpg';
    if(tipo==='ano') ficha.nasc.ano=1900;
    if(tipo==='mae') ficha.mae='n';
    Nucleo.reabrirAfirmacoes(original,atual);
    assert.equal(!!ficha.nasc.afirmacoes[0].rever,tipo!=='mae');
    assert.equal(!!ficha.ligacao_mae.afirmacoes[0].rever,tipo!=='ano');
    assert.equal(ficha.nasc.afirmacoes[1].rever,undefined);
  }
});
