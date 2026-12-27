"""Fila local de pesquisa. Só o coordenador escreve. Não faz acessos externos."""
import argparse
import datetime
import json
import sys
from pathlib import Path

if __package__:
    from .estrategias import PIVOS, ROTAS
else:
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from estrategias import PIVOS, ROTAS

RESULTADOS = ("pista", "conflito", "inconclusivo", "negativo", "bloqueado",
              "suspenso", "inspecionar", "confirmado", "refutado", "dispensado", "reabrir")
FINS = {"confirmado", "refutado", "dispensado"}
def ler(p):
    return json.loads(p.read_text(encoding="utf-8"))

def exigir(ok, msg):
    if not ok:
        raise ValueError(msg)

def texto(v):
    return isinstance(v, str) and v.strip()

def plano(p):
    cfg = ler(p / "fila.json")
    exigir(texto(cfg.get("objetivo")) and cfg.get("tarefas"), "Defina objetivo e tarefas")
    itens = {}
    chaves = set()
    for t in cfg["tarefas"]:
        for campo in ("id", "ramo", "canal", "pergunta", "acao", "teste"):
            exigir(texto(t.get(campo)), "Campo obrigatório " + campo)
        t["canal"] = t["canal"].strip().casefold()
        i = t["id"]
        exigir(i not in itens, "ID repetido " + i)
        chave = tuple(" ".join(t[k].casefold().split()) for k in ("canal","pergunta","acao"))
        exigir(chave not in chaves, "Consulta duplicada " + i)
        chaves.add(chave)
        exigir(type(t.get("impacto")) is int and 1 <= t["impacto"] <= 5, "Impacto de 1 a 5 em " + i)
        exigir(sum(k in t for k in ("apos","depende","alternativa")) <= 1, "Use uma condição por tarefa")
        if "estrategia" in t:
            exigir(t["estrategia"] in ROTAS, "Estratégia desconhecida em "+i)
        if "qualquer" in t:
            exigir(isinstance(t["qualquer"],list) and t["qualquer"] and all(texto(x) for x in t["qualquer"]), "qualquer exige uma lista de IDs")
            exigir(not any(k in t for k in ("apos","depende","alternativa")), "Use uma condição por tarefa")
        itens[i] = t
    visitados = set()
    def validar(i, trilha):
        exigir(i in itens, "ID ausente " + i)
        exigir(i not in trilha, "Ciclo na fila em " + i)
        if i not in visitados:
            for k in ("apos","depende","alternativa"):
                if k in itens[i]:
                    validar(itens[i][k], trilha | {i})
            for ancestral in itens[i].get("qualquer",[]):
                validar(ancestral, trilha | {i})
            visitados.add(i)
    for i in itens:
        validar(i,set())
    return cfg["objetivo"], itens

def historico(p, itens, invalidados=None):
    if invalidados is None:invalidados={}
    arq = p / "decisoes.jsonl"
    estado = {}
    if arq.exists():
        for linha in arq.read_text(encoding="utf-8").splitlines():
            if linha.strip():
                ev = json.loads(linha)
                exigir(ev["id"] in itens and ev["resultado"] in RESULTADOS, "Histórico incompatível com a fila")
                if ev["resultado"] == "reabrir":
                    # Um elo reaberto deixa a cadeia superior sob revisão.
                    invalidar = [ev["id"]]
                    vistos = set()
                    while invalidar:
                        alvo = invalidar.pop()
                        if alvo in vistos:
                            continue
                        vistos.add(alvo)
                        for filho, t in itens.items():
                            if t.get("depende") == alvo or alvo in t.get("qualquer",[]):
                                if filho in estado and estado[filho]["resultado"] != "suspenso":
                                    invalidados[filho]=ev["id"]
                                    del estado[filho]
                                invalidar.append(filho)
                invalidados.pop(ev["id"],None)
                estado[ev["id"]] = ev
    return estado

def recortar(itens, ramo):
    escopo = {i for i,t in itens.items() if not ramo or t["ramo"].casefold()==ramo.casefold()}
    exigir(escopo, "Ramo não encontrado")
    anteriores = list(escopo)
    while anteriores:
        t = itens[anteriores.pop()]
        for j in t.get("qualquer",[]):
            if j not in escopo:
                escopo.add(j)
                anteriores.append(j)
        for k in ("depende","apos","alternativa"):
            if k in t and t[k] not in escopo:
                escopo.add(t[k])
                anteriores.append(t[k])
    return escopo

def decidir(p, limite=3, ramo=None):
    exigir(type(limite) is int and limite>0, "Limite positivo")
    objetivo, itens = plano(p)
    invalidados={}
    estado = historico(p, itens, invalidados)
    status = {i:e["resultado"] for i,e in estado.items() if e["resultado"]!="reabrir"}
    suspensos = {itens[i]["canal"] for i,r in status.items() if r=="suspenso"}
    escopo = recortar(itens, ramo)
    livres, pausas, revisoes = [], {}, []
    for i,t in itens.items():
        if i not in escopo:
            continue
        if i in status:
            if status[i]=="inspecionar":
                revisoes.append({**t, "evidencia":estado[i]})
            continue
        if "qualquer" in t and not any(status.get(j)=="confirmado" for j in t["qualquer"]):
            pausas[i] = "aguarda confirmação de uma via em " + ", ".join(t["qualquer"])
            continue
        cond = next((k for k in ("apos","depende","alternativa") if k in t),None)
        if cond:
            anterior = t[cond]
            r = status.get(anterior)
            if r in (None,"inspecionar") or (cond=="depende" and r!="confirmado") or (cond=="alternativa" and r in FINS):
                pausas[i] = f"{cond} {anterior} ({r or 'pendente'})"
                continue
        if t["canal"] in suspensos:
            pausas[i]="canal suspenso"
            continue
        livres.append(t)
    lote, canais = [], set()
    # Obstáculos do mesmo ramo orientam o próximo teste sem alterar a prova.
    razoes = {}
    for t in livres:
        motivos = [i for i,r in status.items() if i in escopo and itens[i]["ramo"]==t["ramo"]
                   and t.get("estrategia") in PIVOS.get(r,())]
        if motivos:
            razoes[t["id"]]=motivos
    def ordem(t):
        bonus = int(t["id"] in razoes)
        return (-(t["impacto"]+bonus), -bonus, -t["impacto"])
    for t in sorted(livres, key=ordem):
        if t["canal"] not in canais and len(lote)<limite:
            lote.append(t)
            canais.add(t["canal"])
    pivots = {}
    for i,r in status.items():
        if i in escopo and r in PIVOS and r!="refutado":
            aplicadas={t.get("estrategia") for t in itens.values()
                       if t["ramo"]==itens[i]["ramo"]}
            # Em filas antigas as rotas não estão classificadas. Conferir o diário.
            pivots[i]=[k for k in PIVOS[r] if k not in aplicadas and ROTAS[k][1] not in suspensos]
    pendentes=[i for i in escopo if status.get(i) not in FINS and i in status]
    acao="revisar" if revisoes else "investigar" if lote else "sintetizar"
    alertas=[i for i in pausas if pausas[i]=="canal suspenso" or
             ("alternativa" in itens[i] and itens[itens[i]["alternativa"]]["canal"] in suspensos
              and status.get(itens[i]["alternativa"]) is None)]
    if acao=="sintetizar" and (alertas or any(pivots.values())):
        acao="avaliar_rotas"
    return {"invalidados":{k:v for k,v in invalidados.items() if k in escopo},
            "objetivo":objetivo, "ramo":ramo, "decisao":acao,
            "prioridade_por_obstaculo":{t["id"]:razoes[t["id"]] for t in lote if t["id"] in razoes},
            "canais_suspensos":sorted(suspensos),"bloqueios_a_rever":alertas,
            "rotas_a_conferir":{i:v for i,v in pivots.items() if v},
            "balanco":"em andamento" if lote or revisoes else
                      "reavaliar lacunas e rotas independentes" if pendentes or alertas else
                      "conferir alcance e condicionais",
            "estrategias":{k:{"acao":ROTAS[k][3],"teste":ROTAS[k][4]} for k in sorted(set(sum(pivots.values(),[])))},
            "revisoes":revisoes,"lote":lote,"aguardam_outro_lote":len(livres)-len(lote),
            "condicionais":pausas,"pendencias":{i:r for i,r in status.items() if i in escopo and r not in FINS},
            "concluidas":{i:r for i,r in status.items() if i in escopo and r in FINS}}

def registrar(p, i, resultado, nota, fonte="", controle="", revisao=""):
    _, itens = plano(p)
    atual = historico(p,itens).get(i,{}).get("resultado")
    exigir(i in itens and resultado in RESULTADOS and texto(nota), "Confira ID, resultado e justificativa")
    if resultado=="reabrir":
        exigir(atual not in (None,"reabrir"),"Nada para reabrir")
    else:
        exigir(atual in (None,"reabrir","inspecionar"), "Já registrado. Só reabra com informação nova.")
        if atual!="inspecionar":
            # Uma entrega anterior do mesmo lote pode liberar outra tarefa
            # prioritária no canal. Aceite o trabalho já distribuído.
            if resultado!="dispensado":
                exigir(i not in decidir(p)["condicionais"], "Condição pendente ou canal suspenso")
        if resultado in ("confirmado","refutado"):
            exigir(atual=="inspecionar" and texto(revisao),"Antes registre inspecionar e faça a revisão independente")
        if resultado=="negativo":
            exigir(texto(controle),"Negativo exige controle positivo no mesmo método e recorte")
        if resultado!="dispensado":
            exigir(texto(fonte),"Informe acervo e localização ou registro do bloqueio")
    ev=dict(id=i,resultado=resultado,nota=nota,fonte=fonte,controle=controle,revisao=revisao,
            data=datetime.datetime.now().astimezone().isoformat(timespec="seconds"))
    with (p/"decisoes.jsonl").open("a",encoding="utf-8") as f:
        f.write(json.dumps(ev,ensure_ascii=False)+"\n")

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("pasta",type=Path,help="pasta privada que contém fila.json")
    cli.add_argument("--limite",type=int,default=3)
    cli.add_argument("--ramo", help="Restringe ao ramo e seus pré-requisitos")
    cli.add_argument("--id")
    cli.add_argument("--resultado",choices=RESULTADOS)
    for k in ("nota","fonte","controle","revisao"):
        cli.add_argument("--"+k,default="")
    a=cli.parse_args()
    exigir(a.limite>0,"Limite positivo")
    if a.ramo and a.id:
        exigir(a.id in recortar(plano(a.pasta)[1], a.ramo), "ID fora do ramo")
    if a.id or a.resultado:
        registrar(a.pasta,a.id,a.resultado,a.nota,a.fonte,a.controle,a.revisao)
    print(json.dumps(decidir(a.pasta,a.limite,a.ramo),indent=2,ensure_ascii=False))

if __name__=="__main__":
    try:
        main()
    except (ValueError,TypeError,KeyError,OSError,AttributeError) as erro:
        sys.exit("Revise a fila ou o diário. "+str(erro))
