"""Proteja os dois públicos e as decisões de composição entre edições."""

import hashlib, json, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ferramentas"))
import edicao, montar


class Composicao(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.arq = Path(tmp.name) / "familia.json"
        self.perfil = self.arq.with_suffix(".atlantico.json")
        self.d = json.loads((ROOT / "exemplo/familia.json").read_text(encoding="utf8"))
        self.d["livro"][0].pop("ramo")
        self.d["pessoas"][3].pop("nome_paralelo")
        self.d["pessoas"][3]["grafias"] = [
            dict(nome="Forma descartada", tipo="busca", doc="bat"),
            dict(nome="Joannes", tipo="registro", doc="livro-1907"),
        ]
        self.arq.write_text(json.dumps(self.d), encoding="utf8")

    def test_publico(self):
        self.d["grupos"] = [
            dict(
                pais="Brasil",
                tema="Vale",
                lista=["livro-1907", "bat"],
                revisado_circulacao=True,
            ),
            dict(pais="Oculto", lista=["bat"]),
        ]
        self.d["documentos"][1]["privado"] = True
        montar.proteger(self.d, True)
        d = montar.preparar(self.d)
        self.assertEqual(
            d["grupos"], [dict(pais="Brasil", tema="Vale", lista=["livro-1907"])]
        )
        self.assertEqual(d["pessoas"][3]["nome_paralelo"]["nome"], "Joannes")
        self.assertEqual(d["livro"][0]["ramo"], "João do Vale")
        self.assertNotIn("nome_paralelo", self.d["pessoas"][3])

    def test_sem_evidencia(self):
        self.d["documentos"][0]["privado"] = True
        montar.proteger(self.d, True)
        self.assertNotIn("nome_paralelo", montar.preparar(self.d)["pessoas"][3])

    def test_perfil_revisado(self):
        sha = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
        dados = self.arq.parent / "recorte.json"
        self.d["capa"]["privada"] = False
        dados.write_text(json.dumps(self.d), encoding="utf8")
        item = dict(
            arquivo=dados.name,
            sha256=sha(dados),
            revisado=True,
            modelo="<html><head></head><body>@@BASE@@ @@PARES@@ @@RAMOS@@ @@FONTES@@ @@PDF@@ @@ASSINATURA@@</body></html>",
        )
        perfil = dict(
            versao=1,
            sha256=sha(self.arq),
            edicoes=dict(familiar=item, privada=item),
            ramos=["A", "B"],
            links={},
            pares={},
            quadros=[],
            assinatura="A & B",
            grupos=[
                dict(
                    country="Brasil",
                    heading="Vale",
                    items=[[i, "Registro", "Folha"] for i in ["livro-1907", "bat"]],
                )
            ],
        )
        self.perfil.write_text(json.dumps(perfil), encoding="utf8")
        chave = sha(self.perfil)
        self.assertIn("A &amp; B", edicao.perfil(self.arq, False, chave)[2])
        with self.assertRaises(SystemExit):
            edicao.perfil(self.arq, True, chave)
        with self.assertRaises(SystemExit):
            edicao.perfil(self.arq, False, "0" * 64)
        self.arq.write_text("{}", encoding="utf8")
        with self.assertRaises(SystemExit):
            edicao.perfil(self.arq, False, chave)
