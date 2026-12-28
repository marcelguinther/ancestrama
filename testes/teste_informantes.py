"""Verifique os informantes das afirmações com registros fictícios."""

import json
import sys
import unittest
from copy import deepcopy
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "ferramentas"))
import montar


class Informantes(unittest.TestCase):
    def setUp(self):
        self.base = json.loads((BASE / "exemplo/familia.json").read_text(encoding="utf8"))
        self.joao = next(p for p in self.base["pessoas"] if p["id"] == "joao")
        self.obito = {"id": "obito-joao", "titulo": "Óbito fictício", "pessoas": ["joao"]}
        self.habilitacao = {
            "id": "habilitacao-raul", "titulo": "Habilitação fictícia", "pessoas": ["joao"],
        }

    def preparar(self):
        self.base["documentos"].extend([self.obito, self.habilitacao])
        self.joao["morte"] = {"ano": 1950, "docs": ["obito-joao"]}
        self.joao["nasc"]["docs"] = ["obito-joao", "habilitacao-raul"]

    def item(self, campo="nasc", pessoa="joao", **dados):
        return {"sobre": {"pessoa": pessoa, "campo": campo}, **dados}

    def conhecimentos_distintos(self):
        return [
            self.item("morte", informante="raul", conhecimento="direto"),
            self.item("nasc", informante="raul", conhecimento="indireto"),
        ]

    def test_base_sem_informantes(self):
        self.assertEqual(montar.conferir(self.base), ([], []))

    def test_um_documento_com_duas_afirmacoes(self):
        self.preparar()
        self.obito["informantes"] = self.conhecimentos_distintos()
        self.assertEqual(montar.conferir(self.base), ([], []))
        self.assertEqual(self.obito["informantes"], self.conhecimentos_distintos())

    def test_mesmo_informante_em_dois_documentos(self):
        self.preparar()
        self.obito["informantes"] = self.conhecimentos_distintos()
        self.habilitacao["informantes"] = [self.item(informante="raul")]
        original = deepcopy(self.base)
        erros, avisos = montar.conferir(self.base)
        self.assertEqual(erros, [])
        self.assertEqual(len(avisos), 1)
        self.assertRegex(avisos[0], r"joao.*nasc.*obito-joao.*habilitacao-raul")
        self.assertIn("mesmo informante, não conte como provas independentes", avisos[0])
        self.assertEqual(self.base, original)

    def test_informantes_diferentes(self):
        self.preparar()
        self.obito["informantes"] = self.conhecimentos_distintos()
        self.habilitacao["informantes"] = [self.item(informante="beatriz")]
        self.assertEqual(montar.conferir(self.base), ([], []))

    def test_informantes_desconhecidos(self):
        self.preparar()
        for doc in (self.obito, self.habilitacao):
            doc["informantes"] = [self.item(informante="desconhecido")]
        self.assertEqual(montar.conferir(self.base), ([], []))

    def test_nomes_sem_ficha(self):
        self.preparar()
        self.obito["informantes"] = [self.item(informante_nome="Alma Fictícia")]
        self.habilitacao["informantes"] = [self.item(informante_nome="  alma  fictícia ")]
        erros, avisos = montar.conferir(self.base)
        self.assertEqual(erros, [])
        self.assertEqual(len(avisos), 1)
        self.assertRegex(avisos[0], r"joao.*nasc.*obito-joao.*habilitacao-raul")
        self.assertIn("possível mesmo informante", avisos[0])
        self.assertNotIn("alma", avisos[0].casefold())

    def test_dados_invalidos(self):
        self.preparar()
        invalidos = [
            ([self.item(informante="nao-existe")], "ID de pessoa"),
            ([self.item("profissao", informante="raul")], "sobre.campo"),
            ([self.item(informante="raul", conhecimento="talvez")], "conhecimento"),
            ([self.item()], "exatamente um"),
            ("informantes", "lista"),
            ({"conjuges": 3}, "lista"),
            ([[]], "objeto"),
            ([{"sobre": []}], "sobre"),
            ([self.item(pessoa="nao-existe", informante="raul")], "sobre.pessoa"),
            ([self.item(pessoa={}, informante="raul")], "sobre.pessoa"),
            ([self.item([], informante="raul")], "sobre.campo"),
            ([self.item(informante="raul", conhecimento={})], "conhecimento"),
            ([self.item(informante=[])], "ID de pessoa"),
            ([self.item(informante_nome={"doc": ["x"]})], "nome em texto"),
            ([self.item(informante_nome=" \t")], "nome em texto"),
            ([self.item(informante="raul", informante_nome="Alma Fictícia")], "exatamente um"),
        ]
        for informantes, orientacao in invalidos:
            with self.subTest(informantes=informantes):
                self.obito["informantes"] = informantes
                erros, avisos = montar.conferir(self.base)
                self.assertEqual(len(erros), 1)
                self.assertIn("obito-joao", erros[0])
                self.assertIn(orientacao, erros[0])
                self.assertEqual(avisos, [])

    def test_informantes_saem_na_edicao_familiar(self):
        self.preparar()
        self.obito["informantes"] = [
            self.item(informante="iara"),
            self.item(informante="raul"),
            self.item(informante_nome="Alma Fictícia"),
        ]
        self.assertEqual(montar.conferir(self.base), ([], []))
        montar.proteger(self.base, True)
        self.assertIn(self.obito, self.base["documentos"])
        self.assertEqual(self.obito["pessoas"], ["joao"])
        html = montar.montar(self.base)
        dados = json.dumps(self.base, ensure_ascii=False)
        for termo in ("informantes", "Iara do Vale", "Alma Fictícia"):
            self.assertNotIn(termo, html)
            self.assertNotIn(termo, dados)

    def test_informantes_permanecem_na_edicao_privada(self):
        self.preparar()
        self.obito["informantes"] = [
            self.item(informante="iara"), self.item(informante_nome="Alma Fictícia"),
        ]
        original = deepcopy(self.base)
        self.assertEqual(montar.proteger(self.base, False, True), [])
        self.assertEqual(self.base, original)
        html = montar.montar(self.base)
        self.assertIn('"informantes":', html)

    def test_compara_so_fontes_citadas_na_ligacao(self):
        self.preparar()
        afirmacao = self.item("ligacao_pai", pessoa="raul", informante="beatriz")
        self.obito["informantes"] = [afirmacao]
        self.habilitacao["informantes"] = [afirmacao]
        raul = next(p for p in self.base["pessoas"] if p["id"] == "raul")
        self.assertEqual(montar.conferir(self.base), ([], []))
        raul["ligacao_pai"]["docs"].extend(["obito-joao", "obito-joao"])
        self.assertEqual(montar.conferir(self.base), ([], []))
        raul["ligacao_pai"]["docs"].append("habilitacao-raul")
        erros, avisos = montar.conferir(self.base)
        self.assertEqual(erros, [])
        self.assertEqual(len(avisos), 1)
        self.assertRegex(avisos[0], r"raul.*ligacao_pai.*obito-joao.*habilitacao-raul")

    def test_compara_apenas_uma_identidade_conhecida_por_documento(self):
        self.preparar()
        raul = self.item(informante="raul")
        self.obito["informantes"] = [raul, raul, self.item(informante="desconhecido")]
        self.habilitacao["informantes"] = [raul]
        self.assertEqual(len(montar.conferir(self.base)[1]), 1)
        self.obito["informantes"].append(self.item(informante="beatriz"))
        self.assertEqual(montar.conferir(self.base), ([], []))
        self.habilitacao["informantes"] = [self.item(informante_nome="Raul")]
        self.obito["informantes"] = [raul]
        self.assertEqual(montar.conferir(self.base), ([], []))
