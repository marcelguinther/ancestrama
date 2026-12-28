"""Citações de uma ficha reservada também vinculam a fonte à pessoa."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ferramentas"))
import montar


class Reserva(unittest.TestCase):
    def setUp(self):
        self.viva = dict(id="a", nome="Pessoa Fictícia", vivo=True,
                         nasc=dict(lugar="exclusivo", docs=["cert"]),
                         grafias=[dict(nome="Grafia Fictícia", tipo="registro", doc="g")],
                         fatos=[dict(lugar="cidade")])
        self.outra = dict(id="b", nome="Outra Pessoa", vivo=False, nasc=dict(lugar="cidade"))
        self.dados = dict(raiz="a", pessoas=[self.viva, self.outra],
                          documentos=[dict(id="cert", titulo="MARCADOR certidão"),
                                      dict(id="g", titulo="MARCADOR grafia"),
                                      dict(id="publico", titulo="Fonte de circulação")],
                          lugares=[dict(id="exclusivo", nome="MARCADOR local"),
                                   dict(id="cidade", nome="Cidade compartilhada")])

    def test_citacao_inversa(self):
        self.assertEqual(montar.conferir(self.dados), ([], []))
        montar.proteger(self.dados, True)
        self.assertEqual([x["id"] for x in self.dados["documentos"]], ["publico"])
        self.assertEqual([x["id"] for x in self.dados["lugares"]], ["cidade"])
        self.assertNotIn("MARCADOR", montar.montar(self.dados))
        self.assertFalse(montar.conferir(self.dados)[0])

    def test_ponte_com_ficha_publica(self):
        self.outra["mae"] = "a"
        self.outra["ligacao_mae"] = dict(nivel="provado", docs=["m"])
        self.dados["documentos"].append(dict(id="m", titulo="MARCADOR parentesco"))
        self.dados["livro"] = [dict(titulo="Lembranças", fontes=["m", "publico"])]
        montar.proteger(self.dados, True)
        self.assertNotIn("MARCADOR", json.dumps(self.dados))
        self.assertEqual(self.outra["ligacao_mae"]["nivel"], "pista")
        self.assertEqual(self.dados["livro"][0]["fontes"], ["publico"])

    def test_integral(self):
        antes = deepcopy(self.dados)
        montar.proteger(self.dados, False, True)
        self.assertEqual(self.dados, antes)

    def test_sujeito_e_informante_sao_papeis_diferentes(self):
        obra = self.dados["documentos"][-1]
        obra["informantes"] = [dict(sobre=dict(pessoa="a", campo="nasc"), informante="b")]
        self.assertEqual(montar.conferir(self.dados), ([], []))
        montar.proteger(self.dados, True)
        self.assertEqual(self.dados["documentos"], [])

    def test_hipotese_de_morte_ou_idade_nao_libera_ficha(self):
        for nivel in ("pista", "familia", "provavel"):
            for campo in ("nasc", "morte"):
                with self.subTest(campo=campo, nivel=nivel):
                    evento = {"nivel": nivel}
                    if campo == "nasc":
                        evento["ano"] = 1800
                    p = {"id": "s", "nome": "Nome Protegido", campo: evento}
                    base = dict(raiz="s", pessoas=[p])
                    self.assertEqual(montar.conferir(base), ([], []))
                    montar.proteger(base, True)
                    self.assertEqual(base["pessoas"][0]["nome"], "Pessoa reservada")
