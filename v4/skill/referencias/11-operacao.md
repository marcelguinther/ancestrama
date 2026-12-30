# Operação de uma investigação longa

## Retomada e escopo

1. Confira a matriz e o diário no [manifesto do projeto](14-projeto.md). Abra a retomada e compare as datas e o conteúdo com o diário. Uma descoberta posterior ao JSON vira tarefa de reconciliação, sem apagar o dado anterior. Nunca confunda o projeto privado com o exemplo da skill.
2. Em **Pesquisa → Diário**, consulte lugar e ano. Leia também notas, inventários e evidências. Reabra um teste já coberto se mudou o método, o alcance ou a evidência disponível.
3. Em **Pesquisa → Campanhas**, retome a pergunta pelo objetivo ou escolha **Criar campanha…**. Informe tema, pergunta, local, período e ramo. Se houver mais de um assunto, marque as opções de **Combinar com outros temas**. Confira as etapas e use **Planejar campanha** para abrir a nova fila na sessão. Anote na retomada qual pergunta ela atende. Sem arquivos, mantenha a mesma lógica em uma tabela na conversa.

## Diário por intervalo

Em **Pesquisa → Diário → Anotar uma busca realizada**, descreva a fonte e o método em **O que foi consultado**. Abra **Cobertura por intervalo (opcional)** para indicar a unidade, as imagens vistas e bloqueadas, as lacunas e o ponto de retomada. Use a unidade para identificar acervo, livro e reprodução. Para imagens numeradas, informe o total quando conhecido. Registros anteriores sem esses dados aparecem com cobertura por intervalo desconhecida.

No exemplo fictício do Livro B2, informe cinco imagens no total, `1,2,4` em **Imagens vistas** e `3` em **Imagens bloqueadas**. Ao registrar, o diário sugere tentar a imagem 5 e buscar uma cópia alternativa da imagem 3. O livro continua em aberto. Ao relatar a nova consulta, registre as imagens examinadas nessa rodada. O diário considera a cobertura numérica anterior da mesma consulta e unidade ao sugerir a retomada. Anote lacunas conhecidas e preencha o ponto de retomada manualmente quando a numeração for por fólios ou quando houver um próximo teste mais informativo.

Selecione **Negativo no recorte conferido** somente quando um controle positivo demonstrar que o mesmo acervo e método permitem encontrar um registro comparável. Preencha **Controle positivo** e **Escopo efetivamente conferido** com os localizadores. Limite a conclusão às imagens examinadas. Se o diário identificar a mesma consulta, indique em **Justificativa da repetição** a informação nova, a revisão ou a condição de acesso que motivou a repetição.

Na API local, `Memoria.registrar(projeto, 'busca', campos)` aceita `unidade`, `total_imagens`, `imagens_vistas`, `imagens_bloqueadas`, `lacunas`, `retomada`, `escopo`, `resultado` e `justificativa_repeticao` além dos campos usuais. `resultado: 'negativo'` exige `controle` e `escopo`. A função devolve as alterações do JSONL no caminho do diário indicado pelo manifesto. Salve o ZIP privado para conservar o histórico e consulte o diário ao reabri-lo.

## Adaptar o plano

Na oficina, **Pesquisa → Investigar** examina os dados estruturados da matriz privada. Compare a afirmação e os trechos citados no campo antes de abrir **Preparar campanha**. Confirme os IDs e o recorte. A triagem dá prioridade aos conflitos e exibe até 300 itens. Grafias sugeridas são chaves de busca. A oficina não interpreta imagens nem decide vínculos. O adaptador expõe a mesma análise em `Investigacao.analisar(dados)`.

**Investigar em paralelo** distribui até quatro tarefas independentes entre ramos das campanhas, uma por ramo e uma por canal externo. Leituras locais distintas podem avançar juntas. O adaptador recebe `Campanhas.paralelas(mapa, limite)`, com um Map de identificadores de campanha para objetos com `fila` e `registros`. A comparação de duplicidade usa canal, pergunta e ação normalizados. Uma formulação diferente pode esconder uma repetição. Confira o diário antes da distribuição. Se houver agentes disponíveis e autorizados, entregue a cada um apenas a pergunta, a referência permitida, o impedimento e o critério de decisão. Reúna as evidências por ato antes de aceitar propostas.

O desenho inicial deixa as buscas independentes disponíveis depois da revisão do acervo. A fila descreve o que pode ser pesquisado. Confira o acesso autorizado e só registre o que foi consultado. Antes de registrar qualquer conclusão, especifique a pergunta exata, a pessoa, o localizador, o canal real e os vínculos lógicos. Se houver vários ramos, use campanhas distintas ou IDs únicos na mesma fila.

- Para uma condição necessária, use `depende`. Para vias equivalentes que comprovam o mesmo requisito, use `qualquer`. Quando precisar das duas provas, crie uma síntese explícita. Não promova evidência de apoio a condição suficiente. Planeje em separado as condições que a interface não consegue editar.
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
- Consulte **Ver decisões e condições**. Trate os pré-requisitos do ramo, mesmo se forem de outro ramo. O lote padrão reúne até três canais distintos. Ajuste **Limite do lote** e **Filtrar por ramo** para delimitar o trabalho. O filtro mantém os pré-requisitos de outros ramos. Uma suspensão vale em todas as campanhas do projeto até reabrir a decisão na origem. Confira as sugestões de **Alternativas a conferir** no diário. Coordene as consultas em curso antes de distribuir outro lote. Só o coordenador grava. A oficina não abre sites nem inicia agentes.
- Se a delegação estiver disponível e autorizada, encaminhe ao pesquisador apenas a pergunta, escopo, fonte, o que já foi tentado e teste discriminante. Exija transcrição literal curta, link ou caminho, livro, ato, página, leitura direta ou indireta, período coberto, evidência contrária e próximo teste. Proíba escrita compartilhada e contatos externos. Para leitura cega entregue só a imagem autorizada e o trecho a ler, sem nome esperado ou resposta anterior.
- Selecione a tarefa, informe resultado, fonte ou bloqueio e justificativa. Use **Registrar resultado**. Guarde a leitura extensa em separado. Preserve o histórico em ordem. Para corrigir, registre `reabrir` com o fato novo na origem. Confira descendentes invalidados por `depende` ou `qualquer` e reavalie-os quando liberados. `apos` e `alternativa` regulam a ordem. Verifique à parte as dependências históricas não registradas na fila.

## Como decidir

| Situação | Resultado e próxima ação |
|---|---|
| Achado que muda uma conclusão | `inspecionar`. O revisor compara o original, contexto e concorrente. Para fechar, registre `confirmado` ou `refutado`, fonte, nota e revisão independente descrevendo a checagem real. Só vale para a pergunta da tarefa. |
| Índice, homônimo, relato ou candidato | `pista`. Abra a imagem ou uma rota independente. |
| Datas, identidades ou filiação incompatíveis | `conflito`. Conserve ambas as leituras e crie teste dirigido ao ponto de divergência. |
| Falha do OCR, livro parcial, falha do controle ou revisão indisponível | `inconclusivo`. Troque de método se houver ganho. |
| Nenhum resultado no recorte conferido | `negativo` com controle positivo no mesmo acervo e método. Delimite o alcance. Ausência no índice não exclui o ato. |
| Um livro exige intervenção | `bloqueado`. Avance em outros livros permitidos ou fontes independentes. |
| Serviço impõe limite ou bloqueia o acesso | `suspenso`. Pare o canal inteiro, sem contorno. Reabra só após mudança verificada. |
| A resposta já veio ou o teste deixou de distinguir hipóteses | `dispensado` com justificativa explícita. Não descarte tarefa apenas por dificuldade. |

O campo `prioridade_por_obstaculo` informa por que um teste ganhou prioridade. O acréscimo de um ponto na ordem do lote nunca aumenta a confiança genealógica. Em `avaliar_rotas`, examine `bloqueios_a_rever` e compare `rotas_a_conferir` com o diário, inclusive registros anteriores sem etiquetas. Os nomes são sugestões, não atividades realizadas. Se ainda houver uma via útil, crie a tarefa com canal e teste específicos e continue. Se todas estiverem cobertas, fora de escopo ou esgotadas, anote os motivos no parecer e encerre com as limitações. Não execute um ciclo vazio. Uma dependência suspensa não libera inferência. Use uma via independente permitida. Respeite a suspensão em todas as campanhas.

A fila verifica campos e ordem, não autentica evidências. Depois de cada rodada compare o ganho com a pergunta, acrescente testes úteis e execute o próximo lote. Em `revisar`, trate as revisões primeiro. Em `sintetizar`, confira condicionais, pendências, eventuais bloqueios que ocultaram alternativas, achados posteriores e afirmações afetadas por reabertura. Se ainda houver caminho independente útil, crie-o e prossiga. Não reproduza uma busca esgotada sem novo dado, cobertura ou técnica. Se houver limite real de tempo, grave a continuação e descreva o alcance parcial.

## Parecer único

Para cada conclusão registre o elo mais fraco, prova favorável e contrária, rival descartado ou ainda viável e questão que mudaria a conclusão. Em cada fonte deixe localizador reproduzível. Atualize a retomada com arquivos e lacunas. Nunca declare pesquisa completa só porque não há tarefas liberadas.
