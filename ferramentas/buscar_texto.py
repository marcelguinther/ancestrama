"""Pesquisa local em transcrições. Cada quebra de formulário inicia uma página."""
import argparse,re
from pathlib import Path
from grafias import grafias
from variantes import simples

def limpar(t):
    return ' '.join(re.findall(r'\w+',simples(t)))
def paginas(arquivos):
    for f in map(Path,arquivos):
        for path in sorted(f.rglob('*.txt')) if f.is_dir() else [f]:
            for n,txt in enumerate(path.read_text(encoding='utf8',errors='replace').split('\f'),1):
                yield path,n,re.sub(r'(?<=\w)-\s*\n(?=\w)','',txt)
def localizar(arquivos,termos,regex=None):
    formas=list(dict.fromkeys(limpar(t) for t in termos if limpar(t)))
    padrao=re.compile(r'\b(?:'+'|'.join(map(re.escape,formas))+r')\b') if formas else None
    filtro=re.compile(regex,re.I) if regex else None
    for f,p,t in paginas(arquivos):
        for i,linha in enumerate(t.splitlines(),1):
            if (padrao and padrao.search(limpar(linha))) or (filtro and filtro.search(linha)):
                yield f,p,i,linha
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lista',type=Path)
    p.add_argument('--grafias',action='store_true')
    p.add_argument('--regex')
    p.add_argument('--max',type=int,default=100)
    p.add_argument('itens',nargs='+')
    a=p.parse_args()
    arqs=[x for x in a.itens if Path(x).exists()]
    termos=[x for x in a.itens if x not in arqs]
    if a.lista:termos.extend(a.lista.read_text(encoding='utf-8').splitlines())
    if a.grafias:termos=[g for n in termos for g in grafias(n)]
    if not arqs or not (a.regex or termos):p.error('Informe arquivo e termos ou expressão.')
    from itertools import islice
    for row in islice(localizar(arqs,termos,a.regex),a.max):print(*row,sep='\t')
