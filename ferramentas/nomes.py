"""Índice privado de pessoas para comparar nomes, anos e menções em transcrições."""
import argparse,json,os,re,tempfile
from pathlib import Path
from buscar_texto import limpar,paginas
from diario import pasta
from grafias import grafias
from reconciliar import extrair_html

def nomes(p):
    for s in [p['nome'],*p.get('outros_nomes',[]),*p.get('formas',[]),p.get('nome_paralelo',{}).get('nome',''),*(g['nome'] for g in p.get('grafias',[]))]:
        if s:yield s
def formas(n):
    yield n
    t=n.split()
    if len(t)>1:
        yield t[0]+' '+t[-1]
        yield t[0][0]+'. '+t[-1]
        for x in grafias(t[-1],maximo=14):yield ' '.join(t[:-1]+[x])
def cruzar(lista,s,ano=None,trecho=False):
    termos=' '+limpar(s)+' '
    for item in lista:
        if ano and (ano<(item.get('nasceu') or -9999) or ano>(item.get('morreu') or 9999)):continue
        for n in nomes(item):
            encontrados=[v for v in formas(n) if ' '+limpar(v)+' ' in termos or (not trecho and termos in ' '+limpar(v)+' ')]
            if encontrados:
                yield item,encontrados[0]
                break
def main():
    p=argparse.ArgumentParser(description=__doc__)
    subs=p.add_subparsers(dest='cmd',required=True)
    for modo in ('montar','anotar','texto','quem','formas'):
        q=subs.add_parser(modo)
        q.add_argument('--lista',type=Path,help='Índice JSON privado. Por padrão usa nomes-v3.json no diário do projeto.')
        if modo=='montar':q.add_argument('dados',type=Path)
        if modo in ('anotar','quem'):q.add_argument('nome')
        if modo=='anotar':
            q.add_argument('--forma',action='append',default=[])
            for k in ('sexo','nasceu','morreu','lugar','pai-ou-mae','conjuge','ramo','quem'):
                q.add_argument('--'+k,type=int if k in ('nasceu','morreu') else str)
        if modo in ('texto','quem'):q.add_argument('--ano',type=int)
        if modo=='texto':
            q.add_argument('arquivos',nargs='+')
            q.add_argument('--procurava')
            q.add_argument('--so')
            q.add_argument('--max',type=int,default=100)
        if modo=='formas':q.add_argument('nomes',nargs='*')
    a=p.parse_args()
    if a.cmd=='formas' and a.nomes:
        for n in a.nomes:print(*dict.fromkeys(formas(n)),sep='\n')
        return
    if a.lista is None:a.lista=pasta()/'nomes-v3.json'
    lista=json.loads(a.lista.read_text(encoding='utf-8')) if a.lista.exists() else []
    if not isinstance(lista,list):p.error('Indique um índice da edição 3 ou um novo caminho.')
    if a.cmd=='montar':
        d=extrair_html(a.dados)[0] if a.dados.suffix=='.html' else json.loads(a.dados.read_text(encoding='utf-8'))
        for r in d['pessoas']:
            alvo=next((x for x in lista if x.get('id')==r['id']),None)
            if alvo is None:alvo={};lista.append(alvo)
            alvo.update(id=r['id'],nome=r['nome'],outros_nomes=list(nomes(r))[1:],nasceu=r.get('nasc',{}).get('ano'),morreu=r.get('morte',{}).get('ano'))
    elif a.cmd=='anotar':
        candidatos=[x for x in lista if (x.get('id')==a.quem if a.quem else x['nome']==a.nome)]
        if len(candidatos)>1:p.error('Homônimos. Use --quem com o ID.')
        if candidatos:alvo=candidatos[0]
        else:alvo={'nome':a.nome,'id':a.quem or 'nota-'+str(len(lista)+1)};lista.append(alvo)
        alvo.setdefault('formas',[]).extend(a.forma)
        for k in ('sexo','nasceu','morreu','lugar','pai_ou_mae','conjuge','ramo'):
            if getattr(a,k):alvo[k]=getattr(a,k)
    elif a.cmd=='formas':
        for n in a.nomes or [x['nome'] for x in lista]:print(*dict.fromkeys(formas(n)),sep='\n')
        return
    elif a.cmd=='quem':
        for r,s in cruzar(lista,a.nome,a.ano):print(r.get('id'),r['nome'],s)
        return
    else:
        n=0
        for f,i,t in paginas(a.arquivos):
            for x,s in cruzar(lista,t,a.ano,True):
                if a.so and a.so not in (x.get('id'),x['nome'],x.get('ramo')):continue
                print(f,i,x.get('id'),x['nome'],s,'alvo' if a.procurava in (x['nome'],x['id']) else 'menção',sep='\t')
                n+=1
                if n>=a.max:return
        return
    a.lista.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile('w',dir=a.lista.parent,delete=False,encoding='utf8') as f:json.dump(lista,f,ensure_ascii=False,indent=2)
    os.replace(f.name,a.lista)
if __name__=='__main__':main()
