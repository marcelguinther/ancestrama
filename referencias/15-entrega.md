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
