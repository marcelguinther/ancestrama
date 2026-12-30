# Pesquisa por evento

## Escolha do acervo

Descubra quem registrava o ato na data do evento. Confirme distrito, religião, idioma, calendário, existência do livro, lacunas e restrições. Use o inventário da instituição custodiadora para localizar o volume. Guarde a cota mesmo quando a consulta for por um agregador. Distinga busca nominal, catálogo, imagem vista e certidão emitida.

| Objetivo | Documento prioritário | Contraprova |
|---|---|---|
| Identificar pais | Nascimento e batismo com nomes dos avós | Casamento de um irmão e padrinhos |
| Identificar uma pessoa viúva | Processo matrimonial e óbito do cônjuge | Casamento anterior, filhos e inventário |
| Localizar origem | Habilitação, naturalização, registro de estrangeiros | Irmãos, vizinhos de lote, padrinhos |
| Confirmar entrada | Passageiros e recepção na colônia | Último ato no exterior e primeiro ato local |
| Separar homônimos | Dois domicílios e dois núcleos familiares | Atos simultâneos incompatíveis, assinaturas |

Para escolher o acervo por época e lugar no Brasil, siga as [fontes brasileiras](../../../referencias/fontes-brasil.md). Em livros brasileiros, consulte também proclamas, dispensas, traslados e averbações. Para registros estrangeiros, procure topônimos nas línguas locais, paróquias vizinhas e arquivos sucessores. Uma fronteira política posterior não determina como a pessoa se identificava. Listas escolares, associações e imprensa ajudam quando há vínculo nominal testável. Prefira acervos públicos, diocesanos e catálogos institucionais. Registre quais realmente abriu.

## Leitura

Compare o traço na palavra difícil com outras ocorrências do mesmo escrivão. Verifique título do livro, coluna, numeração, frente e verso e anotações laterais. Em alfabetos diferentes, transcreva primeiro os caracteres visíveis. Marque lacunas com colchetes. Confira patronímico, desinência feminina, nomes compostos e calendário civil antes de eliminar um candidato. Preserve datas originais e indique a convenção de qualquer conversão.

## Pesquisa local

Em **Pesquisa → Nomes**, preencha o nome e, se útil, o ano. Cole uma transcrição ou selecione vários textos em UTF-8. **Pesquisar no projeto** mostra candidatos e grafias, trechos e ocorrências nos índices. As sugestões servem para testar grafias. Mantenha a forma original na transcrição. Uma quebra de formulário separa páginas. Confira a imagem de cada resultado quando disponível. A oficina não reconhece texto em imagens.

### Opções de busca

Em **Opções de busca nas transcrições**, selecione uma comparação literal, palavras sem acentos ou grafias alternativas. Informe termos adicionais, um por linha, ou abra uma lista TXT. Os trechos incluem arquivo, página e linha depois da recomposição de palavras partidas por hífen. A expressão regular opcional procura na linha recomposta, sem distinguir maiúsculas. Com termos e expressão, basta que um deles corresponda. Para testar somente a expressão, deixe os termos em branco.

Em **Sintaxe da expressão**, o padrão da oficina é **Python (subconjunto de re.I)**. Usa como referência o Unicode 16.0 do Python 3.14 para classes de caracteres, limites de palavra e equivalências de caixa. Por exemplo, teste `\bJo(ão|annes)\b` em “João assinou. Na margem, Joannes”. Confira os dois nomes na linha encontrada. O resultado conta linhas, mesmo se houver vários acertos na mesma linha.

Esse modo aceita grupos comuns, não capturantes, nomeados em ASCII e antecipações. Referências a grupos, condições sobre o texto anterior ao ponto de busca, modificadores internos (exceto `(?i)` no início), escapes octais e repetições possessivas ficam fora do subconjunto. Confira a posição indicada se a expressão for recusada. Se usou **JavaScript** na busca anterior, selecione esse modo explicitamente. Limites de palavra, classes e caixa de caracteres podem mudar os resultados.

Confira o modo, a expressão e um controle positivo antes de comparar coberturas. Ao atingir o limite de resultados, registre a cobertura parcial. Expressão incompatível, cancelamento ou tempo esgotado após dois segundos deixam a busca pendente.

Para localizar referências cruzadas, escolha **Procurar menções por página**. Identifique o alvo por ID ou nome. Restrinja o resultado por ano, ramo, ID ou nome quando necessário. Confira cada homônimo. Os botões de download guardam os resultados em JSON privado.

### Índice de nomes

Em **Índice privado de nomes**, selecione a ficha pelo ID para acrescentar grafias e observações sem alterar a matriz. **Atualizar índice com a matriz** mantém as anotações por ID e substitui os nomes e anos derivados pelos dados da matriz vigente. Ao salvar o projeto, o arquivo `nomes-v3.json` fica no diário indicado pelo manifesto. Confira o ZIP baixado.

Um índice JSON avulso, uma matriz JSON ou o bloco de dados de um livro HTML podem servir para consulta temporária. Use **Baixar índice privado** para guardar o índice temporário. **Voltar ao índice do projeto** encerra essa consulta. Um livro de circulação omite dados reservados. Nunca o use para substituir a matriz privada.

### Diário

Em **Pesquisa → Diário**, filtre por lugar ou termo e ano antes de abrir outra frente. Para transcrever, indique livro e página. Ao registrar uma busca realizada, identifique pessoa, local, período, leitura e resultado. Um resultado negativo exige controle positivo comparável. Descreva volumes examinados e lacunas. Um bloqueio de acesso deixa a questão em aberto.
