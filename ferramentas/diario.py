"""Guarda o recorte consultado e recupera leituras feitas no mesmo acervo."""
import os,json,argparse,datetime,re
from pathlib import Path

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

def _abrir_local(nome, flags):
    if Path(nome).is_symlink():
        raise ValueError(f"O arquivo {Path(nome).name} é um link simbólico.")
    return os.open(nome, flags | getattr(os, "O_NOFOLLOW", 0), 0o600)


def ler_jsonl(path):
    try:
        arquivo = open(path, encoding="utf-8", opener=_abrir_local)
    except FileNotFoundError:
        return
    with arquivo:
        for linha in arquivo:
            if linha.strip():
                yield json.loads(linha)


def acrescentar_jsonl(path, registro):
    linha = json.dumps(registro, ensure_ascii=False).encode("utf-8") + b"\n"
    with open(path, "a+b", opener=_abrir_local) as arquivo:
        # Um registro importado pode ter terminado sem quebra de linha.
        if arquivo.seek(0, os.SEEK_END):
            arquivo.seek(-1, os.SEEK_END)
            if arquivo.read(1) != b"\n":
                linha = b"\n" + linha
        arquivo.write(linha)


def anotar(path,campos):
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    acrescentar_jsonl(path, {'dia':datetime.date.today().isoformat(),**campos})

def consultar(d,lugar,ano):
    from buscar_texto import limpar
    for nome in ('buscas.jsonl','paginas.jsonl'):
        for dado in ler_jsonl(d/nome):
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
    try:
        if modo=='ja':
            for r in consultar(pasta(),**args):print(json.dumps(r,ensure_ascii=False))
        else:anotar(pasta()/('buscas.jsonl' if modo=='busca' else 'paginas.jsonl'),args)
    except (OSError, ValueError) as erro:
        raise SystemExit(f'Confira o diário. {erro}')
