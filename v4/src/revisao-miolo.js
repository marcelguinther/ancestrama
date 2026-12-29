'use strict';
globalThis.RevisaoMiolo=(()=>{
 const {el,campo,botao,acao}=Oficina;
 function montar(det,a,invalidar){
  const textos=new Map(),fotos=new Map(),livro=a.matriz.livro;
  const secao=nome=>{const d=el(det,'details','','miolo');el(d,'summary',nome);return d};
  const opcoes=livro.map((c,i)=>[i,(Array.isArray(c.texto)?c.texto:[]).map((s,j)=>[j,s]).filter(([j,s])=>
   ['familiar','privada'].every(t=>{
    const alvo=a.edicoes[t].d.livro[i];return alvo?.titulo===c.titulo&&alvo.texto?.[j]===s;
   }))]).filter(([,pars])=>pars.length);
  const texto=secao('Texto dos capítulos'),foto=secao('Fotos dos capítulos');
  const lista=el(det,'div','','pendenciasMiolo');lista.setAttribute('aria-live','polite');
  function listar(){
   lista.replaceChildren();
   for(const m of [textos,fotos])for(const [chave,v] of m){
    const item=el(lista,'div');
    const qual=m===textos?'Parágrafo '+(v.j+1):v.campo==='comparar'?'Segunda foto':'Foto';
    el(item,'strong','Cap. '+(v.i+1)+' · '+qual);
    el(item,'small',m===textos||v.ambas?'Nas duas edições':'Somente na edição privada');
    if(m===textos){
     el(item,'small',v.valor);
     botao(item,'Revisar parágrafo',()=>{
      if(pendente)throw Error('Aplique ou descarte o parágrafo em edição.');
      texto.open=true;cap.value=String(v.i);escolher();par.value=String(v.j);mostrar();novo.focus();
     });
    }else{
     const im=el(item,'img','','fotoRascunho');im.src=v.foto.src;im.alt='Substituta do capítulo '+(v.i+1);
    }
    botao(item,'Remover alteração',()=>{invalidar();m.delete(chave);listar();if(m===textos&&!pendente)mostrar()});
   }
  }
  el(texto,'small','Só aparecem parágrafos iguais nos dois livros e na matriz. O PDF ganha páginas quando o texto ultrapassa a coluna.');
  const cap=campo(texto,'Capítulo a revisar',String(opcoes[0]?.[0]),'select',opcoes.map(([i])=>[i,(i+1)+' · '+livro[i].titulo]));
  const par=campo(texto,'Parágrafo a revisar','','select'),novo=campo(texto,'Novo texto','','textarea');
  novo.rows=7;novo.maxLength=4000;
  const cont=el(texto,'small');
  let pendente=false;
  const chave=()=>cap.value+'-'+par.value;
  const original=()=>livro[+cap.value].texto[+par.value];
  const atual=()=>textos.get(chave())?.valor??original();
  function contar(){
   pendente=novo.value!==atual();cap.disabled=par.disabled=!opcoes.length||pendente;
   cont.textContent=novo.value.length+' de 4.000 caracteres';
  }
  function mostrar(){if(opcoes.length){novo.value=atual();contar()}}
  function escolher(){
   par.replaceChildren();
   for(const [j] of opcoes.find(([i])=>i===+cap.value)?.[1]||[])par.add(new Option(String(j+1),String(j)));
   mostrar();
  }
  cap.onchange=escolher;par.onchange=mostrar;novo.oninput=()=>{invalidar();contar()};
  botao(texto,'Usar este texto',()=>{
   invalidar();
   const valor=novo.value.normalize('NFC').trim().replace(/\s+/gu,' ');
   if(valor.length<2||valor.length>4000)throw Error('Revise o tamanho do parágrafo.');
   if(valor===original())textos.delete(chave());
   else textos.set(chave(),{i:+cap.value,j:+par.value,valor});
   mostrar();listar();
  });
  botao(texto,'Desfazer digitação',mostrar);
  texto.hidden=!opcoes.length;escolher();
  const alvos=Fotos.alvos(a);foto.hidden=!alvos.length;
  el(foto,'small','Escolha outra reprodução da mesma cena. A legenda e o crédito permanecem. Uma foto usada também em outra fonte é mantida lá.');
  const alvo=campo(foto,'Capítulo com foto','0','select',alvos.map(({i,campo,titulo},k)=>[k,(i+1)+' · '+titulo+(campo==='comparar'?' · 2ª foto':'')]));
  const qual=()=>alvos[+alvo.value];
  const imagens=el(foto,'div','','duplaFoto');
  const antes=el(imagens,'img'),depois=el(imagens,'img');
  antes.alt='Foto aprovada';depois.alt='Foto substituta';
  const legenda=el(foto,'small');
  const entrada=campo(foto,'Foto substituta (JPEG ou PNG)','','file');entrada.accept='image/jpeg,image/png';
  const destino=campo(foto,'Aplicar em','privada','select',[['privada','Somente na edição privada'],['ambas','Nas duas edições']]);
  const publico=el(foto,'strong');publico.setAttribute('aria-live','polite');
  const status=el(foto,'small');status.setAttribute('role','status');
  const confirma=el(foto,'label','','confirmaFoto'),aceite=el(confirma,'input');aceite.type='checkbox';
  confirma.append('A foto mostra a mesma cena. Conferi a legenda e o crédito e autorizo a imagem para o público selecionado.');
  let seq=0,preparada=null;
  function reiniciar(limpar){
   seq++;preparada=null;aceite.checked=false;aceite.disabled=true;
   depois.hidden=true;depois.removeAttribute('src');status.textContent='';
   if(limpar){entrada.value='';destino.value='privada'}
   publico.textContent=destino.selectedOptions[0].textContent;
   if(qual()){
    const {im,ambas}=qual();antes.src=im.src;
    legenda.textContent=[qual().legenda,im.credito].filter(Boolean).join(' · ');
    destino.options[1].disabled=!ambas;
   }
  }
  alvo.onchange=()=>{invalidar();reiniciar(true)};
  destino.onchange=()=>{invalidar();aceite.checked=false;publico.textContent=destino.selectedOptions[0].textContent};
  entrada.onchange=acao(async()=>{
   invalidar();reiniciar(false);
   const arq=entrada.files[0],s=seq;if(!arq)return;
   status.textContent='Preparando a foto…';
   try{
    const img=await Fotos.preparar(arq);if(seq!==s)return;
    depois.src=img.src;depois.hidden=false;preparada=img;aceite.disabled=false;
    status.textContent=img.largura+' × '+img.altura+' px. Confira também rostos e inscrições.';
   }catch(e){if(seq===s){reiniciar(true);throw e}}
  });
  botao(foto,'Usar esta foto',()=>{
   invalidar();
   if(!preparada||!aceite.checked)throw Error('Confira a foto e o público antes de aplicar.');
   const {i,campo}=qual();
   fotos.set(alvo.value,{i,campo,foto:preparada,ambas:destino.value==='ambas',revisada:true});
   reiniciar(true);listar();
  });
  botao(foto,'Limpar seleção de foto',()=>{invalidar();reiniciar(true)});
  reiniciar(true);
  function preparar(m){
   if(entrada.files.length||pendente)throw Error('Aplique ou descarte o texto e a foto em edição antes de recompor.');
   const matriz=structuredClone(m);
   for(const {i,j,valor} of textos.values()){
    if(matriz.livro?.[i]?.texto?.[j]!==livro[i].texto[j])throw Error('Este parágrafo já mudou no JSON. Confira qual versão manter.');
    matriz.livro[i].texto[j]=valor;
   }
   return {matriz,fotos:[...fotos.values()]};
  }
  function limpar(){
   textos.clear();fotos.clear();reiniciar(true);listar();mostrar();texto.open=foto.open=false;
  }
  function restaurar(capitulos,trocas){
   limpar();
   for(const {i,j,texto:valor} of capitulos)textos.set(i+'-'+j,{i,j,valor});
   for(const v of trocas){
    const k=alvos.findIndex(x=>x.i===v.i&&x.campo===(v.campo||'imagem'));
    fotos.set(String(k),{...v,campo:v.campo||'imagem',revisada:true});
   }
   mostrar();listar();
  }
  return {limpar,preparar,restaurar,ocupado:()=>!!(textos.size||fotos.size||pendente||entrada.files.length)};
 }
 return {montar};
})();
