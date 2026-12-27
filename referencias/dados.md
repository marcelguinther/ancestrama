# Contrato de dados da edição 3

A [amostra completa](../exemplo/familia.json) funciona sem consulta externa. Use UTF-8. A raiz do JSON contém titulo, raiz, pessoas, documentos, lugares, livro e capa opcional. Use IDs curtos, opacos e sem dados pessoais. Uma base mínima pode começar assim.

```json
{"raiz":"p1","pessoas":[{"id":"p1","nome":"Pessoa de exemplo","vivo":true}]}
```

Os campos obrigatórios são `raiz` e `pessoas`, com `id` e `nome` em cada ficha. Omita os campos opcionais desconhecidos. Evite preencher com texto inventado ou `null`. Use IDs únicos em cada coleção. O diagrama suporta uma referência `pai` e uma `mae` por pessoa. Registre vínculos adicionais ou de outra natureza em fatos e notas com a devida fonte, sem atribuir um papel incorreto para preencher o desenho. Vínculos usam IDs, nunca posições de lista.

| Objeto | Conteúdo |
|---|---|
| Pessoa | id, nome, pai, mae, conjuges, nasc, morte, fatos, resumo, foto, duvidas, grafias, nome_paralelo e origem |
| Evento | ano numérico, lugar por ID, texto literal ou explicativo e docs em lista |
| Ligação | ligacao_pai e ligacao_mae com nivel, docs e porque |
| Lugar | id, nome, lat, lon e nota com alcance e jurisdição histórica |
| Documento | id, titulo, pessoas, pais_nome do acervo, onde, lido, transcricao, explicacao, credito, imagem, link |
| Capítulo | titulo, periodo, texto como lista de parágrafos, pessoas, fontes, imagem e legenda |

Use provado para ligação sustentada por documento citado, familia para relato, certo para confirmação identificada na justificativa, provavel para convergência incompleta e pista para hipótese. Descreva no campo porque o elemento discriminante e o conflito remanescente. Em caso de duas possibilidades incompatíveis, mantenha as alternativas no texto de dúvidas até resolver o vínculo.

Em grafias registre nome, tipo e doc. Em nome_paralelo registre nome, tipo documentado ou possivel e docs. No segundo caso a referência sustenta a pista e a ficha deve dizer o que falta. Em origem, codigo é uma sigla de duas letras. A nota e docs determinam a interpretação da bandeira. Um ponto no mapa representa o local cadastrado. Para região imprecisa explique a aproximação ou omita as coordenadas.

O mapa usa contornos terrestres de [Natural Earth, escala 1:110 milhões](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/), convertidos para SVG em projeção equirretangular. Os [termos de uso](https://www.naturalearthdata.com/about/terms-of-use/) indicam domínio público. O desenho não representa fronteiras históricas.

## Circulação

Marque vivo como booleano. Sem indicação, a ferramenta reserva pessoas sem morte, evidência histórica ou nascimento há pelo menos 110 anos. Confira exceções manualmente. Indique o fundamento em evidencia_historica. Exclua da cópia familiar qualquer dado não destinado ao público. Documentos ligados a pessoas reservadas saem da edição. Todos os arquivos locais de imagem devem ficar sob a pasta do JSON. Formatos aceitos incluem JPEG, PNG, GIF e WebP. Só marque revisado_circulacao após avaliar a imagem inteira, metadados e destino dos links. O filtro da edição familiar seleciona os campos previstos no modelo e remove metadados extras das fichas. Use `privado: true` em uma pessoa que precise de reserva, ou em documentos, capítulos, lugares e fatos que devam sair. Confira todos os campos de texto e locais, inclusive os dados de terceiros que possam estar neles. Não use a pasta da skill como acervo.

## Conferência local

~~~sh
python3 -B ferramentas/montar.py exemplo/familia.json --so-conferir
python3 -B -m unittest discover -s testes -p 'teste*.py'
python3 -B ferramentas/entregar.py exemplo/familia.json ../ensaio-novo --compartilhar
~~~

O HTML contém o PDF da mesma edição. A árvore da tela permite selecionar outra pessoa como ponto de partida. O PDF reúne a ascendência em uma página radial vetorial ampliável. A busca do HTML alcança também as fichas de colaterais. Para incluir todas as fichas no PDF, informe fichas_pdf como verdadeiro. Elas também aparecem na ausência de capítulos. Use o roteiro de revisão em [Entrega](15-entrega.md).
