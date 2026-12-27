"""Cria chaves de busca, sem alterar a grafia literal nem afirmar equivalência pessoal."""
import argparse
import json
import unicodedata

# Conjuntos pequenos de prenomes para pesquisa. Em outros idiomas use --forma.
GRUPOS=[
 dict(pt='Carlos',cs='Karel',de='Karl Carl',la='Carolus Karolus',pl='Karol',ru='Карл Карлъ'),
 dict(pt='Henrique',cs='Jindřich',de='Heinrich',la='Henricus',pl='Henryk',ru='Генрих Генрихъ'),
 dict(pt='Rosália Rosalia',cs='Rozálie Rozalie',de='Rosalia Rosalie',la='Rosalia',pl='Rozalia',ru='Розалия'),
 dict(pt='João',cs='Jan',de='Johann Johannes',la='Joannes Johannes Ioannes',pl='Jan',ru='Ян Янъ Иван Иванъ Иоанн Іоаннъ'),
 dict(pt='Josefa',cs='Josefa',de='Josefa Josepha',la='Josepha',pl='Józefa',ru='Юзефа Иосифа'),
 dict(pt='José',cs='Josef',de='Josef Joseph',la='Josephus',pl='Józef',ru='Иосиф Иосифъ Юзеф'),
 dict(pt='Estanislau Stanislau',cs='Stanislav',de='Stanislaus',la='Stanislaus',pl='Stanisław',ru='Станислав Станиславъ'),
 dict(pt='Maria',cs='Marie',de='Maria Marie',la='Maria',pl='Maria Marja',ru='Мария Марія'),
 dict(pt='Ana Anna',cs='Anna',de='Anna',la='Anna',pl='Anna',ru='Анна'),
 dict(pt='Francisco',cs='František',de='Franz',la='Franciscus',pl='Franciszek',ru='Франц Францъ')
]
def simples(s):
    return ''.join(c for c in unicodedata.normalize('NFD',s.casefold().replace('ł','l')) if not unicodedata.combining(c))

def variantes(prenome,sobrenome,idiomas,formas=()):
    grupo=next((g for g in GRUPOS if any(simples(prenome) in simples(x).split() for x in g.values())),{})
    # Nomes compostos mantêm a ordem e cada termo pode ser testado sozinho.
    termos=[]
    for termo in prenome.split():
        g=next((g for g in GRUPOS if any(simples(termo) in simples(x).split() for x in g.values())),{})
        termos.append({'literal':termo,'buscar':{i:g[i].split() for i in idiomas if i in g}})
    familias=[sobrenome]
    if 'de' in idiomas:
        familias.append(sobrenome.translate(str.maketrans({'ü':'ue','ä':'ae','ö':'oe','Ü':'Ue','Ä':'Ae','Ö':'Oe','ß':'ss'})))
    if 'pl' in idiomas and sobrenome.lower().endswith(('ski','ska','cki','cka')):
        familias.append(sobrenome[:-1]+('a' if sobrenome.lower().endswith('i') else 'i'))
    familias.extend(simples(x) for x in familias[:])
    return {'entrada':[prenome,sobrenome], 'por_termo':termos,
            'prenomes_para_busca':{k:grupo[k].split() for k in idiomas if k in grupo},
            'sobrenomes_para_busca':list(dict.fromkeys(familias)),
            'formas_informadas':list(formas),
            'limite':'A entrada é a leitura fornecida. As sugestões não identificam pessoas. Conferir escriba, assinatura, idioma, flexões e sobrenome local.'}

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('prenome')
    ap.add_argument('sobrenome')
    ap.add_argument('--idioma',action='append',choices=['de','la','pt','pl','ru','cs'],required=True)
    ap.add_argument('--forma',action='append',default=[],help='Forma adicional lida ou em teste, inclusive em cirílico')
    a=ap.parse_args()
    print(json.dumps(variantes(a.prenome,a.sobrenome,a.idioma,a.forma),ensure_ascii=False,indent=2))
