'use strict';
globalThis.Projecao=(()=>{
 function preparar(projeto,privado){
  const padrao=Nucleo.preparar(projeto.dados,privado);
  if(!projeto.perfil)return padrao;
  const {dados,editorial}=Perfil.paraPublico(projeto.perfil,privado?'privada':'familiar');
  const problemas=Nucleo.conferir(dados).erros;
  if(problemas.length)throw Error(problemas.join('\n'));
  const anteriores=dados.grafias_reservadas_anteriores??[];
  delete dados.grafias_reservadas_anteriores;
  dados.edicao=privado?'Privada':'Familiar';
  dados.assinatura=editorial.assinatura;
  dados.editorial={quadros:editorial.quadros,bandeiras:editorial.bandeiras,data:editorial.data};
  dados.grupos=editorial.grupos.map(g=>({pais:g.country,tema:g.heading,flags:g.countries,
   intro:g.chap+' · '+g.desc,lista:g.items.map(([id])=>id)}));
  for(const [i,c] of dados.livro.entries())c.ramo=editorial.ramos[i];
  const refs=new Map(editorial.referencias.map(r=>[r.id,r]));
  for(const f of dados.documentos){
   const r=refs.get(f.id);
   if(r){f.titulo_curto=r.titulo;f.localizador=r.nota;if(r.link)f.link=r.link}
  }
  for(const p of dados.pessoas){
   const par=Object.hasOwn(editorial.pares,p.id)&&editorial.pares[p.id];
   if(par)p.nome_paralelo={...p.nome_paralelo,nome:Array.isArray(par)?par[1]:par,
    rotulo:Array.isArray(par)?par[0]:'Registro'};
  }
  if(!privado)Nucleo.conferirNomes(dados,projeto.dados.pessoas,[
   ...anteriores,...(projeto.dados.grafias_reservadas_anteriores??[]),
  ]);
  return {dados,avisos:['Perfil revisado · '+editorial.data,...padrao.avisos]};
 }
 return {preparar};
})();
