"""Confira a evidência dos vínculos da família fictícia em cada edição."""

import io
import json
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from copy import deepcopy
from pathlib import Path
from unittest.mock import patch

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "ferramentas"))
import entregar, montar

ESCOPO = (
    "A conferência verifica se os documentos citados existem, "
    "não se o conteúdo deles comprova o parentesco."
)
JUSTIFICATIVA = "Exemplo fictício: o batismo cita o pai."


class Vinculos(unittest.TestCase):
    def setUp(self):
        self.base = json.loads((BASE / "exemplo/familia.json").read_text(encoding="utf8"))
        self.pessoas = {p["id"]: p for p in self.base["pessoas"]}
        self.docs = {d["id"]: d for d in self.base["documentos"]}
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.pasta = Path(temp.name)

    def gravar_base(self):
        entrada = self.pasta / "familia.json"
        entrada.write_text(json.dumps(self.base), encoding="utf8")
        return entrada

    def cli_montar(self, *args):
        return subprocess.run(
            [sys.executable, "-B", BASE / "ferramentas/montar.py", *args],
            capture_output=True,
            text=True,
            check=False,
        )

    def test_familia_original(self):
        self.assertEqual(montar.conferir(self.base), ([], []))

    def test_certo_vazio_impede_geracao(self):
        for campos in ({}, {"docs": [], "porque": " \t\n"}):
            with self.subTest(campos=campos):
                self.pessoas["eva"]["ligacao_mae"] = {"nivel": "certo", **campos}
                erros, avisos = montar.conferir(self.base)
                self.assertEqual(len(erros), 1)
                self.assertRegex(erros[0], r"eva.*mae.*documento.*justificativa.*nível")
                self.assertEqual(avisos, [])

        entrada = self.gravar_base()
        html = self.pasta / "livro.html"
        resultado = self.cli_montar(entrada, html, "--compartilhar")
        self.assertNotEqual(resultado.returncode, 0)
        self.assertIn(erros[0], resultado.stderr)
        self.assertEqual(resultado.stdout.splitlines().count(ESCOPO), 1)
        self.assertFalse(html.exists())

        par = self.pasta / "edicao"
        stderr = io.StringIO()
        with patch.object(entregar, "navegador", return_value="navegador-ficticio"):
            with redirect_stderr(stderr), self.assertRaisesRegex(SystemExit, r"eva.*mae"):
                entregar.gerar(entrada, par)
        self.assertEqual(stderr.getvalue().splitlines().count(ESCOPO), 1)
        self.assertFalse(par.exists())

    def test_certo_com_justificativa_indireta(self):
        ligacao = {
            "nivel": "certo",
            "porque": "Exemplo fictício: duas cartas independentes tratam Eva como filha de Luzia.",
        }
        self.pessoas["eva"]["ligacao_mae"] = ligacao.copy()
        self.assertEqual(montar.conferir(self.base), ([], []))
        montar.proteger(self.base, True)
        self.assertEqual(self.pessoas["eva"]["ligacao_mae"], ligacao)

    def test_documento_alheio_ao_par(self):
        alheio = {
            "id": "doc-alheio",
            "titulo": "Registro fictício de vizinhança",
            "pessoas": ["luz"],
        }
        self.base["documentos"].append(alheio)
        self.pessoas["raul"]["ligacao_pai"]["docs"] = ["doc-alheio"]
        erros, avisos = montar.conferir(self.base)
        self.assertEqual(erros, [])
        self.assertEqual(len(avisos), 1)
        self.assertRegex(avisos[0], r"raul.*pai.*doc-alheio")

        del alheio["pessoas"]
        self.assertEqual(montar.conferir(self.base), ([], []))
        alheio["pessoas"] = []
        self.assertEqual(montar.conferir(self.base), ([], []))

    def test_documento_relacionado_sem_prova_da_filiacao(self):
        self.pessoas["raul"]["ligacao_pai"]["docs"] = ["livro-1907"]
        self.assertEqual(montar.conferir(self.base), ([], []))
        entrada = self.gravar_base()
        html = self.pasta / "livro.html"
        for args in (("--so-conferir",), (html, "--compartilhar")):
            with self.subTest(args=args):
                resultado = self.cli_montar(entrada, *args)
                self.assertEqual(resultado.returncode, 0, resultado.stderr)
                self.assertEqual(resultado.stdout.splitlines().count(ESCOPO), 1)
        self.assertTrue(html.is_file())

    def preparar_documento_privado(self):
        ligacao = {"nivel": "certo", "docs": ["bat"], "porque": JUSTIFICATIVA}
        self.pessoas["raul"]["ligacao_pai"] = ligacao
        self.docs["bat"]["privado"] = True
        return ligacao

    def test_certo_perde_documento_na_edicao_familiar(self):
        self.preparar_documento_privado()
        montar.proteger(self.base, True)
        self.assertEqual(
            self.pessoas["raul"]["ligacao_pai"],
            {"nivel": "pista", "docs": [], "porque": JUSTIFICATIVA},
        )
        self.assertEqual(montar.conferir(self.base)[0], [])

    def test_certo_conserva_documento_na_edicao_privada(self):
        self.preparar_documento_privado()
        original = deepcopy(self.base)
        self.assertEqual(montar.proteger(self.base, False, True), [])
        self.assertEqual(self.base, original)

    def test_certo_com_documento_remanescente(self):
        ligacao = self.preparar_documento_privado()
        ligacao["docs"].append("livro-1907")
        del ligacao["porque"]
        self.assertEqual(montar.conferir(self.base), ([], []))
        montar.proteger(self.base, True)
        self.assertEqual(ligacao, {"nivel": "certo", "docs": ["livro-1907"]})

    def test_certo_exige_documento_valido_ou_justificativa_textual(self):
        self.base["documentos"].append({"id": "x", "titulo": "Registro fictício"})
        for docs in (["desconhecido"], [{}], "x", 42):
            with self.subTest(docs=docs):
                self.pessoas["eva"]["ligacao_mae"] = {
                    "nivel": "certo", "docs": docs, "porque": True,
                }
                erros, avisos = montar.conferir(self.base)
                self.assertTrue(any("eva vínculo mae marcado como certo" in e for e in erros))
                self.assertEqual(avisos, [])
