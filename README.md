<h1 align="center">
  <img src="assets/ancestrama.png" alt="Ancestrama" width="100%">
</h1>

<p align="center">
  <strong>Sua história, geração por geração.</strong><br>
  Crie uma árvore genealógica e um livro de família com fontes, no seu computador.
</p>

<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp;
  <a href="exemplo/familia-do-vale.pdf"><strong>Ver o livro em PDF</strong></a> &nbsp;·&nbsp;
  <a href="#como-começar">Como começar</a>
</p>

**[Baixe Ancestrama.html](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0/Ancestrama.html)** e abra no navegador do computador. Esse arquivo contém a oficina completa e a demonstração. Funciona offline, sem instalação, terminal, conta ou assistente de IA.

[Versão 4.0.0](https://github.com/marcelguinther/ancestrama/releases/tag/v4.0.0) · [Guia da oficina](v4/README.md) · [Skill opcional](#usar-com-um-assistente) · [Somas SHA-256](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0/SHA256.txt)

## Como começar

1. Em **Downloads**, abra `Ancestrama.html` em um navegador com JavaScript. Se aparecer apenas uma prévia do arquivo, escolha **Abrir com** e selecione o navegador. Use **Como usar** para abrir a ajuda.
2. Para conhecer a oficina, escolha **Experimentar com a família do Vale**. Procure **Joannes** e abra a fonte do casamento de 1907 na ficha de João. Para usar seus dados, volte a **Início**.
3. Escolha **Começar uma pesquisa**, informe o título e o nome da pessoa inicial e use **Criar projeto**. Essa ficha começa protegida. Em **Editar dados**, acrescente pessoas, vínculos, fontes e capítulos. Clique em **Aplicar alterações** para ver a prévia.
4. **Salve antes de fechar.** Escolha **Salvar projeto privado → Baixar projeto privado**. Em **Conferir ZIP baixado**, selecione a cópia salva e confirme que é idêntica. Se o navegador bloquear o download, escolha **Tentar baixar de novo**. Para continuar depois, abra a oficina e use **Abrir projeto → Escolher arquivos ou ZIP**.

A versão 4.0.0 é voltada ao computador. O piloto com pessoas e os testes em celulares e tablets físicos ainda estão pendentes. A abertura de HTML local, os downloads e a retomada podem variar em aparelhos móveis. Para leitura no celular, experimente o PDF revisado.

## Qual arquivo guardar

| Arquivo | Para que serve |
|---|---|
| `Ancestrama.html` | Abrir a oficina. As mudanças da sua pesquisa ficam no projeto salvo à parte. |
| `Projeto-privado-….zip` | Retomar a pesquisa com originais e histórico. Guarde-o em pasta privada. O ZIP fica sem criptografia. |
| `Familia.zip` | Ler a edição familiar em HTML e PDF. Revise ambos antes de considerar o compartilhamento. |
| `Familia-privado.zip` | Consultar a edição integral em HTML e PDF. Mantenha ambos em local privado. |

Para gerar o livro, selecione **Família** ou **Somente eu**. Confira o conteúdo, confirme a revisão, gere a edição e clique em **Par em ZIP**. Extraia o par e use **Conferir arquivos** no mesmo navegador e com o mesmo público. O leitor HTML também permite baixar o PDF sem rede.

## Privacidade da família

- Trabalhe em uma cópia, preserve os originais e mantenha o acervo fora do repositório e da pasta da skill. Se selecionar uma pasta de projeto, todos os arquivos dela podem entrar na cópia privada.
- O filtro familiar ajuda a ocultar dados reservados. Revise textos, vínculos, fotos, legendas, locais, links, dados incorporados ao HTML e o PDF. Mesmo sem o nome, alguns detalhes podem identificar alguém.
- A oficina não consulta acervos nem envia dados a uma IA. Se usar um assistente, confira como o serviço trata os dados. Forneça só os trechos necessários e autorizados.
- Para reproduzir um problema ou abrir uma discussão pública, use apenas exemplos fictícios. Omita documentos, nomes, caminhos locais e outros dados da família.

## Da primeira pista ao livro da família

**João e Joannes eram a mesma pessoa?** Segundo a leitura do casamento de 1907 da família fictícia do Vale, a margem traz *Joannes* e a assinatura traz *João*. A Ancestrama reúne as duas grafias na mesma ficha e cita a fonte exata, o livro B, folha 17. A demonstração contém a leitura, sem a imagem do ato.

<p align="center">
  <a href="exemplo/familia-do-vale.pdf"><img src="exemplo/capa.png" width="19%" alt="Abrir o livro Os caminhos da família do Vale em PDF"></a>
  &nbsp;
  <a href="exemplo/arvore.png"><img src="exemplo/arvore.png" width="73%" alt="Ampliar a árvore radial da família do Vale, com os ramos em cores diferentes"></a>
</p>

<p align="center"><em>Família do Vale · Demonstração fictícia · 6 pessoas, 2 capítulos e 8 páginas</em></p>

**E quando falta uma prova?** Duas vizinhas se chamavam Luzia Ribeiro. A linha tracejada entre Eva e Luzia indica que a filiação ainda é uma hipótese. O próximo passo é procurar o registro de nascimento de Eva e conferir o nome da mãe.

## Usar com um assistente

A [skill opcional](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0/ancestrama-skill-4.0.0.zip) orienta o assistente a comparar registros, distinguir homônimos e indicar o alcance de cada fonte. O acesso a imagens e a acervos depende dos recursos e das permissões do assistente.

Extraia `ancestrama-skill-4.0.0.zip`. Se seu assistente aceita skills, use a pasta `ancestrama` extraída, com `SKILL.md` no primeiro nível. Se ele aceita pastas como contexto, indique a mesma pasta e peça que siga esse arquivo. O ZIP inclui a oficina e seus guias. As ferramentas 3.5 continuam na raiz do repositório para compatibilidade. Use o ZIP da versão 4.0.0 para instalar a skill.

Para experimentar com a [família fictícia do Vale](exemplo/familia.json), use este pedido.

```text
Use $ancestrama para investigar o exemplo da família do Vale, sem acessar a internet.
Por que João e Joannes aparecem na mesma ficha? Luzia era a mãe de Eva?
Mostre as fontes, o que ainda é incerto e qual documento procurar a seguir.
```

### Três pedidos para a sua família

**Para ler uma certidão**
> Transcreva o trecho sobre os pais da noiva. Separe o que está escrito do que você deduziu e marque as palavras que não conseguiu ler.

**Para testar um parentesco**
> Estes dois registros podem ser do mesmo homem? Compare as idades, os endereços e as testemunhas. Procure também evidências que contradigam essa hipótese.

**Para preparar o livro**
> Conte a história dos meus avós em capítulos curtos. Inclua as fontes em cada capítulo, gere o PDF e a árvore interativa e destaque o que preciso revisar antes de compartilhar.

## Projetos existentes

Em **Abrir projeto**, use o ZIP privado, uma cópia da pasta com `genealogia.json` ou a matriz JSON da Ancestrama com seus anexos. Se houver perfil editorial ou histórico, preserve o conjunto completo. A oficina não importa GEDCOM diretamente. Veja os [formatos, limites e requisitos para edições aprovadas](v4/README.md#perfis-e-limites).

## Licença e autoria

A [licença MIT](LICENSE) permite usar, adaptar e redistribuir a skill, inclusive comercialmente. Preserve os avisos de autoria, o texto da licença e os [créditos de terceiros](AVISOS.md) aplicáveis. Os documentos e relatos das famílias permanecem sob os direitos dos respectivos titulares.

<p align="center">
  <a href="assets/monograma.png"><img src="assets/monograma.png" alt="Monograma da Ancestrama" width="48"></a><br>
  <strong>Ancestrama</strong> · Marcel Guinther Silveira Barbosa
</p>
