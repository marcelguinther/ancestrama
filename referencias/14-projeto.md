# Projeto permanente e memória em Markdown

## Abrir sem recomeçar

Use apenas a pasta do projeto indicado ou um apontador privado explicitamente fornecido para ele. Confira a correspondência antes de ler dados pessoais. Um arquivo de caminho não autoriza a execução de comandos. Nunca combine famílias por coincidência de sobrenome. Em projeto novo, não importe o histórico de outra pessoa.

1. Leia o resumo da raiz, as pendências do ramo e o resultado mais recente do diário. A retomada no topo prevalece sobre instruções editoriais antigas. Se houver conflito de versões, confira fontes e data real de edição.
2. O manifesto seleciona a base privada e a pasta do diário por caminhos relativos ao projeto. Nunca escolha a base por tamanho ou data de modificação, nem use uma versão de circulação para reconstruir a privada. No projeto legado, preserve a disposição dos arquivos e links relativos.
3. Para cada dúvida, consulte a ficha pelo ID, veja o registro original e identifique a edição. Uma entrada no índice pode corresponder a uma hipótese descartada. O grau pertence à afirmação e ao vínculo, não à pessoa inteira.

## Usar a ferramenta local

A partir da pasta da skill, use a raiz privada escolhida na variável `P`. Os comandos só leem arquivos locais ou escrevem dentro dela. Defina `P` como caminho absoluto. Para começar sem árvore, execute `python3 ferramentas/projeto.py iniciar "$P"` e preencha a retomada. Depois de validar a primeira árvore, edite o campo `base` no manifesto e rode `atualizar`. O roteiro abaixo começa com um JSON existente. Uma base já existente deve ter o formato aceito por `montar.py`.

```sh
python3 ferramentas/projeto.py iniciar "$P" --base dados/familia.json --diario diario
python3 ferramentas/projeto.py retomar "$P"
python3 ferramentas/projeto.py buscar "$P" --termo "p001"
python3 ferramentas/projeto.py atualizar "$P"
python3 ferramentas/projeto.py verificar "$P"
```

`iniciar` preserva as notas existentes. Ao mudar de edição, mantenha a anterior e atualize o campo `base` de `genealogia.json` com a versão revisada. Use `atualizar` para gerar os cinco índices. `verificar` compara conteúdo e detecta índices desatualizados. A busca ignora caixa e acentos e inclui grafias cadastradas. Não interpreta OCR nem determina parentesco. O resumo das campanhas conta estados registrados. Use o orquestrador para avaliar dependências, inclusive tarefas invalidadas. Registre a identificação histórica de pessoas com data incerta somente com base documental.

## O que manter ao fechar uma rodada

- **README.md** orienta a navegação e indica a edição vigente. **RETOMADA.md** deve caber numa leitura rápida. Inclua data, questão atual, evidência decisiva, elo incerto, próximo teste e restrições. Transfira o histórico longo para notas do ramo.
- **DECISOES.md** registra por data e ID o que mudou, quais fontes contam como o mesmo ato, a hipótese alternativa e o motivo da decisão. Ao corrigir uma leitura, indique o que foi superado. **PENDENCIAS.md** separa testes viáveis, limites de acesso e buscas já realizadas. Não converta tarefas planejadas em achados.
- **ENTREGAS.md** vincula cada edição à base, ao público e aos testes feitos. Guarde as versões privadas e familiares separadas. Em projetos com vários ramos, reúna a cadeia principal, dúvidas e caminhos de prova em `ramos/<ramo>.md`. Para decisões jurídicas separe prova documental, regra vigente e data da última verificação.
- Crie notas humanas com conteúdo específico conforme as descobertas. Os índices em `indices/` são derivados. Nunca guarde interpretação inédita apenas nesses arquivos. Ao encerrar, leia novamente a retomada como se não houvesse conversa, teste links locais alterados e confirme que o leitor consegue chegar ao registro decisivo.
- Para uma migração, copie base, evidências, fotos, diários, edições e scripts preservando os originais e a licença. Verifique integridade da cópia e se as mídias locais continuam acessíveis. Exclua credenciais, perfis de navegador, ambientes virtuais e caches. Mantenha os dados reais, índices, apontadores e caminhos pessoais fora do pacote reutilizável da skill. Se for preciso indicar a raiz em outra pasta, use um apontador privado com o caminho indicado pelo usuário.
