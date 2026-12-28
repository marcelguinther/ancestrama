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

Para escolher o acervo por época e lugar, siga as [fontes brasileiras](fontes-brasil.md). Em livros brasileiros, consulte também proclamas, dispensas, traslados e averbações. Para registros estrangeiros, procure topônimos nas línguas locais, paróquias vizinhas e arquivos sucessores. Uma fronteira política posterior não determina como a pessoa se identificava. Listas escolares, associações e imprensa ajudam quando há vínculo nominal testável. Prefira acervos públicos, diocesanos e catálogos institucionais. Registre quais realmente abriu.

## Leitura

Compare o traço na palavra difícil com outras ocorrências do mesmo escrivão. Verifique título do livro, coluna, numeração, frente e verso e anotações laterais. Em alfabetos diferentes, transcreva primeiro os caracteres visíveis. Marque lacunas com colchetes. Confira patronímico, desinência feminina, nomes compostos e calendário civil antes de eliminar um candidato. Preserve datas originais e indique a convenção de qualquer conversão.

## Ferramentas locais

Execute na pasta de ferramentas ou use o caminho completo. Defina `P` como o caminho absoluto da pasta privada. Adapte os caminhos de exemplo ao manifesto. Guarde índices e diários em diretórios privados do projeto. O índice de nomes desta edição tem formato próprio. Use um arquivo novo ao migrar.

~~~sh
python3 variantes.py João Müller --idioma de --idioma pl --idioma ru
python3 grafias.py Müller --duas --max 30
python3 buscar_texto.py "$P/transcricoes" Müller --grafias --max 60
python3 nomes.py montar "$P/dados/familia.json" --lista "$P/nomes-v3.json"
python3 nomes.py anotar "João do Vale" --quem joao --forma "Joannes do Vale" --lista "$P/nomes-v3.json"
python3 nomes.py quem "Joannes do Vale" --lista "$P/nomes-v3.json"
python3 nomes.py texto "$P/transcricoes" --lista "$P/nomes-v3.json"
export ANCESTRAMA_DIARIO="$P/diario"  # confira o caminho no manifesto
python3 diario.py ja Porto 1907
python3 diario.py pagina "Livro B" 17 "Duas grafias na mesma folha"
python3 diario.py busca Porto casamento 1907 --leu "Livro B, fl. 17" --quem "João" --achou "Assinatura localizada"
~~~

Ao trocar de projeto, remova a variável de ambiente com `unset ANCESTRAMA_DIARIO GENEALOGIA_DIARIO` (inclui o nome antigo). Na pasta do projeto, sem essa variável, o diário é localizado pelo manifesto.

Os exemplos acima são fictícios. Arquivos TXT usam UTF-8 e quebra de formulário para separar páginas. Confira cada ocorrência na imagem. Ao relatar um resultado negativo, documente um controle positivo, os volumes lidos e as limitações de cobertura. Índice incompleto ou acesso restrito mantém a questão aberta.
