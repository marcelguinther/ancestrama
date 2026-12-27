"""Índices privados e retomada local. Biblioteca padrão, sem rede."""
import argparse
import hashlib
import html
import json
import os
import re
import tempfile
import unicodedata
from pathlib import Path
from urllib.parse import quote, urlsplit

MANIFESTO = "genealogia.json"
MARCA = "<!-- ancestrama:indice-v1 -->"
# Somente estes cabeçalhos identificam índices produzidos por versões anteriores.
ANTIGAS = ("<!-- genealogia-com-fontes:indice-v1 -->", "<!-- genealogia-autonoma:indice-v1 -->")
NOTAS = {
    "README.md": """# Projeto privado de genealogia

Comece pela [retomada](RETOMADA.md). [Decisões](DECISOES.md) · [Próximos testes](PENDENCIAS.md) · [Entregas](ENTREGAS.md)

[Base e cobertura](indices/RESUMO.md) · [Pessoas](indices/PESSOAS.md) · [Fontes](indices/FONTES.md) · [Grafias](indices/GRAFIAS.md) · [Campanhas](indices/CAMPANHAS.md)
""",
    "RETOMADA.md": """# Retomada

## Pergunta atual e ramo

## Última conclusão e fontes

## Divergências que mudam a resposta

## Próxima consulta e condição de parada

## Preferências e limites da família
""",
    "DECISOES.md": """# Decisões por afirmação

Acrescente uma entrada por mudança. Preserve decisões anteriores e indique qual foi superada.

| Data | Pessoa e afirmação | Grau de certeza | Fontes e ato comum | Hipótese rival | Motivo e revisão |
|---|---|---|---|---|---|
""",
    "PENDENCIAS.md": """# Próximos testes

| Prioridade | Pessoa ou ramo | Pergunta | Cobertura anterior | Próximo teste | O que muda ou encerra a busca |
|---|---|---|---|---|---|
""",
    "ENTREGAS.md": """# Entregas por edição

| Versão | Público | Fonte dos dados | Arquivos | Conferências e limites |
|---|---|---|---|---|
""",
}


def local(raiz, nome):
    p = raiz / nome
    if p.is_symlink() or not p.resolve().is_relative_to(raiz):
        raise ValueError(f"Caminho externo ou simbólico. Confira {nome}")
    return p


def salvar(p, conteudo):
    if p.exists() and p.read_text(encoding='utf-8') == conteudo:
        return
    p.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=p.parent, delete=False) as f:
        f.write(conteudo)
    os.replace(f.name, p)


def validar_caminhos(raiz, cfg):
    if cfg.get('versao') != 1:
        raise ValueError("Versão do manifesto desconhecida.")
    for k in ('base','diario'):
        nome = cfg.get(k)
        if k=='base' and nome is None:
            continue
        if not nome or Path(nome).is_absolute() or '..' in Path(nome).parts:
            raise ValueError(f"Use um caminho relativo ao projeto para {k}.")
        local(raiz,nome)


def retomar(raiz):
    cfg = json.loads(local(raiz,MANIFESTO).read_text(encoding='utf-8'))
    validar_caminhos(raiz,cfg)
    sincronizar(raiz,True)
    print("Base ativa do manifesto ·", cfg.get('base') or 'a definir')
    print("Diário ativo ·", cfg['diario'])
    print("Notas manuais · confira a edição citada com o manifesto acima.\n")
    print(local(raiz,'RETOMADA.md').read_text(encoding='utf-8'))


def iniciar(raiz, base=None, diario=None):
    raiz.mkdir(parents=True, exist_ok=True, mode=0o700)
    cfg = local(raiz, MANIFESTO)
    if cfg.exists():
        dados = json.loads(cfg.read_text(encoding='utf-8'))
        if any(v and dados.get(k) != v for k, v in [('base', base), ('diario', diario)]):
            raise ValueError("Projeto existente. Revise o manifesto antes de trocar a base ou o diário.")
    else:
        dados = dict(versao=1, base=base, diario=diario or "diario")
        validar_caminhos(raiz,dados)
        if base:
            p = local(raiz, base)
            if not p.is_file():
                raise ValueError(f"Base ausente. Confira {base}")
            if not isinstance(json.loads(p.read_text(encoding='utf-8')).get("pessoas"), list):
                raise ValueError("A base não tem a lista pessoas.")
        local(raiz, dados['diario'])
        salvar(cfg, json.dumps(dados, ensure_ascii=False, indent=2)+"\n")
    for nome, texto in NOTAS.items():
        p = local(raiz, nome)
        if not p.exists():
            salvar(p, texto)
    sincronizar(raiz)


def texto(x):
    s = ' '.join(str(x or '').split())
    return html.escape(s, quote=False).replace('|', '&#124;').replace('[','&#91;').replace(']','&#93;')


def normal(x):
    return ''.join(c for c in unicodedata.normalize('NFKD', x.casefold().replace('ł','l')) if not unicodedata.combining(c))


def tabela(titulo, campos, linhas):
    return (MARCA+"\n# "+titulo+"\n\nPrivado · [Início](../README.md) · Gerado da base e do diário. Registre interpretações nas notas do projeto.\n\n"
            +" | ".join(campos)+"\n"+" | ".join(['---']*len(campos))+"\n"
            +"".join(" | ".join(r)+"\n" for r in linhas))


def montar(raiz):
    cfg = json.loads(local(raiz, MANIFESTO).read_text(encoding='utf-8'))
    validar_caminhos(raiz,cfg)
    base = cfg.get("base")
    conteudo = local(raiz, base).read_bytes() if base else b'{"pessoas":[]}'
    d = json.loads(conteudo)
    pessoas, docs = d['pessoas'], d.get('documentos', [])
    for itens in (pessoas, docs):
        if len({x['id'] for x in itens}) != len(itens):
            raise ValueError("Há IDs repetidos na base.")
    nomes = {x['id']:x['nome'] for x in pessoas}
    fichas, grafias, fontes, campanhas = [], [], [], []
    for p in pessoas:
        def lado(k):
            cod = p.get(k)
            if not cod:
                return '—'
            a = p.get('ligacao_'+k,{})
            return texto(f"{cod} {nomes.get(cod,'ID ausente')} · {a.get('nivel','sem classificação')} {' '.join(a.get('docs',[]))}")
        fichas.append([texto(p['id']), texto(p['nome']), lado('pai'), lado('mae')])
        def forma(tipo, nome, doc):
            grafias.append(list(map(texto,[p['id'],p['nome'],tipo,nome,doc or '—'])))
        for g in p.get('grafias',[]):
            forma(g['tipo'],g['nome'],g.get('doc'))
        paralelo = p.get('nome_paralelo')
        if paralelo:
            forma(paralelo['tipo'], paralelo['nome'], ', '.join(paralelo.get('docs', [])))
        for nome in p.get('outros_nomes',[]):
            forma("Outra forma cadastrada, verificar",nome,None)
        for nome in p.get('variantes_busca',[]):
            forma("Busca",nome,None)
    for x in docs:
        url = x.get('link') or ''
        ref = texto(x.get('titulo'))
        if urlsplit(url).scheme in ('http','https') and not re.search(r'[\s<>]',url):
            ref = '['+ref+']('+url.replace('(','%28').replace(')','%29')+')'
        fontes.append([texto(x['id']),ref,texto(x.get('onde')),texto(x.get('lido')),texto(', '.join(x.get('pessoas',[])))])
    m = local(raiz, cfg['diario'])/'campanhas'
    for file in sorted(m.glob('*/fila.json')):
        dados = json.loads(local(raiz, file).read_text(encoding='utf-8'))
        log = local(raiz, file.with_name('decisoes.jsonl'))
        rows = [json.loads(x) for x in log.read_text(encoding='utf-8').splitlines() if x.strip()] if log.exists() else []
        last = {x['id']:x['resultado'] for x in rows}
        def link(p, label):
            return '['+texto(label)+']('+quote(os.path.relpath(p, raiz/'indices'))+')'
        campanhas.append([link(file,file.parent.name), texto(dados.get('objetivo')), str(len(dados['tarefas'])),
                          link(log,len(rows)) if rows else '0', texto(' · '.join(f'{k} ({list(last.values()).count(k)})' for k in sorted(set(last.values()))))])
    resumo = (MARCA+"\n# Cobertura da pesquisa privada\n\n[Início](../README.md) · [Retomada](../RETOMADA.md)\n\n"
              +("Base [abrir JSON](../"+quote(base)+") · `"+base+"`" if base else "Sem base definida. Registre o caminho em genealogia.json quando existir.")
              +f"\n\n- [Pessoas](PESSOAS.md) · {len(pessoas)} fichas, incluindo hipóteses e colaterais\n- [Fontes](FONTES.md) · {len(docs)} referências, inclusive cópias e índices\n- [Grafias](GRAFIAS.md) · {len(grafias)} entradas\n- [Campanhas](CAMPANHAS.md) · {len(campanhas)} filas\n- Livro · {len(d.get('livro',[]))} capítulos\n"
              +("\nSHA-256 da base · `"+hashlib.sha256(conteudo).hexdigest()+"`\n" if base else ''))
    return {'RESUMO.md':resumo,
            'PESSOAS.md':tabela('Pessoas e vínculos',['ID','Nome','Pai e vínculo','Mãe e vínculo'],fichas),
            'FONTES.md':tabela('Fontes e localizadores',['ID','Referência','Onde','Leitura','Pessoas relacionadas'],fontes),
            'GRAFIAS.md':tabela('Nomes por fonte e hipótese',['ID','Ficha','Uso','Grafia','Fonte'],grafias),
            'CAMPANHAS.md':tabela('Histórico de campanhas',['Fila','Pergunta','Tarefas','Registros','Último resultado por tarefa, sem reavaliar dependências'],campanhas)}


def sincronizar(raiz, conferir=False):
    arquivos = {local(raiz, 'indices/'+k):v for k,v in montar(raiz).items()}
    erros = []
    for p, esperado in arquivos.items():
        if not p.exists():
            erros.append(p.name)
            continue
        atual = p.read_text(encoding='utf-8')
        marca, _, corpo = atual.partition('\n')
        if marca not in (MARCA, *ANTIGAS):
            raise ValueError(f"Preservado arquivo manual {p}")
        # Conferir e retomar são operações de leitura. Só atualizar migra o cabeçalho.
        if MARCA + '\n' + corpo != esperado:
            erros.append(p.name)
    if conferir:
        for nome in NOTAS:
            if not local(raiz,nome).is_file():
                erros.append(nome)
        if erros:
            raise ValueError("Ausentes ou desatualizados · "+', '.join(erros))
    else:
        for p,t in arquivos.items():
            salvar(p,t)


def buscar(raiz, termo):
    for nome, texto_md in montar(raiz).items():
        for linha in texto_md.splitlines():
            if ' | ' in linha and normal(termo) in normal(linha):
                print(nome,linha)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("acao",choices=["iniciar","atualizar","verificar","buscar","retomar"])
    parser.add_argument("pasta",type=Path)
    parser.add_argument("--base",help="JSON privado, relativo à pasta do projeto")
    parser.add_argument("--diario",help="Pasta do diário relativa ao projeto")
    parser.add_argument("--termo")
    a=parser.parse_args()
    raiz=a.pasta.expanduser().resolve()
    if a.acao!='iniciar' and (a.base or a.diario):
        parser.error("Use --base e --diario apenas em iniciar.")
    if a.acao=='iniciar':
        iniciar(raiz,a.base,a.diario)
    elif a.acao=='buscar':
        if not (a.termo or '').strip():
            parser.error("Informe --termo")
        return buscar(raiz,a.termo.strip())
    elif a.acao=='retomar':
        retomar(raiz)
    else:
        sincronizar(raiz,a.acao=='verificar')
    print('Projeto privado ·',raiz)


if __name__=='__main__':
    try:
        main()
    except (ValueError,KeyError,TypeError,OSError) as e:
        raise SystemExit(f"Confira o projeto. {e}")
