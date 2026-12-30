// Atualização em três vias. O recorte de circulação já revisto é uma entrada própria.
// Não copiar uma matriz inteira para nenhuma edição de apresentação.
'use strict';
globalThis.Atualizar=(()=>{
 const tipos=['familiar','privada'],lados=['pai','mae'];
 const campoHistorico='grafias_reservadas_anteriores';
 const ficha=new Set(('nome pai mae ligacao_pai ligacao_mae sexo vivo privado privada reservado nasc morte origem conjuges fatos '+
   'origemMapa notaOrigem nome_paralelo grafias resumo outros_nomes evidencia_historica distante duvidas variantes_busca').split(' '));
 const camposPublicos=new Set('nome pai mae ligacao_pai ligacao_mae nasc morte sexo origem conjuges fatos resumo'.split(' '));
 const negar=(ok,msg)=>{if(!ok)throw Error(msg)};
 const chaves=(a,b)=>new Set([...Object.keys(a),...Object.keys(b)]);
 function igual(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&igual(a[k],b[k]));
 }
 const oculta=p=>p.reservado||Nucleo.reservado(p);
 function indice(ps){
  negar(Array.isArray(ps)&&ps.length,'Faltam as pessoas da edição.');
  const mapa=new Map();
  for(const p of ps){
   negar(typeof p?.nome==='string'&&p.nome.trim(),'Confira os nomes das pessoas.');
   negar(typeof p.id==='string'&&p.id.trim()&&!mapa.has(p.id),'Confira os identificadores únicos das pessoas.');
   mapa.set(p.id,p);
  }
  return mapa;
 }
 function validarTexto(x){
  if(typeof x==='string'){
   negar(!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x)&&!/(?:[a-z]+:\/\/|(?:javascript|data|file|mailto|tel):|(?:^|\s)(?:\.\.\/|\/Users\/|[a-z]:\\))/i.test(x),'Revise marcações, caminhos e links nos dados novos.');
  }else if(x&&typeof x==='object'){
   for(const [k,v] of Object.entries(x)){
    negar(!['__proto__','constructor','prototype','imagem','foto','src','link','url','comparar','anexo','revisado_circulacao'].includes(k),'Alteração de mídia ou campo incompatível. Faça uma revisão editorial.');
    validarTexto(v);
   }
  }
 }
 function seguro(k,v,docs,locais){
  if(v==null)return;
  const evento='ano lugar texto docs nivel aprox',campos={nasc:evento,morte:evento,fatos:evento,
   ligacao_pai:'nivel docs porque',ligacao_mae:'nivel docs porque',origem:'codigo nota docs'};
  if(k==='fatos'||k==='conjuges')negar(Array.isArray(v),'Confira a lista da ficha.');
  for(const obj of Array.isArray(v)?v:[v]){
   if(!Object.hasOwn(campos,k)){
    negar(['boolean','string','number'].includes(typeof obj),'Valor fora do modelo da ficha.');
    continue;
   }
   negar(obj&&typeof obj==='object'&&!Array.isArray(obj),'Revise a estrutura do fato ou vínculo.');
   for(const [campo,valor] of Object.entries(obj)){
    negar(campos[k].split(' ').includes(campo),'Há campos ou anotações que precisam de revisão antes da circulação.');
    if(campo==='docs')negar(Array.isArray(valor)&&valor.every(id=>docs.has(id)),'A ficha depende de uma fonte reservada ou ausente.');
    else negar(valor==null||['boolean','string','number'].includes(typeof valor),'Revise a estrutura do campo.');
    if(campo==='lugar'&&valor)negar(locais.has(valor),'O local não está no recorte familiar.');
   }
  }
 }
 function conferirHistorico(antes,depois){
  const historico=Nucleo.preservarNomesReservados(antes,{pessoas:depois.pessoas})[campoHistorico]??[];
  const declarado=depois[campoHistorico];
  const erro='O histórico de grafias reservadas diverge das fichas desta revisão.';
  if(declarado===undefined){
   // Matrizes antigas podem não declarar o histórico. Ainda assim filtre as grafias derivadas.
   negar(antes[campoHistorico]===undefined,erro);
  }else{
   const grafias=new Set(declarado);
   negar((grafias.size===declarado.length||igual(declarado,antes[campoHistorico]))&&
    grafias.size===historico.length&&historico.every(nome=>grafias.has(nome)),erro);
  }
  return historico;
 }
 function planejar(a,nova){
  const m=a.matriz,antes=indice(m.pessoas),depois=indice(nova.pessoas);
  negar(nova.raiz===m.raiz&&depois.has(m.raiz),'Use uma revisão da mesma matriz, com a mesma raiz.');
  const erros=Nucleo.conferir(nova).erros;
  negar(!erros.length,'Matriz com pendências. Confira os vínculos, IDs e evidências no projeto privado.');
  for(const k of chaves(m,nova))if(!['pessoas','livro',campoHistorico].includes(k))
   negar(igual(m[k],nova[k]),'Esta prova aceita mudanças em pessoas e parágrafos. Revise as demais alterações separadamente.');
  const historico=conferirHistorico(m,nova);
  const edicoes={},mapas={};
  for(const t of tipos){
   const d=edicoes[t]=structuredClone(a.edicoes[t].d),priv=t==='privada';
   negar(d.raiz===m.raiz&&((d.capa?.privada!==undefined&&d.capa.privada===priv)||d.edicao===(priv?'Privada':'Familiar'))&&
    (d.capa?.privada===undefined||d.capa.privada===priv)&&(d.edicao===undefined||d.edicao===(priv?'Privada':'Familiar')),'Raiz ou público do recorte incompatível.');
   mapas[t]=indice(d.pessoas);
   negar([...mapas[t].keys()].every(id=>antes.has(id))&&(!priv||mapas[t].size===antes.size),'Identificadores incompatíveis entre matriz e apresentação.');
  }
  const docs=new Set((edicoes.familiar.documentos||[]).filter(x=>!x.privado&&!x.privada).map(x=>x.id));
  for(const doc of m.documentos||[])if(doc.privado||doc.privada)docs.delete(doc.id);
  const locais=new Set((edicoes.familiar.lugares||[]).filter(x=>!x.privado&&!x.privada).map(x=>x.id));
  const editorial=['quadros','ramos','grupos','links','pares','assinatura'].map(k=>a.perfil?.[k]);
  const mudancas=[],capitulos=[],sigilo=[],publicado=[],novos=new Set();
  for(const [id,p] of antes){
   const q=depois.get(id);
   negar(q,'Não remova nem renumere pessoas nesta prova.');
   negar(Boolean(oculta(p))===Boolean(oculta(q))&&['vivo','privado','privada','reservado'].every(k=>p[k]===q[k]),'Mudança de privacidade exige nova revisão dos dois recortes.');
   if(oculta(p)||!mapas.familiar.has(id)||mapas.familiar.get(id).nome!==p.nome)sigilo.push({...p,vivo:true},{...q,vivo:true});
  }
  const reservadasNovas=new Set();
  for(const [id,p] of depois)if(!antes.has(id)){
   negar(/^[\p{L}\p{N}_.-]{1,100}$/u.test(id)&&!['__proto__','constructor','prototype'].includes(id),'Confira o ID da nova pessoa.');
   novos.add(id);
   const privada={id};edicoes.privada.pessoas.push(privada);mapas.privada.set(id,privada);
   if(oculta(p)){reservadasNovas.add(id);sigilo.push({...p,vivo:true});continue}
   const familiar={id};edicoes.familiar.pessoas.push(familiar);mapas.familiar.set(id,familiar);
  }
  for(const [id,q] of depois){
   const p=antes.get(id)||{id},f=mapas.familiar.get(id),r=mapas.privada.get(id);
   const delta=[...chaves(p,q)].filter(k=>!igual(p[k],q[k]));
   if(!delta.length)continue;
   mudancas.push({id,campos:delta});
   for(const lado of lados)if(delta.includes(lado)||delta.includes('ligacao_'+lado)){
    const campo='ligacao_'+lado,v=q[campo];
    for(const alvo of [f,r])if(alvo)negar(igual(alvo[lado],p[lado])&&igual(alvo[campo],p[campo]),'O ascendente ou sua evidência difere neste recorte.');
    if(q[lado]){
     negar(v?.nivel,'Confirme o nível de evidência da nova relação.');
     if(delta.includes(lado)&&igual(v,p[campo])){
      const prova=v.docs?.some(idDoc=>{
       const ids=nova.documentos?.find(x=>x.id===idDoc)?.pessoas;
       return ids?.includes(id)&&ids.includes(q[lado]);
      });
      negar(prova,'Revise a evidência antes de substituir o ascendente.');
     }
    }else negar(!v,'Remova a evidência do vínculo retirado.');
   }
   for(const k of delta){
    negar(ficha.has(k),'Campo novo incompatível com o perfil. Revise a ficha.');
    validarTexto(q[k]);
    const aplicar=obj=>{
     negar(igual(obj[k],p[k]),'O campo '+k+' tem um recorte próprio. Faça uma revisão editorial antes de substituí-lo.');
     if(Object.hasOwn(q,k))obj[k]=structuredClone(q[k]);else delete obj[k];
    };
    aplicar(r);
    if(!f||oculta(q)&&!['pai','mae','ligacao_pai','ligacao_mae'].includes(k))continue;
    if(!novos.has(id)&&!oculta(q))negar(f.nome===p.nome||f.nome===q.nome,'Revise a ficha com identidade divergente no recorte familiar.');
    if(novos.has(id)&&['vivo','evidencia_historica','privado','privada','reservado'].includes(k))continue;
    negar(camposPublicos.has(k),'O campo '+k+' requer revisão de circulação própria.');
    if(k==='nome'&&!novos.has(id)){
     negar(!a.perfil?.pares?.[id],'Revise as grafias editoriais antes de trocar o nome.');
    }
    if(lados.includes(k)&&q[k])negar(mapas.familiar.has(q[k]),'O novo vínculo aponta para uma ficha reservada. Revise o recorte.');
    if(k==='conjuges'&&q[k])negar(q[k].every(x=>mapas.familiar.has(x)),'O novo vínculo conjugal exige revisão de circulação.');
    seguro(k,q[k],docs,locais);
    publicado.push(q[k]);aplicar(f);
   }
  }
  const livro=m.livro||[];
  negar((nova.livro||[]).length===livro.length,'Mudança no número de capítulos exige nova composição editorial.');
  for(const [i,cap] of livro.entries()){
   const c=nova.livro[i];
   for(const k of chaves(cap,c))if(k!=='texto')negar(igual(c[k],cap[k]),'Só o texto dos parágrafos pode mudar nesta prova.');
   negar(c.texto?.length===cap.texto?.length,'A estrutura dos parágrafos mudou.');
   for(const [j,antigo] of (cap.texto||[]).entries()){
    const texto=c.texto[j];if(antigo===texto)continue;
    negar(typeof texto==='string'&&texto.length>1&&texto.length<=4000&&texto===texto.trim().replace(/\s+/gu,' '),'Revise o parágrafo proposto.');
    validarTexto(texto);
    for(const t of tipos){
     const alvo=edicoes[t].livro[i];
     negar(alvo?.titulo===cap.titulo&&alvo.texto?.[j]===antigo,'O parágrafo tem uma versão própria por público. Revise os recortes.');
     alvo.texto[j]=texto;
    }
    capitulos.push({i,j,antigo,texto});publicado.push(texto);
   }
  }
  Nucleo.conferirNomes(publicado,sigilo,historico);
  for(const t of tipos){
   const d=edicoes[t];
   // Não transformar divergências pré-existentes de um leitor histórico em novas evidências.
   const anteriores=new Set(Nucleo.conferir(a.edicoes[t].d).erros);
   negar(Nucleo.conferir(d).erros.every(e=>anteriores.has(e)),'A atualização deixou referências inválidas na edição '+t+'.');
   for(const {id,campos} of mudancas)if(!novos.has(id)&&campos.includes('nome')){
    const nome=antes.get(id).nome;
    const textos=[editorial,d.livro,d.documentos,d.capa,d.pessoas.map(({nome,...outros})=>outros)];
    try{Nucleo.conferirNomes(textos,[{vivo:true,nome}])}
    catch{throw Error('O nome anterior ainda aparece em textos ou documentos. Revise as menções.')}
   }
  }
  if(reservadasNovas.size)Nucleo.conferirNomes([edicoes.familiar,editorial],[...reservadasNovas].map(id=>({...depois.get(id),vivo:true})));
  Nucleo.conferirNomes(editorial,[],historico);
  Acervo.proteger({...nova,[campoHistorico]:historico},edicoes.familiar);
  return {edicoes,mudancas,capitulos,novos:novos.size};
 }
 return {planejar};
})();
