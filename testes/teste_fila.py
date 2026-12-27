import json
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "ferramentas"))
from orquestrar import decidir, registrar


class Fila(unittest.TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.p = Path(pasta.name)
        ref = (RAIZ / "referencias/11-operacao.md").read_text()
        self.cfg = json.loads(ref.split("```json")[1].split("```")[0])
        self.t = self.cfg["tarefas"]
        self.salvar()

    def salvar(self):
        (self.p / "fila.json").write_text(json.dumps(self.cfg))

    def ids(self):
        return [t["id"] for t in decidir(self.p)["lote"]]

    def anotar(self, resultado, i="ato", **kwargs):
        registrar(self.p, i, resultado, "leitura do trecho", "livro 1", **kwargs)

    def provar(self, i):
        self.anotar("inspecionar", i)
        self.anotar("confirmado", i, revisao="Cotejo da imagem com segundo registro independente")

    def test_alternativa(self):
        self.assertEqual(self.ids(), ["ato"])
        self.anotar("bloqueado")
        self.assertEqual(self.ids(), ["bat"])
        self.anotar("inconclusivo", "bat")
        self.assertEqual(decidir(self.p)["decisao"], "avaliar_rotas")
        self.assertIn("folhear", decidir(self.p)["rotas_a_conferir"]["bat"])
        self.assertEqual(len(decidir(self.p)["pendencias"]), 2)

    def test_negativo(self):
        with self.assertRaises(ValueError):
            self.anotar("negativo")
        self.anotar("negativo", controle="Encontrado ato 7 da mesma série")
        self.assertEqual(self.ids(), ["bat"])

    def test_revisao(self):
        with self.assertRaises(ValueError):
            self.anotar("confirmado", revisao="sem original")
        self.anotar("inspecionar")
        self.assertEqual(decidir(self.p)["decisao"], "revisar")
        with self.assertRaises(ValueError):
            self.anotar("confirmado")
        self.anotar("conflito")
        self.assertEqual(self.ids(), ["bat"])

    def test_retomada(self):
        self.provar("ato")
        self.assertEqual(self.ids(), ["origem"])
        self.provar("origem")
        self.assertEqual(decidir(self.p)["pendencias"], {})
        self.anotar("reabrir")
        self.assertEqual(decidir(self.p)["concluidas"], {})
        self.provar("ato")
        self.assertEqual(self.ids(), ["origem"])
        self.assertEqual(len((self.p / "decisoes.jsonl").read_text().splitlines()), 7)

    def test_suspensao(self):
        self.t.append(dict(self.t[0], id="outro", pergunta="Irmão?", canal="FamilySearch ", impacto=2))
        self.t.append(dict(self.t[0], id="jornal", canal="imprensa", impacto=1))
        self.salvar()
        self.assertEqual(self.ids(), ["ato","jornal"])
        self.anotar("suspenso")
        self.assertEqual(self.ids(), ["bat","jornal"])
        self.assertEqual(decidir(self.p)["condicionais"]["outro"], "canal suspenso")

    def test_nao_repetir(self):
        self.anotar("pista")
        with self.assertRaises(ValueError):
            self.anotar("pista")
        self.t.append(dict(self.t[0], id="duplicado"))
        self.salvar()
        with self.assertRaises(ValueError):
            decidir(self.p)

    def test_ciclo(self):
        self.t[0]["apos"] = "origem"
        self.salvar()
        with self.assertRaises(ValueError):
            decidir(self.p)

    def test_lote_ja_distribuido(self):
        self.t.append(dict(self.t[0], id="ato2", canal="arquivo", impacto=3))
        self.t.append(dict(self.t[0], id="nova", canal="arquivo", impacto=5, apos="ato", pergunta="Outro?"))
        self.salvar()
        self.assertEqual(self.ids(), ["ato", "ato2"])
        with self.assertRaises(ValueError):
            self.anotar("pista", "nova")
        self.anotar("pista")
        self.assertEqual(self.ids(), ["nova","bat"])
        self.anotar("pista", "ato2")
        self.assertIn("ato2", decidir(self.p)["pendencias"])

    def test_foco(self):
        self.t[2]["ramo"] = "externo"
        self.t.append(dict(self.t[0], id="jornal", canal="imprensa", impacto=1))
        self.salvar()
        self.assertEqual([x["id"] for x in decidir(self.p,ramo="Externo")["lote"]], ["ato"])
        with self.assertRaises(ValueError):
            decidir(self.p, ramo="não cadastrado")

    def test_prioridade(self):
        self.t.append(dict(self.t[0], id="livro", canal="local", impacto=1))
        self.t.reverse()
        self.salvar()
        self.assertEqual(self.ids(), ["ato", "livro"])
        self.assertEqual(decidir(self.p,1)["aguardam_outro_lote"], 1)


if __name__ == "__main__":
    unittest.main()
