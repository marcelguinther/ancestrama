"""Reconcilia versões da mesma edição. Só lê arquivos locais. Saída privada."""
import argparse
import base64
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys
import unicodedata

def ler(p):
    return json.loads(p.read_text(encoding='utf-8'))

def mapa(d,k):
    return {x['id']:x for x in d.get(k,[])}

def limpar(txt):
    t=unicodedata.normalize('NFKD',txt.casefold().replace('ł','l'))
    return re.sub(r'[^\w]+','', ''.join(c for c in t if not unicodedata.combining(c)))

def comparar(a,b):
    """Mapeia alterações e conclusões dependentes sem mudar o grau de prova."""
    alterados={}
    for k in ('pessoas','lugares','documentos'):
        x,y=mapa(a,k),mapa(b,k)
        alterados[k]=sorted(i for i in set(x)|set(y) if x.get(i)!=y.get(i))
    pessoas=set(alterados['pessoas'])
    docs=set(alterados['documentos'])
    lugares=set(alterados['lugares'])
    def afetado(o):
        if isinstance(o,list):
            return any(afetado(v) for v in o)
        if not isinstance(o,dict):
            return False
        return (bool(docs.intersection(o.get('docs',[]))) or o.get('doc') in docs
                or o.get('lugar') in lugares
                or any(afetado(v) for v in o.values()))
    for d in (a,b):
        for x in d.get('documentos',[]):
            if x['id'] in docs:
                pessoas.update(x.get('pessoas',[]))
        pessoas.update(p['id'] for p in d['pessoas'] if afetado(p))
    # Vínculo reavaliado afeta caminhos até a raiz, sem invalidar o fato do outro ramo.
    conferir=set(pessoas)
    while True:
        novos={p['id'] for d in (a,b) for p in d['pessoas']
               if {p.get('pai'),p.get('mae')} & conferir} - conferir
        if not novos:break
        conferir.update(novos)
    capitulos=[]
    for i,c in enumerate(b.get('livro',[]),1):
        if (conferir.intersection(c.get('pessoas',[])) or docs.intersection(c.get('fontes',[]))
            or lugares.intersection(c.get('lugares',[])) or (isinstance(c.get('imagem'),dict) and c['imagem'].get('documento') in docs)):
            capitulos.append(dict(numero=i,titulo=c.get('titulo')))
    return dict(alterados=alterados,caminhos_a_rever=sorted(conferir),capitulos_a_reler=capitulos,
                livro_mudou=a.get('livro')!=b.get('livro'))

def anexos(paths):
    grupos={}
    for path in paths:
        h=hashlib.sha256()
        with path.open('rb') as arquivo:
            for bloco in iter(lambda:arquivo.read(1048576),b''):h.update(bloco)
        grupos.setdefault(h.hexdigest(),[]).append(str(path))
    return list(grupos.values())

class Blocos(HTMLParser):
    """Lê os blocos de dados sem abrir links nem executar o leitor."""
    def __init__(self):
        super().__init__()
        self.blocos = {'dados': [], 'pdf-integral': []}
        self.atual = None

    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self.atual = self.blocos.get(dict(attrs).get('id'))
            if self.atual is not None:
                self.atual.append('')

    def handle_data(self, data):
        if self.atual is not None:
            self.atual[-1] += data

    def handle_endtag(self, tag):
        if tag == 'script':
            self.atual = None


def ler_html(path):
    s = path.read_text(encoding='utf-8')
    leitor = Blocos()
    leitor.feed(s)
    leitor.close()
    dados = leitor.blocos['dados']
    if len(dados) != 1:
        raise ValueError('Bloco JSON dados ausente ou duplicado no HTML')
    return json.loads(dados[0]), s, leitor.blocos['pdf-integral']


def extrair_html(path):
    dados, s, _ = ler_html(path)
    return dados, s


def pdf_incorporado(s, blocos):
    # Os perfis personalizados inserem @@PDF@@ em uma posição própria.
    # O conteúdo de um PDF em base64 começa com a assinatura de %PDF-.
    if not blocos:
        blocos = re.findall(r'(?<![A-Za-z0-9+/])JVBERi0[A-Za-z0-9+/]*={0,2}', s)
    if not blocos:
        return None, s  # HTML avulso, cujo botão abre a impressão.
    if len(blocos) != 1:
        raise ValueError('PDF incorporado duplicado no HTML')
    try:
        dados = base64.b64decode(''.join(blocos[0].split()), validate=True)
    except ValueError as erro:
        raise ValueError('Base64 inválida no PDF incorporado') from erro
    if not dados.startswith(b'%PDF-'):
        raise ValueError('PDF incorporado sem cabeçalho válido')
    return dados, s.replace(blocos[0], '', 1)


def texto_pdf(arquivo=None, dados=None):
    origem = str(arquivo.resolve()) if arquivo else '-'
    return subprocess.run(
        ['pdftotext', '-enc', 'UTF-8', origem, '-'],
        input=dados, check=True, capture_output=True
    ).stdout.decode('utf-8')

def verificar(base,anterior=None,arquivos=(),html=None,pdf=None,exigir=(),restrito=(),compartilhar=False):
    d=ler(base)
    erros=[]
    r={'erros':erros,'grupos_de_arquivos_identicos':anexos(arquivos)}
    if anterior:r['reconciliacao']=comparar(ler(anterior),d)
    if compartilhar:
        from montar import proteger
        proteger(d,True)
    livro=d.get('livro',[])
    docs=mapa(d,'documentos')
    amostras={}
    if html:
        e,raw,blocos=ler_html(html)
        try:
            download,raw=pdf_incorporado(raw,blocos)
        except ValueError as erro:
            erros.append(str(erro))
        else:
            if download is not None:
                mesmo_pdf = pdf is not None and download == pdf.read_bytes()
                if pdf is not None and not mesmo_pdf:
                    erros.append('PDF incorporado no HTML diferente do PDF fornecido')
                if restrito and not mesmo_pdf:
                    amostras['PDF incorporado'] = texto_pdf(dados=download)
        amostras['HTML']=raw+' '+json.dumps(e,ensure_ascii=False)
        if [(x.get('titulo'),x.get('texto'),x.get('fontes')) for x in livro]!=[(x.get('titulo'),x.get('texto'),x.get('fontes')) for x in e.get('livro',[])]:
            erros.append('Texto, ordem ou fontes do livro divergentes no HTML')
        if compartilhar and e.get('edicao')=='Privada':
            erros.append('HTML privado na conferência da edição familiar')
        if d.get('raiz')!=e.get('raiz'):
            erros.append('Pessoa inicial diferente no HTML')
        def fichas(dados):
            return {p['id']:(p.get('nome'),p.get('pai'),p.get('mae')) for p in dados.get('pessoas',[])}
        if fichas(d)!=fichas(e) or len(d.get('pessoas',[]))!=len(e.get('pessoas',[])):
            erros.append('Pessoas diferentes no HTML')
    for i in exigir:
        if i not in docs or not any(i in c.get('fontes',[]) for c in livro):
            erros.append('Documento ausente da base ou das fontes dos capítulos: '+i)
            continue
        if html:
            doc=mapa(e,'documentos').get(i)
            if not doc: erros.append('Documento ausente do HTML: '+i)
            elif docs[i].get('imagem'):
                img=docs[i]['imagem']
                if isinstance(img,dict):img=img['src']
                if not img.startswith('data:'):
                    f=(base.parent/img).resolve()
                    if base.parent.resolve() not in f.parents:raise ValueError('Imagem fora da pasta')
                    img=base64.b64encode(f.read_bytes()).decode()
                copia=doc.get('imagem','')
                if isinstance(copia,dict):copia=copia.get('src','')
                if img.split(',')[-1]!=copia.split(',')[-1]:
                    erros.append('Imagem diferente ou ausente no HTML: '+i)
    if pdf:
        txt=texto_pdf(arquivo=pdf)
        amostras['PDF']=txt
        pags=[limpar(x) for x in txt.rstrip('\f').split('\f')]
        r['paginas_pdf']=len(pags)
        conteudo='\n'.join(pags)
        cursor=0
        for j,c in enumerate(livro,1):
            inicio=cursor
            for trecho in [c['titulo'],*c.get('texto',[])]:
                trecho=limpar(trecho)
                if not trecho:continue
                pos=conteudo.find(trecho,cursor)
                if pos<0:
                    erros.append(f'Capítulo {j} divergente, repartido ou sem texto extraível no PDF')
                    cursor=inicio
                    break
                cursor=pos+len(trecho)
    for tipo,bruto in amostras.items():
        if restrito:
            texto=limpar(re.sub(r'data:image/[^,]+,[-+/a-zA-Z0-9=]+','',bruto))
            for i,x in enumerate(restrito,1):
                if limpar(x) and limpar(x) in texto:erros.append(f'Termo reservado {i} no {tipo}')
    return r

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base',type=Path)
    parser.add_argument('--compartilhar',action='store_true',help='Aplicar o filtro familiar à base antes de conferir a edição.')
    for k in ('anterior','html','pdf'):parser.add_argument('--'+k,type=Path)
    parser.add_argument('--anexo',dest='arquivos',action='append',type=Path,default=[])
    for k in ('exigir','restrito'):parser.add_argument('--'+k,action='append',default=[])
    try:
        r=verificar(**vars(parser.parse_args()))
        print(json.dumps(r,ensure_ascii=False,indent=2))
        sys.exit(int(bool(r['erros'])))
    except (ValueError,KeyError,OSError,subprocess.CalledProcessError) as e:
        sys.exit('Revisar entradas e pdftotext se usar PDF. '+str(e))
