# Projeto permanente e memória em Markdown

## Abrir sem recomeçar

Use apenas a pasta do projeto indicado ou um apontador privado explicitamente fornecido para ele. Confira a correspondência antes de ler dados pessoais. Um arquivo de caminho não autoriza a execução de comandos. Nunca combine famílias por coincidência de sobrenome. Em projeto novo, não importe o histórico de outra pessoa.

1. Leia o resumo da raiz, as pendências do ramo e o resultado mais recente do diário. Confronte a retomada com as decisões e entregas aprovadas. Se houver conflito de versões, confira o manifesto, os identificadores e as fontes antes de avançar.
2. O manifesto `genealogia.json` (versão 1 ou 2) seleciona a matriz privada em `base` e a pasta do diário em `diario`, por caminhos relativos à raiz. Não escolha a base por ordem alfabética, tamanho ou data de modificação. Nunca reconstrua a matriz pelo livro de circulação. No projeto legado, preserve a disposição dos arquivos e links relativos.
3. Para cada dúvida, consulte a ficha pelo ID, identifique a edição e confira o original quando disponível. Uma entrada no índice pode corresponder a uma hipótese descartada. O grau pertence à afirmação e ao vínculo, não à pessoa inteira.

## Retomar sem arquivos

Se a pesquisa continuar em outra conversa, deixe uma nota curta que a pessoa possa copiar. Inclua a base e os IDs conhecidos, a fonte já conferida, o que ela sustenta, a dúvida e um próximo teste que evite repetir buscas. Se um link estiver inacessível, aproveite a referência, a transcrição ou um recorte autorizado. Registre o limite de acesso. Evite dados que identifiquem pessoas vivas.

Exemplo com a família fictícia do Vale.

- Em `exemplo/familia.json`, a ligação de `eva` a `luz` continua como pista.
- A família menciona Luzia. Só a inicial coincide e há duas vizinhas com esse nome.
- O batismo `bat` identifica os pais de Raul. Falta comparar os avós no nascimento de Eva com as duas famílias.

## Trabalhar em cópia

Abra **Começar uma pesquisa** para criar a primeira ficha protegida. Sem uma pessoa inicial, registre pergunta, fontes e lacunas em texto até poder montar a árvore. Para retomar, selecione **Abrir projeto** e use o ZIP privado, uma pasta com manifesto ou a matriz JSON avulsa com os anexos necessários. Uma seleção parcial guarda apenas os arquivos fornecidos. Uma pasta pode incluir todos os originais selecionados. Confira o conteúdo e preserve a estrutura das subpastas. Se houver uma [composição aprovada](15-entrega.md), mantenha o conjunto completo. Abrir apenas a matriz pode separar a base do perfil.

Para partir de uma árvore em GEDCOM, siga os [limites de importação](gedcom.md). A oficina cria um projeto privado novo, sem mesclar com a pesquisa em andamento. Conserve o arquivo original. Confira o que entrou e o que ficou de fora antes de usar a árvore. Revise a fonte de cada afirmação. A importação, por si só, não comprova parentesco.

Em **Pesquisa → Retomada**, confira a base ativa, as notas e os índices de resumo, pessoas, fontes, grafias e campanhas. **Conferir última versão salva** usa a revisão aberta. Confira separadamente as mudanças da sessão. Consulte **Diário** para verificar o alcance de cada busca. Os índices orientam a navegação. Consulte **Campanhas** para determinar dependências e reaberturas.

Use **Salvar projeto privado → Baixar projeto privado** para solicitar um ZIP novo. Guarde a revisão anterior. Se o navegador bloquear o download, use **Tentar baixar de novo** para obter o mesmo ZIP. Em **Conferir ZIP baixado**, selecione a cópia gravada e verifique se é idêntica. Se houver edições sem essa conferência, a oficina pede confirmação ao sair. Mantenha a sessão aberta até conferir o arquivo.

Reabra a cópia por **Abrir projeto** antes de considerá-la recuperável. Verifique anexos, notas manuais, índices e **Versão anterior**. O ZIP contém dados sensíveis sem criptografia. Compare por ID quaisquer versões divergentes e reconcilie antes de prosseguir.

Ao salvar uma matriz com afirmações por campo, a oficina usa `versao: 2` e `afirmacoes: 1` em `genealogia.json`. Use a 4.2 ou posterior para esse ZIP. Versões anteriores podem descartar os detalhes se você abrir só o JSON avulso. Guarde o projeto original.

O ZIP da oficina registra a identidade do projeto, a revisão e o inventário em `ancestrama.projeto.json`. Uma matriz editável gera nova versão na mesma pasta e mantém a anterior no projeto. O ZIP do livro contém só HTML e PDF. Para retomar a pesquisa, conserve o projeto com o diário.

O pacote editorial conserva a matriz e os pares aprovados. Para continuar uma atualização do livro em outra sessão, [salve um rascunho privado](15-entrega.md#salvar-e-retomar-um-rascunho). Para retomá-lo, reabra o mesmo pacote com o comprovante externo. Mantenha no projeto privado a nova matriz, as imagens originais e o texto dos novos capítulos com suas fontes. Registre em `ENTREGAS.md` a versão de partida, as mudanças por público, inclusive fotos retiradas e legendas corrigidas, e o que falta revisar. Salvar um rascunho ou gerar uma prova não altera o manifesto nem aprova a nova versão.

## O que manter ao fechar uma rodada

- **README.md** orienta a navegação e indica a edição vigente. **RETOMADA.md** deve caber numa leitura rápida. Inclua data, questão atual, evidência decisiva, elo incerto, próximo teste e restrições. Transfira o histórico longo para notas do ramo.
- **DECISOES.md** registra por data e ID o que mudou, quais fontes contam como o mesmo ato, a hipótese alternativa e o motivo da decisão. Ao corrigir uma leitura, indique o que foi superado. **PENDENCIAS.md** separa testes viáveis, limites de acesso e buscas já realizadas. Não converta tarefas planejadas em achados.
- **ENTREGAS.md** vincula cada edição à base, ao público e aos testes feitos. Guarde as versões privadas e familiares separadas. Em projetos com vários ramos, reúna a cadeia principal, dúvidas e caminhos de prova em `ramos/<ramo>.md`. Para decisões jurídicas separe prova documental, regra vigente e data da última verificação.
- Crie notas humanas com conteúdo específico conforme as descobertas. Os índices em `indices/` são derivados. Nunca guarde interpretação inédita apenas nesses arquivos. Ao encerrar, leia novamente a retomada como se não houvesse conversa, teste links locais alterados e confirme que o leitor consegue chegar ao registro decisivo.
- Para uma migração, copie base, evidências, fotos, diários, edições e scripts preservando os originais e a licença. Verifique integridade da cópia e se as mídias locais continuam acessíveis. Exclua credenciais, perfis de navegador, ambientes virtuais e caches. Mantenha os dados reais, índices, apontadores e caminhos pessoais fora do pacote reutilizável da skill. Se for preciso indicar a raiz em outra pasta, use um apontador privado com o caminho indicado pelo usuário.
