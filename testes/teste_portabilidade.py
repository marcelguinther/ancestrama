"""Primeiro uso e circulação com famílias fictícias fora do projeto de origem."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

TOOLS = Path(__file__).resolve().parents[1] / 'ferramentas'
sys.path.insert(0, str(TOOLS))
import montar
import projeto
import reconciliar


class Portabilidade(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.raiz = Path(tmp.name).resolve() / 'Arquivo de 京都'
        self.raiz.mkdir()
        self.base = self.raiz / 'base.json'
        self.d = {
            'raiz':'p1',
            'pessoas':[{'id':'p1','nome':'森 花','nasc':{'ano':1821},
                        'nome_paralelo':{'nome':'Hana Mori','tipo':'possivel','docs':['d1']}}],
            'documentos':[{'id':'d1','titulo':'Registo fictício','pessoas':['p1']}]
        }
        self.gravar()

    def gravar(self):
        self.base.write_text(json.dumps(self.d, ensure_ascii=False), encoding='utf-8')

    def executar(self, script, *args):
        env = os.environ.copy()
        env.pop('GENEALOGIA_DIARIO', None)
        env.pop('ANCESTRAMA_DIARIO', None)
        return subprocess.run([sys.executable, '-B', '-X', 'utf8', TOOLS/script, *args],
                              cwd=self.raiz, env=env, capture_output=True, encoding='utf-8')

    def test_diario_antes_e_depois_da_migracao(self):
        import diario
        with patch.dict(os.environ, {'GENEALOGIA_DIARIO':str(self.raiz)}, clear=True):
            self.assertEqual(diario.pasta(),self.raiz)
            os.environ['ANCESTRAMA_DIARIO']=str(self.raiz/'diario')
            self.assertEqual(diario.pasta(),self.raiz/'diario')

    def test_diario_sem_destino(self):
        r = self.executar('diario.py','pagina','B','8','Fictício')
        self.assertNotEqual(r.returncode,0)
        self.assertEqual(list(self.raiz.iterdir()),[self.base])

    def test_projeto_e_diario_personalizado(self):
        projeto.iniciar(self.raiz, 'base.json', 'notas/consultas')
        r = self.executar('diario.py','pagina','B','8','Fictício')
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertTrue((self.raiz/'notas/consultas/paginas.jsonl').is_file())
        self.assertIn('p1',self.executar('projeto.py','buscar','.', '--termo','Hana Mori').stdout)
        self.assertIn('森 花',self.executar('projeto.py','buscar','.', '--termo','森').stdout)

    def test_indice_independente(self):
        r = self.executar('nomes.py','montar','base.json','--lista','nomes.json')
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertIn('森 花',self.executar('nomes.py','quem','Hana Mori','--lista','nomes.json').stdout)

    def test_privacidade_de_campos_e_lugares(self):
        self.d.update(email='oculto', lugares=[dict(id='c',nome='oculto',privado=True)])
        self.d['pessoas'][0].update(contato='oculto',nasc=dict(ano=1821,lugar='c',nota='oculto'),
                                    fatos=[dict(texto='oculto',privado=True)])
        self.d['documentos'][0].update(anotacoes='oculto', imagem='oculto', credito='oculto')
        montar.proteger(self.d,True)
        self.assertNotIn('oculto',json.dumps(self.d))
        self.assertFalse(montar.conferir(self.d)[0])

    def test_reserva_explicita(self):
        self.d['pessoas'][0]['privado']=True
        montar.proteger(self.d,True)
        self.assertNotIn('森', json.dumps(self.d,ensure_ascii=False))
        self.assertEqual(self.d['documentos'],[])

    def test_html_versoes(self):
        self.d['pessoas'][0]['vivo']=True
        self.gravar()
        for flag in ['--compartilhar','--privado-integral']:
            h=self.raiz/(flag+'.html')
            r=self.executar('montar.py','base.json',h,flag)
            self.assertEqual(r.returncode,0,r.stderr)
            dados,_=reconciliar.extrair_html(h)
            integral=flag=='--privado-integral'
            self.assertEqual(dados['edicao'],'Privada' if integral else 'Familiar')
            self.assertEqual('森' in str(dados),integral)
            self.assertEqual(reconciliar.verificar(self.base,html=h,compartilhar=not integral)['erros'],[])
            self.assertNotEqual(self.executar('montar.py','base.json',h,flag).returncode,0)

    def test_capitulos_na_mesma_pagina(self):
        self.d['livro']=[dict(titulo='Aurora',texto=['Chuva']),dict(titulo='Noite',texto=['Estrelas'])]
        self.gravar()
        with patch.object(reconciliar.subprocess,'run') as proc:
            for texto,ok in [(b'Aurora Chuva Noite Estrelas',True),
                             (b'Noite Estrelas Aurora Chuva',False),(b'Aurora Chuva',False)]:
                proc.return_value.stdout=texto
                self.assertEqual(not reconciliar.verificar(self.base,pdf=self.raiz/'livro.pdf')['erros'],ok)
