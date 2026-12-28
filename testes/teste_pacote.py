"""Confere um ZIP da Ancestrama sem extraí-lo ou ensaia o pacote em pasta temporária."""
import argparse
import json
from pathlib import Path, PureWindowsPath
import re
import stat
import subprocess
import sys
import tempfile
import unittest
from zipfile import BadZipFile, ZipFile, ZipInfo, ZIP_DEFLATED

RAIZ = Path(__file__).resolve().parents[1]
# Lista revisada de distribuição. Arquivos do GitHub ficam fora do pacote.
ARQUIVOS = """
.gitignore
AVISOS.md
DESIGN.md
LICENSE
README.en.md
README.md
SKILL.md
agents/openai.yaml
assets/ancestrama.png
assets/monograma.png
exemplo/arvore.png
exemplo/capa.png
exemplo/familia-do-vale.pdf
exemplo/familia.json
ferramentas/buscar_texto.py
ferramentas/caderno.py
ferramentas/compor.cjs
ferramentas/diario.py
ferramentas/edicao.py
ferramentas/entregar.py
ferramentas/estrategias.py
ferramentas/grafias.py
ferramentas/imprimir.cjs
ferramentas/montar.py
ferramentas/nomes.py
ferramentas/orquestrar.py
ferramentas/projeto.py
ferramentas/reconciliar.py
ferramentas/variantes.py
modelo/OFL.txt
modelo/atalhos.js
modelo/atlantico.jpg
modelo/estilo.css
modelo/livro.html
modelo/livro.js
modelo/quadros.css
modelo/terra.svg
modelo/titulo.woff2
referencias/11-operacao.md
referencias/12-investigacao.md
referencias/13-reconciliacao.md
referencias/14-projeto.md
referencias/15-entrega.md
referencias/busca.md
referencias/dados.md
referencias/fontes-brasil.md
testes/eventos.cjs
testes/leitura.cjs
testes/teste_atlantico.py
testes/teste_composicao.py
testes/teste_diario.py
testes/teste_edicao.py
testes/teste_eventos.py
testes/teste_fila.py
testes/teste_informantes.py
testes/teste_modelo.py
testes/teste_pacote.py
testes/teste_portabilidade.py
testes/teste_projeto.py
testes/teste_reconciliacao.py
testes/teste_reserva.py
testes/teste_sessao.py
testes/teste_vinculos.py
""".split()
PREFIXO = "ancestrama/"


def empacotar(pasta, destino, lista=ARQUIVOS):
    """Mesmos caminhos, ordem, permissões, data e compressão da distribuição."""
    with ZipFile(destino, "x") as z:
        for nome in sorted(lista):
            arq = pasta / nome
            if arq.is_symlink() or arq.resolve() != pasta.resolve() / nome:
                raise ValueError(f"Arquivo indireto no pacote: {nome}")
            item = ZipInfo(PREFIXO + nome)
            item.external_attr = 0o100644 << 16
            z.writestr(item, arq.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)


def versao(texto):
    cabecalho = texto.split("---", 2)
    if len(cabecalho) == 3 and not cabecalho[0].strip():
        valores = re.findall(r"""^  version: *["']?(\d+\.\d+\.\d+)["']? *$""",
                             cabecalho[1], re.M)
        if len(valores) == 1:
            return valores[0]
    raise ValueError("Versão ausente ou ambígua em SKILL.md")


def conferir(arquivo):
    esperados = {PREFIXO + k for k in ARQUIVOS}
    with ZipFile(arquivo) as z:
        vistos = set()
        for item in z.infolist():
            nome = item.orig_filename
            if (nome != item.filename or "\\" in nome or PureWindowsPath(nome).drive
                    or nome.startswith("/") or ".." in nome.split("/")
                    or stat.S_ISLNK(item.external_attr >> 16)):
                raise ValueError(f"Caminho inválido: {nome}")
            if nome not in esperados:
                raise ValueError(f"Arquivo fora da lista: {nome}")
            if nome in vistos:
                raise ValueError(f"Arquivo repetido: {nome}")
            vistos.add(nome)
        if esperados - vistos:
            raise ValueError("Ausente: " + ", ".join(sorted(esperados - vistos)))
        # SKILL.md é a declaração de versão da fonte e do ZIP.
        local = versao((RAIZ / "SKILL.md").read_text(encoding="utf-8"))
        pacote = versao(z.read(PREFIXO + "SKILL.md").decode("utf-8"))
        if pacote != local:
            raise ValueError(f"Versões divergentes: fonte {local}, pacote {pacote}")
        # A leitura integral confere também o CRC. Arquivos de mesmo nome e
        # versão podem ter vindo de outra revisão ou de um pacote adulterado.
        for nome in ARQUIVOS:
            origem = RAIZ / nome
            item = z.getinfo(PREFIXO + nome)
            if item.file_size != origem.stat().st_size or z.read(item) != origem.read_bytes():
                raise ValueError(f"Conteúdo diferente da fonte: {nome}")
        return pacote


class Pacote(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.pasta = Path(tmp.name)
        self.zip = self.pasta / "teste.zip"

    def test_distribuicao(self):
        empacotar(RAIZ, self.zip)
        self.assertEqual(conferir(self.zip), versao((RAIZ / "SKILL.md").read_text(encoding="utf-8")))

    def test_mesma_versao_com_conteudo_diferente(self):
        with ZipFile(self.zip, "w") as z:
            for nome in ARQUIVOS:
                dados = (RAIZ / nome).read_bytes()
                if nome == "modelo/livro.js":
                    dados = b" " + dados[1:]
                z.writestr(PREFIXO + nome, dados)
        with self.assertRaisesRegex(ValueError, "modelo/livro.js"):
            conferir(self.zip)

    def test_pai_inexistente(self):
        base = json.loads((RAIZ / "exemplo/familia.json").read_text(encoding="utf-8"))
        base["pessoas"][0]["pai"] = "inexistente"
        arq = self.pasta / "invalido.json"
        arq.write_text(json.dumps(base), encoding="utf-8")
        r = subprocess.run([sys.executable, "-B", RAIZ / "ferramentas/montar.py", arq,
                            "--so-conferir"], capture_output=True, encoding="utf-8")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("inexistente", r.stderr)

    def test_caminhos(self):
        for nome in ("ancestrama/anotacoes-privadas.txt", "../fora.txt", "/fora.txt",
                     "ancestrama/../fora.txt", "C:/fora.txt", r"..\fora.txt"):
            with self.subTest(nome=nome):
                with ZipFile(self.zip, "w") as z:
                    z.writestr(nome, "fictício")
                with self.assertRaisesRegex(ValueError, re.escape(nome)):
                    conferir(self.zip)
                self.assertEqual(list(self.pasta.iterdir()), [self.zip])

    def test_sem_skill(self):
        with ZipFile(self.zip, "w"):
            pass
        with self.assertRaisesRegex(ValueError, "ancestrama/SKILL.md"):
            conferir(self.zip)

    def test_versoes(self):
        atual = versao((RAIZ / "SKILL.md").read_text(encoding="utf-8"))
        with ZipFile(self.zip, "w") as z:
            for nome in ARQUIVOS:
                z.writestr(PREFIXO + nome, '---\nmetadata:\n  version: "0.0.0"\n---\n')
        with self.assertRaisesRegex(ValueError, re.escape(atual) + r".*0\.0\.0"):
            conferir(self.zip)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path, nargs="?")
    args = parser.parse_args()
    try:
        with tempfile.TemporaryDirectory() as tmp:
            arquivo = args.zip or Path(tmp) / "ancestrama.zip"
            if not args.zip:
                empacotar(RAIZ, arquivo)
            print(f"Ancestrama {conferir(arquivo)} · {len(ARQUIVOS)} arquivos conferidos.")
    except (BadZipFile, ValueError, OSError, RuntimeError) as erro:
        raise SystemExit(str(erro)) from None
