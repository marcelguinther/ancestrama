// O leitor dispõe apenas do recorte já preparado. Os ramos são os dos
// capítulos desta edição, sem inferir automaticamente uma ascendência.
function perguntasDaEdicao(imprimir=false, selecionar=null) {
 const itens=[];
 for(const p of db.pessoas) {
  if(selecionar&&!selecionar(p))continue;
  const eventos=[['Nascimento',p.nasc],['Falecimento',p.morte],['Paternidade',p.ligacao_pai],
   ['Maternidade',p.ligacao_mae],...(p.fatos||[]).map(f=>['Registro',f])];
  for(const [tema,ev] of eventos) {
   if(!ev)continue;
   const abertas=(ev.afirmacoes||[]).filter(a=>a.rever||!firme(a.nivel));
   if(!abertas.length && !['pista','provavel','familia'].includes(ev.nivel))continue;
   const a=abertas[0], ids=a?a.citacoes.map(c=>c.doc):ev.docs||[];
   const doc=ids.find(id=>incluidos.has(id));
   if(!doc)continue;
   const ref=imprimir?'<a href="#'+refId(doc)+'" data-folha="'+refId(doc)+'">'+e(doc)+'</a>':cites([doc]);
   const pergunta=a?.proximo||'Que outro registro ajudaria a conferir este dado?';
   const grau=a?.rever?'Revisar':labels[a?.nivel||ev.nivel]||'A conferir';
   itens.push('<div class="registro"><h3>'+who(p.id,imprimir)+'</h3><p>'+e(tema)+' · '+e(grau)+
    '</p><p>'+e(a?.texto||ev.texto||ev.ano||ev.porque||tema)+'</p><p>'+e(pergunta)+'</p><small>Fonte · '+ref+'</small></div>');
   break;
  }
  if(itens.length===3)break;
 }
 return itens.length?'<section id="perguntas" class="bloco"><h2>Perguntas para a família</h2>'+itens.join('')+'</section>':'';
}

function abrirCronologia() {
 const vinculos=new Map();
 for(const [i,c] of chapters.entries())for(const id of c.pessoas||[]){
  if(!vinculos.has(id))vinculos.set(id,new Set());
  vinculos.get(id).add(ramo(i));
 }
 const eventos=[];
 for(const p of db.pessoas) {
  for(const [tipo,f] of [['Nascimento',p.nasc],...(p.fatos||[]).map(x=>['Registro',x]),['Falecimento',p.morte]]) {
   if(!f || !(f.texto||f.ano||f.lugar))continue;
   eventos.push({p,tipo,f});
  }
 }
 eventos.sort((a,b)=>(a.f.ano||Infinity)-(b.f.ano||Infinity)||a.p.nome.localeCompare(b.p.nome,'pt'));
 main.innerHTML='<section class="painel tempo"><h2 tabindex="-1">Cronologia</h2>'+
  '<label>Ramo do livro <select id="ramoTempo"><option value="">Todos</option>'+
  tons.map((r,i)=>'<option value="'+i+'">'+e(r)+'</option>').join('')+'</select></label>'+
  '<p role="status" id="totalTempo"></p><ol id="eventosTempo"></ol><div id="contextoTempo"></div>'+
  '<div id="perguntasTempo"></div></section>';
 const filtro=$('#ramoTempo');
 function atualizar(){
  const todos=filtro.value==='',grupo=tons[Number(filtro.value)];
  const pertence=p=>todos||vinculos.get(p.id)?.has(grupo);
  const linhas=eventos.filter(({p})=>pertence(p));
  $('#perguntasTempo').innerHTML=perguntasDaEdicao(false,pertence)||
    '<p>Não há perguntas com uma fonte disponível neste recorte. Consulte também <b>Em aberto</b>.</p>';
  $('#totalTempo').textContent=linhas.length===1?'1 evento':linhas.length+' eventos';
  $('#eventosTempo').innerHTML=linhas.map(({p,tipo,f})=>{
   const lugar=places.get(f.lugar)?.nome;
   const grau=labels[f.nivel]||'A conferir';
   return '<li><b>'+e(f.ano||'Sem data')+'</b> · '+e(tipo)+' · '+e(grau)+'<br>'+who(p.id)+
    (lugar?' · '+e(lugar):'')+(f.texto?'<p>'+e(f.texto)+'</p>':'')+
    (f.docs?.length?'<small>Fonte '+cites(f.docs)+'</small>':'')+'</li>';
  }).join('');
  const contexto=chapters.map((c,i)=>(todos||ramo(i)===grupo)?
    '<p><button data-pag="'+i+'">'+e(c.titulo)+'</button> '+e(c.periodo)+'</p>':'').join('');
  $('#contextoTempo').innerHTML=contexto?'<h3>Contexto dos capítulos</h3>'+contexto:'';
 }
 filtro.onchange=atualizar;
 atualizar();
 main.querySelector('h2').focus();
}

function atalhoTempo(){
 return db.cronologia===true?'<button class="link" data-aba="cronologia">Ver cronologia e perguntas →</button>':'';
}
