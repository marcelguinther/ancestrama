# Ancestrama 4.0.0

[Português](README.md) · [Release](https://github.com/marcelguinther/ancestrama/releases/tag/v4.0.0) · [English guide](v4/skill/README.en.md) · [Optional assistant skill](#use-an-assistant) · [SHA-256 checksums](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0/SHA256.txt)

**[Download Ancestrama.html](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0/Ancestrama.html)** and open it in a desktop browser. The file includes the app and a fictional example. You can build a sourced family tree and a family history book offline, without installation, a terminal, an account or an AI assistant. The controls are in Portuguese.

## Get started

1. Find `Ancestrama.html` in **Downloads**. If you see only a file preview, choose **Open with** and select a browser with JavaScript enabled. **Como usar** opens the help panel.
2. Choose **Experimentar com a família do Vale** to try the demo. Search for **Joannes**, open João’s profile and select the 1907 marriage source. Return to **Início** to work on your own family.
3. Choose **Começar uma pesquisa**, enter a book title and a starting person, then choose **Criar projeto**. The first record starts private. In **Editar dados**, add people, relationships, sources and chapters. Use **Aplicar alterações** to preview changes.
4. **Save before closing.** Choose **Salvar projeto privado → Baixar projeto privado**. Select **Conferir ZIP baixado** and choose your saved copy to check that it matches. If the browser blocks the download, choose **Tentar baixar de novo**. Later, reopen the app and use **Abrir projeto → Escolher arquivos ou ZIP** to resume from that ZIP.

Version 4.0.0 is intended for desktop use. User acceptance testing and testing on physical phones and tablets are still pending. Opening local HTML files, downloading and resuming work can vary by device. Try the reviewed PDF for reading on a phone.

## Which file to keep

| File | Purpose |
|---|---|
| `Ancestrama.html` | Open the app. Save your research separately in a project. |
| `Projeto-privado-….zip` | Resume research with original files and revision history. Keep this unencrypted ZIP private. |
| `Familia.zip` | Read the family edition in HTML and PDF. Review both before considering distribution. |
| `Familia-privado.zip` | Read the complete book in HTML and PDF. Keep both files private. |

To make the book, choose **Família** (family) or **Somente eu** (private). Review the content, confirm your review, generate the edition and choose **Par em ZIP**. Extract the pair and check it under **Conferir arquivos** in the same browser with the same audience selected. You can also download the embedded PDF from the offline HTML reader.

## Privacy

Work on a copy. Keep originals and project history in a private folder outside the skill and repository. Selecting a project folder can include every file inside it in the private ZIP. Before sharing a family edition, check text, photos, captions, links, embedded data and the PDF. Details can identify someone even with their name hidden.

The app does not query archives or send data to an AI service. If using an external assistant, check how it handles data and share only necessary, authorized excerpts. Use fictional data for the pilot and public issue reports.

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

Why does João’s name appear twice? The supplied reading of his marriage record gives *Joannes* in the margin and *João* in his signature. Look up `livro-1907` under **Fontes da pesquisa** (Research sources) on the last page. Both forms come from the same record. The demo has no scan of the original.

## Use an assistant

[Download ancestrama-skill-4.0.0.zip](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0/ancestrama-skill-4.0.0.zip). If your assistant supports skills, use the extracted `ancestrama` folder with `SKILL.md` directly inside it. If your assistant takes folders as context, point it to that folder and ask it to follow `SKILL.md`. The app and guides are included. The repository retains the earlier 3.5 tools for compatibility. Use the official 4.0.0 ZIP for installation.

Copy this request into your assistant. It uses only the [fictional do Vale family](exemplo/familia.json).

```text
Use $ancestrama to explore only the fictional do Vale family in exemplo/familia.json.
Do not search the web. Explain in English which parent-child links are documented,
which come from family accounts, and which are only clues. Cite the sources.
```

## Existing projects

Under **Abrir projeto**, select the private ZIP, a copy of the project folder containing `genealogia.json`, or the Ancestrama JSON dataset with its attachments. Keep the complete project when it includes a custom layout or revision history. There is no direct GEDCOM import.

## License

Ancestrama uses the [MIT License](LICENSE). Keep the [third-party notices](AVISOS.md) when redistributing it.
