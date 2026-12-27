// Comandos comuns aos dois leitores. Os campos de edição conservam o teclado.
document.addEventListener('keydown',evento=>{
 if(evento.defaultPrevented||evento.ctrlKey||evento.metaKey||evento.altKey||evento.isComposing||
   evento.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
 if(evento.key==='/'){
   const busca=document.querySelector('#busca');
   if(busca){evento.preventDefault();busca.focus();busca.select()}
 }
});
(()=>{
 const dados=document.querySelector('#quadros-editoriais');
 const destino=document.querySelector('#v-fontes .leituras');
 if(!dados||!destino)return;
 const itens=JSON.parse(dados.textContent);
 if(!itens.length)return;
 const bloco=document.createElement('details');
 bloco.id='nomes-registros';
 const add=(el,tag,t='')=>{
   const n=document.createElement(tag);n.textContent=t;el.append(n);return n;
 };
 add(bloco,'summary','Nomes nos registros');
 for(const q of itens){
   const el=add(bloco,'section');el.style.setProperty('--cor',q.cor);
   add(el,'small',q.ramo);add(el,'h2',q.titulo);add(el,'p',q.intro.join(' '));
   const par=add(el,'div');
   q.nos.forEach(([nome,outro,rotulo],i)=>{
     if(i>=2)add(el,'strong',i===3&&q.uniao?q.uniao:'↓');
     const no=add(i<2?par:el,'div');
     add(no,'small',rotulo);add(no,'b',nome);add(no,'span',outro);
   });
   add(el,'strong',q.linha);add(el,'p',q.texto.join(' '));add(el,'small',q.fonte);
 }
 destino.append(bloco);
})();
