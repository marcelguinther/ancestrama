<h1 align="center">
  <img src="assets/ancestrama.png" alt="Ancestrama" width="100%">
</h1>

<p align="center">
  <strong>Sua história, geração por geração.</strong><br>
  Uma skill de IA para investigar suas origens e criar uma árvore genealógica com fontes.
</p>

<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp;
  <a href="exemplo/familia-do-vale.pdf"><strong>Ver o livro em PDF</strong></a> &nbsp;·&nbsp;
  <a href="#como-começar">Como começar</a>
</p>

> **Prévia 4.0 · Beta 3 para testes com dados fictícios.** [Baixe Ancestrama.html](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0-beta.3/Ancestrama.html) e abra o arquivo no navegador, sem instalação ou terminal. [Veja o guia e a skill opcional](v4/README.md). As instruções abaixo são da [versão estável 3.5.0](https://github.com/marcelguinther/ancestrama/tree/main).

## Da primeira pista ao livro da família

**João e Joannes eram a mesma pessoa?** No casamento de 1907 da família fictícia do Vale, o nome na margem era *Joannes*. No rodapé, o noivo assinou *João*. A Ancestrama reúne as duas grafias na mesma ficha e cita a fonte exata, o livro B, folha 17.

<p align="center">
  <a href="exemplo/familia-do-vale.pdf"><img src="exemplo/capa.png" width="19%" alt="Abrir o livro Os caminhos da família do Vale em PDF"></a>
  &nbsp;
  <a href="exemplo/arvore.png"><img src="exemplo/arvore.png" width="73%" alt="Ampliar a árvore radial da família do Vale, com os ramos em cores diferentes"></a>
</p>

<p align="center"><em>Família do Vale · Demonstração fictícia · 6 pessoas, 2 capítulos e 8 páginas</em></p>

**E quando falta uma prova?** Duas vizinhas se chamavam Luzia Ribeiro. A linha tracejada entre Eva e Luzia indica que a filiação ainda é uma hipótese. O próximo passo é procurar o registro de nascimento de Eva e conferir o nome da mãe.

Com a Ancestrama, você pode partir de uma foto, de uma história ou de uma pesquisa em andamento.

| O que você tem | O que pode descobrir ou produzir |
| --- | --- |
| Uma certidão antiga | Uma transcrição com trechos ilegíveis marcados e uma explicação do que o documento comprova. |
| Nomes e datas que divergem | Uma cronologia para cada candidato, com as coincidências e os conflitos que ajudam a distinguir homônimos. |
| Uma pesquisa em várias pastas | Um diário de consultas, decisões e próximos passos para retomar o trabalho sem começar do zero. |
| Uma história para compartilhar | Um livro em PDF e uma árvore interativa em HTML com busca, mapas e fontes por capítulo. Ambos abrem offline. |

## Como começar

1. **[Baixe a Ancestrama](https://github.com/marcelguinther/ancestrama/releases/latest/download/ancestrama.zip).** Extraia o ZIP e coloque a pasta `ancestrama` no diretório de skills do seu agente. Se o GitHub acrescentou um sufixo ao nome da pasta, remova-o. O arquivo [SKILL.md](SKILL.md) deve ficar diretamente dentro de `ancestrama`.
2. **Experimente com a família do Vale.** Copie o pedido abaixo. Ele usa apenas os [dados fictícios incluídos](exemplo/familia.json).

   ```text
   Use $ancestrama para investigar o exemplo da família do Vale, sem acessar a internet.
   Por que João e Joannes aparecem na mesma ficha? Luzia era a mãe de Eva?
   Mostre as fontes, o que ainda é incerto e qual documento procurar a seguir.
   ```

3. **Comece sua pesquisa.** Escolha uma pasta privada fora do repositório. Conte o que sabe sobre uma pessoa, onde ela viveu e o que você quer descobrir. Se já tem um projeto, preserve o manifesto `genealogia.json` e siga o [guia de retomada](referencias/14-projeto.md).

Se o seu agente não tiver um diretório de skills, abra a pasta como contexto e peça que ele siga o [SKILL.md](SKILL.md). Em um chat que aceita apenas texto, forneça as instruções e os trechos necessários para a análise.

### Três pedidos para a sua família

**Para ler uma certidão**
> Transcreva o trecho sobre os pais da noiva. Separe o que está escrito do que você deduziu e marque as palavras que não conseguiu ler.

**Para testar um parentesco**
> Estes dois registros podem ser do mesmo homem? Compare as idades, os endereços e as testemunhas. Procure também evidências que contradigam essa hipótese.

**Para preparar o livro**
> Conte a história dos meus avós em capítulos curtos. Inclua as fontes em cada capítulo, gere o PDF e a árvore interativa e destaque o que preciso revisar antes de compartilhar.

## Modelos e requisitos

Segundo o autor, a Ancestrama foi validada com **GPT-6.3 Astra**. Você pode usar qualquer modelo capaz de seguir as instruções. Para cruzar muitos registros ou resolver conflitos de identidade, prefira modelos mais potentes, com bom raciocínio e contexto longo. Para manuscritos, escolha um modelo com visão e confira a transcrição na imagem original.

| Recurso | O que você precisa |
| --- | --- |
| Comparar relatos e transcrições | Um agente de IA com acesso ao material escolhido. |
| Consultar acervos online | Navegação e autorização de acesso ao acervo. |
| Validar dados e gerar a árvore HTML | Python 3.10 ou superior, com a biblioteca padrão. |
| Gerar o livro em PDF | Chrome, Chromium ou Edge, além do Python. Recomendamos Node.js com Playwright para imprimir. |

<details>
<summary><strong>Gerar a demonstração localmente, sem IA</strong></summary>

Na pasta da skill, execute os comandos abaixo. No Windows, você pode substituir `python3` por `py -3`.

```sh
python3 -B ferramentas/montar.py exemplo/familia.json --so-conferir
python3 -B ferramentas/montar.py exemplo/familia.json ../arvore-demo.html --compartilhar
```

Abra `arvore-demo.html` no navegador. Digite **Joannes** em **Procurar alguém** e pressione Enter. Na ficha de João, abra a referência do casamento.

Para gerar o par completo, escolha uma pasta de saída que ainda não exista.

```sh
python3 -B ferramentas/entregar.py exemplo/familia.json ../livro-demo --compartilhar
```

A pasta terá `Familia.pdf` e `Familia.html`. O HTML inclui o mesmo PDF para download. O [guia de entrega](referencias/15-entrega.md) explica como configurar o navegador, o Playwright e a verificação de texto com Poppler.

</details>

<details>
<summary><strong>Formato dos dados e limites da árvore</strong></summary>

O modelo Atlântico organiza as fontes por país e mostra as grafias dos nomes junto com os documentos que as sustentam. Para preservar a diagramação de uma edição aprovada, consulte o [guia de composição personalizada](referencias/15-entrega.md). Use apenas perfis locais que você tenha revisado. O exemplo e as novas árvores dispensam esse perfil.

O gerador usa o [formato JSON da Ancestrama](referencias/dados.md). A importação direta de GEDCOM ainda não está disponível. O [modelo Atlântico](DESIGN.md) está em português e o diagrama usa os campos `pai` e `mae`. Registre outros vínculos nas fichas com as respectivas fontes. Adapte as variantes de nomes à língua e à comunidade pesquisadas.

</details>

<details>
<summary><strong>Executar os testes</strong></summary>

Os testes usam dados fictícios e verificam as ferramentas locais. A precisão das leituras depende do modelo e da qualidade das fontes.

```sh
python3 -B -m unittest discover -s testes -p "teste*.py"
```

Para testar a navegação offline, gere o livro de exemplo e instale o Playwright conforme o [guia de entrega](referencias/15-entrega.md). Em sistemas Unix, com Chrome e Node.js disponíveis, execute o comando abaixo.

```sh
NODE_PATH="$HOME/.local/share/ancestrama/runtime/node_modules" node testes/leitura.cjs ../livro-demo/Familia.html
```

</details>

## Privacidade da família

**Mantenha o acervo fora do repositório.** Os scripts funcionam localmente e não chamam APIs de IA. Antes de fornecer documentos ao agente, confira como o serviço trata os dados enviados.

**Ao abrir uma issue pública no GitHub**, reproduza o problema com a família fictícia do Vale e omita dados de pessoas reais, vivas ou falecidas, pois o conteúdo pode continuar circulando mesmo após a edição ou exclusão do relato.

- **Edição familiar** · `--compartilhar` oculta fichas de pessoas vivas ou de situação incerta e filtra documentos e mídias. Revise textos, vínculos, fotos, legendas, locais, links, dados incorporados no HTML e o PDF. Mesmo sem o nome, alguns detalhes podem identificar alguém.
- **Edição privada** · `--privado-integral` preserva os dados pessoais. Guarde os arquivos em uma pasta de acesso restrito.

## Licença e autoria

A [licença MIT](LICENSE) permite usar, adaptar e redistribuir a skill, inclusive comercialmente. Preserve os avisos de autoria, o texto da licença e os [créditos de terceiros](AVISOS.md) aplicáveis. Os documentos e relatos das famílias permanecem sob os direitos dos respectivos titulares.

<p align="center">
  <a href="assets/monograma.png"><img src="assets/monograma.png" alt="Monograma da Ancestrama" width="48"></a><br>
  <strong>Ancestrama</strong> · Marcel Guinther Silveira Barbosa
</p>
