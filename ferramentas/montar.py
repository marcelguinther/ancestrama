"""Validação e composição de uma edição local."""
import argparse,base64,json,re,datetime
from pathlib import Path
from unicodedata import normalize
MODELO=Path(__file__).resolve().parents[1]/'modelo'

def objetos(x):
    if isinstance(x,dict):
        yield x
        for v in x.values():yield from objetos(v)
    elif isinstance(x,list):
        for v in x:yield from objetos(v)

def conferir(d):
    erros,avisos=[],[]
    if not isinstance(d,dict):return ['Esperava um objeto JSON.'],[]
    def indice(k,campo):
        out={}
        for x in d.get(k,[]):
            if not isinstance(x,dict) or not isinstance(x.get('id'),str) or not x['id'] or not x.get(campo):
                erros.append(f'{k} exige id textual e {campo}.')
            elif x['id'] in out:erros.append(k+' duplicado '+x['id'])
            else:out[x['id']]=x
        return out
    gente=indice('pessoas','nome')
    locais=indice('lugares','nome')
    obras=indice('documentos','titulo')
    if d.get('raiz') not in gente:erros.append('Pessoa inicial inválida.')
    for k,l in locais.items():
        for a,b in [('lat',90),('lon',180)]:
            if a in l and (not isinstance(l[a],(int,float)) or not -b<=l[a]<=b):erros.append(k+' coordenada inválida')
    for o in objetos(d):
        for k,base in [('docs',obras),('fontes',obras),('conjuges',gente),('pessoas',gente)]:
            if k=='pessoas' and o is d:continue
            for ref in o.get(k,[]):
                if not isinstance(ref,str) or ref not in base:erros.append(f'{k} desconhecido {ref}')
        if o.get('doc') and o['doc'] not in obras:erros.append('Documento ausente '+str(o['doc']))
        if o.get('lugar') and o['lugar'] not in locais:erros.append('Local sem ficha '+str(o['lugar']))
    for c in d.get('livro',[]):
        if not c.get('titulo') or not isinstance(c.get('texto',[]),list):erros.append('Capítulo sem título ou texto em lista.')
        if 'diagrama' in c and not (isinstance(c['diagrama'],list) and all(isinstance(r,list) and len(r)==2 and all(isinstance(z,str) for z in r) for r in c['diagrama'])):
            erros.append('Use pares de textos no diagrama.')
        if 'paises' in c and not (isinstance(c['paises'],list) and all(isinstance(z,str) and re.fullmatch('[a-zA-Z]{2}',z) for z in c['paises'])):
            erros.append('Use uma lista de países com códigos de duas letras.')
        if not c.get('fontes'):avisos.append('Capítulo sem fontes '+str(c.get('titulo')))
    ativos=set()
    lidos=set()
    def visitar(i):
        if i in ativos:erros.append('Ciclo de parentesco em '+i)
        if i in lidos:return
        lidos.add(i)
        ativos.add(i)
        p=gente[i]
        if i in p.get('conjuges',[]):erros.append(i+' é o próprio cônjuge')
        anos=[(p.get(a) or {}).get('ano') for a in ('nasc','morte')]
        if all(isinstance(a,int) for a in anos) and anos[1]<anos[0]:erros.append(i+' morte anterior ao nascimento')
        if p.get('pai') and p.get('pai')==p.get('mae'):erros.append(i+' mesmo ascendente em dois lugares')
        for k in ('pai','mae'):
            j=p.get(k)
            if not j:continue
            if j not in gente:erros.append(i+' ascendente ausente '+str(j));continue
            v=p.get('ligacao_'+k,{})
            if v.get('nivel') not in ['provado','certo','provavel','pista','familia',None]:erros.append(i+' nível inválido')
            if v.get('nivel')=='provado' and not v.get('docs'):erros.append(i+' vínculo sem prova')
            if not v.get('docs') and not v.get('porque'):avisos.append(i+' revisar vínculo '+k)
            a=gente[j].get('nasc',{}).get('ano')
            if isinstance(a,int) and isinstance(anos[0],int) and not 12<=anos[0]-a<=80:avisos.append(i+' rever cronologia '+j)
            visitar(j)
        ativos.remove(i)
        z=p.get('nome_paralelo')
        if z and (not z.get('nome') or z.get('tipo') not in ('possivel','documentado') or not z.get('docs')):erros.append(i+' revisar segundo nome e fonte')
        o=p.get('origem')
        if o and not o.get('docs'):avisos.append(i+' bandeira omitida sem fonte')
        elif o and (not re.fullmatch('[A-Za-z]{2}',o.get('codigo','')) or not o.get('docs') or not o.get('nota')):erros.append(i+' revisar bandeira, nota e fonte')
    for i in gente:visitar(i)
    return erros,avisos

def reservado(p):
    if p.get('privado') or p.get('privada'):return True
    if 'vivo' in p:return p['vivo'] is not False
    ano=(p.get('nasc') or {}).get('ano')
    return not (p.get('morte') or p.get('evidencia_historica') or isinstance(ano,int) and ano<=datetime.date.today().year-110)

def proteger(d,compartilhar,integral=False):
    if integral and compartilhar:raise ValueError('Escolha uma edição.')
    if integral:return []
    sigilo={p['id']:p for p in d['pessoas'] if reservado(p)}
    chaves={p['id'] for p in d['pessoas']}
    troca={}
    for i,k in enumerate(sigilo,1):
        novo=f'reservado-{i}'
        while novo in chaves:novo+='x'
        troca[k]=novo
    def mudar(i):return troca.get(i,i)
    d['raiz']=mudar(d['raiz'])
    # Somente os campos do modelo entram no JSON que acompanha o livro.
    def limitar(obj,campos):
        aceitos=set(campos.split())
        for chave in set(obj)-aceitos:del obj[chave]
    def publico(obj):
        return not (obj.get('privado') or obj.get('privada'))
    if d.get('assinatura_publica') is not True:d.pop('assinatura',None)
    grupos=d.get('grupos',[])
    limitar(d,'titulo raiz pessoas lugares documentos livro capa assinatura fichas_pdf')
    d['lugares']=[l for l in d.get('lugares',[]) if publico(l)]
    for l in d['lugares']:limitar(l,'id nome lat lon nota pais')
    locais={l['id'] for l in d['lugares']}
    d['documentos']=[a for a in d.get('documentos',[]) if not a.get('privada') and not a.get('privado') and not any(k in sigilo for k in a.get('pessoas',[]))]
    for a in d['documentos']:
        limitar(a,'id titulo pessoas pais_nome acervo onde lido transcricao explicacao credito imagem link revisado_circulacao')
    citaveis={a['id'] for a in d['documentos']}
    for g in grupos:
        if not publico(g) or g.get('revisado_circulacao') is not True: continue
        limitar(g,'pais tema intro flags lista')
        g['lista']=[k for k in g.get('lista',[]) if k in citaveis]
        if g['lista']:d.setdefault('grupos',[]).append(g)
    for i,p in enumerate(d['pessoas']):
        if p['id'] in sigilo:
            p={k:v for k,v in p.items() if k in ('id','pai','mae','conjuges')}
            p.update(id=mudar(p['id']),nome='Pessoa reservada')
            d['pessoas'][i]=p
        for k in ('pai','mae'):
            if k in p:p[k]=mudar(p[k])
        if 'conjuges' in p:p['conjuges']=list(map(mudar,p['conjuges']))
        limitar(p,'id nome pai mae conjuges ligacao_pai ligacao_mae nasc morte fatos origemMapa resumo foto duvidas grafias nome_paralelo origem outros_nomes revisado_circulacao')
        for k in ('nasc','morte','origemMapa','ligacao_pai','ligacao_mae','origem','nome_paralelo'):
            if k in p and (not p[k] or not publico(p[k])):del p[k]
        for k in ('ligacao_pai','ligacao_mae'):
            if k in p:limitar(p[k],'nivel docs porque')
        if 'origem' in p:limitar(p['origem'],'codigo nota docs')
        if 'nome_paralelo' in p:limitar(p['nome_paralelo'],'nome tipo docs rotulo')
        if 'fatos' in p:p['fatos']=[f for f in p['fatos'] if publico(f)]
        for fato in [p[k] for k in ('nasc','morte','origemMapa') if k in p]+p.get('fatos',[]):
            limitar(fato,'ano lugar texto docs')
            if fato.get('lugar') not in locais:fato.pop('lugar',None)
        if 'grafias' in p:
            p['grafias']=[g for g in p['grafias'] if publico(g) and g.get('doc') in citaveis]
            for g in p['grafias']:limitar(g,'nome tipo doc')
    if 'capa' in d:
        if publico(d['capa']):limitar(d['capa'],'titulo subtitulo imagem revisado_circulacao')
        else:del d['capa']
    d['livro']=[c for c in d.get('livro',[]) if not c.get('privado') and not c.get('privada')]
    for c in d['livro']:
        if c.get('revisado_circulacao') is not True:
            c.pop('diagrama',None)
            if 'imagem' not in c:c.pop('legenda',None)
        limitar(c,'titulo ramo paises periodo texto pessoas fontes imagem comparar diagrama legenda referencia revisado_circulacao')
        if 'pessoas' in c:c['pessoas']=list(map(mudar,c['pessoas']))
    for o in objetos(d):
        for k in ('foto','imagem','comparar','link','url','fonteURL','anexo'):
            if k not in o:continue
            midia=o[k] if isinstance(o[k],dict) else {}
            if not publico(midia) or midia.get('revisado_circulacao',o.get('revisado_circulacao')) is not True:
                del o[k]
                if k=='imagem':
                    o.pop('legenda',None)
                    o.pop('credito',None)
            elif midia:limitar(midia,'src legenda credito')
        for k in ('docs','fontes'):
            if k in o:
                antes=o[k]
                o[k]=[a for a in antes if a in citaveis]
                if antes and not o[k] and o.get('nivel')=='provado':o['nivel']='pista'
    for p in d['pessoas']:
        if not p.get('nome_paralelo',{}).get('docs'):p.pop('nome_paralelo',None)
        if p.get('origem') and not p['origem'].get('docs'):p['origem']={'docs':[]}
    def chave(x):return re.sub(r'[\W_]+',' ',' '.join(''.join(c for c in normalize('NFKD',x.casefold()) if not 768<=ord(c)<=879).split())).strip()
    texto=' '+chave(json.dumps(d,ensure_ascii=False))+' '
    for p in sigilo.values():
        for n in [p['nome'],*p.get('outros_nomes',[]),p.get('nome_paralelo',{}).get('nome',''),*(g.get('nome','') for g in p.get('grafias',[]))]:
            if n and ' '+chave(n)+' ' in texto:raise SystemExit('Nome reservado em texto livre. Revise a cópia de circulação.')
    return [f'Fichas protegidas · {len(sigilo)}. Confira texto e imagens antes de circular.']

def embutir(d,base):
    avisos=[]
    def foto(nome):
        if nome.startswith('data:'):b=base64.b64decode(nome.split(',',1)[1],validate=True)
        else:
            f=(Path(base)/nome).resolve()
            f.relative_to(Path(base).resolve())
            b=f.read_bytes()
        for sig,t in [(b'\xff\xd8\xff','jpeg'),(b'\x89PNG\r\n\x1a\n','png'),(b'GIF8','gif')]:
            if b.startswith(sig):return 'data:image/'+t+';base64,'+base64.b64encode(b).decode()
        if b[:4]==b'RIFF' and b[8:12]==b'WEBP':return 'data:image/webp;base64,'+base64.b64encode(b).decode()
        raise ValueError('Formato de foto inválido')
    for o in objetos(d):
        for k in ('foto','imagem','comparar','src'):
            if isinstance(o.get(k),str):
                try:o[k]=foto(o[k])
                except (ValueError,OSError,IndexError):raise SystemExit('Verifique o arquivo de imagem local de '+str(o.get('id',o.get('titulo',k))))
    return avisos

def identidade(modelo):
    """Marca da ferramenta na aba do navegador, autoria da pesquisa na capa."""
    ico=base64.b64encode((MODELO.parent/'assets/monograma.png').read_bytes()).decode()
    marca='<meta name="generator" content="Ancestrama"><link rel="icon" href="data:image/png;base64,'+ico+'">'
    ofl=(MODELO/'OFL.txt').read_text(encoding='utf8').replace('--','—')
    atalhos=(MODELO/'atalhos.js').read_text(encoding='utf8')
    modelo=modelo.replace('</body>','<script>'+atalhos+'</script></body>',1)
    return modelo.replace('</head>',marca+'<!--'+ofl+'--></head>',1)

def preparar(d):
    """Deriva rótulos apenas dos campos disponíveis depois do filtro de público."""
    import copy
    d=copy.deepcopy(d)
    fontes={doc['id'] for doc in d.get('documentos',[])}
    pessoas={p['id']:p for p in d['pessoas']}
    for p in pessoas.values():
        if not p.get('nome_paralelo'):
            for g in p.get('grafias',[]):
                tipo=str(g.get('tipo','')).lower()
                if tipo not in ('assinatura','registro','documentado','índice','indice','possivel','possível','tradução','equivalente'):continue
                if g.get('doc') not in fontes or not g.get('nome') or g['nome']==p['nome']:continue
                categoria='possivel' if tipo in ('possivel','possível') else tipo
                p['nome_paralelo']=dict(nome=g['nome'],rotulo=tipo.capitalize(),tipo=categoria,docs=[g['doc']])
                break
    for c in d.get('livro',[]):
        if not c.get('ramo'):
            nomes=[pessoas[k]['nome'] for k in c.get('pessoas',[]) if k in pessoas and pessoas[k]['nome']!='Pessoa reservada']
            c['ramo']=nomes[0] if nomes else c.get('periodo') or 'Nossa família'
    return d

def montar(d):
    d=preparar(d)
    modelo=(MODELO/'livro.html').read_text(encoding='utf-8')
    licenca=(MODELO.parent/'LICENSE').read_text(encoding='utf-8').strip()
    modelo=modelo.replace('@@LICENCA@@',licenca)
    for marca,arquivo in [('CSS','estilo.css'),('JS','livro.js'),('MAPA','terra.svg')]:
        modelo=modelo.replace('@@'+marca+'@@',(MODELO/arquivo).read_text(encoding='utf-8'))
    if '@@CAPA@@' in modelo:
        imagem=base64.b64encode((MODELO/'atlantico.jpg').read_bytes()).decode('ascii')
        modelo=modelo.replace('@@CAPA@@',imagem)
    fonte=base64.b64encode((MODELO/'titulo.woff2').read_bytes()).decode()
    modelo=identidade(modelo.replace('@@FONTE@@',fonte))
    return modelo.replace('@@BASE@@',json.dumps(d,ensure_ascii=False,allow_nan=False).replace('<',r'\u003c'))

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('entrada',type=Path)
    cli.add_argument('saida',nargs='?',type=Path)
    cli.add_argument('--so-conferir',action='store_true')
    op=cli.add_mutually_exclusive_group()
    for a in ['--compartilhar','--privado-integral']:op.add_argument(a,action='store_true')
    cli.add_argument('--perfil-revisado',metavar='SHA256')
    arg=cli.parse_args()
    if not arg.so_conferir and (arg.perfil_revisado or arg.entrada.with_suffix('.atlantico.json').exists()):
        import entregar,tempfile
        if not arg.saida:cli.error('Indique um HTML novo.')
        with tempfile.TemporaryDirectory() as tmp:
            h,_=entregar.gerar(arg.entrada,Path(tmp)/'livro',arg.privado_integral,arg.perfil_revisado)
            with arg.saida.open('xb') as saida:
                arg.saida.chmod(0o600)
                saida.write(h.read_bytes())
        raise SystemExit(0)
    d=json.loads(arg.entrada.read_text(encoding='utf-8'))
    erros,avisos=conferir(d)
    if erros:raise SystemExit('\n'.join(erros))
    if avisos:print(*avisos,sep='\n')
    if not arg.so_conferir:
        if not arg.saida:cli.error('Indique um HTML novo.')
        print(*proteger(d,not arg.privado_integral,arg.privado_integral))
        d['edicao']='Privada' if arg.privado_integral else 'Familiar'
        embutir(d,arg.entrada.parent)
        with arg.saida.open('x',encoding='utf-8') as out:
            arg.saida.chmod(0o600)
            out.write(montar(d))
