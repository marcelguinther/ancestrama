"""Composição de um projeto Atlântico com arte e textos já revisados por público."""

import base64
import hashlib
import html
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path


def ler(arquivo, esperado):
    dados = arquivo.read_bytes()
    if hashlib.sha256(dados).hexdigest() != esperado:
        raise SystemExit(
            "Revisão necessária. O arquivo mudou ou o perfil ainda não foi autorizado: "
            + arquivo.name
        )
    return json.loads(dados)


def perfil(entrada, privado, chave=None):
    arq = entrada.with_suffix(".atlantico.json")
    if not arq.exists():
        if chave:
            raise SystemExit("Perfil editorial ausente.")
        return
    # Um modelo personalizado pode conter JavaScript. A confiança fica fora do projeto.
    if not chave:
        local = (
            Path.home()
            / ".local/share/ancestrama/perfis"
            / hashlib.sha256(os.fsencode(arq.resolve())).hexdigest()
        )
        if local.is_file():
            chave = local.read_text().strip()
    if not chave:
        raise SystemExit(
            "Revise a composição local e informe --perfil-revisado SHA256."
        )
    p = ler(arq, chave)
    if p.get("versao") != 1:
        raise SystemExit("Versão de perfil incompatível.")
    matriz = ler(entrada, p["sha256"])
    ed = p["edicoes"]["privada" if privado else "familiar"]
    if ed.get("revisado") is not True:
        raise SystemExit("Edição ainda sem revisão.")
    arquivo = (arq.parent / ed["arquivo"]).resolve()
    arquivo.relative_to(arq.resolve().parent.parent)
    d = ler(arquivo, ed["sha256"])
    if d["capa"]["privada"] is not privado:
        raise SystemExit("Público incompatível.")
    if len(d["livro"]) != len(p["ramos"]) or len(matriz["livro"]) != len(d["livro"]):
        raise SystemExit("Revise os capítulos e os ramos antes de gerar.")
    if privado and d["livro"] != matriz["livro"]:
        raise SystemExit("Capítulos da matriz alterados.")
    refs = [
        dict(
            id=k,
            titulo=t,
            nota=a,
            grupo=g["country"] + " · " + g["heading"],
            link=p["links"].get(k),
        )
        for g in p["grupos"]
        for k, t, a in g["items"]
    ]
    ids = {x["id"] for x in refs}
    if ids != {f for c in d["livro"] for f in c["fontes"]} or len(ids) != len(refs):
        raise SystemExit("O caderno deve cobrir as referências citadas uma vez cada.")
    if set(p["links"]) - ids or any(
        not v.startswith("https://") for v in p["links"].values()
    ):
        raise SystemExit("Revise os links do caderno.")
    if set(p["pares"]) - {x["id"] for x in d["pessoas"]}:
        raise SystemExit("Nome sem pessoa na edição.")
    campos = dict(BASE=d, FONTES=refs, PARES=p["pares"], RAMOS=p["ramos"])
    tokens = {
        k: json.dumps(v, ensure_ascii=False, allow_nan=False).replace("<", r"\u003c")
        for k, v in campos.items()
    }
    tokens["ASSINATURA"] = html.escape(p["assinatura"])
    s = ed["modelo"]
    if any(s.count("@@" + k + "@@") != 1 for k in [*tokens, "PDF"]):
        raise SystemExit("Modelo editorial incompleto.")
    s = re.sub(r"@@([A-Z]+)@@", lambda m: tokens.get(m[1], m[0]), s)
    quadros = json.dumps(p["quadros"], ensure_ascii=False).replace("<", r"\u003c")
    from montar import MODELO, identidade

    style = (MODELO / "quadros.css").read_text(encoding="utf8")
    s = s.replace("</head>", '<style media="screen">' + style + "</style></head>", 1)
    s = s.replace(
        "</body>",
        '<script id="quadros-editoriais" type="application/json">'
        + quadros
        + "</script></body>",
        1,
    )
    return p, d, identidade(s)


def gerar(entrada, destino, privado, projeto, chrome):
    try:
        from caderno import imprimir
    except ModuleNotFoundError as erro:
        raise SystemExit(
            "Use o Python do ambiente editorial com reportlab e pypdf."
        ) from erro
    p, d, s = projeto
    destino.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destino.parent) as tmp:
        t = Path(tmp).resolve()
        nome = "Familia-privado" if privado else "Familia"
        h = t / (nome + ".html")
        pdf = t / (nome + ".pdf")
        h.write_text(s, encoding="utf8")
        env = os.environ.copy()
        env["NODE_PATH"] = os.pathsep.join(
            [
                str(Path.home() / ".local/share/ancestrama/runtime/node_modules"),
                env.get("NODE_PATH", ""),
            ]
        )
        subprocess.run(
            [
                "node",
                Path(__file__).with_name("compor.cjs"),
                chrome,
                h,
                t / "miolo.pdf",
                t / "arvore.pdf",
                p["data"],
            ],
            check=True,
            timeout=120,
            env=env,
        )
        imprimir(t, p, privado, pdf)
        bloco = base64.b64encode(pdf.read_bytes()).decode()
        if s.count("@@PDF@@") != 1:
            raise SystemExit("Posição do download inválida.")
        h.write_text(s.replace("@@PDF@@", bloco), encoding="utf8")
        saida = t / "pronto"
        saida.mkdir(mode=0o700)
        for x in (pdf, h):
            x.chmod(0o600)
            x.rename(saida / x.name)
        if destino.exists():
            raise SystemExit("Destino já ocupado.")
        saida.rename(destino)
    return destino / h.name, destino / pdf.name
