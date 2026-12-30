# Atlântico

Padrão de leitura da Ancestrama · 4.4.2

## Como o livro abre

O leitor abre na capa azul com a ilustração do Atlântico. Mostre o público da edição, o número de capítulos, o título e, quando fornecidos, o subtítulo e a assinatura. Uma fotografia escolhida pela família pode ocupar o lugar da ilustração. Preserve o crédito. O título do livro vem de **capa.titulo** ou **titulo**. Use **capa.subtitulo** para o recorte geográfico ou temporal. Para identificar o responsável, preencha **assinatura**. Na circulação, a assinatura exige **assinatura_publica** igual a verdadeiro e uma revisão do texto.

A página ocupa a largura do celular. No computador, tem até 560 px e fica centralizada. A busca permanece acessível a partir de todas as abas. O rodapé leva à leitura, ao sumário e ao PDF. A troca de aba preserva o capítulo e a posição de leitura. Em telas estreitas, o menu Mais reúne Linhas e Em aberto.

## Hierarquia e cor

- Azul profundo #0E2939 na capa. Texto #102F44 sobre fundo branco e #D0E4ED sobre azul. Use o verde #006C61 para ações e #8EE6D5 para destaques sobre azul.
- Títulos em Barlow Condensed Bold incorporada ao leitor, com DIN Condensed e fontes locais como alternativas. Use texto corrido sem serifa. As formas das letras podem variar conforme o dispositivo.
- Em cada capítulo use **ramo** para o nome do ramo, **periodo** para o local e ano e **paises** para uma lista de códigos de duas letras. Mantenha a mesma cor nos capítulos de um ramo. A faixa superior precede imagem ou diagrama, legenda, título, texto e fontes.
- Se o capítulo usar **diagrama**, informe pares de textos como no [exemplo](exemplo/familia.json). A circulação exige **revisado_circulacao** verdadeiro nesse capítulo. Marque cada mídia e cada link separadamente quando houver restrições diferentes. Use **comparar** para colocar uma segunda imagem ao lado da primeira.

## Exploração

A aba Árvore mostra a pessoa inicial à esquerda e uma coluna por geração. Nomes em DM Sans, título em Source Serif 4 e cores por ramo. O traçado distingue documento, confirmação da família, relato, vínculo provável e pista. Abra Filtros para ler a legenda. Na tela estreita, a miniatura permite percorrer as gerações. O PDF conserva a árvore radial. Leia o grau e a justificativa na ficha. Nome, grafia alternativa, datas e bandeira devem vir dos dados. As formas possíveis continuam identificadas como hipóteses. O campo **pais** de um lugar situa a localidade e não atribui cidadania à pessoa.

No mapa, as linhas unem eventos da mesma pessoa. Explique limites da posição em **nota**. O controle de ano aparece quando há eventos datados em mais de um ano. As referências podem ser filtradas por nome, código e grupo. Inclua localizador estável onde o acervo exigir login.

## Publicação

Use o [guia de entrega](v4/skill/referencias/15-entrega.md) para gerar uma edição nova. A primeira página do PDF reproduz a capa. A árvore ocupa uma página vetorial própria para zoom. Os anexos respeitam o público e as fontes encerram o livro. As fichas completas ficam no HTML e podem ser incluídas também no PDF com **fichas_pdf** verdadeiro. O leitor não precisa de rede para abrir a edição ou salvar o PDF incorporado.

Valide em 320, 390 e 1366 px. Confira os créditos, a página inicial, a grafia alternativa, os traços entre gerações, o retorno ao capítulo, os links do sumário e os dados reservados. Teste o pacote extraído com uma família fictícia. As imagens de demonstração desta pasta usam somente a amostra.

## Identidade e navegação

O monograma da Ancestrama identifica a aba. A assinatura da capa identifica quem preparou o livro. Use / para focar a busca, as setas para virar páginas e Escape para fechar a consulta. A legenda fica acima da árvore nas telas menores. O sumário dá acesso aos quadros de nomes com fonte. Quando houver um modelo próprio de projeto, os quadros complementares também ficam ao fim da aba Fontes.
