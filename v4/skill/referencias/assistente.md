# Propostas para revisão humana

## Preparar o recorte

Se pretende continuar em outra sessão, salve o projeto privado **antes** de criar o contexto. Confira o download. Uma nova gravação muda a revisão. Abra **Assistente** sem alterações pendentes, selecione uma pessoa ou fonte e marque apenas os campos necessários. Escreva a pergunta. Acrescente cobertura e teste discriminante se ajudarem. Use **Conferir contexto** e examine o JSON inteiro, inclusive ID e texto livre, antes de **Baixar contexto**. Ele é privado. Abrir uma nova demonstração cria outro projeto.

Em **Fonte para leitura cega**, faça uma pergunta neutra. A oficina usa um código temporário no lugar do ID e omite os campos da ficha, cobertura e teste. A imagem fica fora do JSON. Só trabalhe com o trecho ou imagem autorizado separadamente. Sem esse material, mantenha a leitura em aberto. Preserve o código recebido, sem tentar descobrir o registro pela posição.

## Responder

Responda à pergunta com o alcance da prova. Separe o que está na ficha daquilo que você leu na imagem. Se a correção se sustenta, devolva uma proposta JSON separada. Copie exatamente `versao`, `projeto`, `revisao`, `operacao`, `colecao` e `id` do contexto. Acrescente somente `campos`, com os textos novos inteiros, e `justificativa`, com motivo e referência. Este exemplo fictício reformula uma leitura já fornecida. Os identificadores de projeto e revisão são ilustrativos.

```json
{
  "versao": 1,
  "projeto": "1234567890abcdef1234567890abcdef",
  "revisao": "abcdef1234567890abcdef1234567890",
  "operacao": "editar",
  "colecao": "documentos",
  "id": "livro-1907",
  "campos": { "lido": "Margem com Joannes e assinatura com João." },
  "justificativa": "Acervo fictício do Sul, livro B, folha 17. A leitura fornecida distingue as duas grafias."
}
```

- `editar` permite `nome` e `resumo` em `pessoas`. Em `documentos`, permite `titulo`, `onde`, `lido`, `transcricao` e `explicacao`.
- `leitura-cega` aceita somente `transcricao` e `lido` de `documentos`.
- Limite de 32 mil unidades UTF-16 por texto e 256 KiB no JSON de resposta. Uma proposta trata um registro. Campos omitidos permanecem intactos. Restrinja a proposta ao pedido. Sem contexto identificado, entregue o texto sugerido e as lacunas. Não invente identificadores, uma revisão ou prova.

## Conferir

Em **Revisar proposta**, abra o JSON ou cole o texto sem cercas de Markdown. **Conferir diferenças** mostra a ficha, a justificativa e cada valor anterior e novo. Compare o alvo e os campos com o pedido original, inclusive se a ferramenta aceitar outros campos. Confronte a evidência e o efeito sobre terceiros. Se o projeto ou a revisão mudou, solicite um novo recorte. Não troque identificadores para contornar um conflito.

A pessoa responsável escolhe **Aplicar proposta** ou fecha o painel para descartar. Aplicar altera a sessão e exige nova revisão da edição. Registre os motivos nas notas e salve outra cópia privada. Uma [edição vinculada](15-entrega.md) exige nova revisão externa para alterar a matriz. Nesse caso entregue a proposta em separado. Nenhuma resposta autoriza circulação ou gravação automática.

## Adaptador opcional

Para ambientes CommonJS, [adaptador.cjs](../scripts/adaptador.cjs) expõe o núcleo de dados. A oficina funciona sem ele. O exemplo roda na pasta extraída da skill com Node 24, sem instalar módulos. Usa só a demonstração e devolve um contexto privado em memória.

```js
const { Projeto, Nucleo, Busca, Agente } = require('./scripts/adaptador.cjs');
async function demonstrar() {
  const projeto = await Projeto.novo(require('./exemplo/familia.json'));
  const relatorio = Nucleo.conferir(projeto.dados);
  const fichas = Busca.quem(projeto.dados.pessoas, 'Joannes');
  const contexto = Agente.contexto(projeto, {
    colecao: 'documentos', id: 'livro-1907', campos: ['onde', 'lido'],
    pergunta: 'Como distinguir a margem da assinatura na leitura fornecida?'
  });
  return { projeto, relatorio, fichas, contexto };
}
```

Chame `await demonstrar()` dentro de uma função assíncrona. Para um projeto já salvo, use `await Projeto.abrir(arquivos, somaExterna)` com a lista de objetos `File` autorizados e a soma do perfil declarativo quando aplicável. Passe o projeto completo a `Agente.revisar(projeto, proposta)` para preservar a proteção de perfil. O retorno contém `dados` em cópia, `diferencas` e `avisos`. Deixe a aplicação e a geração dos livros para a oficina com revisão humana.

Use `Nomes.montar(projeto.dados)` para obter o índice v3 e `Memoria.consultar(projeto, lugar, ano)` para examinar a cobertura. Antes de distribuir um lote, obtenha `canais = Campanhas.suspensoes(campanhas)` com uma lista de pares `{fila, registros}` de todo o projeto. Passe esse resultado a `Campanhas.decidir(fila, registros, limite, ramo, canais)` e a `Campanhas.registrar(fila, registros, entrada, canais)` para respeitar as suspensões. A [consulta por expressão regular](busca.md) requer um navegador com Worker local. Em `Nomes.localizar`, especifique `motorRegex: 'python'` para reproduzir o padrão da interface. A API mantém `'javascript'` quando o parâmetro é omitido.
