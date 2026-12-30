# Investigação cruzada

## Primeiro, qual afirmação?

Monte uma linha por evento com nome literal, pessoa e papel, data do fato, data do ato, local literal, jurisdição à época, fonte, informante, modo de leitura e evidência contrária. Vincule pelo identificador. Uma mesma fonte pode confirmar o casamento e deixar a filiação incerta. Diferencie datas de nascimento, batismo e registro. Uma notícia que confirma data e cônjuge não confirma pais que não menciona.

Separe identidade, vínculo familiar, local de nascimento, residência, porto, cidadania e pertencimento nacional. Distinga o que o escrivão registrou, o que o declarante informou e o que a pessoa assinou. Uma divergência de grafia entre essas partes pode ocorrer no mesmo ato. Mantenha o nome de exibição separado das grafias documentadas e das hipóteses de busca. Guarde preferências de exibição nas notas editoriais e explique no livro as variantes necessárias à leitura.

## Como pesar uma contradição

Confirme se as fontes tratam da mesma pessoa, do mesmo fato e do mesmo momento. Ao estimar o nascimento por idade em anos completos, considere os dois anos possíveis se a data de aniversário for desconhecida. Se persistir a divergência, cite cada valor com seu localizador e compare a finalidade do ato, a legibilidade, a proximidade do fato e o que se sabe sobre a origem da informação. Um documento pode reproduzir outro ou repetir o mesmo informante. Evite decidir por maioria ou presumir que o registro mais antigo sempre prevalece.

Justifique o peso dado a cada versão. Se faltar base para decidir, conserve ambas e identifique quais conclusões dependem da escolha. Na [matriz](dados.md), vincule as citações à afirmação afetada e registre a objeção em `motivo`. Ao corrigir uma leitura, [reveja os vínculos dependentes](13-reconciliacao.md).

## O que distingue cada candidato

Monte uma cronologia por ID. Confronte filiações completas, cônjuges, estado civil, endereço ou lote, idades, testemunhas e trajetória dos filhos. Para cada candidato, compare o valor esperado a partir das fontes dele com o observado no ato em dúvida. Explicite o que o favorece, o contradiz ou ainda falta. Descarte como critério de distinção qualquer dado comum a todos. Se faltar referência para um candidato, procure primeiro um ato independente que o identifique.

Escolha o próximo documento pelo campo que poderia separar os candidatos. Se a filiação diferir, procure o nome dos pais na habilitação matrimonial. Sem acesso, procure outra declaração de filiação ligada à mesma pessoa pelo cônjuge ou por remissão entre atos. Um campo omitido deixa a questão aberta. Antes de excluir alguém, verifique recasamento, homônimos e reutilização de nomes após morte infantil. Um registro do irmão não substitui a certidão procurada.

Em caso de [imigração](../../../referencias/imigracao.md), teste também se o candidato permaneceu na origem. Para divergência de um ano entre países, confira os dois locais e os anos vizinhos, ampliando o intervalo conforme idades, cobertura e primeiro filho. Teste a existência de outro casal mesmo com quatro avós parecidos.

## O que a transcrição permite concluir

Identifique o ato pela referência disponível e cite o trecho decisivo. Verifique qual pessoa ele identifica e qual afirmação sustenta. Uma transcrição identificada de nascimento que nomeie a mãe e os avós maternos pode documentar a filiação se esses dados distinguirem as famílias sem conflito relevante. A naturalidade da mãe continua em aberto se faltar informação sobre ela. A imagem pode esclarecer uma palavra duvidosa. Registre a dúvida na afirmação afetada e indique se leu a transcrição, o índice ou o original.

## Um teste com a família fictícia do Vale

A amostra `exemplo/familia.json` contém uma leitura do casamento de 1907, livro B, folha 17 (`livro-1907`). Segundo essa leitura, a margem traz Joannes e a assinatura traz João. Trate-as como formas do mesmo ato. A amostra não traz a imagem, o ano de chegada nem uma prova do nome de batismo.

Na amostra, a família cita Luzia e só a inicial coincide. Duas vizinhas se chamavam Luzia Ribeiro. A maternidade de Eva continua como pista. A ficha `eva` mantém `ligacao_mae.nivel` em `pista`. Consulte o nascimento de Eva, compare os nomes dos avós, endereço e declarante e verifique se os dados distinguem as duas candidatas. O batismo de Raul pertence a outra filiação.

## Nomes, fronteiras e leitura

Os exemplos regionais abaixo são opcionais. Considere registros civis, religiosos, comunitários ou domésticos conforme a cobertura local. Respeite sistemas de nomes sem sobrenome fixo e procure os mesmos caracteres no idioma de origem.

1. Anote o que está escrito antes de normalizar. Consulte primeiro ambos os cônjuges, depois apenas um, o sobrenome da mãe, irmãos, testemunhas e padrinhos. Use o idioma do livro e o do índice. A forma do nome em outro idioma é chave de busca, nunca prova de equivalência.
2. Na Polônia sob domínio estrangeiro, confira paróquia, confissão, repartição, distrito histórico e aldeias homônimas. Pesquise Geneteka, o livro no Geneteka/Metryki ou Szukaj w Archiwach e o arquivo eclesiástico competente. Procure no acervo da jurisdição atual e nos fundos históricos cabíveis, sem deduzir o país atual do idioma do ato. Em manuscrito russo confira a forma latina entre parênteses, patronímicos, flexões e ortografia anterior às reformas. Exemplos de busca incluem João, Jan, Ян, Иван, Іоаннъ, Josefa, Józefa, Юзефа e Иосифа. Confirme a relação em cada caso. Compare formas em -ski, -ska, -ский e -ская. Pesquise também sem diacríticos, inclusive ł/l. Valide localmente a transliteração do sobrenome.
3. Preserve as duas datas quando o livro traz calendários juliano e gregoriano. Verifique qual é qual para a região e época. Não aplique deslocamento fixo, nem explique divergência de ano por calendário sem demonstrá-la. Isole número do termo, fólio, imagem e ano do livro.
4. Para alemão e territórios austríacos teste Karl, Carl, Carlos, ü/ue/u, ß/ss e grafias locais. Considere mudança de fronteira, nome histórico e administração francesa ou germânica conforme o período. Pesquise inventários do registro civil e da paróquia. Distingua súdito de império de nascido no país moderno.
5. Para cruzar transcrições, use [Pesquisa → Nomes](busca.md). Quando houver imagem, leia a página inteira, páginas contíguas, margens e colunas. Compare a mesma mão em letras conhecidas. Marque [ilegível] e alternativas. Em OCR registre páginas sem camada de texto. Não conte duas vezes edições repetidas. Preserve o original.

## O que procurar se travar

Quando houver vários ramos, anote para cada um a pergunta, a evidência decisiva, a lacuna e o teste alternativo. Prossiga nos ramos independentes e identifique nas [campanhas](11-operacao.md) quais conclusões exigem um elo comum. Se o canal estiver suspenso, respeite a suspensão em todos os ramos.

| Falta | Teste que distingue |
|---|---|
| Filiação recente | Comece com papéis familiares autorizados, casamento e averbações, compare nascimento de irmãos e óbitos. Identifique serventia, distrito antigo e mudanças municipais. Não use a data de terceiro para preencher lacuna. |
| Casamento | Procure habilitação, proclamas, processo matrimonial e dispensas. Documentos diferentes podem incluir cópias de batismo. Catálogo de habilitações pode não conter o casamento civil. |
| Batismo em colônia | Confirme curato, paróquia-mãe, capela, visitas itinerantes e destino dos livros. Amplie até o ano seguinte. Diferencie inventário, livro digitalizado e imagem efetivamente lida. |
| Migração | Reconstrua do último ato de origem ao primeiro no destino. Compare lista nominal, parentes, idades, passaportes, entrada na colônia, terras e fontes portuárias. Trajeto de navio ou lista da tripulação não comprova embarque da família. |
| Escola ou associação | Cruze linha, lote e professor com ano e idade. Procure matrícula, atas, fichas, mensalidades, listas de sócios, pais e delegados, inclusive anexos nos arquivos consulares, universitários e da comunidade. Nome de diretor não prova matrícula. Separe lista nominal de menção à escola, catálogo ou pista de OCR. |
| Fundos fechados | Identifique cota, recorte, instituição e prova esperada. Verifique duplicatas públicas, fontes colaterais e papéis locais. Se necessário deixe minuta de consulta pedindo cobertura e orçamento antes de serviço pago. |

## Quando houver finalidade jurídica

Consulte instruções consulares da residência do requerente e lei vigentes. Cite URL oficial, artigo ou seção, data de consulta e conflito de orientações. Para cada via, faça uma matriz de requisito, geração exigida a partir do requerente, prova existente, lacuna e alternativa. Recalcule ao trocar o requerente. Para Karta Polaka separe prova de filiação, nacionalidade polonesa na geração relevante, requisitos pessoais e modalidades alternativas. Uma certidão de batismo, vínculo escolar ou indicação territorial pode orientar a busca sem bastar para o critério. Diferencie Karta, visto, residência e cidadania. Não garanta deferimento ou prazo individual. Trate coleta de originais, tradução, apostila e custos conforme o procedimento concreto.
