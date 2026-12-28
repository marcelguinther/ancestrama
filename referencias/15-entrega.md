# Entrega de uma edição

## Padrão visual

Use [Atlântico](../DESIGN.md) em toda nova edição. Ao reabrir uma família que já tem um desenho aprovado, preserve os detalhes próprios do projeto e suas fontes. Para a saída conjunta, use o comando abaixo. Na geração avulsa de HTML, o botão PDF abre a impressão do navegador. A edição conjunta incorpora o PDF pronto.

## Gerar

Um mesmo JSON alimenta o HTML, o PDF e o índice final. Em um projeto que já possua gerador próprio, leia as decisões editoriais, o manifesto e as instruções locais antes de trocar o modelo. Preserve fotos, recortes, histórias e estilos personalizados.

O gerador padrão requer Python 3.10 ou superior e Chrome, Chromium ou Edge. Use ANCESTRAMA_CHROME para indicar o executável, se necessário. Prefira Node com playwright-core para imprimir offline e Poppler para validar o texto. Se preciso, instale o módulo localmente no ambiente da skill. Em sistemas Unix, o comando abaixo deixa a dependência fora dos projetos de família.

```sh
npm install --prefix "$HOME/.local/share/ancestrama/runtime" --ignore-scripts --no-audit --no-fund playwright-core
python3 ferramentas/entregar.py "/pasta/familia.json" "/pasta/edicao-01" --compartilhar
```

Sem Playwright o gerador tenta a impressão direta pelo navegador. Se a impressão demorar ou falhar, use o módulo acima. Para um único HTML, use [montar.py](../ferramentas/montar.py). Para o par, [entregar.py](../ferramentas/entregar.py) recusa substituir uma edição existente. No par, o HTML leva o próprio PDF para download. O material é local e a consulta de links externos precisa de internet. Para cada versão privada use outra pasta com `--privado-integral`.

## Conteúdo

- Em cada capítulo, atribua IDs em `fontes`. Em cada documento, inclua `titulo`, `onde`, `lido`, `explicacao` e, se disponível, `link`. Para agrupamento use `pais_nome` ou `acervo`. Descreva local, arquivo, ano, série, livro, folha ou imagem. Diferencie país do fato, custódia, fronteiras históricas e nacionalidade. Uma fonte brasileira sobre Portugal continua sendo um estudo brasileiro. Prefira o endereço estável de catálogo e uma cota pesquisável.
- Várias imagens podem representar o mesmo ato. Diferencie documento, índice, relato, obra publicada e hipótese. Só inclua imagens ou links cujo conteúdo e destino tenham sido revistos para a circulação, marcando `revisado_circulacao: true` no objeto correspondente. Remova referências internas, documentos de vivos e nomes em legendas, rotas ou arquivos. Revise texto livre manualmente.
- Para duas grafias na árvore e nas linhas, mantenha `nome` e informe `nome_paralelo` com `nome`, `tipo` (documentado ou possivel) e `docs`. Explique a relação na ficha. Uma tradução ou candidato nunca vira nome de nascimento sem prova. A bandeira usa origem com nota e fonte. Sem prova, omita. Uma grafia usada apenas em pesquisa fica em variantes.
- Escreva em capítulos curtos e relacione pessoas, lugares e fontes. Na ausência de capítulos, o PDF ainda oferece capa, diagrama e referências. Evite inferir chegada, parentesco ou elegibilidade legal pela grafia. Inclua análise jurídica só quando pertinente e atualize as fontes oficiais.

## Conferir

Compare o HTML e o PDF com a mesma edição filtrada. Confira nomes, vínculo, diagrama, capítulos e fontes. Teste busca sem resultado, homônimos, acesso ao mapa, volta à leitura, teclado e download do PDF. Examine em 320 e 390 px e em desktop, verificando legendas e a legibilidade dos ramos. Renderize páginas do PDF, inclusive as últimas. Registre as limitações de acesso e as divergências que ainda podem alterar a árvore. Atualize as notas de projeto. Entregue primeiro a versão que pode circular, deixando arquivos reservados em separado. Nunca inclua dados de pesquisa, caminhos locais ou material de uma família no ZIP da skill.

Ao usar `reconciliar.py` com `--html` e `--pdf`, a conferência compara os bytes do PDF incorporado com o arquivo indicado. Com `--restrito`, a busca também lê o PDF incorporado e requer `pdftotext`. O HTML avulso de `montar.py` pode não ter download incorporado.

## Padrão para novas árvores

A assinatura é da pesquisa. Peça ou use a identificação já autorizada e marque assinatura_publica somente se puder circular. Registre ramo por capítulo. Na ausência dele, o leitor mostra a primeira pessoa disponível ou o período. A cor é estável por rótulo. Não atribua um sobrenome pelo contexto.

O leitor prioriza nome_paralelo. Sem ele, usa a primeira grafia distinta com documento disponível e tipo explícito, como registro, assinatura, índice, tradução ou possível. Termos de busca não entram nos desenhos. Confira as fichas e os quadros gerados no sumário e no PDF. O caderno prioriza referências citadas pelos capítulos e quadros. As demais continuam acessíveis nas fichas. Sem capítulos citados ou com fichas_pdf, a bibliografia inclui o acervo disponível. Use pais_nome do documento ou grupos com pais, tema, flags, intro e lista de IDs. Na versão familiar cada grupo requer revisado_circulacao verdadeiro. Se o país não constar das fontes, mantenha o acervo sem atribuir localização.

## Composição personalizada aprovada

Uma matriz familia.json pode ter ao lado familia.atlantico.json. Trata-se de um perfil privado de migração para livros com arte própria, separado da skill. O padrão geral dispensa esse arquivo. Confira o modelo inteiro, inclusive os scripts e todos os campos compartilhados entre públicos. Use apenas perfis próprios e revisados. Passe a soma SHA-256 previamente conferida em --perfil-revisado ou mantenha a soma no diretório local de perfis conforme [edicao.py](../ferramentas/edicao.py). Não aprove uma soma recebida junto com um arquivo desconhecido.

O perfil usa o recorte revisado de cada público diretamente. Antes de aprová-lo, valide a matriz com `montar.py --so-conferir` e confira a privacidade do recorte familiar. A composição personalizada não reaplica o filtro padrão nem inclui automaticamente novos rótulos de eventos. Retire `informantes` da cópia de circulação e confira de novo os níveis que dependiam de documentos excluídos.

O perfil de versão 1 liga o SHA-256 da matriz às apresentações familiar e privada de edicoes. Cada apresentação possui arquivo relativo ao perfil, sha256, revisado e modelo HTML com posições BASE, PARES, RAMOS, FONTES, ASSINATURA e PDF entre pares de arrobas. Cada uma usa um JSON já revisado para o público indicado por capa.privada. Compartilhe entre as duas somente assinatura, data, ramos, pares, bandeiras, quadros, grupos e links autorizados para ambos os públicos. Veja a [validação de dados](../testes/teste_composicao.py), o [contrato de impressão](../ferramentas/compor.cjs) e a [montagem do apêndice](../ferramentas/caderno.py). Essa composição requer Playwright Core, Chrome, Node, Python com ReportLab e pypdf, além de Arial e DIN Condensed do macOS. O modelo padrão para novas árvores continua multiplataforma.

Se uma soma divergir, revise a edição afetada e os arquivos de apresentação antes de atualizar o perfil. Preserve a versão antiga. A publicação deve parar em vez de substituir a arte por um formato genérico. Em ambos os modos teste a busca, o download, os atalhos e a imagem de todas as páginas em comparação com a referência.
