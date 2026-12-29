// A oficina só entrega ao leitor o perfil já convertido para o público escolhido.
// O conteúdo dos quadros é sempre texto. A cor passou pela validação #rrggbb.
function quadrosEditoriais(print=false){
 const perfil=db.editorial;
 if(!perfil)return '';
 const html=perfil.quadros.map((q,i)=>{
  const tag=print?'section':'div';
  const bloco=(tipo,t)=>'<'+tipo+'>'+e(t)+'</'+tipo+'>';
  const caixa=([nome,rotulo,nota])=>'<div class="par">'+bloco('small',rotulo)+bloco('b',nome)+bloco('span',nota)+'</div>';
  return '<'+tag+' class="papel quadro-editorial" id="quadro-'+i+'" style="--cor:'+q.cor+'">'+
   bloco('div',q.ramo+' · '+q.rotulo)+bloco('h2',q.titulo)+bloco('strong',q.linha)+
   q.intro.map(t=>bloco('p',t)).join('')+'<div class="parentes">'+q.nos.slice(0,2).map(caixa).join('')+'</div>'+
   (q.uniao?bloco('small',q.uniao):'')+'<div class="fio"></div><div class="parentes">'+q.nos.slice(2).map(caixa).join('')+'</div>'+
   q.texto.map(t=>bloco('p',t)).join('')+bloco('small',q.fonte)+
   (print?'<div class="fim"><a href="#indice">Sumário</a>'+e(perfil.data)+'</div>':'')+'</'+tag+'>';
 }).join('');
 return print||!html?html:'<details><summary>Quadros da pesquisa</summary>'+html+'</details>';
}
function bandeirasEditoriais(flags){
 return flags.map(k=>db.editorial?.bandeiras[k]?'<img width="24" height="16" alt="'+e(k)+'" src="'+e(db.editorial.bandeiras[k])+'">':e(pais(k))).join('');
}
