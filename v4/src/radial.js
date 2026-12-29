// Desenho vetorial em pontos. A página reduzida e o pôster usam a mesma cena.
'use strict';
globalThis.Radial=(()=>{
 const azul='#102f44',papel='#f5f8fa',verde='#8de5d7',cinza='#3b5965';
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 const cor=c=>/^#[\da-f]{6}$/i.test(c||'')?c:azul;
 const linha={provavel:[10,6],familia:[3,6],pista:[1,10]};
 const graus=['','pais','avós','bisavós','trisavós','tetravós','pentavós','hexavós','heptavós','octavós'];
 function anos(p){
  if(p.vivo)return '';
  const a=p.nasc,b=p.morte,f=x=>(x.aprox?'c. ':'')+x.ano;
  return a?.ano&&b?.ano?f(a)+' a '+f(b):a?.ano?'nasceu '+(a.aprox?'':'em ')+f(a):b?.ano?'morreu '+(b.aprox?'':'em ')+f(b):'datas desconhecidas';
 }
 function distribuir(d,estilo){
  const mapa=new Map(d.pessoas.map(p=>[p.id,p])),todos=[],geracoes=[];
  function incluir(id,pai,nivel){
   const p=mapa.get(id),g=pai?pai.g+1:0;
   if(!p||g>60||todos.length>=3000)throw Error('Confira os vínculos e o limite de 3.000 posições ou 60 gerações no pôster.');
   const n={p,g,nivel,pai,cor:cor(estilo.cores?.[id]||estilo.padrao||pai?.cor),pais:[]};
   todos.push(n);(geracoes[g]??=[]).push(n);
   for(const lado of ['pai','mae'])if(p[lado])n.pais.push(incluir(p[lado],n,p['ligacao_'+lado]?.nivel||'familia'));
   n.peso=n.pais.reduce((s,r)=>s+r.peso,0)||1;return n;
  }
  const raiz=incluir(d.raiz,null,null);
  function setor(n,inicio,arco){
   n.angulo=inicio+arco/2;n.arco=arco;
   if(!n.g&&n.pais.length===2){
    n.pais.forEach((r,i)=>setor(r,(.5-i)*Math.PI,Math.PI));return;
   }
   const ordem=Math.cos(n.angulo)<0?[...n.pais].reverse():n.pais;
   for(const pai of ordem){
    const peso=pai.peso/n.peso;
    const tamanho=arco*(n.g===1&&n.pais.length===2?.13+.74*peso:peso);
    setor(pai,inicio,tamanho);inicio+=tamanho;
   }
  }
  setor(raiz,-Math.PI,2*Math.PI);
  const raios=[0];
  for(let g=1;g<geracoes.length;g++){
   const anterior=raios[g-1],arco=Math.min(...geracoes[g].map(n=>n.arco));
   raios.push(anterior+Math.min(525,Math.max(175,245/arco-anterior)));
  }
  if(geracoes[2])raios[2]=338;
  for(let g=3;g<raios.length;g++)raios[g]=Math.max(raios[g]+60,raios[g-1]+(g===3?240:253));
  for(const n of todos){
   if(n.g===2&&n.pai.pais.length===2&&raiz.pais.length===2){
    const lado=Math.cos(n.angulo)<0?Math.PI-.99:.99;
    n.angulo=Math.sign(Math.sin(n.angulo))*lado;
   }
   n.x=raios[n.g]*Math.cos(n.angulo);n.y=raios[n.g]*Math.sin(n.angulo);
  }
  return {todos,raios};
 }
 async function emitir(d,estilo,miolo,poster){
  const pdf=new PDFDocument({autoFirstPage:false,margin:0,info:{Title:'Árvore da família · prova'}});
  const partes=[];
  const pronto=new Promise((resolve,reject)=>{
   pdf.on('data',b=>partes.push(b));pdf.on('error',reject);
   pdf.on('end',async()=>resolve(new Uint8Array(await new Blob(partes).arrayBuffer())));
  });
  for(const peso of [400,700])pdf.registerFont('a'+peso,bytes(FONTES['Arimo'+peso]));
  const cena=distribuir(d,estilo),{todos,raios}=cena;
  const [w,h]=poster;
  if(![...poster,...miolo].every(x=>Number.isFinite(x)&&x>=50&&x<=14400))throw Error('Dimensão de página incompatível.');
  const W=w/.75,H=h/.75,topo=310*W/5700;
  pdf.addPage({size:miolo});
  function fonte(peso,tamanho){return pdf.font('a'+peso).fontSize(tamanho)}
  function quebrar(s,limite){
   const linhas=[];
   for(const palavra of s.trim().split(/\s+/u)){
    const i=linhas.length-1;
    if(i>=0&&(linhas[i]+' '+palavra).length<=limite)linhas[i]+=' '+palavra;
    else linhas.push(palavra);
   }
   return linhas;
  }
  for(const n of todos){
   const {g,p}=n,par=estilo.pares?.[p.id],nome=par?.[2]||p.nome;
   const palavras=nome.split(' ').filter(x=>x.length>2);
   n.sigla=n.nivel==='pista'?'?':((palavras[0]||nome)[0]+(palavras.length>1?palavras.at(-1)[0]:'')).toUpperCase();
   n.r=g?31:41;
   n.rotulos=[];
   let y=n.r+23;
   function incluir(txt,tam,peso,c,passo){
    if(!txt)return;
    const l=fonte(peso,tam).widthOfString(txt);
    const k=Math.min(1,212/l);
    if(k<.68)throw Error('Um rótulo excede a largura da árvore. Revise a grafia de exibição.');
    n.rotulos.push({txt,tam:tam*k,peso,c,y,l:l*k});y+=passo;
   }
   for(const s of quebrar(nome,g>2?18:15))incluir(s,g>2?17:19,700,n.cor,21);
   const extra=estilo.extras?.[p.id];
   if(par){
    incluir(par[0],13,400,'#485c6e',18);
    for(const s of extra?.formas||quebrar(par[1],19))incluir(s,16,700,n.cor,18);
   }
   if(extra?.nota)incluir(extra.nota,14,400,cinza,18);
   incluir(extra?.anos||anos(p),14.5,400,cinza,18);
   n.meia=Math.max(n.r,...n.rotulos.map(r=>r.l/2))+4;n.fim=y;
  }
  // Aumentar a separação somente se os rótulos de dois ramos ocuparem o mesmo espaço.
  let k=1;
  const caixas=n=>[[-n.r-10,n.r+18,-n.r-10,n.r+10],...n.rotulos.map(r=>[-r.l/2-6,r.l/2+6,r.y-r.tam-2,r.y+7])];
  const limites=todos.map(caixas);
  for(let i=0;i<todos.length;i++)for(let j=0;j<i;j++){
   const a=todos[i],b=todos[j],dx=a.x-b.x,dy=a.y-b.y;
   if(Math.abs(dx)>240||Math.abs(dy)>a.fim+b.fim)continue;
   for(const r of limites[i])for(const s of limites[j]){
    const lado=(dx>0?s[1]-r[0]:r[1]-s[0])/Math.abs(dx);
    const alt=(dy>0?s[3]-r[2]:r[3]-s[2])/Math.abs(dy);
    k=Math.max(k,Math.min(lado,alt));
   }
  }
  if(!Number.isFinite(k)||k>4)throw Error('Distribuição muito densa para o pôster. Revise as gerações.');
  for(const n of todos){n.x*=k;n.y*=k}
  const x0=Math.min(...todos.map(n=>n.x))-182,x1=Math.max(...todos.map(n=>n.x))+182;
  const y0=Math.min(...todos.map(n=>n.y))-115,y1=Math.max(...todos.map(n=>n.y+Math.max(240,n.fim+24)));
  const escala=Math.min(W/(x1-x0),(H-topo)/(y1-y0));
  function texto(s,x,y,tam,peso,c,central=false){
   fonte(peso,tam);
   for(const letra of s)if(!pdf._font.font.hasGlyphForCodePoint(letra.codePointAt(0)))throw Error('Caractere ausente na fonte do pôster. Revise os nomes.');
   pdf.fillColor(c).text(s,x-(central?pdf.widthOfString(s)/2:0),y,{lineBreak:false,baseline:'alphabetic'});
  }
  function traco(n){
   pdf.lineCap('round').undash();
   if(linha[n.nivel])pdf.dash(linha[n.nivel][0],{space:linha[n.nivel][1]});
   pdf.strokeColor(n.cor);
  }
  function folha(){
   pdf.save().scale(pdf.page.width/W,pdf.page.height/H);
   pdf.rect(0,0,W,H).fill(papel).rect(0,0,W,topo).fill(azul);
   pdf.save().scale(W/5700);
   texto((d.capa.privada?'ACERVO PRIVADO':'EDIÇÃO DA FAMÍLIA')+'   /   PROVA   /   BASE DE '+estilo.data,100,106,32,700,verde);
   texto('Nossa árvore de família',100,222,98,700,'white');
   const legendas=[
    ['Como ler os nomes','Em destaque, o nome da família ou do registro brasileiro. Logo abaixo, a outra grafia ou o equivalente em português.'],
    ['O que está em estudo','“Possível” indica uma identidade em pesquisa. Uma tradução ajuda a ler o nome, sem provar que a pessoa o usava.'],
    ['Como seguir cada ramo','As cores separam as famílias. Linhas tracejadas indicam vínculos prováveis e pontos marcam pistas. As bandeiras situam as origens citadas.']
   ];
   for(const [i,[titulo,info]] of legendas.entries()){
    const x=1770+i*1305;
    texto(titulo,x,83,44,700,verde);
    quebrar(info,56).forEach((s,j)=>texto(s,x,143+j*47,37,400,'white'));
   }
   pdf.restore().save().rect(0,topo,W,H-topo).clip();
   pdf.translate((W-(x0+x1)*escala)/2,(H+topo-(y0+y1)*escala)/2).scale(escala);
   for(const n of todos)if(n.g===3){
    const a=n.angulo-n.arco/2+.004,b=n.angulo+n.arco/2-.004;
    const raio=raios.at(-1)*k+120,grande=b-a>Math.PI?1:0;
    const ponto=(r,ang)=>[r*Math.cos(ang),r*Math.sin(ang)].join(' ');
    if(b>a)pdf.save().fillOpacity(.075).path('M'+ponto(230,a)+' L'+ponto(raio,a)+' A'+[raio,raio,0,grande,1,ponto(raio,b)].join(' ')+
     ' L'+ponto(230,b)+' A230 230 0 '+grande+' 0 '+ponto(230,a)+' Z').fill(n.cor).restore();
   }
   for(const r of raios.slice(1))pdf.lineWidth(1.5).circle(0,0,r*k).stroke('#cbdcde');
   for(const n of todos)if(n.pai){
    const p=n.pai,r=(raios[n.g]+raios[p.g])*k/2,a=p.g?p.angulo:n.angulo;
    traco(n);pdf.lineWidth(n.g<=2?6.6:4.8).moveTo(p.x,p.y).bezierCurveTo(r*Math.cos(a),r*Math.sin(a),r*Math.cos(n.angulo),r*Math.sin(n.angulo),n.x,n.y).stroke();
   }
   pdf.undash();
   // Colocar cada grau sobre seu anel, aproveitando lacunas entre fichas.
   for(let g=1;g<raios.length;g++){
    const nome=graus[g]||g+'ª geração acima',l=fonte(400,17).widthOfString(nome);
    const r=raios[g]*k;
    let achou=false;
    for(let i=0;i<=360;i++){
     const ang=Math.floor((i+1)/2)*(i%2?-1:1)*Math.PI/180;
     const x=r*Math.sin(ang),y=-r*Math.cos(ang);
     if(x-l/2<x0+6||x+l/2>x1-6||y<y0+16||y>y1-16)continue;
     if(todos.some(n=>Math.abs(n.x-x)<n.meia+l/2+10&&y>n.y-n.r-18&&y<n.y+n.fim+8))continue;
     pdf.rect(x-l/2-4,y-12,l+8,24).fill(papel);
     texto(nome,x,y+6,17,400,cinza,true);achou=true;break;
    }
    if(!achou)throw Error('A legenda das gerações não cabe na árvore. Revise o espaço entre os nomes.');
   }
   for(const n of todos){
    const {p,r}=n;
    pdf.save().translate(n.x,n.y);traco(n);
    pdf.lineWidth(4.3).circle(0,0,r).fillAndStroke(n.nivel==='pista'?papel:'white',n.cor).undash();
    if(p.foto)throw Error('O pôster contém retratos. Revise a arte antes de atualizar.');
    texto(n.sigla,0,r*.24,r*.72,400,n.cor,true);
    if(p.origem?.codigo){
     const flag=estilo.bandeiras?.[p.origem.codigo];
     if(!/^data:image\/(png|jpeg);base64,/.test(flag||''))throw Error('Falta uma bandeira no perfil do pôster.');
     pdf.roundedRect(r-22,r-19,31,22,3).fill('white').image(flag,r-20,r-17,{width:27,height:18});
    }
    for(const l of n.rotulos){
     pdf.rect(-l.l/2-2,l.y-l.tam,l.l+4,l.tam+3).fill(papel);
     texto(l.txt,0,l.y,l.tam,l.peso,l.c,true);
    }
    pdf.restore();
   }
   pdf.restore().restore();
  }
  folha();pdf.addPage({size:poster});folha();pdf.end();return pronto;
 }
 return {distribuir,emitir};
})();
if(typeof module!=='undefined')module.exports=globalThis.Radial;
