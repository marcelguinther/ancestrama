"""Planeja buscas locais por questão. Não acessa acervos nem declara resultados."""
import argparse
import json
import sys
from pathlib import Path

# Tema, canal sugerido, impacto, ação, critério que distingue as hipóteses.
ROTAS = {}
TEMAS = ('filiacao','identidade','casamento','origem','migracao','nacionalidade')

def rota(chave, temas, canal, impacto, acao, teste):
    ROTAS[chave] = (temas.split(), canal, impacto, acao, teste)

rota('acervo','*','local',5,'Conferir a última base privada, relato, anexos, anotações e diários. Agrupar cópias do mesmo ato.',
     'Qual elo recente muda a resposta? Separar o que a pessoa confirmou do que está no papel.')
rota('jurisdicao','*','catalogo',5,'Reconstruir distrito, município, paróquia, confissão, cartório e sucessores na data do evento.',
     'Localizar série, intervalo, lacunas, imagens e índice por letra ou por ano. Confirmar se a localidade pertencia à série.')
rota('original','*','familysearch',5,'Conferir o ato integral, abertura, continuação, margens e verso. Procurar em imagens não indexadas e duplicatas.',
     'Quem declarou o quê, sobre quem? Distinguir registrado, pais, avós e testemunhas, ato, livro e data.')
rota('rivais','*','local',5,'Comparar cronologias separadas do candidato e do homônimo. Procurar evidência contrária na origem e no destino.',
     'Comparar cônjuges, filhos, pais, idade possível, residência e reaparecimentos incompatíveis. Isolar o elo mais fraco.')
rota('variantes','*','local',4,'Comparar texto, assinatura e índice. Pesquisar o prenome local e estrangeiro nos dois sentidos, também para pais e irmãos. Testar fonética, flexões, iniciais, sobrenome de solteira e formas latinas ou transliteradas. Repetir sem o campo incerto.',
     'Comparar com nome-controle e com grafia da própria página. Registrar hipóteses de busca separadas das leituras.')
rota('folhear','*','familysearch',4,'Confrontar resultados automáticos com índice manuscrito e páginas vizinhas. Registrar faixa, omissões, páginas sem OCR e ponto de retomada.',
     'Um ato conhecido surge com esse método e nesse recorte? A amostra parcial só delimita o que foi visto.')
rota('descendentes','filiacao casamento identidade origem nacionalidade','civil',5,'Ler nascimentos e casamentos dos filhos e netos, inclusive o primeiro e o último. Extrair avós, residência e data do casamento dos pais.',
     'Os quatro avós pertencem às colunas corretas? Separar o sobrenome de casada da identificação da noiva.')
rota('irmaos','*','familysearch',4,'Reconstruir o conjunto dos irmãos, incluindo óbitos infantis, nomes reutilizados e registros tardios.',
     'Buscar filho que cite o casamento dos pais ou irmão declarante. Conferir se é irmão pleno ou unilateral.')
rota('paroquia','filiacao casamento identidade origem migracao','diocese',5,'Buscar batismo, casamento, óbito, crisma e livros de capelas e visitas da paróquia-mãe.',
     'Verificar filiação explícita, padrinhos e residência. Separar data do sacramento e data do fato.')
rota('habilitacao','casamento filiacao identidade origem nacionalidade','arquivo-civil',5,'Distinguir certidão, inteiro teor, habilitação, proclamas, anexos, livro de justificações e índice de processos.',
     'Localizar o processo certo pela serventia e noivos. Conferir se o número citado é do casamento ou de outro ato.')
rota('matrimonial','casamento filiacao identidade origem','curia',4,'Pesquisar banhos, licenças, dispensas e processos matrimoniais da igreja de residência e da cerimônia.',
     'Conferir anexos de batismo, naturalidade e testemunhas. Duas paróquias podem registrar uma mesma união.')
rota('viuvez','casamento identidade origem','civil',4,'Quando houver indício de viuvez, ordenar uniões, óbito anterior, sepultamento, inventário e justificação.',
     'Distinguir a anotação de viúvo, a identidade da pessoa falecida e a ordem das uniões.')
rota('obito','*','civil',4,'Ler óbitos, talões, sepultamentos e averbações dos dois cônjuges. Cruzar informantes com filhos, genros e noras.',
     'Conferir casamento, residência e filhos nomeados. Número de filhos ou nome do declarante isolado não prova parentesco.')
rota('rede','*','local',4,'Montar rede de padrinhos, vizinhos, parteiras, testemunhas e declarantes. Buscar pelos nomes menos comuns.',
     'Há repetição de um grupo em fatos independentes? Distinguir testemunha de ofício e parentesco declarado.')
rota('imprensa','*','hemeroteca',3,'Buscar proclamas, notícias de colônia, falecimentos e agradecimentos, inclusive na língua da comunidade e diários oficiais.',
     'Conferir a página, zona do cartório, edição, variantes e vizinhos. Separar republicações e anúncios de homônimos.')
rota('inventario','filiacao casamento identidade origem','judicial',3,'Pesquisar inventários, partilhas, tutela, testamentos, procurações e reconhecimento de filhos.',
     'Ler a relação de herdeiros, idade e representação. Não inferir filiação de presença em escritura.')
rota('terras','identidade origem migracao nacionalidade','arquivo-estadual',3,'Cruzar linha colonial, lote, planta, títulos, vizinhos e mudanças de ocupante.',
     'Distinguir localização no inventário do fundo, titular do lote e morador no ano certo.')
rota('tempo','origem migracao casamento identidade','local',4,'Reconciliar idade em cada evento, calendários duplos, ano do livro e eventuais datas de registro tardio.',
     'Produzir intervalos e buscar anos adjacentes. Não explicar uma diferença de ano sem demonstrar a conversão.')
rota('exterior','origem migracao nacionalidade identidade','arquivo-origem',5,'Localizar aldeias homônimas e circunscrições históricas. Ler livros civis e confessionais da origem, incluindo línguas e alfabetos pertinentes.',
     'Procurar um vínculo direto com o destino e conferir se o casal permaneceu na origem. Nacionalidade não se deduz do idioma.')
rota('saida','migracao origem','arquivo-origem',4,'Comparar passaportes, licenças de saída, listas de emigrantes, residência e acompanhantes até o último evento local.',
     'Distinguir naturalidade, procedência e porto. Verificar se a família viajou junta ou em etapas.')
rota('passagem','migracao origem','portos',4,'Reconstruir partida, trânsito, chegada e deslocamentos internos por listas de bordo, jornais portuários e hospedarias.',
     'Conferir classe do registro, idades, passageiros e navio. Embarque doméstico ou tripulação não provam travessia.')
rota('colonia','migracao origem','arquivo-estadual',4,'Cruzar códices de entrada, mapas de população, listas de passageiros, matrícula de colonos e assentamento.',
     'Decifrar abreviações e notas. Comparar a idade da criança viajante à dos filhos nascidos depois da chegada.')
rota('estrangeiros','migracao origem nacionalidade','arquivo-nacional',4,'Buscar registro de estrangeiros, naturalização, matrícula consular, alistamento e declarações de nacionalidade conforme a época.',
     'Confirmar pessoa, autoridade, requisito e data. Distinguir nacionalidade declarada, cidadania e lugar de nascimento.')
rota('escolas','nacionalidade origem','arquivo-escolar',3,'Mapear escola, professor e idade escolar pela residência. Buscar matrículas, presença, exames e relatórios consulares.',
     'Há matrícula individual com filiação ou responsável e informação relevante? Existência da escola não basta.')
rota('associacoes','nacionalidade origem migracao','associacoes',3,'Procurar atas, mensalidades, listas de sócios, cooperativas, arquivos comunitários e diretórios.',
     'Confirmar papel, ano e identificação. Participação cultural não equivale a declaração de nacionalidade.')
rota('norma','nacionalidade','oficial',5,'Conferir legislação e instruções consulares oficiais atuais para o requerente e a jurisdição.',
     'Registrar data, artigo, geração e critério de cada via. Separar cartão, visto, residência e cidadania.')
rota('matriz','nacionalidade','local',5,'Comparar gerações e vias alternativas, inclusive pedido direto e por outro requerente se pertinentes.',
     'Para cada requisito, distinguir documento aceito, prova de parentesco, prova nacional, lacuna e efeito de mudar o requerente.')
rota('custodia','*','catalogo',3,'Se faltar um volume, identificar custódia, transferência, segunda via, arquivo judicial, eclesiástico ou livro paralelo.',
     'Anotar cota, cobertura e o que a via alternativa realmente preserva. Preparar minuta sem enviar se faltar autorização.')

# A prioridade só altera a ordem de trabalho. Nenhuma rota confirma um elo.
PIVOS = {
 'pista': ('original','descendentes','irmaos','rede','exterior'),
 'conflito': ('rivais','original','tempo','descendentes','viuvez','inventario'),
 'inconclusivo': ('jurisdicao','variantes','folhear','rede','irmaos'),
 'negativo': ('jurisdicao','paroquia','descendentes','imprensa','inventario'),
 'bloqueado': ('custodia','irmaos','matrimonial','descendentes','imprensa'),
 'suspenso': ('acervo','custodia','rede','jurisdicao'),
 'refutado': ('rivais','tempo','jurisdicao','variantes')
}

def gerar(temas, objetivo, recorte, ramo, vinculos=()):
    if not temas or set(temas)-set(TEMAS) or not all(x.strip() for x in (objetivo,recorte,ramo)):
        raise ValueError('Informe temas válidos, objetivo, recorte e ramo.')
    tarefas=[]
    for chave,(escopo,canal,impacto,acao,teste) in ROTAS.items():
        if '*' not in escopo and not set(temas).intersection(escopo):
            continue
        t=dict(id=chave, estrategia=chave, ramo=ramo, canal=canal, impacto=impacto,
               pergunta=objetivo+' / '+chave, acao=acao+' Recorte — '+recorte, teste=teste)
        if chave!='acervo':
            t['apos']='acervo'
        tarefas.append(t)
    por={t['id']:t for t in tarefas}
    def verificar(i,caminho):
        if i not in por or i in caminho:
            raise ValueError('Vínculo ausente ou circular: '+i)
        t=por[i]
        for j in t.get('qualquer',[]) or [t.get('depende') or t.get('apos')]:
            if j:verificar(j,caminho|{i})
    for v in vinculos:
        chave,sep,valor=v.partition('=')
        alvos=valor.split(',')
        if not sep or chave not in por or 'apos' not in por[chave] or '' in alvos:
            raise ValueError('Use --vincular destino=via1,via2 com IDs do plano e sem repetição.')
        t=por[chave]
        del t['apos']
        if len(alvos)==1:t['depende']=alvos[0]
        else:t['qualquer']=alvos
    for i in por:verificar(i,set())
    return dict(objetivo=objetivo,temas=temas,recorte=recorte,tarefas=tarefas)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('pasta',type=Path,nargs='?',help='Sem pasta, imprime o plano. Nunca sobrescreve a fila.')
    ap.add_argument('--tema',action='append',choices=TEMAS,required=True)
    ap.add_argument('--objetivo',required=True)
    ap.add_argument('--recorte',required=True)
    ap.add_argument('--ramo',required=True)
    ap.add_argument('--vincular',action='append',default=[],help='destino=via ou destino=via1,via2 se qualquer via comprovar o mesmo elo')
    a=ap.parse_args()
    s=json.dumps(gerar(a.tema,a.objetivo,a.recorte,a.ramo,a.vincular),indent=2,ensure_ascii=False)+'\n'
    if not a.pasta:
        print(s,end='')
        return
    a.pasta.mkdir(mode=0o700,parents=True,exist_ok=True)
    if (a.pasta/'decisoes.jsonl').exists():
        sys.exit('Há um diário anterior. Retome a campanha.')
    with (a.pasta/'fila.json').open('x',encoding='utf-8') as f:
        f.write(s)
    print('Plano local criado. Verifique relevância, canais reais e recortes antes de distribuir.')
if __name__=='__main__':
    try:main()
    except (OSError,ValueError) as err:sys.exit(str(err))
