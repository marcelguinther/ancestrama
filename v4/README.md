# Ancestrama 4.4.0 · Oficina e desenvolvimento da skill

A Ancestrama é uma skill de genealogia para Claude e GPT. Comece pelo [guia da skill](../README.md) para investigar uma pergunta no assistente. O [roteiro de avaliação](test/avaliacao-skill.md) separa a seleção da skill, a qualidade das respostas e a entrega dos livros. A oficina incluída também funciona de forma independente.

## Começar sem terminal

1. Abra `Ancestrama.html` da pasta extraída da skill ou da distribuição local em `v4/dist/`. É o único arquivo necessário para usar a oficina no computador.
2. Em **Downloads**, abra o arquivo em um navegador com JavaScript. Se aparecer só uma prévia de arquivo, use **Abrir com** e escolha o navegador. A oficina funciona offline, sem instalação, conta, servidor ou assistente. Abra **Como usar** para consultar a ajuda.
3. Para explorar a demonstração, selecione **Experimentar com a família do Vale**. Busque **Joannes** na prévia e abra a fonte do casamento de 1907. Para trabalhar com seus dados, volte a **Início** e selecione **Começar uma pesquisa** ou **Abrir projeto**.
4. Se a árvore veio de outro programa, escolha **Importar GEDCOM**. Confira o [subconjunto aceito](skill/referencias/gedcom.md), os avisos e a pessoa inicial. A importação cria um projeto privado separado.
5. Em **Editar dados**, abra **Por que sabemos disso?** para separar as evidências de data, lugar ou filiação. Leia o [contrato de dados](skill/referencias/dados.md) antes de autorizar trechos para a família. Compare revisões em **Versões**. Um projeto com afirmações por campo requer a oficina 4.2 ou posterior.

Use uma cópia privada, fora da pasta da ferramenta. **Salvar projeto privado → Baixar projeto privado** permite retomar a pesquisa. O ZIP inclui histórico e originais sem criptografia. Se o navegador bloquear o download, use **Tentar baixar de novo**. Em **Conferir ZIP baixado**, selecione a cópia salva e confirme que é idêntica antes de sair.

Para obter o livro em HTML e PDF, escolha o público, revise a prévia, gere a edição e selecione **Par em ZIP**. Confira a edição familiar antes de qualquer circulação, inclusive imagens, texto livre e dados incorporados. [Veja como distinguir os arquivos e retomar a pesquisa](skill/README.md#sua-pesquisa).

**Pelo assistente.** O [guia de entrega](skill/referencias/15-entrega.md) explica como preparar uma prévia e gerar o par revisado sem operar os controles manualmente. Os links nos guias internos partem da pasta extraída do ZIP.

## Limites e piloto com dados fictícios

A oficina da versão 4.4.0 é destinada ao uso no computador. Não houve aceite com participantes nem validação em celulares e tablets físicos. A abertura local do HTML, os downloads e o retorno à sessão podem variar em dispositivos móveis. Prefira o computador para editar e salvar. Experimente o PDF revisado para leitura no celular.

Use apenas dados fictícios no piloto e na reprodução de falhas. Estes roteiros descrevem o que observar. Registre cada tentativa na versão em uso, sem transferir resultados entre versões.

| Verificação | Evidência procurada |
|---|---|
| [Download e conferência](skill/README.md#testes-de-download-e-conferência) | Recuperar o ZIP após cancelamento, recusar uma cópia anterior e descartar um resultado de conferência quando os arquivos mudarem. |
| [Seleção automática](skill/README.md#seleção-automática) | Observar a versão escolhida em sessões independentes com pedidos de genealogia e pedidos próximos de outro domínio. |
| [Aparelhos e acessibilidade](skill/README.md#acessibilidade-e-toque) | Conferir oficina, leitor HTML e PDF com toque, teclado, ampliação e leitor de tela, além da [ida e volta do projeto](skill/README.md#transferência-entre-aparelhos). |
| [Licenças e créditos](skill/README.md#revisão-de-licenças) | Conferir as dependências, as fontes transformadas, as imagens e os avisos nos arquivos distribuídos. |

### Aceite humano pendente

Use os [pedidos do piloto com cinco pessoas](skill/README.md#aceite-humano) ou a [versão em inglês](skill/README.en.md#human-acceptance). Copie o [registro de aceite](skill/README.md#registro-de-aceite) para fora da distribuição. Cada tarefa começa pendente. Anote separadamente as observações em computadores, aparelhos de toque, transferência entre aparelhos e tecnologia assistiva.

No [teste do Safari](skill/README.md#safari-em-primeiro-e-segundo-plano), gere e confira os dois públicos com a aba visível. Repita mudando de aba durante a operação e voltando à oficina. Registre o que ocorreu após o retorno, inclusive eventuais bloqueios. Mantenha as execuções automatizadas do WebKit em registro próprio.

## Roteiro de avaliação com a família fictícia do Vale

1. Na fonte de 1907, confira a leitura da margem e da assinatura, livro B, folha 17. A amostra inclui a leitura, sem imagem do ato.
2. Em **Família**, confira se o nome “Iara do Vale” ficou oculto. Revise o material, marque a caixa de revisão e gere o livro. Abra o HTML baixado sem rede e confirme o download do PDF pelo leitor. Compare com o PDF separado.
3. Em **Somente eu**, confira a mudança na ficha de Iara. Não compartilhe essa edição. Voltar para a edição familiar deve desativar os links privados e exigir nova revisão.
4. Em **Editar dados**, altere o título, aplique e confira a prévia. Registre uma página na área **Pesquisa**. Ali também é possível consultar nomes, transcrições e índices e organizar campanhas.
5. Salve e confira o ZIP privado. Reabra a oficina e selecione **Abrir projeto**. Confira título, diário, retomada e **Versão anterior**. O ZIP é privado, sem criptografia, e pode guardar todos os originais da pasta selecionada.
6. Crie uma pesquisa com duas pessoas e um vínculo. Tente confirmar sem fonte ou justificativa. O editor deve recusar. Inclua a evidência e tente de novo.

## Situação da migração

A raiz do repositório conserva as ferramentas da versão 3.5 como referência de compatibilidade. A oficina usa o código de `v4` e recursos selecionados do leitor da 3.5. Para usar a skill, escolha o ZIP da versão 4.4.0. O manifesto v1 continua identificando a base e o diário. O ZIP guarda revisões em arquivos novos e preserva as versões de índices e notas alterados. Se o editor encontrar um índice manual, é possível salvar sem recalcular os índices. A retomada automática precisará de revisão.

## Conferência e pesquisa

- Em **Conferir arquivos**, selecione o HTML e o PDF baixados. A oficina lê os dados sem executar o arquivo selecionado, compara os bytes, compõe outro PDF e compara texto, imagem e links de cada página no mesmo navegador. A opção de edição anterior permite conferir HTML avulso, PDF separado e anexos em posições legadas. Essa verificação é parcial e não aprova o código ou a apresentação de outro leitor.
- A aba **Versões** identifica pessoas, descendentes, lugares, documentos e capítulos afetados. A aba **Anexos** agrupa arquivos idênticos. Cada gravação cria outro ZIP. Alterações concorrentes exigem conciliação manual.
- O editor aceita lugares, fatos, vínculos, informantes, grafias, fontes, diagramas e fotos. Revise o conteúdo, a orientação e as cores da imagem de circulação. Os originais permanecem no projeto privado. A remoção de metadados auxiliares não identifica informações privadas nos próprios pixels.
- Em **Pesquisa**, confira o índice v3 e cruze transcrições locais por página, termo, ano e ramo. A interface oferece o subconjunto compatível com Python como primeira opção para expressões regulares. A execução ocorre em JavaScript numa tarefa isolada, com limite de tempo. Se um padrão for incompatível, a consulta permanece pendente. O modo JavaScript explícito pode produzir outra resposta. A API conserva JavaScript por padrão. Registre no diário somente consultas efetivamente realizadas. É possível suspender canais entre campanhas, combinar temas e ajustar o lote.
- Use **Assistente** se desejar trocar um recorte. Salve o projeto antes de preparar uma solicitação cuja resposta chegará em outra sessão. O projeto e a revisão precisam coincidir na volta. Leia as diferenças antes de aplicar. O arquivo de contexto é privado. A ferramenta não envia nada automaticamente.

## Perfis e limites

**Correções de nomes reservados.** A recomposição compara a matriz aprovada à nova matriz. Uma grafia intermediária ausente das duas pode exigir revisão editorial separada. Guarde as revisões privadas para confirmar a sequência das mudanças e mantenha o histórico de grafias intacto.

Para abrir um perfil autorizado, indique a soma SHA-256 externa ou selecione a cópia já revisada de fora do pacote. A oficina reconhece o modelo v1 fictício definido em `src/perfil.js` e o formato declarativo v2. Exige recortes consistentes, uma revisão por público e todos os hashes. O modelo convertido inclui assinatura, ramos, quadros, bandeiras, caderno e links. O original continua no projeto. O editor bloqueia mudanças na matriz vinculada, pois exigem nova revisão externa. A oficina recusa perfis desconhecidos e não executa os scripts importados. Uma conversão válida ainda exige comparação da arte com o modelo aprovado.

### Edições aprovadas

Em **Abrir projeto → Edições aprovadas**, use um pacote editorial privado e o comprovante JSON guardado separadamente. Para criar ambos, use **Preparar pacote** com a matriz e os originais confiáveis dos dois públicos. Confira os PDFs e os pôsteres opcionais, os recortes de texto e de imagens e a exposição da pessoa inicial. Se houver um perfil Atlântico v1, confira a soma externa e os dois JSON de apresentação. O conversor verifica a reconstrução textual de duas variantes do leitor sem executar código recebido. Para novos modelos, mantenha os originais e peça revisão.

A oficina exibe apenas páginas do PDF na prévia. A reedição reconstitui um par já aprovado. Para materiais compatíveis, **Prova de texto** testa a correção de um parágrafo por vez nos limites da página e da fonte incorporada. A prova é independente da matriz e da outra edição. Não constitui uma atualização automática do projeto. Veja [requisitos e limites](skill/referencias/15-entrega.md).

### Recompor os dois livros

Para edições aprovadas com perfil Atlântico v1 conferido e os dois pôsteres completos, abra **Atualizar árvore**. É possível editar o livro sem mudar a árvore. Fotos, legendas e capítulos novos começam em **Somente na edição privada**. Escolha **Nas duas edições** para cada mudança autorizada após revisar imagem, texto, crédito e fontes para circulação.

- **Árvore.** Escolha a nova matriz privada em JSON ou use **Ou incluir um ascendente** para acrescentar uma pista a uma cópia da matriz inicial. Nome, ano e justificativa entram no HTML familiar. Guarde a cópia da matriz em local privado.
- **Texto dos capítulos.** Selecione o capítulo e o parágrafo, preencha **Novo texto** e escolha **Usar este texto**. Também é possível trazer as correções pelo JSON. Quando o texto precisa de mais espaço, a oficina repagina o miolo compatível. Os números dos capítulos e o sumário seguem a estrutura do livro. A página física da árvore pode mudar. Confira as quebras de página, os links e a passagem de um capítulo ao seguinte.
- **Fotos dos capítulos.** Para substituir uma reprodução pela mesma cena, selecione a cópia JPEG ou PNG, confira **Aplicar em** e use **Usar esta foto** após a revisão. A troca mantém a legenda e o crédito.
- **Editar fotos e legendas.** Escolha o capítulo e a operação. Para acrescentar uma foto, informe legenda e crédito. A foto ganha uma folha no fim do capítulo no PDF. Para corrigir a legenda ou retirar uma foto, selecione a imagem original. O JPEG deve corresponder a uma moldura compatível. Confira **Destino da alteração**, confirme e use **Aplicar alteração**. A retirada do capítulo preserva o arquivo original e pode deixar outras cópias no livro.
- **Novo capítulo.** Informe título, período, texto com uma linha em branco entre parágrafos e fontes em texto livre. Se incluir uma foto, preencha legenda e crédito. Confira **Destino do capítulo**, confirme e use **Adicionar capítulo**. Até oito novos capítulos entram antes das notas, com um complemento no sumário.

Na lista, use **Editar proposta** para rever uma foto, legenda ou capítulo novo. Confira o público e confirme a mudança com **Aplicar alteração** ou **Atualizar capítulo**. **Remover proposta** retira a mudança. **Subir capítulo** e **Descer capítulo** ordenam os capítulos novos entre si, antes das notas.

#### Salvar e retomar uma atualização

**Não há gravação automática.** Em **Atualizar árvore → Rascunho editorial**, use **Salvar rascunho privado** e confira o download de `Rascunho-editorial-privado.json`. Guarde o JSON de até 104 MiB fora da pasta familiar. Esse arquivo **sem criptografia** contém a matriz privada, os textos corrigidos, as fotos preparadas, as propostas e seus públicos. Preserve os originais e o projeto com o diário. O rascunho não inclui as provas, as confirmações de revisão nem o ensaio isolado de **Prova de texto**. O navegador pode cancelar ou bloquear o download. Só use **Conferi o arquivo salvo** depois de localizar a cópia.

Reabra o mesmo pacote aprovado com seu comprovante externo, sem alterações em curso. Em **Atualizar árvore**, selecione **Rascunho privado (JSON)** e use **Retomar rascunho**. A pessoa responsável confere as fichas alteradas, os parágrafos, as fotos e cada proposta por público, marca a caixa de revisão e escolhe **Usar estas alterações**. Confira os [limites e o roteiro de retomada](skill/referencias/15-entrega.md#salvar-e-retomar-um-rascunho).

#### Conferir e ajustar as provas

Use **Recompor os dois livros**. Confira separadamente os capítulos, o sumário e as fotos de cada público no leitor, no JSON e no PDF. Baixe o pôster à parte. Na prova, use **Salvar rascunho privado** para guardar as propostas ou **Continuar editando** para ajustá-las e recompor. **Descartar atualização** recupera os pares aprovados e limpa as propostas da sessão. Registre os ajustes no projeto privado. As provas precisam de nova revisão externa.

O planejador compara os campos por ID com o original e com os recortes de cada público. Se uma mudança atinge a ascendência visível, o desenho vetorial substitui a página correspondente nos dois tamanhos. Mudanças em fichas fora da radial podem atualizar apenas o leitor. O PDF do leitor sempre acompanha a prova. Confira as grafias, o texto e as referências antes de circular qualquer edição.

O conversor exige o perfil radial compatível, pôster na abertura do caderno, PDFs clássicos de revisão única sem criptografia, sem rotação ou links na página da árvore a substituir e sem retratos nos nós. A tipografia da árvore usa Arimo. O texto da nova página continua selecionável. A prova procura preservar a marcação original, inserir seções para páginas sem estrutura e descrever a árvore com o recorte de cada público. Se a hierarquia for incompatível, a oficina avisa que há páginas sem marcação. O texto alternativo de árvores extensas remete ao HTML. A leitura de um capítulo recomposto precisa de conferência humana, inclusive nas páginas com fotos e links. Mudar IDs, retirar fichas, alterar os recortes de sigilo, substituir mídias fora dos capítulos ou modificar quadros e fontes exige outra revisão editorial. O limite do desenho é de 3.000 posições e 60 gerações acima da raiz. Quando a largura, a fonte ou a posição das legendas não comportam o conteúdo, a prova pode ser bloqueada.

O comprovante detecta alterações a partir do preparo. A confiança inicial depende da revisão do material de origem e da proteção do comprovante. Nunca abra um HTML de procedência desconhecida. Verifique os downloads antes de guardá-los. A detecção de nomes pode incluir homônimos e não cobre o conteúdo visual das fotos.

Trabalhe em cópia e guarde os originais. O limite do projeto é de 4.096 entradas, 64 MiB por arquivo, 128 MiB expandidos e 144 MiB no ZIP. O navegador controla os downloads e as permissões da pasta. A fonte do PDF cobre um subconjunto dos alfabetos. Uma falha de composição deve permanecer visível. O HTML avulso está disponível no modelo padrão. Ainda são necessárias avaliação de acessibilidade, validação de perfis próprios e provas com outras plataformas e aparelhos físicos.

## Acessibilidade e compatibilidade

No modelo padrão, o PDF inclui idioma, títulos, parágrafos, links e alternativas para figuras. O leitor abre a árvore enquadrada. Em telas estreitas, use **Ampliar** para ler os nomes e **Enquadrar** para recuperar a visão geral. A busca anuncia a contagem de resultados. A marcação e os testes automáticos não certificam conformidade PDF/UA.

A verificação de navegadores em `.github/workflows/previa-v4.yml` executa o roteiro de `test/oficina.cjs` com Chromium, Firefox e WebKit no Linux, Chrome, Edge e Firefox no Windows e Chrome Headless Shell e WebKit no macOS Intel. Para conferir o Chrome completo no Mac, use o canal local `chrome` ou o `chrome-for-testing` do Playwright. Ambos executam o mesmo roteiro de download e reabertura. A preparação do executor é exclusiva da equipe. Para repetir em um navegador de teste já disponível, execute `node v4/test/oficina.cjs PASTA_NOVA firefox` após a construção, com o Firefox do Playwright. Também são aceitos `chromium`, `chrome`, `chrome-for-testing`, `msedge` e `webkit`.

## Construção e testes

Na raiz de desenvolvimento, o comando `node v4/build.cjs` gera `v4/dist/Ancestrama.html`. `node v4/skill.cjs` cria o pacote da skill `v4/dist/ancestrama-skill-4.4.0.zip`. Os guias em `v4/skill` são fontes para o pacote.

A bancada usa Node 24, o ambiente Python de testes da Ancestrama 3.5, Poppler, Chrome, WebKit automatizado e Playwright Core. Aponte `WEBKIT_BIN` para o executável do motor da bancada, `NODE_PATH` para a pasta de módulos e, se necessário, `FIREFOX_BIN` para Firefox. A validação estrutural usa o validador local de skill-creator. Essas ferramentas servem à equipe. A oficina só requer um navegador moderno com JavaScript.

```sh
node v4/validar.cjs /tmp/validacao-ancestrama-inedita
node v4/test/paridade.cjs --relatorio --estrito
```

Para incluir a análise de cinco telas e os testes de teclado, disponibilize axe-core 4.11.1 no ambiente da bancada e defina `ANCESTRAMA_AXE=1`. O primeiro comando requer pasta inédita. Ele recompõe a distribuição, confere a estrutura, roda as suítes, gera os dois públicos, verifica o retorno entre navegadores e a leitura de volta na 3.5. As folhas de contato usam 150 dpi. As suítes também testam atualização de vínculos em recortes distintos, emissão vetorial, preservação de links, marcadores, anexos e texto das páginas mantidas, o arquivo editorial, a composição localizada, a troca de público, a recuperação após interrupção e o consumo de memória com 5.000 fichas. A comparação por caso está em [paridade.md](paridade.md). A aprovação dessa matriz não substitui os testes de aparelho ou a revisão das páginas. Firefox roda quando o executável estiver disponível. WebKit é testado com bloqueio de HTTP(S), pois o modo offline da automação também bloqueia a navegação local.

O adaptador opcional `node v4/cli.cjs` atende aos comandos de bancada `montar`, `entregar`, `diario`, `projeto` e `orquestrar`. Use projetos de teste separados para as operações que gravam. A geração de pares pela bancada usa Playwright Core. Para perfis revisados, abra o projeto completo na oficina. O adaptador de dados da skill está no pacote. Não há migração automática de perfis antigos nem troca automática da instalação.

## Recursos de terceiros

O construtor confere as somas de vendor/sha256.json e não baixa nada. Inclui os avisos na oficina, em **Como usar**. A fonte Barlow do leitor foi convertida de WOFF2 para TrueType. FontTools 4.69.1 e Brotli 1.2.1 permitiram preparar as fontes apenas na bancada.

| Recurso | Origem | Arquivo |
|---|---|---|
| PDF.js 6.5.438 | pacote npm pdfjs-dist, build | vendor/pdf.min.mjs e vendor/pdf.worker.min.mjs |
| PDFKit 0.21.0 | pacote npm pdfkit, js/pdfkit.standalone.js | vendor/pdfkit.js |
| SVG-to-PDFKit 0.1.8 | pacote npm svg-to-pdfkit, source.js | vendor/svg.js |
| fflate 0.8.2 | pacote npm fflate, umd/index.js | vendor/fflate.js |
| Arimo 6.0.1 | pacote npm @fontsource/arimo, subconjuntos latin, latin-ext, cyrillic, greek, extra unidos nos pesos 400 e 700 | vendor/Arimo400.ttf e vendor/Arimo700.ttf |
| Barlow Condensed Bold | modelo/titulo.woff2 e modelo/OFL.txt | vendor/Barlow.ttf |

A Arimo 700 usa o nome PostScript `Arimo-Bold` e sinaliza o peso negrito nas tabelas `head` e `OS/2`. Os nomes de estilo e de identificação na tabela `name` acompanham esse peso. Os desenhos e as métricas do arquivo continuam iguais.

Os [avisos complementares](vendor/componentes.LICENSE) identificam as fontes transformadas e as dependências do PDFKit com base no [arquivo de versões da distribuição](https://github.com/foliojs/pdfkit/blob/8f6a364c3d2232836418807ee5b48cfb9d41ca9d/yarn.lock). Os avisos também acompanham o ZIP e o HTML avulso.

## Conferência com a aba oculta

O PDF.js compara a representação de tela com as mesmas camadas e anotações. Depois de conferir a soma da dependência original, a construção seleciona o agendamento por microtarefas no módulo incorporado. Assim o desenho fora da tela independe da emissão do próximo quadro. Se o navegador suspender a execução, os prazos de 90 segundos da geração e da leitura descontam a permanência em segundo plano.

Após construir a oficina, use `node v4/test/safari.cjs CAMINHO_NOVO.html` na bancada. Abra essa cópia no Safari, aguarde a indicação, mude para outra aba por pelo menos 100 segundos e volte. Confira o registro de visibilidade e os resultados dos dois públicos, da troca deliberada de par e da reabertura do ZIP em memória. A cópia não envia resultados. O [roteiro de uso](skill/README.md#safari-em-primeiro-e-segundo-plano) cobre também o download real.
