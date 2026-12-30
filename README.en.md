<h1 align="center"><img src="assets/ancestrama.png" alt="Ancestrama" width="420"></h1>

**Build your family tree from what you already know.** Ancestrama is a genealogy skill that compares family stories, documents and existing trees with online records to trace relationships and show the evidence behind each connection.

## 1. Ask Codex or Claude Code to install Ancestrama

Copy this message into **Codex** or **Claude Code** on your computer. You can send it as written.

```text
Install Ancestrama in this assistant and set up my family history project.
If the skill is already installed, use the existing copy without replacing it.
Otherwise, get ancestrama.zip and SHA256.txt from the official release at
https://github.com/marcelguinther/ancestrama/releases/latest

Verify the SHA-256 checksum before extracting. If it matches, install the
entire ancestrama folder under ~/.agents/skills/ for Codex or
~/.claude/skills/ for Claude Code.

Create a private research folder separate from the skill.
Check the installation and read SKILL.md to start in this conversation.
If anything blocks installation, explain what’s missing.

Ask what I want to discover about my family, what I already know and
whether I have documents, a FamilySearch tree or a GEDCOM (.ged) file.
```

Review any requests for permission to access GitHub or create files. When the assistant asks about your family, start with a story, attach documents or bring an existing tree as a **GEDCOM (.ged)** file.

<details>
<summary>How do I import the skill in Claude on the web, ChatGPT or Gemini?</summary>

- **[Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)** · Open **Plugins → Add → Upload plugin** and select the Ancestrama package.
- **[ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)** · Under **Plugins → Skills → Add → Upload from your computer**, import the skill and check that it appears in your installed skills.
- **[Gemini](https://support.google.com/gemini/answer/18977944?hl=en)** · Under **Skills → Create → Upload**, select Ancestrama’s `SKILL.md` file, review it and select **Create**. This imports the main instructions.

**Which file should I select?**

Look for `ancestrama-skill-4.4.1.zip` on the [4.4.1 release page](https://github.com/marcelguinther/ancestrama/releases/tag/v4.4.1). For Claude or ChatGPT, select the package on your computer. For Gemini, extract the `ancestrama` folder and select `SKILL.md`. The guides and workshop remain in the extracted folder.

If Claude shows **Customize**, use **Skills → + → Create skill → Upload a skill**. If your account does not support importing skills, [open the instructions](https://raw.githubusercontent.com/marcelguinther/ancestrama/main/SKILL.md) and paste the text into your conversation.

</details>

## 2. Bring what you know about your family

Start with yourself and the people who connect one generation to the next. Gather as much information as you can. Each detail gives Ancestrama another lead to investigate.

- **People** · Include parents, children, siblings, grandparents, aunts, uncles, cousins and spouses, including living relatives. Record birth names, married names, nicknames and spelling variants.
- **Times and places** · Gather dates, towns, neighborhoods, parishes, old addresses, occupations and migration routes. Approximate dates help too.
- **Documents** · Collect certificates, baptism records, passports, letters, annotated photos, obituaries and family notebooks. Photograph the entire page and any notes on the back.
- **Stories** · Note who told you each story. Keep both accounts when relatives remember an event differently.

Keep the originals in a private folder. Attach the files you have permission to share with the assistant or grant access to the folder through your account’s available tools. For large collections, work one branch at a time. You can add more documents as you go.

## 3. Bring an existing tree

If you’re starting a new tree, [go straight to the conversation](#4-start-your-research).

**Using FamilySearch?** Bring the [person ID or profile link](https://www.familysearch.org/pt/blog/como-usar-os-numeros-de-id-da-pessoa-no-familysearch) and links to the records attached to each person. Ask the assistant to check the sources it can access with your permission. If you need to open a restricted image yourself, share the reference or an authorized copy.

To transfer people, dates and relationships between tools, export a **GEDCOM (.ged)** file.

- **[FamilySearch](https://www.familysearch.org/innovate/export)** · Use a compatible tree management app from the [Solutions Gallery](https://www.familysearch.org/en/innovate/solutions-gallery/) that can retrieve your data and export GEDCOM. FamilySearch retired its direct export tool.
- **[MyHeritage](https://www.myheritage.com/help/pt-BR/articles/12851866-como-faco-para-baixar-exportar-um-arquivo-gedcom-da-minha-arvore-genealogica-do-meu-site-da-familia)** · Under **Family tree → Manage trees**, select **Export to GEDCOM** beside your tree.
- **[Ancestry](https://help.ancestry.com/hc/en-us/articles/53933352542867-Uploading-and-Downloading-Trees)** · As the tree owner, open **Tree Settings → Export tree**. Extract the `.ged` file from the downloaded ZIP.
- **[Gramps](https://www.gramps-project.org/wiki/index.php/Gramps_5.2_Wiki_Manual_-_Manage_Family_Trees)** · Open your tree and choose **Family Trees → Export**, then select GEDCOM.

### How to import a GEDCOM (.ged) file

1. Open `Ancestrama.html` in the extracted package or [get the workshop separately](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.1/Ancestrama.html). The controls are in Portuguese. Choose **Importar GEDCOM** and select the `.ged` or `.gedcom` file.
2. Check the relationships and conversion warnings. Choose the starting person, create the private project and save its ZIP. Each import creates a separate project. Keep original documents and photos handy as they may be missing from the export.
3. To investigate a person or source in chat, open **Assistente → Preparar contexto**. Choose the fields and enter your question. Select **Conferir contexto**, then **Baixar contexto**. Attach the JSON to the chat and keep the local receipt on your computer.

The [importer](v4/skill/referencias/gedcom.md) accepts UTF-8 GEDCOM 5.5.1 and 7.0.x files up to 16 MiB. Imported relationships start as leads to verify. The workshop does not automatically sync with FamilySearch or the chat.

## 4. Start your research

Tell the assistant what you want to discover. If you’ve already asked your question, pick up where you left off.

> My question about [person or branch] is [question]. Compare the documents and tree I shared. Search FamilySearch and other accessible archives. Cross-check names, dates, places, relatives, godparents and witnesses. Cite the sources behind each relationship and explain what remains uncertain. How can I tell people with the same name apart?

For each generation, review who has been identified, which records support each connection and where to look next. Bring new findings back to the conversation to trace connections between branches.

## 5. Save your work and make a book

Use the [research log](v4/skill/referencias/11-operacao.md) to review the records you checked, the images you couldn’t access and the next question for each branch.

Explore the family tree, map and timeline in the workshop. To [create the book in HTML and PDF](v4/skill/referencias/15-entrega.md), choose **Somente eu** for the private edition or **Família** for the family edition. Review both before sharing. Keep the private project ZIP in a safe place. It can include original documents and is unencrypted.

[Brazilian sources](referencias/fontes-brasil.md) · [Immigration](referencias/imigracao.md) · [Workshop guide](v4/README.md) · [MIT license](LICENSE) · [Credits](AVISOS.md)

[Português](README.md) · [Suggest a public source](https://github.com/marcelguinther/ancestrama/issues/new?template=sugerir-fonte.yml)

**Ancestrama** · Marcel Guinther Silveira Barbosa
