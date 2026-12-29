# Ancestrama 4.0 · prévia pública · `4.0.0-alpha.8`

[Baixar Ancestrama.html](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0-alpha.8/Ancestrama.html) · [Notas, pacote e somas de verificação](https://github.com/marcelguinther/ancestrama/releases/tag/v4.0.0-alpha.8)

Salve o HTML e abra-o no navegador com JavaScript. A oficina funciona offline, sem instalação, terminal, conta ou servidor. Use apenas dados fictícios nesta prévia. A [versão estável 3.5.0](https://github.com/marcelguinther/ancestrama/releases/tag/v3.5.0) continua disponível.

O [ZIP da skill](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0-alpha.8/ancestrama-skill-4.0-alfa8.zip) é opcional. Extraia-o em uma pasta de teste, fora da instalação da 3.5.0. O arquivo `ancestrama/Ancestrama.html` é idêntico ao avulso. Os links dos guias em [português](skill/README.md) e [inglês](skill/README.en.md) apontam para a estrutura do pacote extraído. Os arquivos de código-fonte do GitHub exigem a etapa de construção descrita abaixo.

## Roteiro de avaliação

1. Escolha **Experimentar com a família do Vale** e pesquise **Joannes** na prévia. Abra a fonte do casamento de João e Beatriz na linha de 1907.
2. Em **Família**, confira a ficha reservada. Revise o material, marque a caixa de revisão e gere o livro. Abra o HTML baixado sem rede e confirme o download do PDF pelo leitor. Compare com o PDF separado.
3. Em **Somente eu**, confira a mudança na ficha de Iara. Não compartilhe essa edição. Voltar para a edição familiar deve desativar os links privados e exigir nova revisão.
4. Em **Editar dados**, altere o título, aplique e confira a prévia. Registre uma página na área **Pesquisa**. Ali também é possível consultar nomes, transcrições e índices e organizar campanhas.
5. Use **Salvar projeto privado** e confira se recebeu o ZIP. Reabra o aplicativo e selecione **Abrir projeto**. Confira título, diário, retomada e **Versão anterior**. O ZIP é privado, sem criptografia, e pode guardar todos os originais da pasta selecionada. O download não é garantia de que o navegador concluiu a gravação.
6. Crie uma pesquisa com duas pessoas e um vínculo. Tente confirmar sem fonte ou justificativa. O editor deve recusar. Inclua a evidência e tente de novo.

## Situação da migração

O código anterior é a referência de comparação no diretório superior. Só a árvore de fontes v4 alimenta a nova oficina junto aos recursos autorizados do leitor da 3.5. O manifesto v1 continua identificando a base e o diário. O ZIP guarda revisões em arquivos novos e preserva as versões de índices e notas alterados. Se o editor encontrar um índice manual, é possível salvar sem recalcular os índices. A retomada automática precisará de revisão.

## Conferência e pesquisa

- Em **Conferir arquivos**, selecione o HTML e o PDF baixados. A oficina lê os dados sem executar o arquivo selecionado, compara os bytes, compõe outro PDF e compara texto, imagem e links de cada página no mesmo navegador. A opção de edição anterior permite conferir HTML avulso, PDF separado e anexos em posições legadas. Essa verificação é parcial e não aprova o código ou a apresentação de outro leitor.
- A aba **Versões** identifica pessoas, descendentes, lugares, documentos e capítulos afetados. A aba **Anexos** agrupa arquivos idênticos. Cada gravação cria outro ZIP. Alterações concorrentes exigem conciliação manual.
- O editor aceita lugares, fatos, vínculos, informantes, grafias, fontes, diagramas e fotos. Revise o conteúdo, a orientação e as cores da imagem de circulação. Os originais permanecem no projeto privado. A remoção de metadados auxiliares não identifica informações privadas nos próprios pixels.
- Em **Pesquisa**, confira o índice v3 e cruze transcrições locais por página, termo, ano e ramo. A interface oferece o subconjunto compatível com Python como primeira opção para expressões regulares. A execução ocorre em JavaScript numa tarefa isolada, com limite de tempo. Se um padrão for incompatível, a consulta permanece pendente. O modo JavaScript explícito pode produzir outra resposta. A API conserva JavaScript por padrão. Registre no diário somente consultas efetivamente realizadas. É possível suspender canais entre campanhas, combinar temas e ajustar o lote.
- Use **Assistente** se desejar trocar um recorte. Salve o projeto antes de preparar uma solicitação cuja resposta chegará em outra sessão. O projeto e a revisão precisam coincidir na volta. Leia as diferenças antes de aplicar. O arquivo de contexto é privado. A ferramenta não envia nada automaticamente.

## Perfis e limites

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

O conversor desta alfa exige o perfil radial compatível, pôster na abertura do caderno, PDFs clássicos de revisão única sem criptografia, sem rotação ou links na página da árvore a substituir e sem retratos nos nós. A tipografia da árvore usa Arimo. A página nova tem texto selecionável e não tem marcação estrutural de acessibilidade. Mudar IDs, retirar fichas, alterar os recortes de sigilo, substituir mídias fora dos capítulos ou modificar quadros e fontes exige outra revisão editorial. O limite do desenho é de 3.000 posições e 60 gerações acima da raiz. Quando a largura, a fonte ou a posição das legendas não comportam o conteúdo, a prova pode ser bloqueada.

O comprovante detecta alterações a partir do preparo. A confiança inicial depende da revisão do material de origem e da proteção do comprovante. Nunca abra um HTML de procedência desconhecida. Verifique os downloads antes de guardá-los. A detecção de nomes pode incluir homônimos e não cobre o conteúdo visual das fotos.

Use cópias fictícias separadas. O limite do projeto é de 4.096 entradas, 64 MiB por arquivo, 128 MiB expandidos e 144 MiB no ZIP. O navegador controla os downloads e as permissões da pasta. A fonte do PDF cobre um subconjunto dos alfabetos. Uma falha de composição deve permanecer visível. O HTML avulso está disponível no modelo padrão. Ainda são necessárias avaliação de acessibilidade, validação de perfis próprios e provas com outras plataformas e aparelhos físicos.

## Construção e testes

Na raiz de desenvolvimento, o comando `node v4/build.cjs` gera o HTML. `node v4/skill.cjs` cria o pacote opcional em `v4/dist`. Os guias em `v4/skill` são fontes para o pacote. Instalar a skill de mesmo nome pode substituir a estável. Mantenha o ZIP separado.

A bancada usa Node 24, o ambiente Python de testes da Ancestrama 3.5, Poppler, Chrome, WebKit automatizado e Playwright Core. Aponte `WEBKIT_BIN` para o executável do motor da bancada, `NODE_PATH` para a pasta de módulos e, se necessário, `FIREFOX_BIN` para Firefox. A validação estrutural usa o validador local de skill-creator. Essas ferramentas servem à equipe. A oficina só requer um navegador moderno com JavaScript.

```sh
node v4/validar.cjs /tmp/validacao-ancestrama-inedita
node v4/test/paridade.cjs --relatorio --estrito
```

O primeiro comando requer pasta inédita. Ele recompõe a distribuição, confere a estrutura, roda as suítes, gera os dois públicos, verifica o retorno entre navegadores e a leitura de volta na 3.5. As folhas de contato usam 150 dpi. As suítes também testam atualização de vínculos em recortes distintos, emissão vetorial, preservação de links, marcadores, anexos e texto das páginas mantidas, o arquivo editorial, a composição localizada, a troca de público, a recuperação após interrupção e o consumo de memória com 5.000 fichas. A comparação por caso está em [paridade.md](paridade.md). A aprovação dessa matriz não substitui os testes de aparelho ou a revisão das páginas. Firefox roda quando o executável estiver disponível. WebKit é testado com bloqueio de HTTP(S), pois o modo offline da automação também bloqueia a navegação local.

O adaptador opcional `node v4/cli.cjs` atende aos comandos de bancada `montar`, `entregar`, `diario`, `projeto` e `orquestrar`. Use projetos de teste separados para as operações que gravam. A geração de pares pela bancada usa Playwright Core. Para perfis revisados, abra o projeto completo na oficina. O adaptador de dados da skill está no pacote. Não há migração automática de perfis antigos nem troca automática da instalação.

## Recursos de terceiros

O construtor confere as somas de vendor/sha256.json e não baixa nada. Inclui os avisos no aplicativo, em **Como usar**. A fonte Barlow do leitor foi convertida de WOFF2 para TrueType. FontTools 4.69.1 e Brotli 1.2.1 permitiram preparar as fontes apenas na bancada.

| Recurso | Origem | Arquivo |
|---|---|---|
| PDF.js 6.5.438 | pacote npm pdfjs-dist, build | vendor/pdf.min.mjs e vendor/pdf.worker.min.mjs |
| PDFKit 0.21.0 | pacote npm pdfkit, js/pdfkit.standalone.js | vendor/pdfkit.js |
| SVG-to-PDFKit 0.1.8 | pacote npm svg-to-pdfkit, source.js | vendor/svg.js |
| fflate 0.8.2 | pacote npm fflate, umd/index.js | vendor/fflate.js |
| Arimo 6.0.1 | pacote npm @fontsource/arimo, subconjuntos latin, latin-ext, cyrillic, greek, extra unidos nos pesos 400 e 700 | vendor/Arimo400.ttf e vendor/Arimo700.ttf |
| Barlow Condensed Bold | modelo/titulo.woff2 e modelo/OFL.txt | vendor/Barlow.ttf |

Os [avisos complementares](vendor/componentes.LICENSE) identificam as fontes transformadas e as dependências do PDFKit com base no [arquivo de versões da distribuição](https://github.com/foliojs/pdfkit/blob/8f6a364c3d2232836418807ee5b48cfb9d41ca9d/yarn.lock). Os avisos também acompanham o ZIP e o HTML avulso.
