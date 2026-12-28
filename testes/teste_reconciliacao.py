"""Conferência de edições fictícias sem navegador ou ferramentas de PDF."""
import base64
import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ferramentas"))
import montar
import reconciliar


class Reconciliacao(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        pasta = Path(tmp.name)
        self.base = pasta / "base.json"
        self.html = pasta / "livro.html"
        self.pdf = pasta / "livro.pdf"
        self.dados = {
            "raiz": "a",
            "pessoas": [
                {"id": "a", "nome": "Lia", "vivo": False, "pai": "b"},
                {"id": "b", "nome": "Bento", "vivo": False},
            ],
        }
        self.base.write_text(json.dumps(self.dados), encoding="utf-8")
        self.familiar = b"%PDF-1.7\nEdicao familiar"
        self.privado = b"%PDF-1.7\nEdicao privada"
        self.pdf.write_bytes(self.familiar)
        proc = patch.object(reconciliar.subprocess, "run")
        self.executar = proc.start()
        self.addCleanup(proc.stop)
        self.executar.return_value.stdout = b"Edicao familiar"

    @staticmethod
    def bloco(pdf):
        b64 = base64.b64encode(pdf).decode()
        return f"<script type='application/octet-stream' id='pdf-integral'>\n{b64}\n</script>"

    def gravar(self, bloco="", dados=None):
        conteudo = json.dumps(dados or self.dados)
        self.html.write_text(
            f'<script id="dados" type="application/json">{conteudo}</script>{bloco}',
            encoding="utf-8",
        )

    def verificar(self, **opcoes):
        return reconciliar.verificar(
            self.base, html=self.html, compartilhar=True, **opcoes
        )["erros"]

    def test_html_avulso_sem_download(self):
        self.html.write_text(montar.montar(self.dados), encoding="utf-8")
        self.assertEqual(self.verificar(restrito=["NomeSigiloso"]), [])
        self.executar.assert_not_called()
        self.assertEqual(self.verificar(pdf=self.pdf), [])

    def test_pdf_identico_lido_uma_vez(self):
        self.gravar(self.bloco(self.familiar))
        self.assertEqual(self.verificar(pdf=self.pdf, restrito=["NomeSigiloso"]), [])
        self.executar.assert_called_once()
        self.assertIn(str(self.pdf.resolve()), self.executar.call_args.args[0])

    def test_download_trocado_mesmo_sem_termos_restritos(self):
        self.gravar(self.bloco(self.privado))
        self.assertIn("diferente do PDF fornecido", " ".join(self.verificar(pdf=self.pdf)))

    def test_download_privado_com_e_sem_pdf_externo(self):
        self.gravar(self.bloco(self.privado))
        for pdf in (None, self.pdf):
            with self.subTest(pdf=pdf):
                self.executar.return_value.stdout = "Nome Sigilôso".encode()
                erros = self.verificar(pdf=pdf, restrito=["Nome Sigiloso"])
                self.assertIn("Termo reservado 1 no PDF incorporado", erros)
                self.assertNotIn("Sigiloso", " ".join(erros))
                self.executar.assert_any_call(
                    ["pdftotext", "-enc", "UTF-8", "-", "-"],
                    input=self.privado, capture_output=True, check=True,
                )

    def test_bloco_corrompido_ou_ambiguo(self):
        pdf = self.bloco(self.familiar)
        for bloco in (pdf + pdf, self.bloco(b"outro"), '<script id="pdf-integral">!</script>'):
            with self.subTest(bloco=bloco):
                self.gravar(bloco)
                self.assertIn("PDF incorporado", " ".join(self.verificar()))
        self.executar.assert_not_called()

    def test_perfil_com_posicao_propria_de_download(self):
        for dados in (self.familiar, self.privado):
            with self.subTest(dados=dados):
                texto = base64.b64encode(dados).decode()
                self.gravar(f'<script>const download = "{texto}"</script>')
                self.assertEqual(bool(self.verificar(pdf=self.pdf)), dados != self.familiar)

    def test_edicao_privada_mesmo_sem_fichas_reservadas(self):
        self.gravar(dados=dict(self.dados, edicao="Privada"))
        self.assertIn("HTML privado", " ".join(self.verificar()))

    def test_dados_desatualizados_com_os_mesmos_ids(self):
        for campo, valor in (("nome", "Lina"), ("pai", None)):
            with self.subTest(campo=campo):
                outra = copy.deepcopy(self.dados)
                outra["pessoas"][0][campo] = valor
                self.gravar(dados=outra)
                self.assertIn("Pessoas diferentes no HTML", self.verificar())
        self.gravar(dados=dict(self.dados, raiz="b"))
        self.assertIn("Pessoa inicial diferente no HTML", self.verificar())

    def test_grafia_afeta_descendente_e_capitulo(self):
        self.dados["documentos"] = [{"id": "d", "titulo": "Índice"}]
        self.dados["pessoas"][1]["grafias"] = [
            {"nome": "Benedito", "tipo": "índice", "doc": "d"}
        ]
        self.dados["livro"] = [{"titulo": "A filha", "pessoas": ["a"]}]
        atual = copy.deepcopy(self.dados)
        atual["documentos"][0]["titulo"] = "Índice corrigido"
        resultado = reconciliar.comparar(self.dados, atual)
        self.assertEqual(resultado["caminhos_a_rever"], ["a", "b"])
        self.assertEqual(resultado["capitulos_a_reler"], [{"numero": 1, "titulo": "A filha"}])
