// Complemento do leitor Atlântico. Nunca consulte a matriz privada daqui.
function provasDaFicha(p, print=false) {
 const campos=[['Nascimento',p.nasc],['Falecimento',p.morte],['Pai',p.ligacao_pai],
  ['Mãe',p.ligacao_mae],...(p.fatos||[]).map(f=>['Fato',f])];
 const tipos={data:'data',local:'local',vinculo:'parentesco',fato:'registro'};
 const papeis={apoio:'Apoia',contraria:'Contradiz',contexto:'Contexto'};
 const entradas=[];
 for(const [rotulo,ev] of campos){
  if(!ev)continue;
  for(const a of ev.afirmacoes||[]){
   const cabecalho=rotulo+' · '+tipos[a.campo]+' · '+(a.rever?'Revisar':labels[a.nivel]);
   const itens=a.citacoes.map(c=>'<p><b>'+e(papeis[c.papel])+'</b> · '+e(c.trecho)+
    '<small>'+e(c.localizador)+cites([c.doc],print)+'</small></p>').join('');
   entradas.push('<p><b>'+e(cabecalho)+'</b><br>'+e(a.texto)+'</p><p>'+e(a.motivo)+'</p>'+itens+
    (a.proximo?'<p>Próxima verificação · '+e(a.proximo)+'</p>':''));
  }
  if(!print&&!ev.afirmacoes?.length&&ev.docs?.length){
   entradas.push('<p><b>'+e(rotulo)+'</b> · '+e(labels[ev.nivel]||'A conferir')+
    '<small>Referências sem classificação por trecho'+cites(ev.docs)+'</small></p>');
  }
 }
 if(!entradas.length)return '';
 const titulo='Por que sabemos disso?';
 return print?'<h3>'+titulo+'</h3>'+entradas.join(''):
  '<details class="fundamentos"><summary>'+titulo+'</summary>'+entradas.join('')+'</details>';
}
