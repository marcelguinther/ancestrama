<h1 align="center">
  <img src="assets/ancestrama.png" alt="Ancestrama" width="100%">
</h1>

<p align="center">
  <strong>Sua história, geração por geração.</strong><br>
  Skill de genealogia para <strong>Claude e GPT</strong>. Investigue suas origens com fontes, da primeira pergunta ao livro da família.
</p>

<p align="center">
  <a href="https://github.com/marcelguinther/ancestrama/releases/download/v4.1.0/ancestrama-skill-4.1.0.zip"><strong>Baixar a skill 4.1.0 (ZIP)</strong></a> &nbsp;·&nbsp;
  <a href="README.en.md">English</a> &nbsp;·&nbsp;
  <a href="#como-começar"><strong>Como começar</strong></a> &nbsp;·&nbsp;
  <a href="exemplo/familia-do-vale.pdf">Livro de exemplo</a> &nbsp;·&nbsp;
  <a href="#oficina-offline">Oficina offline</a>
</p>

**João e Joannes eram a mesma pessoa?** Na [família fictícia do Vale](exemplo/familia.json), a leitura do casamento de 1907 traz *Joannes* na margem e *João* na assinatura. As duas grafias vêm do mesmo ato, livro B, folha 17. A amostra inclui a leitura, sem imagem do original. A grafia de nascimento continua em aberto.

A Ancestrama orienta o assistente a comparar certidões, relatos e índices, distinguir homônimos e explicar o que cada registro comprova. Você pode começar com uma dúvida, retomar uma pesquisa ou reunir os resultados numa árvore interativa e num livro com fontes.

## Como começar

Escolha [onde usar a skill](#usar-com-um-assistente) e experimente com os dados fictícios do pacote. Se o assistente já tem acesso à skill, faça o pedido abaixo. Em um chat, forneça as [instruções](SKILL.md) e anexe a amostra ou cole os trechos pertinentes.

> Use apenas a família fictícia do Vale em `exemplo/familia.json`, sem consultar a internet. Por que João e Joannes estão na mesma ficha? Luzia era a mãe de Eva? Cite as fontes, explique o que ainda é incerto e indique o próximo documento a procurar.

**O que conferir na resposta?** Duas vizinhas se chamavam Luzia Ribeiro. A inicial coincidente deixa a maternidade de Eva como hipótese. No registro de nascimento de Eva, procure também avós, endereço e declarante para distinguir as candidatas.

## Usar com um assistente

[**Baixe a skill 4.1.0**](https://github.com/marcelguinther/ancestrama/releases/download/v4.1.0/ancestrama-skill-4.1.0.zip) e confira as [notas da versão](https://github.com/marcelguinther/ancestrama/releases/tag/v4.1.0). O ZIP contém uma pasta `ancestrama/` com as instruções, os guias, a família fictícia, os scripts e a oficina offline. Nos clientes locais, mantenha `SKILL.md` diretamente dentro de `ancestrama/`.

A pesquisa começa na conversa. A oficina é opcional. Se você já usa a 4.0, preserve o ZIP privado e abra uma cópia na oficina 4.1. Para aplicar uma sugestão antiga do assistente, gere um novo recorte e escolha os campos que ele pode alterar. [Como revisar uma proposta](v4/skill/referencias/assistente.md).

| Onde você pesquisa | Como começar |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | Extraia o ZIP. Coloque a pasta inteira em `~/.claude/skills/ancestrama/`. Em uma nova sessão, digite `/ancestrama` e a pergunta. |
| [Codex](https://developers.openai.com/codex/skills/) | Em uma pasta de trabalho separada do acervo, extraia a skill em `.agents/skills/ancestrama/`. Inicie uma sessão nessa pasta de trabalho e peça `Use $ancestrama` seguido da pergunta. |
| [Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) | Se sua conta aceitar skills personalizadas, importe o ZIP com a pasta `ancestrama/` na raiz e habilite a skill. |
| [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | Se a opção estiver disponível, abra a área de skills e use **Adicionar → Enviar do computador** para importar o pacote. Se o formato ou o envio estiver indisponível, use o contexto manual. |

**Contexto manual.** Indique a pasta ao assistente e peça que siga `SKILL.md`. Em chat só de texto, cole as instruções e os trechos necessários. Esse método permite trabalhar sem instalar a skill. Para testar a seleção automática, use uma sessão nova e faça a pergunta sem mencionar a skill. A confirmação depende do que cada ambiente mostra.

Acesso a imagens, arquivos, acervos online e execução de scripts dependem dos recursos e permissões do ambiente. Confira se o assistente distingue o que leu do que apenas sugere consultar. Compartilhe somente material necessário e autorizado.

### Três pedidos para a sua família

**Para ler uma certidão**
> Transcreva o trecho sobre os pais da noiva. Separe o que está escrito do que você deduziu e marque as palavras que não conseguiu ler.

**Para testar um parentesco**
> Estes dois registros podem ser do mesmo homem? Compare as idades, os endereços e as testemunhas. Procure também evidências que contradigam essa hipótese.

**Para preparar o livro**
> Conte a história dos meus avós em capítulos curtos. Inclua as fontes em cada capítulo, gere o PDF e a árvore interativa e destaque o que preciso revisar antes de compartilhar.

## Da pesquisa ao livro

<p align="center">
  <a href="exemplo/familia-do-vale.pdf"><img src="exemplo/capa.png" width="19%" alt="Abrir o livro Os caminhos da família do Vale em PDF"></a>
  &nbsp;
  <a href="exemplo/arvore.png"><img src="exemplo/arvore.png" width="73%" alt="Ampliar a árvore radial da família do Vale, com os ramos em cores diferentes"></a>
</p>

<p align="center"><em>Família do Vale · Demonstração fictícia · 6 pessoas, 2 capítulos e 8 páginas</em></p>

- **Retomar.** Mantenha a pasta da família fora da skill. O [manifesto do projeto](v4/skill/referencias/14-projeto.md) indica a matriz privada e o diário. Preserve IDs, versões e originais. As ferramentas da 3.5 permanecem no repositório para compatibilidade.
- **Gerar.** Um assistente com execução local pode usar `scripts/entregar.cjs` do pacote com uma matriz padrão ou um ZIP de projeto. A geração requer Node.js 24, `playwright-core` e Chrome ou Chromium. Antes de gerar o par definitivo de cada público, a pessoa responsável precisa revisar a respectiva prévia. Consulte o [guia de entrega](v4/skill/referencias/15-entrega.md).
- **Preservar a composição.** Se o projeto tem perfil associado, use o ZIP completo. O script aceita perfis reconhecidos pela oficina com a soma SHA-256 externa aprovada em `--perfil-revisado`. Para reabrir ou recompor edições aprovadas com comprovante editorial, use exclusivamente a oficina.
- **Revisar.** Confira os vínculos, a justificativa das hipóteses e as referências. Revise separadamente o HTML e o PDF de cada público antes de compartilhar.

**Correções sucessivas.** Ao recompor um livro aprovado, a oficina confere o histórico de grafias reservadas. Se houve várias correções desde a aprovação, uma grafia intermediária pode exigir outra revisão editorial. Preserve o histórico e as cópias privadas.

## Oficina offline

Abra `Ancestrama.html` do pacote no navegador do computador. A oficina funciona sem terminal, conta ou IA. Em **Experimentar com a família do Vale**, busque **Joannes** e abra a fonte do casamento. Para dados próprios, escolha **Começar uma pesquisa** ou **Abrir projeto**. A oficina aceita a matriz JSON da Ancestrama, uma pasta com `genealogia.json` ou um ZIP de projeto privado. A importação direta de GEDCOM ainda não está disponível.

**Salve antes de fechar.** Use **Salvar projeto privado → Baixar projeto privado**. Em **Conferir ZIP baixado**, selecione a cópia salva. Para retomar, reabra o ZIP em **Abrir projeto**. Veja o [guia da oficina](v4/README.md) e os [limites para edições aprovadas](v4/README.md#perfis-e-limites). O piloto com pessoas e a validação em aparelhos móveis reais estão pendentes.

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

## Para quem desenvolve

Com Node.js 24, execute `node v4/build.cjs` e depois `node v4/skill.cjs` na raiz do repositório. O ZIP e o HTML ficam em `v4/dist/`. Consulte a [bancada de testes](v4/README.md) e os [casos de avaliação da skill](v4/test/avaliacao-skill.md).

## Licença e autoria

A [licença MIT](LICENSE) permite usar, adaptar e redistribuir a skill, inclusive comercialmente. Preserve os avisos de autoria, o texto da licença e os [créditos de terceiros](AVISOS.md) aplicáveis. Os documentos e relatos das famílias permanecem sob os direitos dos respectivos titulares.

<p align="center">
  <a href="assets/monograma.png"><img src="assets/monograma.png" alt="Monograma da Ancestrama" width="48"></a><br>
  <strong>Ancestrama</strong> · Marcel Guinther Silveira Barbosa
</p>
