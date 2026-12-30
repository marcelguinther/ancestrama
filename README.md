<h1 align="center"><img src="assets/ancestrama.png" alt="Ancestrama" width="420"></h1>

**Monte a árvore da sua família a partir de tudo o que você já sabe.** A Ancestrama cruza suas histórias, documentos e árvores existentes com registros de acervos online para descobrir parentescos e mostrar as fontes de cada conexão.

## 1. Peça ao Codex ou ao Claude Code para instalar

Copie a mensagem inteira e cole no chat do **Codex** ou do **Claude Code** no seu computador. Pode enviar como está.

```text
Instale a Ancestrama neste assistente e prepare minha pesquisa familiar.
Se a skill já estiver instalada, use a cópia existente sem sobrescrevê-la.
Caso contrário, obtenha ancestrama.zip e SHA256.txt da versão oficial em
https://github.com/marcelguinther/ancestrama/releases/latest

Confira a soma SHA-256 antes de extrair. Se estiver correta, instale a
pasta ancestrama completa em ~/.agents/skills/ no Codex ou
~/.claude/skills/ no Claude Code.

Crie uma pasta privada para a pesquisa, separada da skill.
Confira a instalação e leia o SKILL.md para começar nesta conversa.
Se houver algum impedimento, explique o que falta.

Pergunte o que quero descobrir sobre minha família, o que já sei e
se tenho documentos, uma árvore no FamilySearch ou um arquivo GEDCOM (.ged).
```

Se o assistente pedir permissão para acessar o GitHub ou criar arquivos, confira o pedido. Quando ele fizer a primeira pergunta, responda do seu jeito. Pode começar com uma história, anexar documentos ou trazer uma árvore em **GEDCOM (.ged)**.

<details>
<summary>Uso Claude no navegador, ChatGPT ou Gemini. Como importar?</summary>

- **[Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)** · Em **Plugins → Adicionar → Enviar plugin**, importe o pacote da Ancestrama.
- **[ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)** · Em **Plugins → Skills → Adicionar → Enviar do computador**, importe a skill e confirme a instalação.
- **[Gemini](https://support.google.com/gemini/answer/18977944?hl=pt-BR)** · Em **Habilidades → Criar → Fazer upload**, selecione o arquivo `SKILL.md` da Ancestrama e clique em **Criar**. Esse caminho importa as instruções principais.

**Qual arquivo devo selecionar?**

Na [página da versão 4.4.1](https://github.com/marcelguinther/ancestrama/releases/tag/v4.4.1), procure o pacote `ancestrama-skill-4.4.1.zip`. Para o Claude ou o ChatGPT, selecione o pacote no computador. Para o Gemini, extraia a pasta `ancestrama` e selecione o arquivo `SKILL.md`. Os guias e a oficina ficam na pasta extraída.

Se o Claude mostrar **Personalizar**, use **Skills → + → Criar skill → Enviar uma skill**. Se sua conta não permitir importar a skill, você pode [abrir as instruções](https://raw.githubusercontent.com/marcelguinther/ancestrama/main/SKILL.md) e colar o texto na conversa.

</details>

## 2. Traga tudo o que você tem sobre sua família

Comece por você e inclua as pessoas que ligam uma geração à outra. Reúna o máximo de informações e documentos que puder. Quanto mais contexto você trouxer, mais caminhos a Ancestrama poderá investigar.

- **Quem faz parte da família** · Pais, filhos, irmãos, avós, tios, primos e cônjuges, inclusive familiares vivos. Inclua nomes de solteiro e de casado, apelidos e grafias diferentes.
- **Onde e quando** · Datas, cidades, bairros, paróquias, endereços antigos, profissões e mudanças de país. Uma época aproximada já ajuda.
- **O que ficou guardado** · Certidões, registros de batismo, passaportes, cartas, fotografias com anotações, obituários e cadernos de família. Fotografe a página inteira e o verso quando houver anotações.
- **O que a família conta** · Registre quem contou cada história. Se duas pessoas lembram de formas diferentes, traga as duas versões.

Organize os originais em uma pasta privada. Anexe à conversa os arquivos que puder compartilhar com o assistente ou dê acesso à pasta pelo recurso disponível na sua conta. Se houver muito material, envie por ramo da família. Você pode começar hoje e acrescentar documentos ao longo da pesquisa.

## 3. Aproveite a árvore que você já montou

Se você está começando sua árvore agora, [vá direto à primeira conversa](#4-comece-a-pesquisa).

**Usa o FamilySearch?** Traga o [ID ou o link de cada pessoa](https://www.familysearch.org/pt/blog/como-usar-os-numeros-de-id-da-pessoa-no-familysearch) que quer investigar e os links dos registros associados. Peça ao assistente que confira as fontes disponíveis na sua sessão autorizada. Se uma imagem exigir acesso pessoal, abra o registro e traga a referência ou uma cópia autorizada.

Para aproveitar uma árvore existente, procure a opção de exportar **GEDCOM (.ged)**. Esse arquivo permite transferir pessoas, datas e parentescos entre ferramentas.

- **[FamilySearch](https://www.familysearch.org/innovate/export)** · Use um aplicativo de gestão de árvores da [Galeria de Soluções](https://www.familysearch.org/en/innovate/solutions-gallery/) que permita recuperar seus dados e exportar GEDCOM. O antigo exportador direto foi desativado.
- **[MyHeritage](https://www.myheritage.com/help/pt-BR/articles/12851866-como-faco-para-baixar-exportar-um-arquivo-gedcom-da-minha-arvore-genealogica-do-meu-site-da-familia)** · Em **Árvore genealógica → Gerenciar árvores**, escolha **Exportar para GEDCOM** ao lado da árvore.
- **[Ancestry](https://help.ancestry.com/hc/en-us/articles/53933352542867-Uploading-and-Downloading-Trees)** · Como proprietário da árvore, abra **Tree Settings → Export tree**. Baixe o ZIP e extraia o arquivo `.ged`.
- **[Gramps](https://www.gramps-project.org/wiki/index.php/Gramps_5.2_Wiki_Manual_-_Manage_Family_Trees)** · Abra sua árvore, escolha **Árvores genealógicas → Exportar** e selecione GEDCOM.

### Como importar um arquivo GEDCOM (.ged)

1. Abra o `Ancestrama.html` do pacote extraído ou [baixe a oficina](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.1/Ancestrama.html). Clique em **Importar GEDCOM** e selecione o arquivo `.ged` ou `.gedcom`.
2. Confira os parentescos e os avisos de conversão. Escolha a pessoa inicial, crie o projeto privado e salve o ZIP. Cada importação cria um projeto separado. Traga também as fotos e os documentos originais, que podem ficar de fora da transferência.
3. Para investigar uma pessoa ou fonte na conversa, abra **Assistente → Preparar contexto**. Selecione os campos e escreva sua pergunta. Use **Conferir contexto** e depois **Baixar contexto**. Anexe o JSON ao chat e guarde o comprovante no computador.

A [importação](v4/skill/referencias/gedcom.md) aceita GEDCOM 5.5.1 e 7.0.x em UTF-8 até 16 MiB. A Ancestrama trata os vínculos importados como pistas a conferir. A oficina não sincroniza automaticamente com o FamilySearch ou com o chat.

## 4. Comece a pesquisa

Conte o que quer descobrir. Se já explicou sua dúvida ao assistente, continue de onde parou.

> Quero saber [minha pergunta] sobre [pessoa ou ramo]. Compare os documentos e a árvore que enviei. Pesquise no FamilySearch e em outros acervos acessíveis. Cruze nomes, datas, lugares, parentes, padrinhos e testemunhas. Mostre as fontes de cada vínculo e o que ainda é dúvida. Se houver homônimos, explique como distingui-los.

Para cada geração, confira quem foi identificado, quais documentos sustentam os vínculos e onde a pesquisa pode avançar. Acrescente as novas descobertas à conversa para investigar os ramos que se conectam.

## 5. Guarde a pesquisa e monte o livro

Retome pelo [diário da pesquisa](v4/skill/referencias/11-operacao.md). Confira os registros consultados, as imagens que ficaram inacessíveis e a próxima pergunta de cada ramo.

Na oficina, explore a árvore, o mapa e a cronologia. Para [gerar o livro em HTML e PDF](v4/skill/referencias/15-entrega.md), escolha **Somente eu** para a edição privada ou **Família** para a edição de circulação. Revise o que deseja compartilhar em cada uma. Guarde o ZIP privado em local protegido, pois ele pode conter os documentos originais e fica sem criptografia.

[Fontes brasileiras](referencias/fontes-brasil.md) · [Imigração](referencias/imigracao.md) · [Guia da oficina](v4/README.md) · [Licença MIT](LICENSE) · [Créditos](AVISOS.md)

[English](README.en.md) · [Sugerir uma fonte pública](https://github.com/marcelguinther/ancestrama/issues/new?template=sugerir-fonte.yml)

**Ancestrama** · Marcel Guinther Silveira Barbosa
