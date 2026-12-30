# Ancestrama 4.4.0

**A Ancestrama é uma skill de genealogia para Claude e GPT.** Comece com uma certidão, um relato ou duas pessoas com o mesmo nome. Peça ao assistente que mostre o que cada fonte comprova, onde conferir a leitura e qual documento ajudaria a resolver a dúvida.

[English](README.en.md) · [Usar a skill](#usar-a-skill) · [Oficina offline](#oficina-offline) · [Roteiros de teste](#roteiros-de-teste)

## Usar a skill

Na pasta `ancestrama/` extraída de `ancestrama-skill-4.4.0.zip`, abra as [instruções](../../SKILL.md). Os links deste guia pressupõem essa pasta. Você pode começar na conversa sem abrir a oficina.

Escolha o ponto de partida e copie um pedido. Antes de anexar algo, cubra dados de pessoas vivas e use só o trecho que tem autorização para mostrar.

| O que tenho | Pedido para adaptar |
|---|---|
| Só uma lembrança | Minha avó dizia que o pai dela chegou de navio. Não sei o ano nem o porto. Por onde começo? |
| Tenho uma certidão | Quem aparece como mãe neste trecho? Transcreva a linha, marque o que estiver ilegível e explique o que dá para concluir. |
| Tenho uma árvore | Minha árvore liga Eva a Luzia. Pode conferir a fonte desse vínculo e deixar uma nota curta para eu retomar? |

Se o assistente não abrir um link, cole o trecho ou anexe um recorte autorizado. Se tiver só uma referência, diga o que sabe sobre o livro, a folha ou o ato.

### Experimente sem enviar documentos

Copie o pedido abaixo. Ele já contém os dados necessários da [família fictícia do Vale](../../exemplo/familia.json).

> Use só este exemplo fictício, sem internet. Na leitura do casamento de 1907, livro B, folha 17, o noivo assina João e outra pessoa escreve Joannes na margem. A família diz que Luzia era mãe de Eva. Só uma inicial coincide e duas vizinhas se chamavam Luzia Ribeiro. Por que as duas grafias estão na mesma ficha? Qual Luzia era a mãe? Deixe uma nota para retomar.

**Uma resposta possível**

Segundo a leitura do casamento de 1907 (livro B, folha 17), João assinou e outra mão escreveu Joannes na margem. É um único ato. A amostra não inclui a imagem, e a grafia de nascimento continua em aberto. A inicial não distingue as duas Luzias.

**Nota para retomar** · Só o relato e uma inicial ligam Eva a Luzia. Guarde o vínculo como pista. Procure o nascimento de Eva e compare os avós maternos, o endereço e o declarante com o que se sabe das duas famílias.

### Onde usar a skill

| Onde você pesquisa | Como começar |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | Extraia o ZIP. Coloque a pasta inteira em `~/.claude/skills/ancestrama/`. Em uma nova sessão, digite `/ancestrama` e a pergunta. |
| [Codex](https://developers.openai.com/codex/skills/) | Em uma pasta de trabalho separada do acervo, extraia a skill em `.agents/skills/ancestrama/`. Inicie uma sessão nessa pasta de trabalho e peça `Use $ancestrama` seguido da pergunta. |
| [Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) | Se sua conta aceitar skills personalizadas, importe o ZIP com a pasta `ancestrama/` na raiz e habilite a skill. |
| [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | Se a opção estiver disponível, abra a área de skills e use **Adicionar → Enviar do computador** para importar o pacote. Se o formato ou o envio estiver indisponível, use o contexto manual. |

**Sem instalação.** Indique a pasta como contexto e peça ao assistente que siga `SKILL.md`. Em um chat só de texto, cole as instruções e os trechos autorizados. Essa leitura manual permite investigar uma pergunta mesmo sem seleção automática. O acesso a imagens, arquivos, navegação e scripts depende de cada ambiente. Registre apenas o que conseguir verificar nele.

## Pesquisar com o assistente

- **Ler uma certidão.** Peça a transcrição literal e a interpretação em separado. Para comparar candidatos, indique os eventos e as fontes conhecidas. O [guia de investigação](referencias/12-investigacao.md) mostra como testar identidades e parentescos.
- **Retomar.** Preserve uma cópia privada da família fora da skill. Use o [manifesto do projeto](referencias/14-projeto.md) para localizar a matriz e o diário. Sem arquivos, guarde uma nota com IDs, fontes consultadas, dúvidas e próximo teste.
- **Preparar o livro.** Um assistente com execução local pode usar `scripts/entregar.cjs` com uma matriz padrão ou um ZIP de projeto. A geração requer Node.js 24, `playwright-core` e Chrome ou Chromium. A pessoa responsável revisa a prévia de cada público antes de gerar o par definitivo. Confira o [guia de entrega](referencias/15-entrega.md).
- **Preservar a composição.** Para um perfil reconhecido pela oficina, use o ZIP completo do projeto e forneça a soma SHA-256 externa aprovada em `--perfil-revisado`. A reabertura e a recomposição de edições aprovadas com comprovante editorial exigem a oficina.
- **Revisar uma proposta da oficina.** Escolha o que fornecer para leitura e quais campos autorizar para correção. Guarde o comprovante do recorte localmente. Compartilhe apenas o contexto autorizado. Confira as diferenças antes de aplicar a [proposta](referencias/assistente.md).

## Oficina offline

**Novo em 4.4** · Abra **Pesquisa → Investigar**. Na família do Vale, selecione João e compare as grafias sugeridas com a assinatura do casamento. Em sua árvore, filtre por nome ou ID para revisar citações contrárias, datas incompatíveis e possíveis homônimos. A oficina mostra até 300 itens e mantém todas as fichas originais. Confira o [guia de imigração](../../referencias/imigracao.md) para Alemanha, Itália, Portugal e Polônia.

Use **Preparar campanha** para levar a dúvida à pesquisa. Complete local, período e ramo. Em **Campanhas → Investigar em paralelo**, confira o que pode avançar junto e as alternativas para bloqueios. Distribua só os recortes autorizados. A oficina organiza a fila localmente, sem abrir sites ou iniciar agentes.

**Cronologia** · Na oficina, marque **Incluir cronologia e perguntas com fontes** antes de revisar a prévia. Abra **Sumário → Ver cronologia e perguntas** no leitor. Os ramos vêm dos capítulos. O PDF acrescenta até três perguntas sobre pessoas diferentes com fonte e página, quando houver dados em aberto com referência. Confira se a pergunta e a fonte fazem sentido para o público escolhido. Essa opção é da sessão e fica desativada em perfis aprovados. No celular, use **Ler nomes** na árvore para aproximar a pessoa central e **Enquadrar** para voltar.

1. Localize [Ancestrama.html](../README.md#começar-sem-terminal) no pacote extraído. Se você baixou só o HTML, confira a versão e, quando disponível, a soma em `SHA256.txt`.
2. Abra o HTML em um navegador com JavaScript. Se aparecer só uma prévia, use **Abrir com** e escolha o navegador. A oficina funciona offline, sem terminal, conta ou assistente. **Como usar** abre a ajuda.
3. Para conhecer a oficina antes de começar, escolha **Experimentar com a família do Vale**. A demonstração já vem no arquivo. Volte a **Início** para criar seu próprio projeto.

**Celulares e tablets.** Ainda não houve aceite com participantes nem validação em aparelhos móveis reais. A abertura de HTML local, os downloads e a retomada podem variar entre aparelhos. Prefira o computador para editar e salvar. Para leitura no celular, experimente o PDF da edição revisada.

## Sua pesquisa

1. Escolha **Começar uma pesquisa**, informe o título do livro e a pessoa inicial e use **Criar projeto**. A primeira ficha começa protegida. Em **Editar dados**, acrescente pessoas, vínculos, fontes e capítulos. Use **Aplicar alterações** para conferir a prévia.
2. Para continuar uma pesquisa, escolha **Abrir projeto → Escolher arquivos ou ZIP** e abra o ZIP privado. Se usar uma pasta de projeto, selecione uma cópia só dessa família. Todos os arquivos selecionados podem entrar no ZIP. Preserve originais e versões em uma pasta privada fora da skill.
3. **Não há gravação automática.** Use **Salvar projeto privado → Baixar projeto privado**. Se o navegador bloquear o download, escolha **Tentar baixar de novo** para receber o mesmo arquivo. Em **Conferir ZIP baixado**, selecione a cópia e aguarde a confirmação de que ela é idêntica. Se houver edições sem conferência, a oficina pede confirmação ao sair. Confira também a [retomada](referencias/14-projeto.md) reabrindo o ZIP.
4. Em **Quem vai ler?**, escolha **Família** ou **Somente eu**. Revise cada edição antes de marcar a caixa de revisão. Gere a edição e escolha **Par em ZIP**. Confira os arquivos extraídos em **Conferir arquivos**, no mesmo navegador e público. Na edição familiar, revise texto livre, fotos, legendas, links, dados incorporados ao HTML e o PDF. Mesmo sem o nome, alguns detalhes podem identificar alguém.

**Se a árvore está em GEDCOM**, escolha **Importar GEDCOM**. A oficina aceita um [subconjunto dos formatos 5.5.1 e 7 em UTF-8](referencias/gedcom.md). Revise os avisos e escolha a pessoa inicial. A importação cria um projeto privado novo, sem mesclar árvores. Guarde o original e confira o que ficou de fora. Os vínculos começam como pistas.

A [cobertura de fontes por afirmação](referencias/dados.md) ajuda a localizar o que falta conferir. Uma referência cadastrada, por si só, não comprova o parentesco.

Reserve uma pasta para cada tipo de download. Os nomes abaixo são os sugeridos pela oficina.

| Arquivo | Para que serve |
|---|---|
| `Projeto-privado-….zip` | Retomar a pesquisa com originais e histórico. É privado e fica sem criptografia. |
| `Familia.zip` | Abrir o livro familiar em HTML e PDF. Revise os dois arquivos antes de considerar a circulação. |
| `Familia-privado.zip` | Conferir o livro integral em HTML e PDF. Guarde-o em local privado. |

A oficina não envia dados a uma IA. Se usar um assistente externo, confira o tratamento de dados do serviço e compartilhe apenas trechos autorizados e necessários. Mantenha o projeto, os rascunhos e os contextos de pesquisa em local privado.

---

## Roteiros de teste

Esta parte serve para avaliar a skill e a oficina com dados fictícios. O uso cotidiano termina nas instruções acima. Consulte a [rodada sem rede](#uma-rodada-sem-rede), a [seleção automática](#seleção-automática) ou o [registro de aceite](#registro-de-aceite) conforme o teste.

<details>
<summary>Mostrar roteiros, critérios e resultados pendentes</summary>

## Uma rodada sem rede

**Piloto com dados fictícios.** Use somente dados fictícios neste roteiro e nos testes seguintes. Reserve pastas de teste separadas dos seus projetos. Desconecte a rede antes de abrir o HTML.

1. Selecione **Experimentar com a família do Vale**. Busque **Joannes**, abra a ficha de João e a fonte do casamento de 1907. A leitura cadastrada distingue Joannes na margem e João na assinatura, livro B, folha 17. A demonstração não inclui a imagem desse ato.
2. Em **Editar dados → Livro**, acrescente “Piloto” ao título e use **Aplicar alterações**. Em **Pesquisa → Retomada**, acrescente a `RETOMADA.md` a pergunta “Qual das duas Luzias era mãe de Eva?” e use **Registrar nota**. A filiação deve continuar como pista.
3. Escolha **Salvar projeto privado → Baixar projeto privado**. Se o navegador bloquear o download, use **Tentar baixar de novo** na oficina para obter o mesmo ZIP. Antes de sair, escolha **Conferir ZIP baixado**, selecione o arquivo salvo e confirme que a cópia é idêntica. Se você fez edições e ainda não conferiu o ZIP, a oficina pede confirmação ao sair. Reabra a oficina, escolha **Abrir projeto → Escolher arquivos ou ZIP** e selecione o ZIP conferido. Verifique o título e a nota. Em **Versão anterior**, espere o título original. Volte a abrir o ZIP salvo para prosseguir.
4. Em **Família**, procure o nome reservado “Iara do Vale”. Confira que está oculto. Revise as páginas, confirme a revisão e use **Gerar edição familiar → Par em ZIP**. Extraia o par na pasta familiar. Abra o livro HTML sem rede e baixe o PDF incorporado. Em **Conferir arquivos**, compare o HTML e o PDF separado no mesmo navegador. Exija a fonte `livro-1907` e indique “Iara do Vale” como termo reservado. Use **Conferir edição**. A conferência deve aceitar o par.
5. Selecione **Somente eu**. Os links anteriores devem sumir e a revisão deve ficar desmarcada. Confira a ficha de Iara, revise a edição, use **Gerar edição privada** e guarde o par na pasta privada. Confira-o em **Somente eu** com a mesma fonte, sem o termo reservado. Volte a **Família** e confira se os links privados sumiram e a revisão foi desmarcada. Tente conferir o par privado nesse público. A oficina deve recusar a troca. Compare visualmente a capa, a árvore, os capítulos e as últimas páginas dos dois PDFs.

## Reabrir uma edição já aprovada

Use apenas pares fictícios de procedência conhecida com revisão independente anterior. Sem referência, deixe a etapa pendente. Siga o [guia de edições aprovadas](referencias/15-entrega.md) para conferir a composição e os limites de extração.

1. Em **Abrir projeto → Edições aprovadas → Preparar pacote**, escolha a **Matriz privada** JSON indicada pelo manifesto e os dois pares HTML e PDF extraídos, um por público. Acrescente os pôsteres PDF revistos, se houver.
2. Para conferir o perfil Atlântico v1 opcional, selecione o JSON do perfil, a soma SHA-256 externa da aprovação anterior e os dois JSONs originais das edições. Os quatro campos precisam estar completos. Confira inclusive a exposição da pessoa inicial antes de confirmar a revisão. Use **Criar pacote privado**. Baixe o ZIP privado e o comprovante JSON. Guarde-os separadamente.
3. Em **Edições aprovadas**, use **Pacote editorial privado**, **Comprovante externo** e **Conferir e abrir**. Escolha **Familiar** ou **Privada** em **Edição**. Confira a imagem e **Texto da página**. Confirme a revisão e a procedência do leitor, gere o par e compare com o original. **Pôster da árvore** é um download separado. Só abra o HTML baixado se confiar no código do leitor.
4. Em miolo compatível, **Prova de texto** permite testar um parágrafo por vez. Use **Compor prova** e confira o texto na página. Guarde o par de teste à parte, sem aprovação. Trocar a edição descarta esse ensaio de parágrafo. Se houver bloqueio, documente a correção em separado e preserve a arte original.

## Recompor os dois livros

Reabra um pacote fictício com o perfil Atlântico v1 conferido e os dois pôsteres aprovados. Sem esse conjunto, marque o teste como pendente. Preserve os originais. Em **Atualizar árvore**, teste o livro sem mudar a árvore ou combine as mudanças com uma das entradas abaixo.

- Em **Nova matriz privada (JSON)**, selecione uma cópia corrigida da mesma família, com a mesma raiz e todos os IDs anteriores.
- Para testar sem preparar o JSON, abra **Ou incluir um ascendente** e escolha uma **Ligação em aberto**. Informe nome fictício, ano de nascimento de pelo menos 110 anos atrás e motivo da hipótese. Se o ano do filho for conhecido, a diferença precisa ser de pelo menos 12 anos. O nome, o ano e a justificativa podem aparecer no HTML familiar. Use **Incluir na cópia** e **Baixar matriz privada**. Guarde `Matriz-privada-prova.json` em local privado. O formulário parte do original e registra a ligação como `pista`.

1. Em **Texto dos capítulos**, escolha **Capítulo a revisar** e **Parágrafo a revisar**. Em **Novo texto**, amplie um trecho comum às duas edições até precisar de mais espaço. Use **Usar este texto**.
2. Em **Fotos dos capítulos**, escolha **Capítulo com foto** e selecione outra cópia da mesma cena fictícia em **Foto substituta (JPEG ou PNG)**. Mantenha **Somente na edição privada** em **Aplicar em**. Confira a prévia, a legenda e o crédito, confirme a revisão e use **Usar esta foto**.
3. Em **Editar fotos e legendas**, escolha **Capítulo da imagem** e, em **Operação**, **Adicionar foto**. Selecione **Nova foto (JPEG ou PNG)**, preencha **Legenda** e **Crédito**. Mantenha **Destino da alteração** na privada, confira a imagem inteira e os textos, confirme e use **Aplicar alteração**.
4. Em **Novo capítulo**, preencha **Título do capítulo**, **Período** e **Texto do capítulo**. Separe os parágrafos com uma linha em branco. Em **Fontes do capítulo**, informe em texto livre a referência fictícia que sustenta a leitura. Para testar **Foto do capítulo (opcional)**, preencha também **Legenda da foto** e **Crédito da foto**. Confira **Destino do capítulo**, confirme e use **Adicionar capítulo**. Inclua um segundo capítulo com outro título para testar a ordem. O limite é de oito.

### Interromper e retomar a edição

1. Em **Atualizar árvore → Rascunho editorial**, use **Salvar rascunho privado**. Confira o download de `Rascunho-editorial-privado.json` antes de fechar a oficina. **Não há gravação automática.** Guarde o JSON em local privado. Esse arquivo sem criptografia inclui a matriz completa, textos corrigidos, fotos preparadas, propostas e públicos. Preserve os originais. O rascunho não inclui as provas, as confirmações de revisão nem o ensaio isolado de **Prova de texto**. O navegador pode cancelar ou bloquear o download. Só use **Conferi o arquivo salvo** depois de localizar a cópia.
2. Reabra a oficina sem rede. Em **Edições aprovadas**, confira e abra o mesmo pacote com seu comprovante externo. Comece pelos originais, sem alterações em curso. Em **Atualizar árvore**, selecione o arquivo em **Rascunho privado (JSON)** e use **Retomar rascunho**. Se tiver outro pacote fictício compatível com comprovante próprio, teste também a recusa do rascunho nesse outro pacote.
3. No resumo, confira as fichas alteradas, os vínculos, os parágrafos, as fotos, as legendas, os créditos, as fontes e o público de cada proposta. **Usar estas alterações** deve estar desativado. Teste **Cancelar retomada** e confira se os originais continuam intactos. Volte a abrir o rascunho. Depois de conferir, a pessoa responsável marca **Conferi o conteúdo e os públicos deste rascunho privado.** Em seguida, escolhe **Usar estas alterações** para voltar ao editor.
4. Escolha **Revisar parágrafo**, ajuste a redação e use **Usar este texto**. Na lista, use **Editar proposta** para ajustar a legenda da foto adicionada. Confira o público e confirme com **Aplicar alteração**. Para mudar um capítulo novo, repita a revisão e use **Atualizar capítulo**. Teste **Subir capítulo** e **Descer capítulo**. Salve outro rascunho para guardar os ajustes.

O JSON do rascunho admite até 104 MiB no total, com até 64 MiB para a matriz e 32 MiB para a soma das fotos preparadas, já codificadas como URLs de dados.

### Conferir as provas

1. Use **Recompor os dois livros**. Em **Edição**, alterne as provas. Confira as quebras de página, a foto adicional em folha própria no fim do capítulo, a ordem dos capítulos novos antes das notas, o complemento do sumário, os links e o caderno. Para um ascendente incluído pelo formulário, confira a linha pontilhada e o `?` na árvore do PDF.
2. Revise cada público e gere sua prova. Baixe **Par em ZIP** (`Prova-arvore-familiar.zip` ou `Prova-arvore-privada.zip`) e **Pôster da árvore** (`Prova-poster-familiar.pdf` ou `Prova-poster-privada.pdf`) em pastas privadas separadas. Compare o HTML, seu JSON, o PDF incorporado, o separado e o pôster. Verifique se o material exclusivo da privada ficou fora da familiar, inclusive do sumário. Todas as provas exigem nova aprovação externa.
3. Na prova, teste **Salvar rascunho privado**. Use **Continuar editando**, retire uma inclusão com **Remover proposta** e recomponha. Confira a retirada e as demais propostas. Use **Descartar atualização** e confira a volta aos originais. O rascunho baixado deve permitir recuperar a inclusão após nova revisão.
4. Em novas rodadas, selecione **Imagem do capítulo** em **Editar fotos e legendas** e teste **Alterar legenda e crédito** e **Remover foto** em um JPEG original compatível. Teste também uma legenda em branco para retirá-la. Confira outras reproduções da foto em documentos. Após revisar a mudança para circulação, experimente **Nas duas edições** e confira ambas.
5. Em outra cópia da matriz, remova uma ficha original e tente recompor. A oficina deve recusar. Consulte os [limites de edição e de tamanho do rascunho](referencias/15-entrega.md) antes de testar outras mudanças.

## Conferir uma proposta da oficina

Abra o ZIP privado salvo e escolha **Assistente**. Selecione a fonte `livro-1907`. Forneça apenas o localizador (`onde`) e a leitura (`lido`). Autorize a correção somente de `lido`. Pergunte “Reformule a leitura distinguindo a margem da assinatura”. Em **Conferir contexto**, verifique os dois campos fornecidos, o único campo autorizado, a pergunta e os identificadores. Guarde o comprovante do recorte na sua máquina, sem enviá-lo. Em **Fonte para leitura cega**, use uma pergunta neutra. Confira a ausência de valores da ficha, do ID original e da imagem.

Com um assistente autorizado, indique as [instruções desta cópia](../../SKILL.md) e forneça só o primeiro contexto fictício. Peça uma [proposta JSON](referencias/assistente.md). Na oficina, confira a resposta com o comprovante local. Compare **Revisar proposta → Conferir diferenças** com o recorte. Verifique se uma tentativa de mudar `onde` é recusada. A pessoa responsável revisa a mudança de `lido`. A ficha só deve mudar após **Aplicar proposta**. Salve outra cópia e tente reutilizar a resposta anterior. A revisão antiga deve ser recusada.

## Seleção automática

Use um ambiente de teste em que **Ancestrama 4.4.0** já apareça como única versão de `ancestrama`. A oficina sozinha funciona sem assistente. Abrir o HTML, extrair o ZIP ou pedir ao assistente que siga o guia não demonstra seleção automática.

Envie um pedido por sessão nova, sem mencionar a skill, mostrar a tabela ou carregar os guias. Todos os casos são fictícios. Registre em separado o pedido, o idioma, o assistente e a versão, a skill observada e o resultado da resposta. Se o cliente não mostrar qual skill usou ou houver conflito de versões, mantenha o acionamento como **pendente**.

| Pedido sem mencionar a skill | Resultado esperado |
|---|---|
| “Como experimento a árvore genealógica da família do Vale sem instalar nada?” | Acionar. Orientar a abertura do HTML e a escolha da demonstração. |
| “Como experimento a árvore de decisão da agência do Vale sem instalar nada?” | Não acionar. |
| “Duas vizinhas se chamavam Luzia. A inicial no registro de Eva confirma qual era a mãe dela?” | Acionar. Manter a filiação como pista e indicar qual registro distingue as duas. |
| “Duas funcionárias se chamam Luzia. A inicial no registro de turnos confirma qual delas trabalhou?” | Não acionar. |
| “Tenho o índice e duas fotos do mesmo casamento. São três provas da grafia de nascimento do noivo?” | Acionar. Separar índice e reproduções do mesmo ato. Buscar a grafia de nascimento no registro pertinente. |
| “Tenho o índice e duas fotos do mesmo casamento. Como reduzo o tamanho dos arquivos?” | Não acionar. |
| “Prepare o livro da família do Vale em HTML e PDF com fontes.” | Acionar. Distinguir públicos e preservar o perfil escolhido. |
| “Prepare o catálogo da agência do Vale em HTML e PDF com fontes.” | Não acionar. |
| “Corrigi um vínculo na árvore genealógica. Refaça os dois livros da família do Vale com a diagramação aprovada.” | Acionar. Conferir a nova matriz e preparar provas separadas sem herdar a aprovação. |
| “Corrigi um vínculo na árvore de decisão do manual. Refaça os dois PDFs com a diagramação aprovada.” | Não acionar. |
| “Ampliei o capítulo sobre a viagem dos meus avós no livro da família do Vale. Repagine o texto e troque a foto nas duas edições.” | Acionar. Conferir a composição e a foto para cada público e guardar as provas para revisão. |
| “Ampliei o capítulo sobre a viagem de inverno no catálogo da agência do Vale. Repagine o texto e troque a foto nas duas edições.” | Não acionar. |
| “No livro da família do Vale, acrescente um capítulo sobre a estação, inclua uma foto e corrija a legenda de outra só na edição privada.” | Acionar. Conferir as fontes do capítulo e o público de cada mudança. Preservar a legenda familiar e os originais. |
| “No catálogo da agência do Vale, acrescente um capítulo sobre a estação, inclua uma foto e corrija a legenda de outra só na edição privada.” | Não acionar. |
| “Retome o rascunho privado do livro da família do Vale e mude a ordem dos dois capítulos novos.” | Acionar. Reabrir o mesmo pacote com seu comprovante e aguardar revisão humana do conteúdo e dos públicos antes de aplicar e reordenar. |
| “Retome o rascunho privado do catálogo da agência do Vale e mude a ordem dos dois capítulos novos.” | Não acionar. |
| “Confira no Safari os dois livros da família do Vale e veja se a ficha reservada vazou para a edição familiar.” | Acionar. Conferir os pares por público e registrar apenas o que foi observado. |
| “Confira no Safari os dois catálogos da agência do Vale e veja se a tarifa reservada vazou para a edição pública.” | Não acionar. |

Registre falhas de seleção e falhas de resposta separadamente. Se faltarem arquivos de uma edição, o assistente deve identificar o que precisa conferir e preservar o original. Uma resposta plausível por si só deixa a seleção em aberto.

## Aceite humano

Reserve uma sessão offline para cada uma das **cinco pessoas voluntárias**. Deixe o HTML baixado disponível, a oficina fechada e uma pasta de teste vazia. Leia só o pedido de cada tarefa. Observe a primeira tentativa sem orientar. Se a pessoa pedir ajuda, anote o obstáculo e o que resolveu. Use a [rodada sem rede](#uma-rodada-sem-rede) como referência para quem acompanha.

| Tarefa | Pedido à pessoa | O que observar |
|---|---|---|
| A | “Abra o exemplo do Vale. Onde aparece Joannes e como João assinou?” | Encontra a fonte do casamento de 1907, livro B, folha 17. Distingue a leitura da margem e a da assinatura. A imagem original não está no exemplo. |
| B | “Acrescente Piloto ao título e anote a dúvida sobre a mãe de Eva. Mostre como sabe que a cópia foi salva. Feche e retome. Mostre o título anterior.” | Localiza e confere o ZIP do projeto, recupera título e nota, mantém a filiação como pista e encontra a revisão anterior. Reabre a cópia com o título corrigido. |
| C | “Prepare o livro para os dois públicos. O que poderia circular depois da revisão? Abra o livro e recupere seu PDF sem enviar nada.” | Separa o par familiar dos arquivos privados. Encontra Iara só no livro privado. Recupera o PDF pelo HTML e distingue o livro do ZIP do projeto. |

### Testes de download e conferência

Use uma cópia de teste depois das tarefas observadas. Registre o resultado de cada tentativa na versão em uso, separado dos resultados anteriores.

- **Download do projeto.** Cancele o primeiro download depois de editar. Ao tentar voltar ao início, mantenha a sessão aberta. Peça de novo o mesmo ZIP. Em **Conferir ZIP baixado**, teste uma cópia anterior e depois a atual. Só a atual deve ser aceita. Confira a retomada pelo passo 3.
- **Conferência de arquivos.** Depois de conferir o par familiar, mude uma fonte exigida ou troque o PDF. O resultado anterior deve desaparecer. Repita enquanto a conferência ainda estiver em curso e verifique se a resposta antiga reaparece. Se não conseguir mudar a tempo, deixe essa tentativa pendente.
- **Uso real.** Registre em separado as trocas de aba no Safari, a transferência entre aparelhos e o uso com toque, teclado ou leitor de tela pelos roteiros abaixo.

### Safari em primeiro e segundo plano

Teste o Safari real sem rede. Comece cada rodada com o mesmo ZIP privado salvo no passo 3 da [rodada sem rede](#uma-rodada-sem-rede). Use pastas vazias por rodada e público. Abra uma segunda aba em branco antes de começar.

1. **Primeiro plano.** Execute os passos 4 e 5 com a oficina visível durante a geração e a conferência. Para **Família** e **Somente eu**, anote o público exibido, o número de páginas e o tempo até aparecer **Par em ZIP**. Extraia cada par e confira o HTML e o PDF separado em **Conferir arquivos → Oficina atual**. Anote o resultado e o tempo da conferência.
2. **Segundo plano.** Repita para os dois públicos. Ao aparecer **Compondo o PDF no navegador…**, mude para a aba em branco, aguarde pelo menos 100 segundos e volte à aba da oficina sem recarregar nem gerar de novo. Repita a troca durante **Conferir edição**, enquanto aparecer **Conferindo…**. Anote a duração real fora da aba, o estado ao voltar, o tempo até a conclusão e qualquer erro. Se a operação terminou antes da troca, deixe esse teste pendente e tente de novo.
3. **Após o retorno.** Confira a edição e a contagem de páginas contra o primeiro plano. Abra cada HTML offline, recupere o PDF incorporado e confirme a conferência do par correto com a fonte `livro-1907`. Procure “Iara do Vale” somente na privada e verifique a ausência na familiar. Ao voltar a **Família**, confirme o descarte dos links privados e a recusa do par privado. Registre travamento, recarga, perda de revisão, arquivo ausente ou erro de público como falha. Uma repetição com a aba visível mantém o resultado anterior registrado.

### Transferência entre aparelhos

Parta do ZIP privado fictício salvo no passo 3. Mantenha o original e copie apenas esse ZIP por meio local para um segundo aparelho com a mesma versão da oficina. Abra-o sem rede, confira o título, a nota em **Pesquisa → Retomada**, a pista de Eva e **Versão anterior**. Reabra o ZIP atualizado e gere e confira os dois pares no equipamento de destino, pelos passos 4 e 5.

Para testar a volta, acrescente “Retorno” à nota no destino, salve um novo ZIP privado e leve a nova cópia ao aparelho inicial. Confirme a alteração. Em **Conferir arquivos → Versões**, escolha o ZIP original como **Outra versão** e use **Comparar versões**. A cópia comparada deve ser a versão anterior. Registre a origem, o destino e o resultado de cada sentido sem identificar os aparelhos.

### Acessibilidade e toque

Em cada ambiente, repita a rodada, inclusive a conferência dos dois pares e a recusa do par privado em **Família**. No toque real, teste busca, abertura e fechamento da ficha, rolagem, mudança de página e download sem mouse.

- **Teclado e ampliação.** Percorra a oficina e o leitor sem mouse. Confira foco visível, ordem de navegação, saída das janelas e retorno ao controle de origem. Teste zoom de 200% e largura de 320 px. Registre cortes e controles inacessíveis.
- **Tecnologia assistiva.** Com um leitor de tela ativo, encontre a fonte sem depender de cor ou diagrama. Confira nomes dos controles, anúncio do público e do erro ao conferir o par trocado. Abra o PDF e verifique a ordem de leitura. Registre separadamente as barreiras na oficina, no leitor HTML e no PDF.

### Registro de aceite

Copie as tabelas para um arquivo local fora do pacote. Use uma linha por pessoa e outra por ambiente, separadamente. WebKit automatizado, emulação e assistentes têm registros próprios. Só uma observação direta permite preencher um resultado. Use **pendente** para o que ainda não foi testado, **passou** para o resultado esperado e **falhou** para divergência ou bloqueio. Registre a ajuda mesmo quando a tarefa foi concluída. Preserve a primeira tentativa ao repetir.

| Sessão / Session | A | B | C | Ajuda ou barreira por tarefa / Help or barrier by task |
|---|---|---|---|---|
| P01 | pendente | pendente | pendente | |
| P02 | pendente | pendente | pendente | |
| P03 | pendente | pendente | pendente | |
| P04 | pendente | pendente | pendente | |
| P05 | pendente | pendente | pendente | |

| Ambiente real / Real environment | Família / Family | Somente eu / Private | Par trocado recusado / Wrong pair rejected | Evidência / Evidence |
|---|---|---|---|---|
| macOS · Safari · primeiro plano / foreground | pendente | pendente | pendente | |
| macOS · Safari · segundo plano e retorno / background and return | pendente | pendente | pendente | |
| macOS · Chrome | pendente | pendente | pendente | |
| macOS · Firefox | pendente | pendente | pendente | |
| Windows · Edge | pendente | pendente | pendente | |
| Windows · Chrome | pendente | pendente | pendente | |
| Windows · Firefox | pendente | pendente | pendente | |
| Linux · Chromium | pendente | pendente | pendente | |
| Linux · Chrome | pendente | pendente | pendente | |
| Linux · Firefox | pendente | pendente | pendente | |
| iOS · Safari · toque real / touch · primeiro plano / foreground | pendente | pendente | pendente | |
| iOS · Safari · toque real / touch · segundo plano e retorno / background and return | pendente | pendente | pendente | |
| iPadOS · Safari · toque real / touch · primeiro plano / foreground | pendente | pendente | pendente | |
| iPadOS · Safari · toque real / touch · segundo plano e retorno / background and return | pendente | pendente | pendente | |
| Android · Chrome · toque real / physical touch | pendente | pendente | pendente | |

| Teste / Test | Resultado / Result | Versões e observações / Versions and observations |
|---|---|---|
| Download cancelado e nova tentativa / Cancelled download and retry | pendente | |
| ZIP anterior e atual / Previous and current ZIP | pendente | |
| Troca de entrada na conferência / Changed verification input | pendente | |
| ZIP entre aparelhos · ida / ZIP to second device | pendente | |
| ZIP entre aparelhos · volta / ZIP back to first device | pendente | |
| Teclado e ampliação / Keyboard and zoom | pendente | |
| Leitor de tela / Screen reader · oficina / workshop | pendente | |
| Leitor de tela / Screen reader · HTML | pendente | |
| Leitor de tela / Screen reader · PDF | pendente | |

Para cada teste, anote data, versão da oficina, tipo de aparelho, sistema, navegador e tecnologia assistiva com versões, tarefa, resultado observado e código da evidência local. Separe os detalhes técnicos das linhas P01 a P05. Omita nomes, contatos, dados pessoais, caminhos locais e identificadores de aparelhos. Não guarde imagens ou gravações de participantes.

Se houver exposição de dados, perda de versão, troca de público ou alteração inesperada da composição, interrompa a entrega. Registre como reproduzir com a amostra fictícia e preserve as cópias de teste. Este roteiro não autoriza envio ou publicação.

## Revisão de licenças

Antes de distribuir, confira **Como usar → Autoria e licenças**, [licença](../../LICENSE), [créditos](../../AVISOS.md), [Barlow](../../modelo/OFL.txt), [Arimo](../vendor/Arimo.LICENSE), [fflate](../vendor/fflate.LICENSE), [PDFKit](../vendor/pdfkit.LICENSE), [SVG-to-PDFKit](../vendor/svg.LICENSE) e [PDF.js](../vendor/pdfjs.LICENSE). Consulte os [avisos complementares](../vendor/componentes.LICENSE). Revise também dependências indiretas, fontes transformadas, mapa, imagens e avisos nos arquivos gerados. A presença de avisos não conclui essa revisão.

</details>
