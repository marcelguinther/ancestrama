"""Testa os limites entre grafias publicáveis e documentos de pessoas vivas."""
import json
from pathlib import Path
import sys,unittest
RAIZ=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(RAIZ/'ferramentas'))
import montar

class Edicao(unittest.TestCase):
    def setUp(self):
        self.d={"raiz":"a","pessoas":[{"id":"a","nome":"Folha Reservada","vivo":True},
            {"id":"b","nome":"Tomás Ribeiro","nasc":{"ano":1800},
            "nome_paralelo":{"nome":"Thomas Ribeiro","tipo":"possivel","docs":["q"]},
            "origem":{"codigo":"pt","nota":"Lugar indicado no documento","docs":["q"]}}],
            "documentos":[{"id":"q","titulo":"Lista doméstica","pessoas":["a","b"]}]}

    def test_reserva_tambem_apaga_grafia_e_bandeira_sem_prova(self):
        montar.proteger(self.d,True)
        b=self.d['pessoas'][1]
        self.assertNotIn('nome_paralelo',b)
        self.assertEqual(b['origem']['docs'],[])
        self.assertNotIn("Folha Reservada",json.dumps(self.d))
        self.assertFalse(self.d['documentos'])

    def test_mantem_grafia_documentada_na_edicao_publica(self):
        self.d['documentos'][0]['pessoas']=['b']
        self.d['pessoas'][1]['nome_paralelo']['tipo']='documentado'
        montar.proteger(self.d,True)
        self.assertEqual(self.d['pessoas'][1]['nome_paralelo']['docs'],['q'])

    def test_grafia_sem_fonte_valida_nao_passa(self):
        self.d['pessoas'][1]['nome_paralelo']['docs']=['inexistente']
        self.assertTrue(montar.conferir(self.d)[0])
if __name__=='__main__':unittest.main()
