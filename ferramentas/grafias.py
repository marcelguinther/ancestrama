"""Sugestões para índices e OCR. Preserve sempre o texto do documento."""
import argparse,re
from variantes import variantes
from collections import deque

def grafias(nome,duas=False,maximo=40):
    if maximo<1:return []
    v=variantes(nome,nome,['de','pl','pt','cs','la','ru'])
    candidatos=[nome,*v['sobrenomes_para_busca']]
    for formas in v['prenomes_para_busca'].values():candidatos.extend(formas)
    fila=deque((n,0) for n in candidatos)
    conhecidos={}
    while fila and len(conhecidos)<maximo:
        n,nivel=fila.popleft()
        if n in conhecidos:continue
        conhecidos[n]=None
        if nivel>=1+int(duas):continue
        for par in ['rn m','cl d','u n','i j y','s z ss','ph f','c k ck','v w','th t','ll l','h ','ae ä','oe ö','ue ü','ski sky','cz tsch','sch sz','rz r','ch x','b v','ei ey','nn n','ç ss','l i','ri n']:
            formas=par.split(' ')
            for src in filter(bool,formas):
                for m in re.finditer(src,n,re.I):
                    for novo in formas:
                        if novo!=src:
                            if m[0][0].isupper():novo=novo.capitalize()
                            fila.append((n[:m.start()]+novo+n[m.end():],nivel+1))
    return list(conhecidos)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--duas',action='store_true')
    p.add_argument('--max',type=int,default=40)
    p.add_argument('nome',nargs='+')
    a=p.parse_args()
    for n in a.nome:print(*grafias(n,a.duas,a.max),sep='\n')
