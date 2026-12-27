"""Casos de prova do modelo local, sem rede nem dados pessoais reais."""
import sys,json,tempfile,unittest
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/'ferramentas'))
import montar,diario,nomes,buscar_texto,grafias
from reconciliar import extrair_html

class Modelo(unittest.TestCase):
    def setUp(self):
        self.d=json.loads((BASE/'exemplo/familia.json').read_text())
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.dir=Path(t.name)
    def test_html_conserva_licenca_da_interface(self):
        h=montar.montar(self.d)
        licenca=(BASE/'LICENSE').read_text(encoding='utf-8').strip()
        self.assertIn(licenca,h.split('<html',1)[0])
        self.assertNotIn('@@LICENCA@@',h)
    def test_evento_impossivel(self):
        self.d['pessoas'][1]['morte']={'ano':1901}
        self.assertTrue(montar.conferir(self.d)[0])
    def test_lacos(self):
        self.d['pessoas'][3]['mae']=self.d['raiz']
        self.assertTrue(montar.conferir(self.d)[0])
    def test_marcacao(self):
        self.d['titulo']='</script><img src=x>'
        f=self.dir/'texto.html'
        f.write_text(montar.montar(self.d))
        x,h=extrair_html(f)
        self.assertNotIn(self.d['titulo'],h)
        self.assertEqual(self.d,x)
    def test_original_reservado(self):
        self.d['documentos'][0]['pessoas'].append('iara')
        montar.proteger(self.d,True)
        self.assertNotIn('"iara"',json.dumps(self.d))
        self.assertNotIn('livro-1907',json.dumps(self.d))
    def test_imagem_fora(self):
        for fonte in ['../../foto.jpg','https://example.com/foto.jpg','data:text/html;base64,eA==']:
            with self.assertRaises(SystemExit):montar.embutir({'imagem':fonte},self.dir)
    def test_busca(self):
        f=self.dir/'arquivo.txt'
        f.write_text('Volume 1\fFreguesia de São João\nMül-\nler')
        self.assertEqual(list(buscar_texto.localizar([f],['Muller']))[0][1],2)
        self.assertIn('Mueller',grafias.grafias('Müller'))
    def test_busca_grafia(self):
        rows=list(nomes.cruzar(self.d['pessoas'],'Aqui se leu Joannes do Vale.',1907,True))
        self.assertEqual(rows[0][0]['id'],'joao')
    def test_diario(self):
        diario.anotar(self.dir/'buscas.jsonl',{'lugar':'São José','anos':'1885-1889'})
        self.assertEqual(len(list(diario.consultar(self.dir,'sao jose',1887))),1)
        self.assertFalse(list(diario.consultar(self.dir,'sao jose',1890)))
    def test_validade(self):
        self.assertFalse(montar.conferir(self.d)[0])
        montar.proteger(self.d,True)
        self.assertFalse(montar.conferir(self.d)[0])
if __name__=='__main__':unittest.main()
