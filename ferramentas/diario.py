"""Guarda o recorte consultado e recupera leituras feitas no mesmo acervo."""
import os,json,argparse,datetime,re
from pathlib import Path
from buscar_texto import limpar

def pasta():
    destino=os.environ.get('ANCESTRAMA_DIARIO',os.environ.get('GENEALOGIA_DIARIO'))
    if destino:
        return Path(destino).expanduser().resolve()
    for d in [Path.cwd(),*Path.cwd().parents]:
        cfg=d/'genealogia.json'
        if cfg.exists():
            from projeto import validar_caminhos,local
            try:
                dados=json.loads(local(d,cfg).read_text(encoding='utf-8'))
                validar_caminhos(d,dados)
            except (OSError,ValueError,TypeError,KeyError) as erro:
                raise SystemExit(f'Confira o manifesto do projeto. {erro}')
            return d/dados['diario']
    raise SystemExit('Abra a pasta com genealogia.json ou defina ANCESTRAMA_DIARIO para o diário privado.')

def anotar(path,campos):
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    registro={'dia':datetime.date.today().isoformat(),**campos}
    with path.open('a',encoding='utf8') as h:h.write(json.dumps(registro,ensure_ascii=False)+'\n')

def consultar(d,lugar,ano):
    for nome in ('buscas.jsonl','paginas.jsonl'):
        arquivo=d/nome
        if not arquivo.exists():continue
        for linha in arquivo.read_text(encoding='utf-8').splitlines():
            if not linha.strip():continue
            dado=json.loads(linha)
            if limpar(lugar) not in limpar(' '.join(map(str,dado.values()))):continue
            anos=[int(v) for v in re.findall(r'\b\d{4}\b',str(dado.get('anos','')))]
            if ano and anos and not min(anos)<=ano<=max(anos):continue
            yield dado
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='modo',required=True)
    b=sub.add_parser('busca')
    for k in ('lugar','tipo','anos'):b.add_argument(k)
    for k in ('leu','quem','achou','controle'):b.add_argument('--'+k,required=k!='controle')
    f=sub.add_parser('pagina')
    for k in ('livro','numero','texto'):f.add_argument(k)
    j=sub.add_parser('ja')
    j.add_argument('lugar')
    j.add_argument('ano',nargs='?',type=int)
    args=vars(p.parse_args())
    modo=args.pop('modo')
    if modo=='ja':
        for r in consultar(pasta(),**args):print(json.dumps(r,ensure_ascii=False))
    else:anotar(pasta()/('buscas.jsonl' if modo=='busca' else 'paginas.jsonl'),args)
