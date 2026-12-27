"""Regressões de apresentação e circulação. Apenas dados fictícios."""
from pathlib import Path
import json,sys,unittest
BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/'ferramentas'))
import montar

class Atlantico(unittest.TestCase):
    def setUp(self):
        self.d=json.loads((BASE/'exemplo/familia.json').read_text(encoding='utf8'))

    def test_modelo_unico(self):
        for privada in (False,True):
            d=json.loads(json.dumps(self.d))
            montar.proteger(d,not privada,privada)
            html=montar.montar(d)
            self.assertIn('data-modelo="atlantico"',html)
            self.assertIn('data:image/jpeg;base64,',html)
            self.assertIn('class="ramo-pdf"',html)
            self.assertNotIn('@@',html)
            self.assertEqual('Iara do Vale' in html,privada)

    def test_reserva(self):
        self.d.pop('assinatura_publica')
        c=self.d['livro'][0]
        c.pop('revisado_circulacao')
        c.update(diagrama=[['Sigilo','Reservado']],comparar={'src':'Reservado.jpg'},legenda='Reservado')
        montar.proteger(self.d,True)
        self.assertNotIn('assinatura',self.d)
        self.assertNotIn('Reservado',json.dumps(self.d))

    def test_linha_e_bandeira(self):
        self.d['livro'][0].update(diagrama=[['A']],paises=['Brasil'])
        self.assertGreaterEqual(len(montar.conferir(self.d)[0]),2)

    def test_familia_sem_livro(self):
        d={'raiz':'p','pessoas':[{'id':'p','nome':'Pessoa fictícia','vivo':True}]}
        montar.proteger(d,True)
        h=montar.montar(d)
        self.assertIn('id="oceano"',h)
        self.assertNotIn('Pessoa fictícia',h)
