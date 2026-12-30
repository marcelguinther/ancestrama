# Ancestrama 4.1.0

**Ancestrama is a genealogy skill for Claude and GPT.** Start with a question about an ancestor, compare records or pick up an existing family history project. You can turn your findings into an interactive family tree and a PDF book with sources.

[**Download the 4.1.0 skill (ZIP)**](https://github.com/marcelguinther/ancestrama/releases/download/v4.1.0/ancestrama-skill-4.1.0.zip) · [Português](README.md) · [Get started](#get-started) · [Sample book](exemplo/familia-do-vale.pdf) · [Offline workshop](#offline-workshop)

**Did João and Joannes refer to the same person?** In the [fictional do Vale family](exemplo/familia.json), the supplied reading of a 1907 marriage record gives *Joannes* in the margin and *João* in the signature. Both spellings come from a single entry in book B, folio 17. The sample contains a reading without a scan of the original. The spelling at birth remains unknown.

## Get started

Choose [where to use the skill](#use-an-assistant), then try the request below with the fictional sample. In a chat, provide the [instructions](SKILL.md) and attach the sample or paste the relevant excerpts.

> Use only the fictional do Vale family in `exemplo/familia.json` and stay offline. Why do João and Joannes appear in the same profile? Was Luzia Eva’s mother? Cite your sources, explain what remains uncertain and suggest a record that could resolve the question.

**What should you look for in the answer?** Two neighbors shared the name Luzia Ribeiro. A matching initial leaves Eva’s parentage uncertain. Look for Eva’s birth record and compare the grandparents, address and informant to distinguish the two candidates.

## Use an assistant

[**Download the 4.1.0 skill**](https://github.com/marcelguinther/ancestrama/releases/download/v4.1.0/ancestrama-skill-4.1.0.zip) and check the [release notes](https://github.com/marcelguinther/ancestrama/releases/tag/v4.1.0). The ZIP contains one `ancestrama/` folder with instructions, guides, sample data, scripts and the optional offline workshop. For local clients, keep `SKILL.md` directly inside `ancestrama/`.

Start your research in the conversation. If you use 4.0, keep the original private ZIP and open a copy in the 4.1 workshop. To apply a previous suggestion, create a fresh excerpt and select which fields the assistant may change. [Proposal review guide in Portuguese](v4/skill/referencias/assistente.md).

| Where you work | How to start |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | Extract the ZIP. Place the entire folder at `~/.claude/skills/ancestrama/`. Start a new session and type `/ancestrama` followed by your question. |
| [Codex](https://developers.openai.com/codex/skills/) | In a workspace separate from your family records, extract the skill to `.agents/skills/ancestrama/`. Start a session in that workspace and ask `Use $ancestrama` followed by your question. |
| [Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) | If your account supports custom skills, import the ZIP with `ancestrama/` at its root and enable the skill. |
| [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | Where available, open Skills and choose **Add → Upload from your computer**. If uploads or the file format are unavailable, use manual context. |

**Manual context.** Point the assistant to the folder and ask it to follow `SKILL.md`. In a text-only chat, paste the instructions and relevant excerpts. You can do this without installing the skill. To test automatic selection, ask the question in a new session without mentioning the skill. Only mark it as selected if the client shows which skill it used.

Reading images, opening files, searching online archives and running scripts depend on the tools and permissions available in your environment. Check that the assistant identifies the sources it actually consulted. Share only the necessary material you have permission to share.

### Questions to try

- **Read a record.** Transcribe the part about the bride’s parents. Mark uncertain words and distinguish the text from your interpretation.
- **Check an identity.** Could both records describe the same man? Compare ages, addresses and witnesses. Look for evidence against the match.
- **Prepare a book.** Tell my grandparents’ story in short chapters with sources. Create a PDF and an interactive family tree, and flag anything to review before sharing.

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

Open the package’s `Ancestrama.html` in a desktop browser. The workshop runs without a terminal, an account or an AI assistant. Its controls are in Portuguese. Choose **Experimentar com a família do Vale** to try the demo. Search for **Joannes** and open the marriage source. Choose **Começar uma pesquisa** for a new project or **Abrir projeto** to resume from a private ZIP, a folder with `genealogia.json` or an Ancestrama JSON dataset and its attachments. Direct GEDCOM import is unavailable.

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
