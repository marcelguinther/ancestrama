// Depois do build local, rode node --test v4/test/pdf-acessivel.cjs.
'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {test}=require('node:test');
const {inflateSync}=require('node:zlib');
const {chromium,webkit}=require('playwright-core');
const Enxerto=require('../src/enxerto.js');
const app=pathToFileURL(resolve(__dirname,'../dist/Ancestrama.html')).href;

function conferirObjetos(bytes){
 const {catalogo,objeto,paginas,porId,resolver}=Enxerto.abrir(bytes);
 assert.equal(catalogo.get('/Lang'),'(pt-BR)');
 assert.equal(resolver(catalogo.get('/MarkInfo'))?.get('/Marked'),'true');

 const raiz=catalogo.get('/StructTreeRoot');
 const arvore=resolver(raiz);
 const filhos=resolver(arvore?.get('/K'));
 assert.equal(filhos?.length,1,'A raiz de estrutura deve ter um único elemento Document');
 assert.equal(resolver(filhos[0]).get('/S'),'/Document');
 assert.equal(resolver(catalogo.get('/ViewerPreferences'))?.get('/DisplayDocTitle'),'true');
 const nums=resolver(arvore.get('/ParentTree')).get('/Nums');
 const pais=new Map();
 for(let i=0;i<nums.length;i+=2)pais.set(nums[i],nums[i+1]);
 const marcas=new Map(paginas.map(({r})=>[r.id,new Set()]));
 const anotacoes=new Set();
 const vistos=new Set();

 function marcar(pg,mcid,pai){
  const pagina=porId.get(pg.id).pg;
  assert.equal(resolver(pais.get(pagina.get('/StructParents')))[Number(mcid)].id,pai.id);
  const ids=marcas.get(pg.id);
  assert(!ids.has(mcid));
  ids.add(mcid);
 }
 function visitar(ref,pai){
  assert(!vistos.has(ref.id));
  vistos.add(ref.id);
  const no=resolver(ref);
  assert.equal(no.get('/P').id,pai.id);
  for(const filho of resolver(no.get('/K'))){
   const item=resolver(filho);
   if(typeof item==='string')marcar(no.get('/Pg'),item,ref);
   else if(item.get('/Type')==='/MCR')marcar(item.get('/Pg'),item.get('/MCID'),ref);
   else if(item.get('/Type')==='/OBJR'){
    assert.equal(no.get('/S'),'/Link');
    const obj=item.get('/Obj'),link=resolver(obj);
    assert.equal(link.get('/Subtype'),'/Link');
    assert.equal(pais.get(link.get('/StructParent')).id,ref.id);
    assert(link.get('/Contents').length>2);
    const pg=porId.get(item.get('/Pg').id).pg;
    assert(resolver(pg.get('/Annots')).some(a=>a.id===obj.id));
    assert(!anotacoes.has(obj.id));
    anotacoes.add(obj.id);
   }else visitar(filho,ref);
  }
 }
 visitar(filhos[0],raiz);
 let layout=false;
 const arimo=new Set();
 for(const {r,pg,atributos,indice} of paginas){
  assert.equal(pg.get('/Tabs'),'/S');
  for(const a of resolver(pg.get('/Annots'))||[])assert(anotacoes.has(a.id));
  const fluxo=inflateSync(objeto(pg.get('/Contents')).dados).toString('latin1');
  // Os prefixos de subconjunto podem diferir mesmo com o mesmo nome PostScript.
  const fontes=resolver(resolver(atributos.get('/Resources')).get('/Font'));
  const usadas=new Set([...fluxo.matchAll(/(\/\w+)\s+[\d.]+\s+Tf\b/g)].map(m=>m[1]));
  for(const chave of usadas){
   const fonte=resolver(fontes.get(chave)),nome=fonte.get('/BaseFont');
   const postscript=nome.replace(/^\/(?:[A-Z]{6}\+)?/,'');
   if(!postscript.startsWith('Arimo-'))continue;
   const filha=resolver(resolver(fonte.get('/DescendantFonts'))[0]);
   const descritor=resolver(filha.get('/FontDescriptor'));
   assert.equal(filha.get('/BaseFont'),nome);
   assert.equal(descritor.get('/FontName'),nome);
   assert(objeto(descritor.get('/FontFile2')).dados.length>0);
   arimo.add(postscript);
  }
  const ids=[...fluxo.matchAll(/\/MCID\s+(\d+)/g)].map(m=>m[1]);
  assert.deepEqual(ids,[...ids.keys()].map(String));
  assert.deepEqual(new Set(ids),marcas.get(r.id));
  const poster=Number(atributos.get('/MediaBox')[2])>1000;
  assert.equal(fluxo.includes('/Type /Pagination'),indice>0&&!poster);
  layout ||= fluxo.includes('/Type /Layout');
 }
 assert.deepEqual([...arimo].sort(),['Arimo-Bold','Arimo-Regular'],'Pesos da Arimo incorporados e usados no PDF');
 assert(layout);
}

function descendentes(no){
 return [no,...(no.children||[]).flatMap(descendentes)];
}

test('PDF nativo preserva leitura estruturada e destinos nos dois públicos',{timeout:90000},async t=>{
 const safari=process.env.ANCESTRAMA_PDF_MOTOR==='webkit';
 const browser=await (safari?webkit.launch({executablePath:process.env.WEBKIT_BIN}):chromium.launch({channel:'chrome'}));
 t.after(()=>browser.close());
 const p=await browser.newPage({offline:!safari});
 const rede=[];
 await p.route(/^https?:/i,r=>{rede.push(r.request().url());return r.abort()});
 await p.goto(app);

 for(const privado of [false,true])await t.test(privado?'Edição privada':'Edição familiar',async()=>{
  const saida=await p.evaluate(async privado=>{
   const base=structuredClone(RECURSOS.exemplo);
   const tela=document.createElement('canvas');tela.width=32;tela.height=24;
   const ctx=tela.getContext('2d');ctx.fillStyle='#006c61';ctx.fillRect(0,0,32,24);
   base.livro[1].imagem={src:tela.toDataURL(),legenda:'Imagem fictícia do capítulo',credito:'Equipe de teste',revisado_circulacao:true};
   base.documentos[0].link='https://example.invalid/fonte';
   base.documentos[0].revisado_circulacao=true;
   base.fichas_pdf=true;
   for(let n=1;n<=22;n++)base.livro[1].texto.push('Trecho fictício '+n+'. O arquivo guarda o documento citado e registra as duas leituras da mesma página.');
   const {dados}=Nucleo.preparar(base,privado);
   const {pdf}=await Livro.gerar(dados);
   const tarefa=await Extrair.abrir(pdf);
   try{
    const doc=await tarefa.promise,paginas=[];
    const marcador={};
    for(let n=1;n<=doc.numPages;n++){
     const page=await doc.getPage(n);
     const arvore=await page.getStructTree();
     const {items}=await page.getTextContent({includeMarkedContent:true});
     let marca=null;
     for(const item of items){
      if(item.type==='beginMarkedContentProps')marca=item.id;
      if(item.type==='endMarkedContent')marca=null;
      if(marca&&item.str)marcador[marca]=(marcador[marca]||'')+item.str+' ';
     }
     const texto=items.map(i=>i.str||'').join(' ');
     const links=[];
     for(const a of await page.getAnnotations()){
      const destino=a.dest?await doc.getDestination(a.dest):null;
      links.push({destino:destino?await doc.getPageIndex(destino[0])+1:null,url:a.url,rotulo:a.contentsObj?.str});
     }
     paginas.push({arvore,texto,links});
    }
    return {paginas,marcador,pdf:Livro.base64(pdf)};
   }finally{await tarefa.destroy()}
  },privado);

  conferirObjetos(Buffer.from(saida.pdf,'base64'));
  const {paginas,marcador}=saida;
  const textoDoNo=no=>descendentes(no).map(n=>marcador[n.id]||'').join('').replace(/\s+/g,' ').trim();
  const nos=paginas.flatMap(p=>descendentes(p.arvore));
  const capa=descendentes(paginas[0].arvore);
  const h1=capa.findIndex(n=>n.role==='H1'),figura=capa.findIndex(n=>n.role==='Figure');
  assert(h1>=0&&h1<figura);
  assert.equal(textoDoNo(capa[h1]),'Os caminhos da família do Vale');
  assert.match(capa[figura].alt,/Atlântico visto do espaço/);
  assert(nos.some(n=>n.role==='H2'&&/^SUMÁRIO/.test(textoDoNo(n))));
  assert(nos.some(n=>n.role==='H3'&&/Raul do Vale/.test(textoDoNo(n))));

  const capitulo=paginas.find(p=>p.texto.includes('Imagem fictícia do capítulo'));
  const leitura=descendentes(capitulo.arvore);
  const titulo=leitura.findIndex(n=>n.role==='H2'&&/O nome da avó/.test(textoDoNo(n)));
  const imagem=leitura.findIndex(n=>n.role==='Figure'&&/Imagem fictícia do capítulo · Equipe de teste/.test(n.alt));
  assert(titulo>=0&&titulo<imagem);
  const primeiro=paginas.findIndex(p=>p.texto.includes('Trecho fictício 1.'));
  const ultimo=paginas.findIndex(p=>p.texto.includes('Trecho fictício 22.'));
  assert(primeiro>=0&&primeiro<ultimo);
  assert(nos.some(n=>n.role==='P'&&/Trecho fictício 22\./.test(textoDoNo(n))));

  const figuras=nos.filter(n=>n.role==='Figure');
  assert(figuras.every(n=>n.alt?.trim()));
  const alternativas=figuras.map(n=>n.alt).join('\n');
  const inicial=privado?'Iara do Vale':'Pessoa reservada';
  assert(alternativas.includes('Árvore radial. Pessoa inicial: '+inicial));
  assert(alternativas.includes('Pai de '+inicial+': Raul do Vale'));
  assert.match(alternativas,/Pai de Raul do Vale: João do Vale, Registro · Joannes do Vale, nascimento em 1883 \(Documentado\)/);
  assert.match(alternativas,/Mapa dos registros.*Porto Alegre/);
  assert.equal(alternativas.includes('Iara do Vale'),privado);
  assert.equal(paginas.some(p=>p.texto.includes('Iara do Vale')),privado);

  assert(paginas[0].links.some(l=>l.destino===2&&l.rotulo==='Sumário'));
  const links=paginas.flatMap(p=>p.links);
  assert(links.every(l=>l.destino||l.url));
  assert(links.some(l=>l.url==='https://example.invalid/fonte'&&/Abrir fonte/.test(l.rotulo)));
 });
 assert.deepEqual(rede,[]);
});
