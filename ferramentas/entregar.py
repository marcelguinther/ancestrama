#!/usr/bin/env python3
"""Publica uma pasta nova, com PDF e HTML da mesma edição da família."""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import edicao
import montar


def navegador():
    nomes = [
        os.environ.get("ANCESTRAMA_CHROME") or os.environ.get("GENEALOGIA_CHROME"),
        "google-chrome",
        "chromium",
        "chromium-browser",
        "chrome",
        "msedge",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
    ]
    for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
        if k in os.environ:
            nomes.extend(
                str(Path(os.environ[k]) / x)
                for x in (
                    "Google/Chrome/Application/chrome.exe",
                    "Microsoft/Edge/Application/msedge.exe",
                )
            )
    for s in nomes:
        if s and shutil.which(s):
            return shutil.which(s)
    raise SystemExit(
        "Indique o executável local do Chrome, Chromium ou Edge em ANCESTRAMA_CHROME."
    )


def gerar(entrada, destino, privado=False, chave=None):
    if destino.exists():
        raise SystemExit(
            "A pasta de saída já existe. Escolha outro nome para preservar a edição."
        )
    navegador_local = navegador()
    projeto = edicao.perfil(entrada, privado, chave)
    if projeto:
        from importlib.util import find_spec

        venv = Path.home() / ".local/share/ancestrama/runtime/venv/bin/python"
        if (
            (not find_spec("reportlab") or not find_spec("pypdf"))
            and venv.is_file()
            and Path(sys.executable) != venv
        ):
            opt = ["--perfil-revisado", chave] if chave else []
            nome = "Familia-privado" if privado else "Familia"
            subprocess.run(
                [
                    venv,
                    "-B",
                    Path(__file__).resolve(),
                    entrada.resolve(),
                    destino.resolve(),
                    "--privado-integral" if privado else "--compartilhar",
                    *opt,
                ],
                check=True,
                stdout=subprocess.DEVNULL,
            )
            return destino / (nome + ".html"), destino / (nome + ".pdf")
        return edicao.gerar(entrada, destino, privado, projeto, navegador_local)
    d = json.loads(entrada.read_text(encoding="utf8"))
    d.setdefault("titulo", "Nossa família")
    print(montar.ESCOPO_CONFERENCIA, file=sys.stderr)
    erros, avisos = montar.conferir(d)
    if erros:
        raise SystemExit("\n".join(erros))
    avisos += montar.proteger(d, not privado, privado)
    avisos += montar.embutir(d, entrada.parent)
    for a in avisos:
        print("Aviso:", a, file=sys.stderr)
    d["edicao"] = "Privada" if privado else "Familiar"
    destino.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destino.parent) as tmp:
        t = Path(tmp).resolve()
        saida = t / "edicao"
        saida.mkdir(mode=0o700)
        nome = "Familia-privado" if privado else "Familia"
        h = saida / (nome + ".html")
        pdf = saida / (nome + ".pdf")
        h.write_text(montar.montar(d), encoding="utf8")
        opts = [
            navegador_local,
            "--headless",
            "--disable-background-networking",
            "--no-first-run",
            "--no-default-browser-check",
            "--user-data-dir=" + str(t / "perfil"),
            "--no-pdf-header-footer",
            "--print-to-pdf=" + str(pdf),
            "--virtual-time-budget=3000",
            h.as_uri() + "#impressao",
        ]
        node = shutil.which("node")
        env = dict(os.environ)
        local = Path.home() / ".local/share/ancestrama/runtime/node_modules"
        env["NODE_PATH"] = os.pathsep.join(
            filter(None, [str(local), env.get("NODE_PATH", "")])
        )
        proc = None
        try:
            if node:
                proc = subprocess.run(
                    [
                        node,
                        str(Path(__file__).with_name("imprimir.cjs")),
                        str(navegador_local),
                        str(h),
                        str(pdf),
                    ],
                    capture_output=True,
                    timeout=90,
                    env=env,
                )
            if not proc or proc.returncode == 72:
                proc = subprocess.run(opts, capture_output=True, timeout=60)
        except subprocess.TimeoutExpired:
            raise SystemExit(
                "Tempo esgotado na impressão. Confira o navegador e disponibilize playwright-core no NODE_PATH."
            )
        if (
            proc.returncode
            or not pdf.exists()
            or not pdf.read_bytes().startswith(b"%PDF")
        ):
            raise SystemExit(
                "A impressão não terminou. "
                + proc.stderr.decode(errors="replace")[-400:]
            )
        if shutil.which("pdftotext"):
            from unicodedata import normalize

            def norm(s):
                return "".join(normalize("NFKC", s).casefold().split())

            txt = norm(
                subprocess.check_output(
                    ["pdftotext", "-enc", "UTF-8", str(pdf), "-"]
                ).decode()
            )
            titulos = [
                "Árvore da família",
                "Fontes da pesquisa",
                *[c["titulo"] for c in d.get("livro", [])],
            ]
            if any(norm(x) not in txt for x in titulos):
                raise SystemExit(
                    "PDF incompleto. Verifique títulos, impressão e fontes do navegador."
                )
        else:
            print(
                "Confira visualmente a edição. pdftotext indisponível.", file=sys.stderr
            )
        # A versão compartilhável incorpora seu próprio PDF, inclusive se for encaminhada sozinha.
        import base64

        bloco = (
            '<script id="pdf-integral" type="application/octet-stream">'
            + base64.b64encode(pdf.read_bytes()).decode()
            + "</script>"
        )
        marker = '<script id="leitura">'
        html = h.read_text(encoding="utf8")
        if marker not in html:
            raise SystemExit("Modelo sem módulo de leitura.")
        h.write_text(html.replace(marker, bloco + marker, 1), encoding="utf8")
        for a in (pdf, h):
            a.chmod(0o600)
        if destino.exists():
            raise SystemExit("Destino já ocupado.")
        saida.rename(destino)
    return destino / h.name, destino / pdf.name


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("dados", type=Path)
    p.add_argument("pasta_nova", type=Path)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--privado-integral", action="store_true")
    g.add_argument(
        "--compartilhar",
        action="store_true",
        help="padrão, oculta vivos e mídias sem revisão",
    )
    p.add_argument(
        "--perfil-revisado",
        metavar="SHA256",
        help="Soma do perfil Atlântico personalizado já conferido",
    )
    a = p.parse_args()
    for item in gerar(a.dados, a.pasta_nova, a.privado_integral, a.perfil_revisado):
        print(item)
