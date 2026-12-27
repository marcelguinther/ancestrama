# Quando chega uma foto, uma correção ou uma nova versão

## Reconciliação privada

1. Leia a fonte de dados do projeto e a versão que realmente gerou as entregas. O HTML de circulação pode ter descartado nomes e referências. Nunca reconstrua a base privada por ele. Guarde o original novo, inclusive verso se disponível, com acesso privado e ID estável. Agrupe reenvios idênticos. Dois arquivos diferentes também podem ser cópias do mesmo ato, como talão, certidão, índice e foto. Registre um identificador do ato comum. Separe testemunhos independentes de transcrições repetidas.
2. Faça transcrição conservadora e leitura interpretada separadas. Confira frente, verso, contexto, linhas partidas, margens, ressalvas, colunas, dobras e selos. Registre a função de cada pessoa e a quem uma expressão coletiva se aplica. Diferencie nascimento, lavratura, expedição e casamento mencionado. Leia o número de termo no contexto do evento. Um filho pode declarar o local do casamento dos pais sem informar o dia.
3. Atualize cada vínculo que o documento realmente sustenta. Conserve a afirmação familiar como tal, mesmo depois de acrescentar prova documental. Quando a pessoa diz “sim” a várias perguntas, valide só o que ficou inequívoco. Não invente local ou nacionalidade de outro parente. Preserve a versão rival, as fontes e a razão da mudança. A divergência pode estar só na identificação do imigrante.
4. Reabra a decisão afetada e confira a lista de invalidados. Compare as duas versões privadas. Revise também texto livre, sumário, legenda, mapa, linha do tempo, painel de dúvidas, capa, anexos e relatórios sem IDs. Troque afirmações superadas como “ainda não conhecemos os pais” por fonte e alcance. Não transforme toda confirmação em prova de nacionalidade.

## Se o nome parece traduzido

Registre por evento a forma literal no corpo do ato, a assinatura do próprio interessado quando houver, o idioma, a leitura do índice e a forma de exibição. Separe o pai do filho homônimo. Uma tradução feita no país de destino não revela automaticamente a grafia do nascimento. A forma em latim também pode ser convencional. Um prenome igual em dois idiomas não precisa ter sido traduzido. Não retrotraduza a árvore. Guarde hipóteses em `variantes_busca`, fora da transcrição. Compare com o original da terra natal, passaporte ou assinatura vinculada à mesma pessoa.

Use `python3 ferramentas/variantes.py "João" "Müller" --idioma de --idioma la --idioma pl --idioma ru` com idiomas pertinentes. O repertório é inicial. Use `--forma` para acrescentar grafias efetivamente lidas ou hipóteses rotuladas no diário. Confira a transliteração de sobrenomes com exemplos locais. Cruze nomes do casal, patronímicos, variantes femininas, testemunhas e profissão. Preserve os sinais diacríticos na apresentação.

## Verificação de uma edição

Use caminhos privados e um arquivo de dados por edição. A ferramenta compara o texto de cada capítulo com o PDF na ordem dos parágrafos, via `pdftotext` (necessário para `--pdf`), e compara a ordem, fontes, texto e IDs com o bloco de dados do HTML. Use `--exigir` só para documentos que precisam constar do livro. Se a ficha exige imagem, confere os bytes no HTML. Repita `--anexo` e `--restrito` quando necessário.

```sh
python3 ferramentas/reconciliar.py revisada.json --anterior anterior.json --anexo foto.jpg --anexo reenvio.jpg --html privada.html --pdf privado.pdf --exigir DOC1
python3 ferramentas/reconciliar.py familia.json --compartilhar --html Familia.html --pdf Familia.pdf --restrito "Nome reservado aqui"
```

Para o filtro padrão, use `--compartilhar` com a base original. Para uma transformação personalizada, compare com o JSON final da edição sem repetir o filtro. Um alerta pode ser divisão de página legítima. Inspecione em vez de ignorar. O programa não atesta o sentido da prosa, o parentesco, imagens no PDF, grafias aproximadas ou ausência de dados pessoais.

## Entrega em celular

- Em árvore extensa, reserve o círculo à ascendência e ligue irmãos, cônjuges e filhos por listas com nomes de referência. Reconcile IDs únicos, repetições por ancestral comum e fichas sem vínculo. Use cores por ramo, marca textual de geração e tipos de linha por certeza. Bandeiras seguem a origem citada ou localização atual rotulada. Não projetar país de um antepassado nos descendentes. Mencione a jurisdição histórica e se um ponto representa apenas uma região. Rotas esquemáticas não são trajetos de navios.
- Para um pôster, prefira uma só página vetorial, texto pesquisável e imagens reais com crédito. Para o livro, escolha coluna única, sumário com links, legenda e fontes por capítulo. Renderize capa, páginas densas, fim e anexos. Verifique zoom, quebras, disposição, alcance dos links e leitura offline em tela estreita e larga. Conte páginas e capítulos separadamente. Se uma foto integral for solicitada, valide a imagem da edição privada no arquivo entregue, não apenas o texto ou a referência. Identifique ilustrações. Não gere retratos de antepassados como documentos.
- Antes de circular, remova ou reescreva trechos pessoais inclusive em fichas de falecidos, imagens, OCR, comentários, mapas, links, nomes de arquivo e metadados. Use resumo seguro com referência própria para uma certidão de vivo. Nunca apenas cubra os dados visualmente. Confira também o JSON embutido, anexos e texto extraível. Entregue primeiro o PDF familiar claramente distinguido da edição privada. Não envie a terceiros sem autorização.
