# Contrato de dados da edição 3

A [amostra completa](../../../exemplo/familia.json) funciona sem consulta externa. Use UTF-8. A raiz do JSON contém titulo, raiz, pessoas, documentos, lugares, livro e capa opcional. Use IDs curtos, opacos e sem dados pessoais. Uma base mínima pode começar assim.

```json
{"raiz":"p1","pessoas":[{"id":"p1","nome":"Pessoa de exemplo","vivo":true}]}
```

Os campos obrigatórios são `raiz` e `pessoas`, com `id` e `nome` em cada ficha. Omita os campos opcionais desconhecidos. Evite preencher com texto inventado ou `null`. Use IDs únicos em cada coleção. O diagrama suporta uma referência `pai` e uma `mae` por pessoa. Registre vínculos adicionais ou de outra natureza em fatos e notas com a devida fonte, sem atribuir um papel incorreto para preencher o desenho. Vínculos usam IDs, nunca posições de lista.

| Objeto | Conteúdo |
|---|---|
| Pessoa | id, nome, pai, mae, conjuges, nasc, morte, fatos, resumo, foto, duvidas, grafias, nome_paralelo e origem |
| Evento | ano numérico, lugar por ID, texto literal ou explicativo, docs em lista e nivel opcional |
| Ligação | ligacao_pai e ligacao_mae com nivel, docs e porque |
| Lugar | id, nome, lat, lon e nota com alcance e jurisdição histórica |
| Documento | id, titulo, pessoas, pais_nome do acervo, onde, lido, transcricao, explicacao, credito, imagem, link, informantes |
| Capítulo | titulo, periodo, texto como lista de parágrafos, pessoas, fontes, imagem e legenda |

Use provado para ligação sustentada por documento citado, familia para relato, certo para confirmação com documento ou justificativa, provavel para convergência incompleta e pista para hipótese. Descreva no campo porque o elemento discriminante e o conflito remanescente. Em caso de duas possibilidades incompatíveis, mantenha as alternativas no texto de dúvidas até resolver o vínculo.

### Evidência de parentesco

Uma ligação `certo` exige pelo menos um documento existente em `docs` ou uma justificativa não vazia em `porque`. Sem isso, cite a fonte, explique a confirmação ou reduza o nível antes de gerar. Se o documento listar pessoas e não incluir filho nem ascendente, confira o aviso. O verificador confere referências, sem julgar o mérito da justificativa ou o teor do ato. Por exemplo, o casamento dos pais pode listar o pai sem provar a filiação do filho.

Na edição familiar, ao retirar qualquer documento de uma ligação ou evento, a oficina omite `porque` e reduz `provado` ou `certo` a `pista`, salvo quando as afirmações revistas permanecem integralmente sustentadas por citações visíveis. Na matriz privada, confira a razão da retirada e reavalie a prova antes de compartilhar.

### Certeza de um evento

Em `nasc`, `morte` ou cada item de `fatos`, o campo opcional `nivel` aceita os mesmos cinco valores das ligações. Ele vale para o evento inteiro. Se a data e o local tiverem forças distintas, registre o nível mais fraco e explique a diferença em `texto`. Só classifique com fundamento na fonte. Sem o campo, a ficha permanece sem rótulo. Não preencha bases antigas em massa.

Para `provado`, cite a fonte em `docs`. Para `certo`, cite a fonte ou explique a confirmação em `texto`. Uma confirmação apoiada somente em texto mantém o nível. A edição integral conserva os dados. A classificação não se aplica a `origemMapa`.

### Por que sabemos disso?

Em `nasc`, `morte`, cada fato e cada ligação, a lista opcional `afirmacoes` identifica o que cada trecho sustenta. Em uma ligação use `vinculo`. Em um evento, use `data`, `local` ou `fato`, uma vez por campo. Exemplo de nascimento fictício com uma data documentada e um lugar incerto, com o documento `b` cadastrado na matriz.

```json
{
  "ano": 1891, "nivel": "pista", "docs": ["b"],
  "afirmacoes": [
    {"campo": "data", "texto": "6 de maio de 1891", "nivel": "provado",
     "motivo": "O termo identifica a pessoa e dá a data completa.",
     "citacoes": [{"doc":"b", "papel":"apoio", "origem":"ato-18",
       "trecho":"nascida a seis de maio de 1891", "localizador":"Livro 2, folha 18"}]},
    {"campo":"local", "texto":"Vale", "nivel":"pista", "citacoes":[],
     "motivo":"Só se conhece a residência.", "proximo":"Conferir a naturalidade no casamento."}
  ]
}
```

Inclua cada `doc` em `docs`. Registre o papel como `apoio`, `contraria` ou `contexto`. Use a mesma `origem` nas reproduções do mesmo ato. Registre o `informante` se conhecido. Explique a objeção em `motivo`. Uma confirmação exige apoio, e a quantidade de cópias jamais aumenta a certeza. O nível geral deve respeitar as dúvidas restantes.

Marque `revisado_circulacao: true` somente após conferir a conclusão, a justificativa, o próximo passo e todos os trechos. A família só recebe uma afirmação revista com todas as citações permitidas. Origem e informante das citações ficam na matriz. O editor e as propostas reabrem leituras afetadas quando a fonte ou o dado correspondente muda. Reveja as marcadas com `rever: true`, compare a versão anterior e registre o motivo da nova conclusão. Se editar JSON à mão, faça essa revisão explicitamente. A ficha do leitor e o PDF exibem as afirmações permitidas com seus localizadores.

### Quem deu a informação

Use a lista opcional `informantes` do documento para separar as afirmações. Neste exemplo fictício de um óbito, o declarante presenciou a morte e ouviu de terceiros a informação sobre o nascimento.

```json
{
  "id": "obito-joao",
  "titulo": "Óbito fictício de João",
  "informantes": [
    {"sobre": {"pessoa": "joao", "campo": "morte"}, "informante": "raul", "conhecimento": "direto"},
    {"sobre": {"pessoa": "joao", "campo": "nasc"}, "informante": "raul", "conhecimento": "indireto"}
  ]
}
```

- Em `sobre`, use o ID de uma pessoa cadastrada e o campo `nasc`, `morte`, `ligacao_pai` ou `ligacao_mae`. Cite o documento em `docs` da afirmação correspondente.
- Use exatamente um de `informante` (ID cadastrado ou `desconhecido`) e `informante_nome` (nome de quem não tem ficha). Em `conhecimento`, use `direto`, `indireto` ou `desconhecido`. O último é o padrão. A falta de identificação não demonstra origem comum nem independência.
- Quando documentos distintos citados para a mesma afirmação têm o mesmo informante conhecido como única origem identificada, confira o aviso antes de tratá-los como independentes. Nomes sem ficha são comparados ignorando caixa e espaços extras. Podem ser homônimos. O aviso omite o nome e não altera o nível.
- A lista não aparece nas fichas. Fica nos dados internos do HTML privado integral e sai inteira da edição familiar. Uma afirmação sobre pessoa reservada retira o documento da circulação. Se a pessoa apenas prestou a informação sobre outra, sai a lista e o documento pode permanecer. Não inclua o declarante em `pessoas` apenas por ter dado a informação. Confira se nome ou identificação ainda aparecem em textos livres, transcrições e imagens.

### Nomes e lugares

Em grafias registre nome, tipo e doc. Em nome_paralelo registre nome, tipo documentado ou possivel e docs. No segundo caso a referência sustenta a pista e a ficha deve dizer o que falta. Em origem, codigo é uma sigla de duas letras. A nota e docs determinam a interpretação da bandeira. Um ponto no mapa representa o local cadastrado. Para região imprecisa explique a aproximação ou omita as coordenadas.

O mapa usa contornos terrestres de [Natural Earth, escala 1:110 milhões](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/), convertidos para SVG em projeção equirretangular. Os [termos de uso](https://www.naturalearthdata.com/about/terms-of-use/) indicam domínio público. O desenho não representa fronteiras históricas.

## Circulação

Marque vivo como booleano. Sem indicação, a ferramenta reserva pessoas sem morte, evidência histórica ou nascimento há pelo menos 110 anos. Um texto de óbito sem confirmação explícita, sozinho, mantém a reserva. Uma morte ou idade marcada como pista, provável ou relato familiar, sozinha, não libera a ficha. Confira exceções manualmente. Indique o fundamento em evidencia_historica. Exclua da cópia familiar qualquer dado não destinado ao público. Documentos ligados a pessoas reservadas saem da edição, inclusive por citação na ficha ou no vínculo com o ascendente reservado. Lugares citados só em dados reservados também saem. Todos os arquivos locais de imagem devem ficar sob a pasta do JSON. Formatos aceitos incluem JPEG, PNG, GIF e WebP. Só marque revisado_circulacao após avaliar a imagem inteira, metadados e destino dos links. O filtro da edição familiar seleciona os campos previstos no modelo e remove metadados extras das fichas. Use `privado: true` em uma pessoa que precise de reserva, ou em documentos, capítulos, lugares e fatos que devam sair. Confira todos os campos de texto e locais, inclusive os dados de terceiros que possam estar neles. Não use a pasta da skill como acervo.

## Conferência local

Em **Editar dados**, use **Aplicar alterações** e examine os avisos. O editor permite alterar apenas parte dos campos da matriz. Para avaliar um JSON já preparado, selecione-o em **Abrir projeto** com suas imagens. Troque o público, verifique o recorte e siga o [guia de entrega](15-entrega.md). O exemplo usa o mesmo formato da matriz privada. Não use o livro de circulação como matriz.

## Grafias reservadas anteriores

A matriz privada pode trazer `grafias_reservadas_anteriores`, uma lista de textos mantida após correções. Preserve essa lista nas revisões. O filtro da edição familiar também compara essas grafias com textos e links. A lista não integra livros nem contextos de consulta. Confira menções mais antigas, imagens e legendas manualmente. Projetos anteriores podem não registrar todas as mudanças. Para essa matriz use ferramentas da 4.1 ou posteriores que reconheçam o campo.
