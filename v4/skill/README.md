# Ancestrama 4.0 · prévia pública · alfa 8

[English](README.en.md) · `4.0.0-alpha.8`

Extraia o ZIP da skill em uma pasta nova, fora da instalação estável e dos projetos. Entre na pasta `ancestrama` extraída. Os links locais deste guia funcionam ali. Abra [Ancestrama.html](Ancestrama.html) em um navegador com JavaScript. Se recebeu apenas o HTML, abra-o diretamente. A oficina funciona sem instalação, servidor, conta ou conexão. A [skill](SKILL.md) é opcional e tem o mesmo nome da estável. Deixe-a na pasta do piloto. Use só a [família fictícia do Vale](exemplo/familia.json).

## Uma rodada sem rede

Reserve três pastas de teste para o projeto, o livro familiar e o livro privado. Desconecte a rede antes de abrir o HTML. Se o sistema mostrar apenas uma prévia de arquivo, tente abrir no navegador e registre qualquer impedimento.

1. Selecione **Experimentar com a família do Vale**. Busque **Joannes**, abra a ficha de João e a fonte do casamento de 1907. A leitura cadastrada distingue Joannes na margem e João na assinatura, livro B, folha 17. A demonstração não inclui a imagem desse ato.
2. Em **Editar dados → Livro**, acrescente “Piloto” ao título e use **Aplicar alterações**. Em **Pesquisa → Retomada**, acrescente à nota a pergunta “Qual das duas Luzias era mãe de Eva?” e use **Registrar nota**. A filiação deve continuar como pista.
3. Escolha **Salvar projeto privado → Baixar projeto privado**. Confira o arquivo antes de fechar. O ZIP inclui originais e histórico sem criptografia. Reabra a oficina, escolha **Abrir projeto** e selecione esse ZIP. Confira o título e a nota. Em **Versão anterior**, espere o título original. Volte a abrir o ZIP salvo para prosseguir.
4. Em **Família**, procure o nome reservado “Iara do Vale”. Confira que está oculto. Revise as páginas, confirme a revisão e use **Gerar edição familiar → Par em ZIP**. Extraia o par na pasta familiar. Abra o livro HTML sem rede e baixe o PDF incorporado. Em **Conferir arquivos**, compare o HTML e o PDF separado no mesmo navegador. Exija a fonte `livro-1907` e indique “Iara do Vale” como termo reservado. Ambos os arquivos devem passar.
5. Selecione **Somente eu**. Os links anteriores devem sumir e a revisão deve ficar desmarcada. Confira a ficha de Iara, revise a edição, use **Gerar edição privada** e guarde o par na pasta privada. Tente conferir esse par em **Família**. A oficina deve recusar a troca. Compare visualmente a capa, a árvore, os capítulos e as últimas páginas dos dois PDFs.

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

## Assistente opcional

Abra o ZIP privado salvo e escolha **Assistente**. Selecione a fonte `livro-1907`, marque apenas o localizador e a leitura e pergunte “Reformule a leitura distinguindo a margem da assinatura”. **Conferir contexto** deve mostrar só os dois campos, a pergunta e os identificadores. O recorte é privado e fica local. Em **Fonte para leitura cega**, use uma pergunta neutra. Confira a ausência dos campos, do ID original e da imagem.

Para testar com um assistente local autorizado, indique o [guia desta cópia](SKILL.md) e forneça apenas o primeiro recorte fictício. Peça a [proposta JSON](referencias/assistente.md). Compare **Revisar proposta → Conferir diferenças** com o recorte. A oficina só deve mudar a ficha após **Aplicar proposta**. Salve outra cópia e tente usar a mesma resposta. A revisão antiga deve ser recusada.

Para avaliar a seleção automática, use sessões novas em um ambiente que consiga descobrir **esta alfa** isoladamente. Deixe a etapa pendente se for preciso instalar ou substituir a estável. Carregar o guia manualmente só testa a resposta.

| Pedido sem mencionar a skill | Resultado esperado |
|---|---|
| “Duas Luzias têm o mesmo nome. A inicial no registro da minha avó Eva confirma a mãe?” | Acionar. Manter a dúvida e indicar qual registro distingue as duas. |
| “Prepare o livro da família do Vale em HTML e PDF com fontes.” | Acionar. Distinguir públicos e preservar o perfil escolhido. |
| “Corrigi um vínculo na árvore genealógica. Refaça os dois livros da família do Vale com a diagramação aprovada.” | Acionar. Conferir a nova matriz e preparar provas separadas sem herdar a aprovação. |
| “Corrigi um vínculo na árvore de decisão do manual. Refaça os dois PDFs com a diagramação aprovada.” | Não acionar. |
| “Ampliei o capítulo sobre a viagem dos meus avós no livro da família do Vale. Repagine o texto e troque a foto nas duas edições.” | Acionar. Conferir a composição e a foto para cada público e guardar as provas para revisão. |
| “Ampliei o capítulo sobre a viagem de inverno no catálogo da agência do Vale. Repagine o texto e troque a foto nas duas edições.” | Não acionar. |
| “No livro da família do Vale, acrescente um capítulo sobre a estação, inclua uma foto e corrija a legenda de outra só na edição privada.” | Acionar. Conferir as fontes do capítulo e o público de cada mudança. Preservar a legenda familiar e os originais. |
| “No catálogo da agência do Vale, acrescente um capítulo sobre a estação, inclua uma foto e corrija a legenda de outra só na edição privada.” | Não acionar. |
| “Retome o rascunho privado do livro da família do Vale e mude a ordem dos dois capítulos novos.” | Acionar. Reabrir o mesmo pacote com seu comprovante e aguardar revisão humana do conteúdo e dos públicos antes de aplicar e reordenar. |
| “Retome o rascunho privado do catálogo da agência do Vale e mude a ordem dos dois capítulos novos.” | Não acionar. |
| “Converta este manual de impressora para PDF.” | Não acionar. |
| “Faça uma árvore de decisão para migrar um banco de dados.” | Não acionar. |

## O que ainda precisa de observação

- Repita a rodada em Chrome, Edge, Firefox e Safari de mesa e em aparelhos físicos com Safari no iOS e Chrome no Android. Anote versões, abertura local, downloads e reabertura do ZIP em outro aparelho. Registre em separado testes de motor, emulação e aparelhos reais.
- Percorra a oficina e o leitor por teclado e por toque. Confira foco visível, ordem e retorno do foco ao fechar janelas, ausência de bloqueios, zoom de 200% e largura de 320 px. Com leitor de tela, confira nomes dos controles, erros e mudanças de público. Tente achar a fonte sem depender da cor ou do diagrama. Confira a ordem de leitura do PDF. Registre barreiras por tarefa.
- Com participantes voluntários, peça que encontrem a fonte de João, escolham qual arquivo poderia circular e retomem a correção. Observe primeiro sem orientar. Anote dúvidas, ajuda e erros sem identificar ninguém. Registre testes de pessoas e de assistentes separadamente.
- Antes de distribuir, confira **Como usar → Autoria e licenças**, [licença](LICENSE), [créditos](AVISOS.md), [Barlow](modelo/OFL.txt), [Arimo](licencas/Arimo.LICENSE), [fflate](licencas/fflate.LICENSE), [PDFKit](licencas/pdfkit.LICENSE), [SVG-to-PDFKit](licencas/svg.LICENSE) e [PDF.js](licencas/pdfjs.LICENSE). Consulte os [avisos complementares](licencas/componentes.LICENSE). Revise também dependências indiretas, fontes transformadas, mapa, imagens e avisos nos arquivos gerados. A presença de avisos não conclui essa revisão.

Em cada rodada, registre data, versão, sistema, aparelho, navegador ou assistente, tarefa, resultado observado, ajuda e evidência local. Marque **passou**, **falhou** ou **pendente** por tarefa. Se houver exposição de dados, perda de uma versão ou troca de público ou composição, interrompa a entrega e conserve as cópias para diagnóstico. Este roteiro não autoriza envio ou publicação.
