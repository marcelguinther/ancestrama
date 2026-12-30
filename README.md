<h1 align="center">
  <img src="assets/ancestrama.png" alt="Ancestrama" width="100%">
</h1>

<p align="center">
  <strong>De onde veio essa história da família?</strong><br>
  Use a skill de genealogia para <strong>Claude e GPT</strong> para conferir o registro, comparar hipóteses e escolher o que compartilhar no livro da família.
</p>

<p align="center">
  <a href="https://github.com/marcelguinther/ancestrama/releases/download/v4.4.1/ancestrama-skill-4.4.1.zip"><strong>Baixar a skill 4.4.1</strong></a> &nbsp;·&nbsp;
  <a href="README.en.md">English</a> &nbsp;·&nbsp;
  <a href="#como-começar"><strong>Como começar</strong></a> &nbsp;·&nbsp;
  <a href="exemplo/familia-do-vale.pdf">Livro de exemplo</a> &nbsp;·&nbsp;
  <a href="#oficina-offline">Oficina offline</a>
</p>

## Como começar

Comece com uma pergunta ao [assistente](#usar-com-um-assistente). Você pode pesquisar sua família sem abrir a oficina ou montar uma árvore.

Escolha um pedido, substitua os **[campos entre colchetes]** pelo que você sabe e apague o que faltar. Oculte dados de pessoas vivas e compartilhe apenas trechos autorizados.

**Só tenho uma lembrança**

> Na minha família, [quem contou] dizia que [relato]. Por onde começo a verificar essa história?

**Quero encontrar um registro**

> Procuro o registro de [tipo de evento] de [nome] em [local], por volta de [ano]. Pesquise nos acervos online disponíveis. Cite as fontes que conseguiu consultar e indique onde continuar a busca.

**Tenho uma certidão**

> Na certidão de [nome], quero esclarecer [dúvida]. Transcreva o trecho relevante, marque o que estiver ilegível e explique o que o documento comprova.

**Encontrei duas grafias**

> No registro de [evento, local e ano], a assinatura diz “[grafia na assinatura]” e a margem traz “[grafia na margem]”. Como registro as duas formas? Que outro documento pode esclarecer a diferença?

**Quero conferir um parentesco**

> Minha árvore indica que [pessoa A] era [parentesco] de [pessoa B]. A fonte é [trecho ou referência]. O que sustenta esse vínculo? Como distinguir pessoas com o mesmo nome? Deixe uma nota com o próximo passo.

Para buscas online, use apenas dados públicos necessários à pesquisa. Se o assistente não conseguir abrir um registro, indique o livro e a folha ou envie um recorte autorizado.

### Guias de pesquisa

- [Explore 12 fontes brasileiras](referencias/fontes-brasil.md#catálogo-piloto) para investigar mudanças de freguesia, imigração portuguesa e famílias de pessoas escravizadas ou libertas.
- [Traga sua árvore GEDCOM](v4/skill/referencias/gedcom.md) para um projeto privado. Confira possíveis homônimos e guarde o original.
- [Retome pelo diário](v4/skill/referencias/11-operacao.md) e marque as imagens lidas, bloqueadas ou por examinar.

## Usar com um assistente

[Baixe a skill em ZIP](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.1/ancestrama-skill-4.4.1.zip) e escolha seu assistente. O arquivo `ancestrama-skill-4.4.1.zip` reúne as instruções, os guias, a família fictícia, os scripts e a oficina offline em uma pasta `ancestrama/`. Nos clientes locais, mantenha `SKILL.md` diretamente nessa pasta.

Se vier de uma versão anterior, preserve o ZIP privado e abra uma cópia na oficina. Para aplicar uma sugestão antiga do assistente, gere um novo recorte e escolha os campos que ele pode alterar. [Como revisar uma proposta](v4/skill/referencias/assistente.md).

| Onde você pesquisa | Como começar |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | Extraia o ZIP. Coloque a pasta inteira em `~/.claude/skills/ancestrama/`. Em uma nova sessão, digite `/ancestrama` e a pergunta. |
| [Codex](https://developers.openai.com/codex/skills/) | Em uma pasta de trabalho separada do acervo, extraia a skill em `.agents/skills/ancestrama/`. Inicie uma sessão nessa pasta de trabalho e peça `Use $ancestrama` seguido da pergunta. |
| [Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) | Se sua conta aceitar skills personalizadas, importe o ZIP com a pasta `ancestrama/` na raiz e habilite a skill. |
| [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | Se a opção estiver disponível, abra a área de skills e use **Adicionar → Enviar do computador** para importar o pacote. Se o formato ou o envio estiver indisponível, use o contexto manual. |

**Contexto manual.** Indique a pasta ao assistente e peça que siga `SKILL.md`. Em chat só de texto, cole as instruções e os trechos necessários. Esse método permite trabalhar sem instalar a skill. Para testar a seleção automática, use uma sessão nova e faça a pergunta sem mencionar a skill. A confirmação depende do que cada ambiente mostra.

Acesso a imagens, arquivos, acervos online e execução de scripts dependem dos recursos e permissões do ambiente. Confira se o assistente distingue o que leu do que apenas sugere consultar. Compartilhe somente material necessário e autorizado.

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

**Novo em 4.4** · Abra **Pesquisa → Investigar**. Na demonstração com os [dados da família do Vale](exemplo/familia.json), selecione João e compare as grafias sugeridas com a assinatura do casamento. Em sua árvore, filtre por nome ou ID para revisar citações contrárias, datas incompatíveis e possíveis homônimos. A oficina mostra até 300 itens e mantém todas as fichas originais. Confira o [guia de imigração](referencias/imigracao.md) para Alemanha, Itália, Portugal e Polônia.

Use **Preparar campanha** para levar a dúvida à pesquisa. Complete local, período e ramo. Em **Campanhas → Investigar em paralelo**, confira o que pode avançar junto e as alternativas para bloqueios. Distribua só os recortes autorizados. A oficina organiza a fila localmente, sem abrir sites ou iniciar agentes.

**Cronologia** · Na oficina, marque **Incluir cronologia e perguntas com fontes** antes de revisar a prévia. Abra **Sumário → Ver cronologia e perguntas** no leitor. Os ramos vêm dos capítulos. O PDF acrescenta até três perguntas sobre pessoas diferentes com fonte e página, quando houver dados em aberto com referência. Confira se a pergunta e a fonte fazem sentido para o público escolhido. Essa opção é da sessão e fica desativada em perfis aprovados. No celular, use **Ler nomes** na árvore para aproximar a pessoa central e **Enquadrar** para voltar.

Abra `Ancestrama.html` do pacote no navegador do computador ou [baixe a oficina separadamente](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.1/Ancestrama.html). A oficina funciona sem terminal, conta ou IA. Em **Experimentar com a família do Vale**, busque **Joannes** e abra a fonte do casamento. Para dados próprios, escolha **Começar uma pesquisa** ou **Abrir projeto**. A oficina aceita a matriz JSON da Ancestrama, uma pasta com `genealogia.json` ou um ZIP de projeto privado.

**Se a árvore está em GEDCOM**, escolha **Importar GEDCOM**. A oficina aceita um [subconjunto dos formatos 5.5.1 e 7 em UTF-8](v4/skill/referencias/gedcom.md). Revise os avisos e escolha a pessoa inicial. A importação cria um projeto privado novo, sem mesclar árvores. Guarde o original e confira o que ficou de fora. Os vínculos começam como pistas.

A [cobertura de fontes por afirmação](v4/skill/referencias/dados.md) ajuda a localizar o que falta conferir. Uma referência cadastrada, por si só, não comprova o parentesco.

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

## Sugira uma fonte

Use o [formulário de contribuição](https://github.com/marcelguinther/ancestrama/issues/new?template=sugerir-fonte.yml) para propor um acervo, uma correção de cobertura ou um método de pesquisa. Envie só referências institucionais e exemplos inventados. A sugestão fica pública e passa por revisão.
