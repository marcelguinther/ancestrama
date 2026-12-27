# Operação de uma investigação longa

## Retomada e escopo

1. Abra o arquivo de retomada e o diário. Compare datas e conteúdo. Uma descoberta posterior ao JSON vira tarefa de reconciliação, sem apagar o dado anterior. Nunca confunda o projeto privado com o exemplo da skill.
2. Escolha a campanha que responde ao pedido. Para uma nova questão crie uma subpasta privada em `campanhas/` dentro do diário definido no manifesto e escreva ali `fila.json`. Em pedido geral cubra os ramos relevantes, em pedido específico use apenas aquele recorte. Registre no arquivo de retomada qual campanha responde a qual pergunta. Sem Python, mantenha as mesmas condições numa tabela local.
3. Antes de abrir a próxima frente consulte o que já foi coberto. Na raiz privada que contém `genealogia.json`, use `python3 "<skill>/ferramentas/diario.py" ja "Lugar" 1900`. Leia também as notas em texto livre, inventários, imagens e relatórios. Uma mudança de método ou uma descoberta nova justifica reabrir a busca. Apenas mudar a redação, não.

## Gerar e adaptar o plano

Na pasta da skill, use um diretório privado do projeto como destino. Omitir a pasta mostra a proposta sem gravar. Repita `--tema` entre `filiacao`, `identidade`, `casamento`, `origem`, `migracao` e `nacionalidade`. O coordenador escolhe os temas a partir da pergunta. O gerador combina as estratégias e elimina repetições.

```sh
python3 ferramentas/estrategias.py "$CAMPANHA" --tema origem --tema casamento --ramo materno --objetivo "Qual a aldeia da noiva?" --recorte "Casal fictício, paróquia identificada, 1888–1892" --vincular exterior=original,paroquia
python3 ferramentas/orquestrar.py "$CAMPANHA" --limite 3
```

O desenho inicial deixa as buscas independentes disponíveis depois da revisão do acervo. Isso autoriza procurar, nunca assumir o resultado. Antes de registrar qualquer conclusão, especifique a pergunta exata, a pessoa, o localizador, o canal real e os vínculos lógicos. Se houver vários ramos, use campanhas distintas ou IDs únicos na mesma fila.

- `--vincular exterior=original` grava `depende`. Use quando a conclusão exterior só valer se a hipótese original for confirmada. `--vincular exterior=original,paroquia` grava `"qualquer":["original","paroquia"]`. Só use quando qualquer uma das duas tarefas provar o mesmo requisito. Não trate uma evidência de apoio como via suficiente. Para dois requisitos simultâneos, crie uma tarefa de síntese que confira ambos antes de confirmar. Uma pesquisa exploratória independente pode prosseguir em paralelo sem herdar a certeza.
- Recorte buscas amplas em lotes de acervo, intervalo e método. Corrija canais genéricos quando a consulta for no mesmo serviço. Preserve a chave `estrategia` nas subdivisões. Registre uma tarefa por afirmação, inclusive para o que um documento comprova parcialmente. Não copie integralmente uma fila nova sobre um diário antigo.
- Reavalie a utilidade das rotas após cada achado. Descarte com motivo as que não incidirem no problema, repetirem a mesma base ou já tiverem resposta suficiente. Uma análise de escola ou associação só entra com contexto concreto. Não estenda o escopo para documentação jurídica sem pedido. Em consulta de nacionalidade, confira primeiro a regra oficial que seleciona a geração.

## Fila de exemplo fictício

```json
{
  "objetivo": "Identificar os pais da noiva sem misturar homônimas.",
  "tarefas": [
    {"id":"ato","ramo":"materno","canal":"familysearch","impacto":5,"pergunta":"Quem são os pais?","acao":"Ler o casamento 8 do livro B2, inclusive o verso.","teste":"Nome de solteira e filiação com cônjuge compatível."},
    {"id":"bat","ramo":"materno","canal":"curia","impacto":4,"alternativa":"ato","pergunta":"O batismo resolve a dúvida?","acao":"Localizar batismo na paróquia e no período conhecidos.","teste":"Filiação, lugar e idade concordam com a noiva."},
    {"id":"origem","ramo":"materno","canal":"arquivo","impacto":3,"depende":"ato","pergunta":"Onde nasceu a mãe?","acao":"Confrontar o casamento dos pais com o livro de origem.","teste":"O casal e as residências coincidem."}
  ]
}
```

- Faça uma tarefa por teste. Defina o **impacto** de 5 (elo que muda toda a resposta) até 1 (contexto). Em empate ordene o arquivo por poder de distinguir candidatos, acesso livre e custo de leitura. Identifique o canal compartilhado por serviço, mesmo em subdomínios. Para material offline use identificadores por conjunto independente.
- Sem condição, a tarefa está disponível. `depende` exige confirmação do ID. `apos` espera qualquer resultado já revisado. `alternativa` abre se o teste ficou em dúvida, negativo parcial ou sem acesso. A refutação resolve a afirmação exata. Se ela abrir uma hipótese rival, acrescente outra tarefa com ID novo. Quando houver vias equivalentes declare `qualquer` antes de executar a tarefa dependente. Não recicle IDs.
- Rode `python3 "<skill>/ferramentas/orquestrar.py" "<campanha>" --limite 3` ou ajuste ao número disponível. Em pedido sobre um único ramo, inclua `--ramo "materno"` (use o nome exato da fila) em todos os comandos. O recorte inclui os pré-requisitos. O lote nunca repete o canal. Só o coordenador distribui e grava. Não rode uma nova rodada enquanto ainda houver trabalho em curso da anterior. O programa não abre sites nem inicia agentes por conta própria.
- Se a delegação estiver disponível e autorizada, encaminhe ao pesquisador apenas a pergunta, escopo, fonte, o que já foi tentado e teste discriminante. Exija transcrição literal curta, link ou caminho, livro, ato, página, leitura direta ou indireta, período coberto, evidência contrária e próximo teste. Proíba escrita compartilhada e contatos externos. Para leitura cega entregue só a imagem autorizada e o trecho a ler, sem nome esperado ou resposta anterior.
- Registre cada retorno com o mesmo comando acrescido de `--id ato --resultado inspecionar --nota "O ato cita a filiação. Conferir o verso." --fonte "B2, ato 8, imagem 17"`. Guarde arquivos e leitura extensa em `evidencias/`. Em `decisoes.jsonl` a última ocorrência de um ID define seu estado. Não altere o histórico. Use `reabrir` com o fato novo na nota, somente no teste de origem. A lista `invalidados` identifica descendentes lógicos desativados automaticamente por `depende` ou `qualquer`. Não mande reabrir esses IDs de novo. Reavalie-os quando liberados. `apos` e `alternativa` só regulam a ordem. Resultados independentes são preservados. Confira manualmente dependências históricas que não estavam marcadas e reabra essas em separado.

## Como decidir

| Situação | Resultado e próxima ação |
|---|---|
| Achado que muda uma conclusão | `inspecionar`. O revisor compara o original, contexto e concorrente. Para fechar, repita o comando com `confirmado` ou `refutado`, fonte, nota e `--revisao` descrevendo a checagem real. Só vale para a pergunta da tarefa. |
| Índice, homônimo, relato ou candidato | `pista`. Abra a imagem ou uma rota independente. |
| Datas, identidades ou filiação incompatíveis | `conflito`. Conserve ambas as leituras e crie teste dirigido ao ponto de divergência. |
| Falha do OCR, livro parcial, falha do controle ou revisão indisponível | `inconclusivo`. Troque de método se houver ganho. |
| Nenhum resultado no recorte conferido | `negativo` com `--controle` positivo no mesmo acervo e método. Delimite o alcance. Ausência no índice não exclui o ato. |
| Um livro exige intervenção | `bloqueado`. Avance em outros livros permitidos ou fontes independentes. |
| Serviço impõe limite ou bloqueia o acesso | `suspenso`. Pare o canal inteiro, sem contorno. Reabra só após mudança verificada. |
| A resposta já veio ou o teste deixou de distinguir hipóteses | `dispensado` com justificativa explícita. Não descarte tarefa apenas por dificuldade. |

O campo `prioridade_por_obstaculo` informa por que um teste ganhou prioridade. O acréscimo de um ponto na ordem do lote nunca aumenta a confiança genealógica. Em `avaliar_rotas`, examine `bloqueios_a_rever` e compare `rotas_a_conferir` com o diário, inclusive registros anteriores sem etiquetas. Os nomes são sugestões, não atividades realizadas. Se ainda houver uma via útil, crie a tarefa com canal e teste específicos e continue. Se todas estiverem cobertas, fora de escopo ou esgotadas, anote os motivos no parecer e encerre com as limitações. Não execute um ciclo vazio. Uma dependência suspensa não libera inferência. Use uma via independente permitida. Respeite a suspensão em todas as campanhas.

A fila verifica campos e ordem, não autentica evidências. Depois de cada rodada compare o ganho com a pergunta, acrescente testes úteis e execute o próximo lote. Em `revisar`, trate as revisões primeiro. Em `sintetizar`, confira condicionais, pendências, eventuais bloqueios que ocultaram alternativas, achados posteriores e afirmações afetadas por reabertura. Se ainda houver caminho independente útil, crie-o e prossiga. Não reproduza uma busca esgotada sem novo dado, cobertura ou técnica. Se houver limite real de tempo, grave a continuação e descreva o alcance parcial.

## Parecer único

Para cada conclusão registre o elo mais fraco, prova favorável e contrária, rival descartado ou ainda viável e questão que mudaria a conclusão. Em cada fonte deixe localizador reproduzível. Atualize a retomada com arquivos e lacunas. Nunca declare pesquisa completa só porque não há tarefas liberadas.
