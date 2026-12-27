"""Regressões com dados fictícios. Sem rede e sem acesso ao projeto."""
import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/'ferramentas'))
from orquestrar import registrar,decidir
from estrategias import gerar,ROTAS,TEMAS
from montar import proteger,conferir,montar
from reconciliar import verificar,comparar,anexos
from variantes import variantes
from buscar_texto import limpar

class Sessao(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.p=Path(tmp.name)
        self.d=json.loads((BASE/'exemplo/familia.json').read_text())
    def plano(self,*vs):
        cfg=gerar(TEMAS,'De onde veio a noiva?','1890 a 1900','R',vs)
        (self.p/'fila.json').write_text(json.dumps(cfg))
        return cfg
    def ver(self):
        return decidir(self.p,limite=10)
    def nota(self,k,r):
        registrar(self.p,k,r,'Cotejo com família homônima','B2, folha 7',revisao='Ato integral e verso')
    def confirmar(self,k):
        self.nota(k,'inspecionar')
        self.nota(k,'confirmado')
    def test_combinacao(self):
        a=self.plano()
        self.assertEqual(len(a['tarefas']),len(ROTAS))
        self.assertEqual([x['id'] for x in self.ver()['lote']],['acervo'])
        self.assertNotIn('norma',[t['id'] for t in gerar(['casamento'],'x','y','z')['tarefas']])
    def test_conflito_e_reabertura(self):
        self.plano('exterior=original,paroquia','saida=exterior')
        self.nota('acervo','pista')
        self.nota('original','conflito')
        self.assertIn('exterior',self.ver()['condicionais'])
        self.assertIn('original',self.ver()['prioridade_por_obstaculo']['rivais'])
        self.confirmar('paroquia')
        self.confirmar('exterior')
        self.confirmar('saida')
        self.nota('paroquia','reabrir')
        self.assertEqual(set(self.ver()['invalidados']),{'exterior','saida'})
        self.assertNotIn('saida',self.ver()['concluidas'])
        self.assertIn('original',self.ver()['pendencias'])
    def test_ciclo(self):
        with self.assertRaises(ValueError):self.plano('paroquia=exterior','exterior=paroquia')
    def test_suspender(self):
        self.plano()
        self.nota('acervo','pista')
        self.nota('original','suspenso')
        x=self.ver()
        self.assertIn('folhear',x['bloqueios_a_rever'])
        self.assertNotIn('familysearch',[t['canal'] for t in x['lote']])
        self.assertIn('paroquia',[t['id'] for t in x['lote']])
    def test_nomes(self):
        v=variantes('João','Müller',['de','pl','ru'])
        self.assertEqual(v['entrada'],['João','Müller'])
        self.assertIn('Mueller',v['sobrenomes_para_busca'])
        self.assertIn('Jan',v['prenomes_para_busca']['pl'])
        self.assertIn('Ян',v['prenomes_para_busca']['ru'])
        self.assertEqual(limpar('Łódź Straße'),limpar('lodz strasse'))
    def test_volta_polones(self):
        self.assertIn('João',variantes('Jan','X',['pt'])['prenomes_para_busca']['pt'])
    def test_composto(self):
        v=variantes('Carlos Henrique','X',['de','cs'])
        self.assertEqual(v['entrada'][0],'Carlos Henrique')
        self.assertIn('Karel',v['por_termo'][0]['buscar']['cs'])
        self.assertIn('Heinrich',v['por_termo'][1]['buscar']['de'])
    def test_sem_datas(self):
        self.d['pessoas'].append({'id':'nome_raro','nome':'Nome Raro','foto':'sensivel.jpg'})
        self.d['documentos'].append({'id':'novo','titulo':'Cópia','imagem':'sigilo.jpg','link':'https://example.org'})
        self.d['capa']['imagem']={'src':'sigilo.jpg'}
        proteger(self.d,True)
        for k in ['nome_raro','Nome Raro','sigilo.jpg','sensivel.jpg','example.org']:self.assertNotIn(k,json.dumps(self.d))
    def test_privado(self):
        p=self.d['pessoas'][0]
        p['foto']='privada.jpg'
        proteger(self.d,False,True)
        self.assertEqual(p['foto'],'privada.jpg')
        with self.assertRaises(ValueError):proteger(self.d,True,True)
    def test_nome_em_texto(self):
        self.d['pessoas'][0]['outros_nomes']=['Ana Guará']
        self.d['livro'][0]['texto'].append('Avó de ANA GUARA')
        with self.assertRaises(SystemExit):proteger(self.d,True)
    def test_origem(self):
        self.d['pessoas'][0]['origem']={'codigo':'br','nota':'cidade brasileira','docs':['incerta']}
        self.assertTrue(conferir(self.d)[0])
    def test_fonte_ausente(self):
        self.d['livro'][0]['fontes']=['inexistente']
        self.assertTrue(conferir(self.d)[0])
    def test_documento_afeta_livro(self):
        d=copy.deepcopy(self.d)
        d['documentos'][0]['titulo']='Releitura'
        x=comparar(self.d,d)
        self.assertIn('iara',x['caminhos_a_rever'])
        self.assertIn(1,[c['numero'] for c in x['capitulos_a_reler']])
        self.assertFalse(x['livro_mudou'])
    def test_reenvio(self):
        a,b,c=[self.p/k for k in 'abc']
        for p in a,b,c:p.write_bytes(b'foto')
        c.write_bytes(b'outra')
        self.assertEqual([len(g) for g in anexos([a,b,c])],[2,1])
    def test_livro_antigo(self):
        h=self.p/'livro.html'
        f=self.p/'fonte.json'
        h.write_text(montar(self.d))
        f.write_text(json.dumps(self.d))
        self.assertFalse(verificar(f,html=h,exigir=['livro-1907'])['erros'])
        self.d['livro'][0]['texto']=['Anexo novo.']
        f.write_text(json.dumps(self.d))
        self.assertTrue(verificar(f,html=h)['erros'])
        self.assertTrue(verificar(f,html=h,restrito=['Iara do Vale'])['erros'])

if __name__=='__main__':unittest.main()
