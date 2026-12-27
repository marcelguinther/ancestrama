import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'ferramentas'))
from projeto import iniciar, sincronizar, buscar, retomar


class Projeto(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.p=Path(tmp.name).resolve()/'árvore'
        self.p.mkdir()
        self.d={'pessoas':[dict(id='p01',nome='Exemplo',grafias=[dict(tipo='Busca',nome='Łúcia',doc=None)])],
                'documentos':[dict(id='A1',titulo='Índice | livro',imagem='data:image/jpeg;base64,SIGILOSO')]}
        (self.p/'base.json').write_text(json.dumps(self.d))

    def test_reativar(self):
        iniciar(self.p,'base.json')
        nota=self.p/'RETOMADA.md'
        nota.write_text("Decisão manual")
        iniciar(self.p)
        self.assertEqual(nota.read_text(),"Decisão manual")
        with self.assertRaises(ValueError):
            iniciar(self.p,'outra.json')
        out=StringIO()
        with redirect_stdout(out):
            buscar(self.p,'lucia')
        self.assertIn('p01',out.getvalue())
        self.assertNotIn('SIGILOSO',(self.p/'indices/FONTES.md').read_text())
        self.d['pessoas'][0]['nome']='Novo'
        (self.p/'base.json').write_text(json.dumps(self.d))
        with self.assertRaises(ValueError):
            sincronizar(self.p,True)
        sincronizar(self.p)
        sincronizar(self.p,True)
        self.assertIn("Novo",(self.p/'indices/PESSOAS.md').read_text())

    def test_caminhos(self):
        for params in (dict(base=str(self.p/'base.json')),dict(diario=str(self.p/'diario'))):
            with self.assertRaises(ValueError):
                iniciar(self.p,**params)
        self.assertFalse((self.p/'genealogia.json').exists())

    def test_edicao(self):
        iniciar(self.p,'base.json')
        (self.p/'RETOMADA.md').write_text('Anterior base.json')
        cfg=self.p/'genealogia.json'
        (self.p/'nova.json').write_text(json.dumps(self.d))
        cfg.write_text(cfg.read_text().replace('base.json','nova.json'))
        with self.assertRaises(ValueError):
            retomar(self.p)
        sincronizar(self.p)
        s=StringIO()
        with redirect_stdout(s):
            retomar(self.p)
        self.assertLess(s.getvalue().index('nova.json'),s.getvalue().index('base.json'))

    def test_fora(self):
        with self.assertRaises(ValueError):
            iniciar(self.p,'../base.json')
        (self.p/'indices').symlink_to(self.p.parent)
        with self.assertRaises(ValueError):
            iniciar(self.p,'base.json')
        self.assertFalse((self.p.parent/'PESSOAS.md').exists())

    def test_migracao_dos_dois_cabecalhos(self):
        iniciar(self.p,'base.json')
        indice = self.p/'indices/PESSOAS.md'
        original = indice.read_text()
        nota = self.p/'RETOMADA.md'
        nota.write_text('Nota da família')
        for nome in ('genealogia-autonoma', 'genealogia-com-fontes'):
            antigo = original.replace('ancestrama:indice-v1', nome+':indice-v1')
            self.assertNotEqual(original, antigo)
            indice.write_text(antigo)
            with redirect_stdout(StringIO()):
                retomar(self.p)
            self.assertEqual(indice.read_text(), antigo)
            indice.write_text(antigo+'divergência')
            with self.assertRaises(ValueError):
                sincronizar(self.p,True)
            sincronizar(self.p)
            self.assertEqual(indice.read_text(),original)
            self.assertEqual(nota.read_text(),'Nota da família')

    def test_colisao(self):
        iniciar(self.p)
        f=self.p/'indices/FONTES.md'
        f.write_text("Manual")
        with self.assertRaises(ValueError):
            sincronizar(self.p)
        self.assertEqual(f.read_text(),"Manual")

    def test_diario(self):
        iniciar(self.p)
        c=self.p/'diario/campanhas/ramo'
        c.mkdir(parents=True)
        (c/'fila.json').write_text('{"objetivo":"Identidade","tarefas":[{"id":"A"}]}')
        (c/'decisoes.jsonl').write_text('{"id":"A","resultado":"pista"}\n{"id":"A","resultado":"conflito"}\n')
        sincronizar(self.p)
        s=(self.p/'indices/CAMPANHAS.md').read_text()
        self.assertIn('conflito (1)',s)
        self.assertNotIn('pista (1)',s)


if __name__=='__main__':
    unittest.main()
