#!/usr/bin/env python3
"""Compare dois PDFs locais: python3 -B visual.py REFERENCIA CANDIDATO PASTA_RESULTADO."""
import argparse
import difflib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unicodedata

try:
    from pypdf import PdfReader
    from pypdf.generic import ContentStream
    from PIL import Image, ImageChops, ImageDraw, ImageStat
except ImportError as exc:
    runtime = Path.home() / '.local/share/ancestrama/runtime/venv/bin/python3'
    if runtime.exists() and Path(sys.executable).resolve() != runtime.resolve():
        os.execv(str(runtime), [str(runtime), '-B', *sys.argv])
    sys.exit(f'Dependência ausente: {exc}. Instale pypdf e Pillow no ambiente local.')


def normalizar(texto):
    return ' '.join(unicodedata.normalize('NFKC', texto).split())


def links(page):
    resultado = []
    for referencia in page.get('/Annots', []):
        anotacao = referencia.get_object()
        if anotacao.get('/Subtype') != '/Link':
            continue
        acao = anotacao.get('/A')
        acao = acao.get_object() if acao else {}
        uri = acao.get('/URI')
        destino = anotacao.get('/Dest') or acao.get('/D')
        # Destinos internos podem conter referências indiretas que mudam entre PDFs.
        resultado.append({'tipo': 'externo' if uri else 'interno' if destino else 'outro',
                          'uri': str(uri) if uri else None})
    return resultado


def elementos(page, reader):
    contagem = {'operadores_vetoriais': 0, 'imagens': 0, 'formularios': 0}
    vetores = {b'm', b'l', b'c', b'v', b'y', b'h', b're', b'S', b's', b'f', b'F', b'f*', b'B', b'B*', b'b', b'b*'}

    def percorrer(conteudo, recursos, ancestrais):
        if conteudo is None:
            return
        fluxo = ContentStream(conteudo, reader)
        xobjects = recursos.get('/XObject', {}) if recursos else {}
        xobjects = xobjects.get_object() if xobjects else {}
        for operandos, operador in fluxo.operations:
            if operador in vetores:
                contagem['operadores_vetoriais'] += 1
            elif operador == b'INLINE IMAGE':
                contagem['imagens'] += 1
            elif operador == b'Do' and operandos:
                objeto = xobjects.get(operandos[0])
                if objeto is None:
                    continue
                identidade = (getattr(objeto, 'idnum', None), getattr(objeto, 'generation', None))
                obj = objeto.get_object()
                subtipo = obj.get('/Subtype')
                if subtipo == '/Image':
                    contagem['imagens'] += 1
                elif subtipo == '/Form':
                    contagem['formularios'] += 1
                    if identidade not in ancestrais:
                        percorrer(obj, obj.get('/Resources', recursos), ancestrais | {identidade})
    percorrer(page.get_contents(), page.get('/Resources', {}).get_object(), set())
    return contagem


def metadados(page, reader):
    caixa = page.cropbox
    texto = normalizar(page.extract_text() or '')
    return {'dimensoes_pt': [round(float(caixa.width), 2), round(float(caixa.height), 2)],
            'rotacao_graus': page.rotation, 'links': links(page),
            'texto_caracteres_normalizados': len(texto), 'elementos': elementos(page, reader)}, texto


def rasterizar(pdf, indice, pasta):
    prefixo = pasta / f'pagina-{indice}'
    subprocess.run(['pdftoppm', '-f', str(indice), '-l', str(indice), '-r', '150',
                    '-singlefile', '-png', str(pdf), str(prefixo)], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    with Image.open(str(prefixo) + '.png') as im:
        return im.convert('RGB')


def diferenca_pixel(a, b):
    largura, altura = min(a.width, b.width), min(a.height, b.height)
    if not largura or not altura:
        return None
    # A diferença cobre somente a interseção; dimensões divergentes são informadas separadamente.
    delta = ImageChops.difference(a.crop((0, 0, largura, altura)), b.crop((0, 0, largura, altura)))
    media = sum(ImageStat.Stat(delta).mean) / 3
    return {'media_absoluta_0_255_intersecao': round(media, 3),
            'dimensoes_px_iguais': a.size == b.size,
            'intersecao_px': [largura, altura]}


def miniatura(imagem, largura, altura):
    copia = imagem.copy()
    copia.thumbnail((largura, altura), Image.Resampling.LANCZOS)
    return copia


def comparar(referencia, candidato, saida):
    if not shutil.which('pdftoppm'):
        raise RuntimeError('pdftoppm (Poppler) não encontrado no PATH.')
    leitores = [PdfReader(str(referencia)), PdfReader(str(candidato))]
    quantidades = [len(leitor.pages) for leitor in leitores]
    if not max(quantidades):
        raise ValueError('Os dois PDFs estão vazios.')
    saida.mkdir(parents=True, exist_ok=True)
    paginas = []
    largura_celula, altura_celula, margem, cabecalho = 320, 410, 20, 55
    folha = Image.new('RGB', (2 * largura_celula + 3 * margem,
                               max(quantidades) * altura_celula + cabecalho + margem), '#e9edf0')
    desenho = ImageDraw.Draw(folha)
    desenho.text((margem, 15), 'REFERÊNCIA', fill='black')
    desenho.text((2 * margem + largura_celula, 15), 'CANDIDATO', fill='black')
    with tempfile.TemporaryDirectory(prefix='ancestrama-visual-') as temporario:
        base = Path(temporario)
        for indice in range(max(quantidades)):
            info, textos, imagens = [None, None], [None, None], [None, None]
            for lado, pdf in enumerate((referencia, candidato)):
                x = margem + lado * (largura_celula + margem)
                y = cabecalho + indice * altura_celula
                desenho.text((x, y), f'Página {indice + 1}', fill='black')
                if indice >= quantidades[lado]:
                    desenho.text((x, y + 25), 'Página ausente', fill='#a02020')
                    continue
                info[lado], textos[lado] = metadados(leitores[lado].pages[indice], leitores[lado])
                imagens[lado] = rasterizar(pdf, indice + 1, base)
                thumb = miniatura(imagens[lado], largura_celula, altura_celula - 35)
                folha.paste(thumb, (x + (largura_celula - thumb.width) // 2, y + 25))
            diferencas = None
            if all(item is not None for item in info):
                diferencas = {'dimensoes_pt_iguais': info[0]['dimensoes_pt'] == info[1]['dimensoes_pt'],
                               'rotacao_igual': info[0]['rotacao_graus'] == info[1]['rotacao_graus'],
                               'links_iguais': info[0]['links'] == info[1]['links'],
                               'texto_normalizado_igual': textos[0] == textos[1],
                               'texto_similaridade': round(difflib.SequenceMatcher(None, textos[0], textos[1], autojunk=False).ratio(), 4),
                               'elementos_delta_candidato_menos_referencia': {k: info[1]['elementos'][k] - v for k, v in info[0]['elementos'].items()},
                               'raster_150_dpi': diferenca_pixel(*imagens)}
            paginas.append({'pagina': indice + 1, 'referencia': info[0], 'candidato': info[1], 'comparacao': diferencas})
    folha.save(saida / 'contato.png')
    resumo = {'arquivos': {'referencia': str(referencia), 'candidato': str(candidato)},
              'paginas': {'referencia': quantidades[0], 'candidato': quantidades[1], 'iguais': quantidades[0] == quantidades[1]},
              'notas': ['Dimensões correspondem à CropBox em pontos, antes da rotação.',
                        'Vetores são contagens de operadores de desenho, não de objetos visuais; imagens contam usos, inclusive em formulários.',
                        'Links internos são contados por tipo; destinos internos não são comparados.',
                        'A diferença de raster compara a interseção, sem realinhamento. Métricas não comprovam fidelidade visual.'],
              'comparacao_por_pagina': paginas}
    (saida / 'resumo.json').write_text(json.dumps(resumo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('referencia', type=Path)
    parser.add_argument('candidato', type=Path)
    parser.add_argument('pasta_resultado', type=Path)
    args = parser.parse_args()
    try:
        comparar(args.referencia, args.candidato, args.pasta_resultado)
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
        parser.exit(1, f'Erro ao comparar PDFs: {exc}\n')
    print(f'Resultados em {args.pasta_resultado}: contato.png e resumo.json')


if __name__ == '__main__':
    main()
