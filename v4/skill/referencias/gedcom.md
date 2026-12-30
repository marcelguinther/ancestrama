# Importar GEDCOM offline

Na oficina, selecione um arquivo GEDCOM em **Importar GEDCOM**. Confira as pessoas, as famílias, as referências resolvidas dentro do arquivo e os campos sem conversão. A **Prévia dos parentescos** mostra as filiações que entram na árvore e aquelas que ficam para revisão em fatos. Se a lista for longa, **Baixar diagnóstico privado** guarda todos os itens em JSON antes da decisão. Escolha a pessoa inicial, confirme a revisão e crie um novo projeto. Use **Salvar projeto** para guardar o ZIP privado. A importação sempre cria outro projeto. Se tiver um projeto aberto com alterações, salve-o antes de iniciar a importação.

A prévia sinaliza coincidências de nome principal sem distinguir acentos, caixa ou espaços repetidos. Ela mantém os IDs e não descarta candidatos. Confira datas, locais, filiação e atos de origem antes de identificar pessoas. Grafias alternativas ainda exigem pesquisa.

Cada registro individual recebe seu próprio ID, inclusive quando dois registros têm o mesmo nome. Os rótulos de fichas sem nome servem para a seleção inicial. As fichas entram reservadas. Reveja nomes e vínculos, compare as afirmações com suas fontes e confira o público antes de gerar qualquer edição de circulação.

## Arquivos aceitos

GEDCOM 5.5.1 e 7.0 em UTF-8, incluindo revisões 7.0.x. Na versão 5.5.1, o cabeçalho deve declarar `CHAR UTF-8`. Aceita arquivo textual com ou sem BOM, até 16 MiB, 200 mil linhas e nível 32. Os identificadores XREF aceitos usam até 128 caracteres ASCII entre os delimitadores `@`, com letras, números, ponto, sublinhado, dois-pontos ou hífen. Arquivos GEDZIP, ANSEL e UTF-16 precisam ser exportados novamente como GEDCOM textual UTF-8.

| Estrutura | Conversão |
| --- | --- |
| `INDI`, `NAME` | Pessoa e nomes alternativos. Os separadores de sobrenome da sintaxe GEDCOM são retirados dos nomes da ficha. Diacríticos e grafias são preservados. |
| `FAM`, `CHIL`, `FAMC`, `FAMS`, `HUSB`, `WIFE` | Ligações entre registros. Uma única filiação compatível pode preencher os lugares de pai e mãe, com grau `pista`. O par indicado pela família e eventual casamento ficam em fatos privados com grau `pista`. O campo de cônjuges pode ser preenchido depois da revisão. |
| `PEDI`, `STAT`, `ADOP` e filiações conflitantes | Adoção, filiações alternativas, estados contestados e papéis incompatíveis ficam em fatos privados a revisar. Uma filiação com extensão `_FREL` ou `_MREL` fica fora da árvore até revisão. |
| Eventos | Nascimento, óbito, batismo, sepultamento, adoção, residência, ocupação, imigração, emigração, censo, naturalização, cremação e eventos genéricos. Casamento, divórcio, noivado, residência e eventos genéricos de família ficam nos fatos dos parceiros indicados. Eventos repetidos de nascimento ou óbito ficam como alternativas em fatos. Eventos e vínculos entram como pistas. |
| `DATE`, `PHRASE`, `PLAC` | Datas literais, expressões de data do 7.0 e localidades sem coordenadas inferidas. Datas incertas, intervalos e calendários não reconhecidos ficam em texto, sem ano numérico. |
| `NOTE`, `SNOTE` | Notas em linha e notas compartilhadas, com `CONT` para novas linhas e `CONC` para concatenação no 5.5.1. As notas compartilhadas ficam como documentos privados do próprio GEDCOM. |
| Fontes, mídia e extensões | Citações, registros de fontes, arquivos de mídia e campos fora da tabela permanecem no GEDCOM original e aparecem nos diagnósticos quando não são convertidos. A oficina opera sem rede e não abre URLs ou caminhos citados pelo arquivo. |

Cada diagnóstico de conversão indica linha, tag e motivo. Referências pendentes, tipos de destino incompatíveis, XREF duplicados, hierarquia inválida e ciclos de filiação interrompem a importação. Em 7.0, `@VOID@` representa ausência de referência e aparece nos diagnósticos. Corrija erros de estrutura na origem e selecione o arquivo novamente.

## Arquivos no ZIP privado

O ZIP inclui `importacao/gedcom/original.ged` com os bytes recebidos, `mapa.json` com a correspondência entre os XREF e os IDs projetados de pessoas e notas compartilhadas, e `relatorio.json` com a versão, a raiz selecionada, o SHA-256 do original e o diagnóstico completo da prévia. Cada referência resolvida indica a linha de origem e a linha do registro de destino no GEDCOM. Os IDs são atribuídos pela ordenação dos XREF em cada coleção e se repetem ao analisar o mesmo conjunto de registros, independentemente da ordem no arquivo ou da raiz selecionada. Uma nova exportação com identificadores alterados é uma nova importação e exige revisão própria.

O índice do projeto verifica a integridade desses arquivos ao reabrir o ZIP. Guarde o ZIP como arquivo de pesquisa privado. O GEDCOM e os relatórios não integram o HTML ou PDF do livro. As edições seguem o [contrato de dados](dados.md) e o [guia de entrega](15-entrega.md).
