"""Persistência do diário e das decisões em projetos fictícios."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ferramentas"))
import diario
import orquestrar


class Diario(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.pasta = Path(tmp.name) / "privado"
        self.pasta.mkdir()
        self.externo = self.pasta.parent / "fora.jsonl"
        fila = {
            "objetivo": "Conferir a assinatura",
            "tarefas": [{
                "id": "ato", "ramo": "Vale", "canal": "local", "impacto": 5,
                "pergunta": "Qual grafia?", "acao": "Ler a folha", "teste": "Ver o rodapé",
            }],
        }
        (self.pasta / "fila.json").write_text(json.dumps(fila), encoding="utf-8")

    def link_externo(self, nome):
        path = self.pasta / nome
        try:
            path.symlink_to(self.externo)
        except (OSError, NotImplementedError) as erro:
            self.skipTest(f"Links simbólicos indisponíveis. {erro}")
        return path

    def test_preserva_ultimo_registro_com_e_sem_quebra(self):
        path = self.pasta / "paginas.jsonl"
        for fim in (b"", b"\n", b"\r\n"):
            with self.subTest(fim=fim):
                original = '{"texto":"Página 1"}'.encode() + fim
                path.write_bytes(original)
                diario.anotar(path, {"texto": "Página 2"})
                self.assertTrue(path.read_bytes().startswith(original))
                self.assertEqual(len(path.read_bytes().splitlines()), 2)
                self.assertEqual(
                    [r["texto"] for r in diario.consultar(self.pasta, "pagina", None)],
                    ["Página 1", "Página 2"],
                )

    def test_decisao_importada_sem_quebra(self):
        arquivo = self.pasta / "decisoes.jsonl"
        anterior = b'{"id":"ato","resultado":"inspecionar"}'
        arquivo.write_bytes(anterior)
        orquestrar.registrar(
            self.pasta, "ato", "confirmado", "Lido", "Livro B", revisao="Conferida a imagem"
        )
        self.assertTrue(arquivo.read_bytes().startswith(anterior + b"\n"))
        self.assertEqual(orquestrar.decidir(self.pasta)["concluidas"], {"ato": "confirmado"})

    def test_recusa_consultar_e_anotar_em_link(self):
        original = b'{"texto":"Externo"}\n'
        self.externo.write_bytes(original)
        for nome in ("paginas.jsonl", "buscas.jsonl"):
            with self.subTest(nome=nome):
                path = self.link_externo(nome)
                with self.assertRaisesRegex(ValueError, "simbólico"):
                    list(diario.consultar(self.pasta, "Externo", None))
                with self.assertRaisesRegex(ValueError, "simbólico"):
                    diario.anotar(path, {"texto": "Privado"})
                self.assertEqual(self.externo.read_bytes(), original)
                path.unlink()

    def test_recusa_link_sem_destino(self):
        path = self.link_externo("paginas.jsonl")
        with self.assertRaisesRegex(ValueError, "simbólico"):
            diario.anotar(path, {"texto": "Privado"})
        self.assertFalse(self.externo.exists())

    def test_recusa_consultar_e_registrar_decisoes_em_link(self):
        self.externo.write_bytes(b"")
        self.link_externo("decisoes.jsonl")
        with self.assertRaisesRegex(ValueError, "simbólico"):
            orquestrar.decidir(self.pasta)
        with self.assertRaisesRegex(ValueError, "simbólico"):
            orquestrar.registrar(self.pasta, "ato", "pista", "Privado", "Livro B")
        self.assertEqual(self.externo.read_bytes(), b"")
