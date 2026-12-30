// Desenvolvimento apenas. O HTML gerado abre localmente sem Node e sem servidor.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(__dirname);
const ler=p=>fs.readFileSync(p,'utf8'),b64=p=>fs.readFileSync(p).toString('base64');
for(const [file,digest] of Object.entries(JSON.parse(ler('vendor/sha256.json')))){
  if(crypto.createHash('sha256').update(fs.readFileSync('vendor/'+file)).digest('hex')!==digest)throw Error('Dependência divergente '+file);
}
function preencher(s,map){
 return s.replace(/@@([A-Z0-9_]+)@@/g,(m,k)=>Object.hasOwn(map,k)?map[k]:m);
}
const script=js=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'<\/script>';
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const legal=ler('../LICENSE').trim(),ofl=ler('../modelo/OFL.txt');
// O modelo clássico autenticado mantém sua marca histórica. No novo leitor,
// o texto inerte da licença conserva também os hífens da OFL.
const avisosLeitor=[ler('../AVISOS.md'),ofl].join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;');
function substituir(texto,antes,depois){
 if(!texto.includes(antes))throw Error('O modelo mudou. Confira '+antes);
 return texto.replaceAll(antes,()=>depois);
}
let leitura=ler('../modelo/livro.js');
for(const [a,b] of [
 ["[p.nome,alias(p),p.nome_desenho,", "[p.nome,alias(p),p.nome_desenho,...paisesDaFicha(p).map(o=>o.nome),"],
 ["modal.close();recolher();atual=view;", "sairDaArvore();modal.close();recolher();atual=view;"],
 ["else if(['arvore','mapa','linhas'].includes(view))explorar(view);","else if(view==='arvore')abrirArvore();else if(view==='mapa'||view==='linhas')explorar(view);"],
 ["if(view==='livro')ler();","if(view==='cronologia'&&db.cronologia===true)abrirCronologia();else if(view==='livro')ler();"],
 ["+(itens||'<p>Nenhuma ficha", `+(db.cronologia===true?'<button class="link" data-aba="cronologia">Ver cronologia e perguntas →</button>':'')+(itens||'<p>Nenhuma ficha`],
 ["(p.duvidas||[]).map", "provasDaFicha(p,print)+(p.duvidas||[]).map"],
 ["const caderno=lidas.length", `for(const p of db.pessoas)for(const ev of [p.nasc,p.morte,p.ligacao_pai,p.ligacao_mae,...(p.fatos||[])])
  {
   if(db.cronologia===true)for(const id of ev?.docs||[])citadas.add(id);
   for(const a of ev?.afirmacoes||[])for(const c of a.citacoes)citadas.add(c.doc);
  }
const caderno=lidas.length`],
 ["+fichas+bibliografia()",`+fichas+(fichas?'':db.pessoas.map(p=>{
  const texto=provasDaFicha(p,true);
  return texto?'<section class="bloco"><h2>'+e(p.nome)+'</h2>'+texto+'</section>':'';
 }).join(''))+bibliografia()+(db.cronologia===true?perguntasDaEdicao(true):'')`],
 ["lista.hidden=!s;$('#busca').setAttribute('aria-expanded',!!s);","lista.hidden=!s;$('#estadoBusca').textContent=s?(itens.length===1?'Um resultado':itens.length+' resultados')+' para '+$('#busca').value:'';"],
 ["for(const el of [$('#mais'),$('#busca')])el.setAttribute('aria-expanded','false');","$('#mais').setAttribute('aria-expanded','false');$('#estadoBusca').textContent='';"],
 ["+anexos+quadros(true)+poster","+anexos+quadros(true)+quadrosEditoriais(true)+poster"],
 ["+atalhos+(comGrafia.length?", "+atalhos+atalhoTempo()+quadrosEditoriais()+(comGrafia.length?"],
 ["e(g.flags.map(pais).join(''))","bandeirasEditoriais(g.flags)"],
 ["g.flags.map(pais).join('')","bandeirasEditoriais(g.flags)"],
 ["+atalhos+'</section>'","+atalhos+(i===0&&db.editorial?db.editorial.quadros.map((q,j)=>'<a class=\"entrada\" href=\"#quadro-'+j+'\">'+e(q.titulo)+'</a>').join(''):'')+'</section>'"]
])leitura=substituir(leitura,a,b);
const fontesArvore=['dm-sans','source-serif-4'].map(f=>ler('vendor/'+f+'.LICENSE')).join('\n');
const estiloArvore=preencher(ler('src/geracoes.css'),{
 DM:b64('vendor/dm-sans.woff2'),EXT:b64('vendor/dm-sans-ext.woff2'),SERIF:b64('vendor/source-serif-4.woff2'),MONOGRAMA:b64('../assets/monograma.png')
});
const leitor=substituir(ler('../modelo/livro.html'),'aria-controls="achados" aria-expanded="false">',
 'aria-controls="achados"><span id="estadoBusca" role="status" style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden"></span>');
const modelo=preencher(leitor,{
 LICENCA:legal,CAPA:b64('../modelo/atlantico.jpg'),MAPA:ler('../modelo/terra.svg'),
 JS:ler('src/geracoes.js')+'\n'+leitura+'\n'+ler('src/editorial.js')+'\n'+ler('src/provas-leitor.js')+'\n'+ler('src/cronologia.js'),CSS:preencher(ler('../modelo/estilo.css'),{FONTE:b64('../modelo/titulo.woff2')})+ler('src/cronologia.css')+estiloArvore
}).replace('</head>',()=>'<meta name="generator" content="Ancestrama"><link rel="icon" href="data:image/png;base64,'+b64('../assets/monograma.png')+'"><template id="avisos-leitor">'+avisosLeitor+'\n'+fontesArvore.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></head>')
.replace('</body>',()=>script(ler('../modelo/atalhos.js'))+'</body>');
if(modelo.split('@@BASE@@').length!==2)throw Error('Modelo sem marcador único');
const fontes=Object.fromEntries(['Arimo400','Arimo700','Barlow'].map(f=>[f,b64('vendor/'+f+'.ttf')]));
const emissor=[ler('vendor/svg.js'),ler('src/pdf.js')].map(script).join('\n');
const kit=script(ler('vendor/pdfkit.js')).replace('<script>','<script id="kitPDF">')+
 script('window.FONTES='+json(fontes)).replace('<script>','<script id="fontesPDF">');
const licencas=[legal,ler('../AVISOS.md'),ofl,fontesArvore,...['Arimo','pdfkit','svg','fflate','pdfjs','componentes'].map(x=>x+'\n'+ler('vendor/'+x+'.LICENSE'))].join('\n\n');
const legado={css:ler('../modelo/quadros.css'),atalhos:ler('../modelo/atalhos.js'),
 marca:'<meta name="generator" content="Ancestrama"><link rel="icon" href="data:image/png;base64,'+b64('../assets/monograma.png')+'"><!--'+ofl.replaceAll('--','—')+'-->'};
// O motor de tela do PDF.js usa o próximo quadro para continuar. O Safari
// suspende esses quadros nas abas ocultas. Preserve a interpretação de tela
// (inclusive camadas e anotações), usando o agendamento por promessa do motor.
const originalPDF=ler('vendor/pdf.min.mjs');
const regra='useRequestAnimationFrame:!x,';
if(originalPDF.split(regra).length!==2)throw Error('Revisar o agendamento do PDF.js antes de atualizar a dependência.');
const pdfjs='/* Ancestrama: agendamento por promessa no desenho fora da tela. */\n'+
 originalPDF.replace(regra,'useRequestAnimationFrame:false,');
const assets={legado,pdfjs,worker:ler("vendor/pdf.worker.min.mjs"),modelo,emissor,licencas,exemplo:JSON.parse(ler('../exemplo/familia.json'))};
const html=preencher(ler('src/index.html'),{
 CSS:preencher(ler('src/app.css'),{BARLOW:b64('../modelo/titulo.woff2')}), LOGO:b64('../assets/monograma.png'),CAPA:b64('../modelo/atlantico.jpg'),BARLOW:b64('../modelo/titulo.woff2'),
 SCRIPTS:kit+[ler('vendor/fflate.js'),'window.RECURSOS='+json(assets),
  'RECURSOS.emissor=document.getElementById("kitPDF").outerHTML+document.getElementById("fontesPDF").outerHTML+RECURSOS.emissor;',...['verificar','perfil','projeto','nucleo','gedcom','projecao','reconciliar','extrair','metadados','livro','busca','nomes','memoria','campanhas','investigacao','app','editor','pesquisa','auditoria','agente','acervo','legado-editorial','recompor','atualizar','radial','enxerto','paginacao','fotos','acabamento','inclusoes','capitulos','leitor-miolo','montagem','rascunho','revisao-rascunho','revisao-inclusoes','revisao-miolo','revisao-arvore','arquivo'].map(x=>ler('src/'+x+'.js'))].map(script).join('\n')
});
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Ancestrama.html',html);
console.log('Ancestrama 4.4.2 · '+Buffer.byteLength(html)+' bytes');
