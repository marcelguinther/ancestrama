# Ancestrama

Ancestrama is an AI skill for people tracing their family history. It helps you compare records, tell people with the same name apart, and turn your findings into an interactive family tree and a PDF book with sources.

> **4.0 Beta 3 preview for testing with fictional data.** [Download Ancestrama.html](https://github.com/marcelguinther/ancestrama/releases/download/v4.0.0-beta.3/Ancestrama.html) and open it in your browser. No installation or terminal required. [See the guide and optional skill](v4/skill/README.en.md). The instructions below are for the [stable 3.5.0 release](https://github.com/marcelguinther/ancestrama/tree/main).

## Install the skill

[Download the latest release ZIP](https://github.com/marcelguinther/ancestrama/releases/latest/download/ancestrama.zip) and unzip it. Move the `ancestrama` folder into your AI assistant’s skills directory. Remove any suffix GitHub added to the folder name. [SKILL.md](SKILL.md) should sit directly inside `ancestrama`.

If your assistant has no skills directory, open the folder as context and ask it to follow `SKILL.md`.

## Try it without sharing personal details

Copy this request into your assistant. It uses only the [fictional do Vale family](exemplo/familia.json).

```text
Use $ancestrama to explore only the fictional do Vale family in exemplo/familia.json.
Do not search the web. Explain in English which parent-child links are documented,
which come from family accounts, and which are only clues. Cite the sources.
```

## Build the sample tree

You need Python 3.10 or later and a web browser. You can use the unzipped sample on your computer without an AI assistant. The messages and the tree are in Portuguese.

1. Open a terminal in the `ancestrama` folder, the one that contains `SKILL.md`.
2. Check your Python version. On Windows, replace `python3` with `py -3` in each command. If `py` is unavailable, use `python` if `python --version` reports 3.10 or later.

   ```sh
   python3 --version
   ```

3. Check the sample data. Expect one line beginning with **A conferência verifica**. It explains that the tool checks whether the cited documents are listed in the data. You still need to judge whether they support a relationship.

   ```sh
   python3 -B ferramentas/montar.py exemplo/familia.json --so-conferir
   ```

4. Build the tree. The tool saves `arvore-demo.html` one level up, next to the `ancestrama` folder.

   ```sh
   python3 -B ferramentas/montar.py exemplo/familia.json ../arvore-demo.html --compartilhar
   ```

   The message **Fichas protegidas · 1** means one profile is protected. The `--compartilhar` option creates the sharing edition. Iara is marked as living, so she appears as **Pessoa reservada** (Private person).

5. Open `arvore-demo.html` in your browser. Type **Joannes** in **Procurar alguém** (Find someone) and press Enter. The profile for **João do Vale** opens.
6. Find the 1907 entry **Assina o livro de casamento** (Signs the marriage register). Select **[livro-1907]** on that line. You should see **Casamento de João e Beatriz** (João and Beatriz’s marriage) and **livro B, folha 17** (book B, folio 17).

If you run step 4 again, change `../arvore-demo.html` to a new name such as `../arvore-demo-2.html`. The tool stops with `FileExistsError` if the file already exists.

## Read the sample book

Open the [PDF](exemplo/familia-do-vale.pdf) and find **Árvore da família** (Family tree). In the [tree](exemplo/arvore.png), each line connects a child to a parent. The [five labels](referencias/dados.md) describe the evidence for that relationship.

| Portuguese label | English | Line | What it means |
| --- | --- | --- | --- |
| Documentado | Documented | Solid | A cited record supports the link. |
| Confirmado | Confirmed | Solid | A record or written explanation supports confirmation. |
| Provável | Probable | Dashed | The evidence points the same way but is incomplete. |
| Relato familiar | Family account | Dashed | The family reported the relationship. |
| Pista | Clue | Dashed | The link is a hypothesis to test. |

A link without an assigned level also has a dashed line. Raul’s baptism (`bat`) names João and Beatriz as his parents. The dashed line from Eva to Luzia needs more evidence. Two neighbors shared Luzia’s name.

Why does João’s name appear twice? His marriage record gives *Joannes* in the margin and *João* in his signature. Look up `livro-1907` under **Fontes da pesquisa** (Research sources) on the last page. Both forms come from the same record.

## What runs where

The Python tools check data and build the HTML tree on your computer. A local browser prints the PDF. The scripts make no calls to AI services. Your chosen assistant processes your requests and the material you give it. Check how the service handles that data before sharing records.

## Limits and privacy

The interface and example are in Portuguese. The tools use Ancestrama JSON and cannot import GEDCOM directly. Check the assistant’s conclusions against the original records.

Keep your research in a private folder outside the skill. Before sharing an edition, check the text, images, embedded data and PDF for details that could identify living people, even after filtering.

## License

Ancestrama uses the [MIT License](LICENSE). Keep the [third-party notices](AVISOS.md) when redistributing it.
