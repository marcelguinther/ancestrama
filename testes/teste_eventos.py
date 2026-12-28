"""Certeza declarada em cada evento da família fictícia do Vale."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "ferramentas"))
import montar


class Eventos(unittest.TestCase):
    def setUp(self):
        self.d = json.loads((BASE / "exemplo/familia.json").read_text(encoding="utf-8"))
        self.p = {p["id"]: p for p in self.d["pessoas"]}

    def marcar(self, nivel="provado"):
        self.p["raul"]["nasc"].update(nivel=nivel, docs=["bat"])
        next(doc for doc in self.d["documentos"] if doc["id"] == "bat")["privado"] = True

    def test_sem_nivel(self):
        self.assertEqual(montar.conferir(self.d), ([], []))
        montar.proteger(self.d, True)
        for p in self.d["pessoas"]:
            for f in [p.get("nasc", {}), p.get("morte", {}), *p.get("fatos", [])]:
                self.assertNotIn("nivel", f)

    def test_nascimento_documentado(self):
        self.p["raul"]["nasc"].update(nivel="provado", docs=["bat"])
        self.assertEqual(montar.conferir(self.d), ([], []))
        montar.proteger(self.d, True)
        self.assertEqual(self.p["raul"]["nasc"]["nivel"], "provado")

    def test_sem_fonte(self):
        self.p["eva"]["nasc"]["nivel"] = "provado"
        erros, _ = montar.conferir(self.d)
        self.assertRegex(erros[0], "eva.*nasc.*docs")

    def test_certo(self):
        evento = self.p["eva"]["nasc"]
        evento["nivel"] = "certo"
        for texto in (None, "   ", 4):
            evento["texto"] = texto
            self.assertRegex(montar.conferir(self.d)[0][0], "eva.*nasc.*texto")
        evento["texto"] = "Duas cartas da época descrevem o nascimento."
        self.assertEqual(montar.conferir(self.d), ([], []))
        montar.proteger(self.d, True)
        self.assertEqual(evento["nivel"], "certo")

    def test_fato_invalido(self):
        for nivel in ("talvez", None, [], {}):
            self.p["joao"]["fatos"][0]["nivel"] = nivel
            self.assertRegex(montar.conferir(self.d)[0][0], r"joao.*fatos\[0\].*nível")

    def test_perda_das_fontes(self):
        self.marcar()
        pessoa = self.p["joao"]
        pessoa["morte"] = dict(nivel="certo", texto="Relato", docs=["bat"])
        pessoa["fatos"][0].update(nivel="provado", docs=["bat", "livro-1907"])
        self.assertEqual(montar.conferir(self.d), ([], []))
        montar.proteger(self.d, True)
        for evento in (self.p["raul"]["nasc"], pessoa["morte"]):
            self.assertEqual(evento["docs"], [])
            self.assertEqual(evento["nivel"], "pista")
        self.assertEqual(pessoa["fatos"][0]["nivel"], "provado")
        self.assertEqual(pessoa["fatos"][0]["docs"], ["livro-1907"])

    def test_integral(self):
        self.marcar()
        antes = deepcopy(self.d)
        montar.proteger(self.d, False, True)
        self.assertEqual(self.d, antes)

    def test_viva(self):
        antes = deepcopy(self.d)
        self.p["iara"]["nasc"] = dict(nivel="familia", texto="EXCLUSIVO")
        montar.proteger(antes, True)
        montar.proteger(self.d, True)
        self.assertEqual(self.d, antes)

    def test_niveis_nao_documentais(self):
        self.p["eva"]["morte"] = dict(nivel="provavel")
        self.p["joao"]["fatos"].append(dict(nivel="familia", texto="Relato"))
        self.p["raul"]["origemMapa"] = dict(nivel="certo", lugar="sul")
        self.assertEqual(montar.conferir(self.d), ([], []))
        montar.proteger(self.d, True)
        self.assertEqual(self.p["eva"]["morte"]["nivel"], "provavel")
        self.assertEqual(self.p["joao"]["fatos"][1]["nivel"], "familia")
        self.assertNotIn("nivel", self.p["raul"]["origemMapa"])
