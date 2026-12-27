# Ancestrama

**Sua história, geração por geração.**

Ancestrama é uma skill de IA para pesquisa genealógica. Ela compara certidões e relatos, mostra quais fontes sustentam cada parentesco e transforma a pesquisa em uma árvore interativa e um livro em PDF.

Na margem do livro de casamento aparece *Joannes*. No rodapé, o noivo assinou *João*. São duas pessoas? No [exemplo fictício](exemplo/familia.json), as duas grafias pertencem ao mesmo ato. Já a identidade da avó continua em aberto. Duas vizinhas tinham o mesmo nome.

Você pode começar com uma foto, um relato ou uma árvore em andamento. Para cada dúvida, a Ancestrama indica o próximo registro que pode ajudar a resolvê-la.

## Um livro para ler no celular

O [modelo Atlântico](DESIGN.md) abre pela capa azul. O sumário leva ao capítulo escolhido. Busque uma pessoa pelo nome ou por uma grafia alternativa, percorra os ramos por cor e abra as fontes de cada vínculo. A árvore radial no PDF pode ser ampliada sem perder a nitidez do texto.

<p><img src="exemplo/capa.png" width="240" alt="Capa da história fictícia da família do Vale"> <img src="exemplo/arvore.png" width="430" alt="Árvore radial fictícia com uma ligação tracejada entre Eva e Luzia"></p>

| Se você quer… | Peça ao agente |
|---|---|
| Ler uma certidão | “Transcreva o trecho sobre os pais. Marque o que estiver ilegível e separe a leitura da interpretação.” |
| Distinguir homônimos | “Compare estes dois casamentos. Monte uma cronologia para cada candidato e procure o que contradiz a hipótese de serem a mesma pessoa.” |
| Continuar uma pesquisa | “Retome a pasta que indiquei. Quais vínculos vêm de relatos e quais têm documentos? Escolha a próxima busca e explique por quê.” |
| Preparar um livro | “Gere uma edição para a família com árvore interativa, mapa dos locais conhecidos e fontes por capítulo. Separe o que exige revisão antes de compartilhar.” |

## Como usar a Ancestrama

1. Baixe e extraia o pacote. A pasta deve se chamar `ancestrama` e conter [SKILL.md](SKILL.md) diretamente. Se o download do GitHub acrescentou um sufixo como `-main` ou o número da versão, renomeie a pasta para `ancestrama`.
2. Instale a pasta no diretório de skills do agente. Em um ambiente sem instalação de skills, abra a pasta como contexto e peça ao agente para ler `SKILL.md` e seguir os guias vinculados. Se ele só aceitar texto, forneça as instruções e os trechos necessários.
3. Experimente com os dados fictícios antes de usar documentos pessoais.

> Use `$ancestrama` e analise apenas o exemplo incluído. Por que João e Joannes aparecem na mesma ficha? Quem poderia ser a mãe de Eva? Cite as fontes disponíveis e explique qual documento falta. Não pesquise na internet.

Depois, indique uma pasta **privada e separada** para sua própria família. Em pesquisas contínuas, o agente pode manter um diário, as decisões e as pendências em Markdown. O [guia de projeto](referencias/14-projeto.md) explica como iniciar sem uma árvore pronta.

### Já tem uma pesquisa em andamento?

Mantenha a pasta privada e o manifesto `genealogia.json`. Peça à Ancestrama para retomar esse projeto e atualizar os índices. Ela reconhece os dois formatos de índice anteriores e preserva as notas manuais.

## Qual modelo usar?

Segundo o autor, a skill foi validada com **GPT-6.3 Astra**. Você pode usar qualquer modelo que consiga seguir as instruções, sem depender de um provedor específico. Para comparar muitos registros, lidar com grafias históricas ou resolver conflitos de identidade, prefira modelos mais potentes, com bom raciocínio e contexto longo. Para manuscritos, escolha um modelo com visão e confira a leitura na imagem original.

O agente precisa de acesso aos recursos que você quer usar. A consulta de arquivos online depende de navegação e das permissões do acervo. A geração de arquivos requer execução local ou um ambiente equivalente. Os scripts não chamam APIs de IA. Os testes automatizados verificam as ferramentas locais e não medem a precisão de cada modelo.

## Experimente sem IA

Na pasta da skill, com **Python 3.10 ou superior**, execute os comandos abaixo. A validação e a árvore HTML usam apenas a biblioteca padrão. No Windows, você pode substituir `python3` por `py -3`.

```sh
python3 -B ferramentas/montar.py exemplo/familia.json --so-conferir
python3 -B ferramentas/montar.py exemplo/familia.json ../arvore-demo.html --compartilhar
```

Abra `arvore-demo.html` no navegador, digite **Joannes** no campo **Procurar alguém** e pressione Enter. Abra a referência do casamento na ficha de João. O arquivo funciona offline.

Para gerar também o PDF, instale Chrome, Chromium ou Edge e escolha uma pasta de saída que ainda não exista.

```sh
python3 -B ferramentas/entregar.py exemplo/familia.json ../livro-demo --compartilhar
```

O resultado será `Familia.pdf` e `Familia.html` com o mesmo PDF incorporado. Para configurar o navegador, a impressão opcional com Playwright ou a verificação com Poppler, consulte o [guia de entrega](referencias/15-entrega.md).

## Antes de compartilhar

- Mantenha certidões, fotos, índices, diários e arquivos gerados fora do repositório. Confira as condições de privacidade do serviço de IA antes de enviar qualquer documento.
- A edição familiar oculta fichas de pessoas vivas ou de situação incerta e filtra documentos e mídias. Revise também parentescos visíveis, texto livre, locais, legendas, links, JSON incorporado e PDF. Os vínculos podem identificar alguém mesmo sem o nome.
- Use `--privado-integral` apenas em pasta reservada. O comando preserva os dados pessoais. Nenhuma edição é publicada pelos scripts.

## Formato e limites

O gerador usa o [JSON da skill](referencias/dados.md). O modelo de livro está em português e o diagrama usa os campos `pai` e `mae`. Descreva outros vínculos nas fichas com suas fontes. O gerador não importa GEDCOM diretamente. Os exemplos de variantes linguísticas têm cobertura parcial. Adapte a investigação à época e à comunidade estudada.

Para executar os testes locais com dados fictícios, rode `python3 -B -m unittest discover -s testes -p "teste*.py"`.

Para testar a navegação do exemplo, use Node com playwright-core e Chrome. Em sistemas Unix, depois de instalar o módulo no caminho recomendado e gerar o livro, execute o comando abaixo na pasta da skill. Consulte o [guia de impressão](referencias/15-entrega.md) se precisar configurar o navegador.

~~~sh
NODE_PATH="$HOME/.local/share/ancestrama/runtime/node_modules" node testes/leitura.cjs ../livro-demo/Familia.html
~~~

## Licença

A [licença MIT](LICENSE) permite usar, modificar e redistribuir a skill, inclusive em produtos e serviços comerciais. Ao distribuir cópias ou partes substanciais, mantenha o aviso de direitos autorais e o texto da licença. Preserve também os [avisos de terceiros](AVISOS.md) aplicáveis aos componentes que você reutilizar.

A licença da ferramenta não concede direitos sobre as fotos, certidões, relatos e demais dados que cada família fornece. Os arquivos HTML gerados incluem a licença do código da interface em um comentário, separado do conteúdo da pesquisa.

**Autoria da skill** · Marcel Guinther Silveira Barbosa
