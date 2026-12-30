# Ancestrama 4.4.0

**Ancestrama is a genealogy skill for Claude and GPT.** Start with a question about an ancestor, compare records or pick up an existing family history project. You can turn your findings into an interactive family tree and a PDF book with sources.

[Download the 4.4.0 skill](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.0/ancestrama-skill-4.4.0.zip) · [Português](README.md) · [Get started](#get-started) · [Sample book](exemplo/familia-do-vale.pdf) · [Offline workshop](#offline-workshop)

## Get started

**Try the [offline workshop](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.0/Ancestrama.html)** with the fictional Vale family. Search for Joannes, inspect the marriage record and see why two women could fit the same initial on Eva’s file.

The [Brazilian research guide](referencias/fontes-brasil.md) covers twelve sources, including parish boundaries, immigration and records of enslaved and freed people. [Import a GEDCOM](v4/skill/referencias/gedcom.md) to review possible namesakes and preserve the original. The [research log](v4/skill/referencias/11-operacao.md) tracks images you checked, could not open or still need to read.


Start a conversation with [an assistant](#use-an-assistant). The workshop is optional. You can investigate a question without building a tree or preparing a book.

### Questions to try

Pick a starting point and adapt a request. Before attaching anything, cover details that identify living people and share only the excerpt you have permission to show.

| What I have | Request to adapt |
|---|---|
| Just a memory | My grandmother said her father arrived by ship. I don’t know the year or the port. Where do I start? |
| I have a certificate | Who is named as the mother in this excerpt? Transcribe the line, mark anything you can’t read and explain what the wording establishes. |
| I have a family tree | My tree links Eva to Luzia. Can you check the source for that relationship and leave a short note so I can pick up where we left off? |

If the assistant can’t open a link, paste the text or attach an excerpt you have permission to share. If all you have is a reference, give any details you know about the book, folio or entry.

### Try it without sharing documents

Copy the request below. It includes everything you need from the [fictional do Vale family](exemplo/familia.json).

> Stay offline and use only this fictional example. A reading of the 1907 marriage entry in book B, folio 17, says the groom signed João and someone else wrote Joannes in the margin. The family says Luzia was Eva’s mother. Only an initial matches and two neighbors were named Luzia Ribeiro. Why are both spellings in the same profile? Which Luzia was Eva’s mother? Leave a note for next time.

**One possible answer**

According to the reading of the 1907 marriage entry (book B, folio 17), João signed his name and another hand wrote Joannes in the margin. Both spellings come from one entry. The sample includes no scan, and the spelling at birth is still unknown. The initial alone can’t distinguish the two women named Luzia.

**Note for next time** · A family story and a matching initial link Eva to Luzia. Keep that relationship as a lead. Look for Eva’s birth record and compare the maternal grandparents, address and informant with what’s known about both families.

## Use an assistant

[Download the ZIP](https://github.com/marcelguinther/ancestrama/releases/download/v4.4.0/ancestrama-skill-4.4.0.zip) and choose your assistant below. The file `ancestrama-skill-4.4.0.zip` contains one `ancestrama/` folder with instructions, guides, sample data, scripts and the optional offline workshop. For local clients, keep `SKILL.md` directly inside that folder.

If you use an earlier version, keep the original private ZIP and open a copy in the workshop. To apply a previous suggestion, create a fresh excerpt and select which fields the assistant may change. [Proposal review guide in Portuguese](v4/skill/referencias/assistente.md).

| Where you work | How to start |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | Extract the ZIP. Place the entire folder at `~/.claude/skills/ancestrama/`. Start a new session and type `/ancestrama` followed by your question. |
| [Codex](https://developers.openai.com/codex/skills/) | In a workspace separate from your family records, extract the skill to `.agents/skills/ancestrama/`. Start a session in that workspace and ask `Use $ancestrama` followed by your question. |
| [Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) | If your account supports custom skills, import the ZIP with `ancestrama/` at its root and enable the skill. |
| [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | Where available, open Skills and choose **Add → Upload from your computer**. If uploads or the file format are unavailable, use manual context. |

**Manual context.** Point the assistant to the folder and ask it to follow `SKILL.md`. In a text-only chat, paste the instructions and relevant excerpts. You can do this without installing the skill. To test automatic selection, ask the question in a new session without mentioning the skill. Only mark it as selected if the client shows which skill it used.

Reading images, opening files, searching online archives and running scripts depend on the tools and permissions available in your environment. Check that the assistant identifies the sources it actually consulted. Share only the necessary material you have permission to share.

## From research to a book

Keep a private folder for each family outside the skill. Use the [project manifest](v4/skill/referencias/14-projeto.md) to locate the current dataset and journal. Preserve IDs, original files and earlier versions. The repository retains the 3.5 tools for compatibility.

An assistant with local execution can use the package’s `scripts/entregar.cjs` with a standard dataset or a project ZIP. This requires Node.js 24, `playwright-core` and Chrome or Chromium. A person must review the preview for each audience before generating the final HTML and PDF pair. Check both files and their sources. See the [delivery guide](v4/skill/referencias/15-entrega.md).

For a project with a linked layout profile, use the complete project ZIP. The script accepts profiles recognized by the workshop when you supply the independently approved external SHA-256 checksum with `--perfil-revisado`. Reopening or rebuilding approved editions with an editorial receipt requires the offline workshop.

## Read the sample book

Open the [PDF](exemplo/familia-do-vale.pdf) and find **Árvore da família** (Family tree). In the [tree](exemplo/arvore.png), each line connects a child to a parent. The [five labels](v4/skill/referencias/dados.md) describe the evidence for that relationship.

| Portuguese label | English | Line | What it means |
| --- | --- | --- | --- |
| Documentado | Documented | Solid | A cited record supports the link. |
| Confirmado | Confirmed | Solid | A record or written explanation supports confirmation. |
| Provável | Probable | Dashed | The evidence points the same way but is incomplete. |
| Relato familiar | Family account | Dashed | The family reported the relationship. |
| Pista | Clue | Dashed | The link is a hypothesis to test. |

A link without an assigned level also has a dashed line. Raul’s baptism (`bat`) names João and Beatriz as his parents. The dashed line from Eva to Luzia needs more evidence. Two neighbors shared Luzia’s name.

To find the marriage entry, look up `livro-1907` under **Fontes da pesquisa** (Research sources) on the last page.

**Successive corrections.** When rebuilding an approved book, the workshop checks the history of protected names. If a name changed several times since approval, an intermediate spelling may require a separate editorial review. Keep the history and your private copies.

## Offline workshop

**New in 4.4** · Open **Pesquisa → Investigar**. In the Vale demo, find João and compare the suggested spellings with his signature in the marriage record. In your tree, filter by name or ID to review opposing citations, inconsistent dates and possible namesakes. The workshop lists up to 300 findings and leaves your records intact. The [migration guide](referencias/imigracao.md) covers Germany, Italy, Portugal and Poland in Portuguese.

Choose **Preparar campanha** to turn a question into a research plan. Add a place, time period and branch. Under **Campanhas → Investigar em paralelo**, review independent tasks and alternative routes. Share only authorized excerpts. The workshop organizes the queue locally without contacting archives or starting agents.

**Timeline** · In the workshop, select **Incluir cronologia e perguntas com fontes** before reviewing your preview. Open **Sumário → Ver cronologia e perguntas** in the reader. Branches come from the book’s chapters. The PDF can include up to three questions linked to source pages, one per person. Review the result for each audience. This session option is disabled for approved editorial profiles. On narrow screens, **Ler nomes** zooms in on the tree and **Enquadrar** restores the full view.

Open the package’s `Ancestrama.html` in a desktop browser. The workshop runs without a terminal, an account or an AI assistant. Its controls are in Portuguese. Choose **Experimentar com a família do Vale** to try the demo. Search for **Joannes** and open the marriage source. Choose **Começar uma pesquisa** for a new project or **Abrir projeto** to resume from a private ZIP, a folder with `genealogia.json` or an Ancestrama JSON dataset and its attachments.

**If your tree is in GEDCOM**, choose **Importar GEDCOM**. The workshop imports a [subset of versions 5.5.1 and 7 in UTF-8](v4/skill/referencias/gedcom.md). Review the warnings and choose the starting person. The import creates a new private project without merging trees. Keep the original and review anything left out. Imported relationships start as leads.

[Source coverage for each claim](v4/skill/referencias/dados.md) helps you spot gaps. A citation alone can’t establish a relationship.

**Save before closing.** Choose **Salvar projeto privado → Baixar projeto privado**. Select **Conferir ZIP baixado** and choose your saved copy to check that it matches. Reopen it under **Abrir projeto**. See the [English guide](v4/skill/README.en.md). User acceptance testing and testing on physical phones and tablets are still pending.

## Which file to keep

| File | Purpose |
|---|---|
| `Ancestrama.html` | Open the workshop. Save your research separately in a project. |
| `Projeto-privado-….zip` | Resume research with original files and revision history. Keep this unencrypted ZIP private. |
| `Familia.zip` | Read the family edition in HTML and PDF. Review both before considering distribution. |
| `Familia-privado.zip` | Read the complete book in HTML and PDF. Keep both files private. |

To make the book, choose **Família** (family) or **Somente eu** (private). Review the content, confirm your review, generate the edition and choose **Par em ZIP**. Extract the pair and check it under **Conferir arquivos** in the same browser with the same audience selected. You can also download the embedded PDF from the offline HTML reader.

## Privacy

Work on a copy. Keep originals and project history in a private folder outside the skill and repository. Selecting a project folder can include every file inside it in the private ZIP. Before sharing a family edition, check text, photos, captions, links, embedded data and the PDF. Details can identify someone even with their name hidden.

The workshop does not query archives or send data to an AI service. If using an external assistant, check how it handles data and share only necessary, authorized excerpts. Use fictional data for the pilot and public issue reports.

## For developers

With Node.js 24, run `node v4/build.cjs` followed by `node v4/skill.cjs` at the repository root. The ZIP and HTML go to `v4/dist/`. See the [test setup](v4/README.md) and [skill evaluation cases](v4/test/avaliacao-skill.md) in Portuguese.

## License

Ancestrama uses the [MIT License](LICENSE). Keep the [third-party notices](AVISOS.md) when redistributing it.

## Suggest a source

Use the [public contribution form](https://github.com/marcelguinther/ancestrama/issues/new?template=sugerir-fonte.yml) to propose an archive, a correction or a research method. Include institutional links and fictional examples only. Suggestions are reviewed before inclusion.
