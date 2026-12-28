# Ancestrama

Ancestrama is an AI skill for people tracing their family history. It helps you compare records, tell people with the same name apart, and turn your findings into an interactive family tree and a PDF book with sources.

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
