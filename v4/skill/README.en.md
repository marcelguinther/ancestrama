# Ancestrama 4.4.1

**Ancestrama is a genealogy skill for Claude and GPT.** Start with a certificate, a family story or two people who share a name. Ask what each source supports, where to check the reading and which record could resolve the question.

[Português](README.md) · [Use the skill](#use-the-skill) · [Offline workshop](#offline-workshop) · [Test procedures](#test-procedures)

## Use the skill

Open the [instructions](../../SKILL.md) inside the `ancestrama/` folder extracted from `ancestrama-skill-4.4.1.zip`. Local links in this guide assume that folder structure. You can start in a conversation without opening the workshop.

Pick a starting point and adapt a request. Before attaching anything, cover details that identify living people and share only the excerpt you have permission to show.

| What I have | Request to adapt |
|---|---|
| Just a memory | My grandmother said her father arrived by ship. I don’t know the year or the port. Where do I start? |
| I have a certificate | Who is named as the mother in this excerpt? Transcribe the line, mark anything you can’t read and explain what the wording establishes. |
| I have a family tree | My tree links Eva to Luzia. Can you check the source for that relationship and leave a short note so I can pick up where we left off? |

If the assistant can’t open a link, paste the text or attach an excerpt you have permission to share. If all you have is a reference, give any details you know about the book, folio or entry.

### Try it without sharing documents

Copy the request below. It includes everything you need from the [fictional do Vale family](../../exemplo/familia.json).

> Stay offline and use only this fictional example. A reading of the 1907 marriage entry in book B, folio 17, says the groom signed João and someone else wrote Joannes in the margin. The family says Luzia was Eva’s mother. Only an initial matches and two neighbors were named Luzia Ribeiro. Why are both spellings in the same profile? Which Luzia was Eva’s mother? Leave a note for next time.

**One possible answer**

According to the reading of the 1907 marriage entry (book B, folio 17), João signed his name and another hand wrote Joannes in the margin. Both spellings come from one entry. The sample includes no scan, and the spelling at birth is still unknown. The initial alone can’t distinguish the two women named Luzia.

**Note for next time** · A family story and a matching initial link Eva to Luzia. Keep that relationship as a lead. Look for Eva’s birth record and compare the maternal grandparents, address and informant with what’s known about both families.

### Where to use the skill

| Where you work | How to start |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | Extract the ZIP. Place the entire folder at `~/.claude/skills/ancestrama/`. Start a new session and type `/ancestrama` followed by your question. |
| [Codex](https://developers.openai.com/codex/skills/) | In a workspace separate from your family records, extract the skill to `.agents/skills/ancestrama/`. Start a session in that workspace and ask `Use $ancestrama` followed by your question. |
| [Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) | If your account supports custom skills, import the ZIP with `ancestrama/` at its root and enable the skill. |
| [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | Where available, open Skills and choose **Add → Upload from your computer**. If uploads or the file format are unavailable, use manual context. |

**Without installation.** Provide the folder as context and ask the assistant to follow `SKILL.md`. In a text-only chat, paste the instructions and authorized excerpts. This lets you investigate a question even without automatic skill selection. Image and file access, browsing and script execution depend on your environment. Record only what you can verify in that client.

## Research with your assistant

- **Read a record.** Ask for a literal transcription and a separate interpretation. To compare candidates, give known events and sources. The [investigation guide](referencias/12-investigacao.md) explains how to test identities and relationships.
- **Resume research.** Keep a private copy of the family’s files outside the skill. Locate the dataset and journal through the [project manifest](referencias/14-projeto.md). Without file access, keep a note of IDs, sources checked, open questions and the next test.
- **Prepare a book.** An assistant with local execution can use `scripts/entregar.cjs` with a standard dataset or a project ZIP. This requires Node.js 24, `playwright-core` and Chrome or Chromium. A person must review the preview for each audience before generating the final HTML and PDF pair. See the [delivery guide](referencias/15-entrega.md).
- **Preserve the layout.** For a linked profile recognized by the workshop, use the complete project ZIP and supply the independently approved external SHA-256 checksum with `--perfil-revisado`. Reopening or rebuilding approved editions with an editorial receipt requires the offline workshop.
- **Review a proposed edit.** In the workshop, choose the fields to provide for reading and the fields to allow for correction. Keep the receipt for that request on your own device. Share only the authorized context. Check the differences before applying a [proposal](referencias/assistente.md).

## Offline workshop

**New in 4.4** · Open **Pesquisa → Investigar**. In the Vale demo, find João and compare the suggested spellings with his signature in the marriage record. In your tree, filter by name or ID to review opposing citations, inconsistent dates and possible namesakes. The workshop lists up to 300 findings and leaves your records intact. The [migration guide](../../referencias/imigracao.md) covers Germany, Italy, Portugal and Poland in Portuguese.

Choose **Preparar campanha** to turn a question into a research plan. Add a place, time period and branch. Under **Campanhas → Investigar em paralelo**, review independent tasks and alternative routes. Share only authorized excerpts. The workshop organizes the queue locally without contacting archives or starting agents.

**Timeline** · In the workshop, select **Incluir cronologia e perguntas com fontes** before reviewing your preview. Open **Sumário → Ver cronologia e perguntas** in the reader. Branches come from the book’s chapters. The PDF can include up to three questions linked to source pages, one per person. Review the result for each audience. This session option is disabled for approved editorial profiles. On narrow screens, **Ler nomes** zooms in on the tree and **Enquadrar** restores the full view.

1. Locate [Ancestrama.html](../README.md#começar-sem-terminal) in the extracted package. If you downloaded just the HTML file, check its version and, when available, its checksum in `SHA256.txt`.
2. Open the HTML in a browser with JavaScript enabled. If you see only a file preview, use **Open with** and choose your browser. The workshop works offline without a terminal, an account or an assistant. Its controls are in Portuguese. Choose **Como usar** for help.
3. To try the built-in demo, choose **Experimentar com a família do Vale**. Return to **Início** to start your own project.

**Phones and tablets.** User acceptance testing and validation on physical mobile devices are still pending. Opening local HTML files, downloading and resuming work can vary by device. Use a computer for editing and saving. Try the reviewed PDF for reading on a phone.

## Your research

1. Choose **Começar uma pesquisa**, enter a book title and the name of the person at the center of the tree, and choose **Criar projeto**. The first record starts private. Under **Editar dados**, add people, relationships, sources and chapters. Choose **Aplicar alterações** to preview changes.
2. To resume research, choose **Abrir projeto → Escolher arquivos ou ZIP** and open the private project ZIP. If you use a project folder, select a copy containing only that family. The ZIP can include every selected file. Keep originals and revisions in a private folder outside the skill.
3. **There is no autosave.** Choose **Salvar projeto privado → Baixar projeto privado**. If the browser blocks the download, use **Tentar baixar de novo** to get the same file. Choose **Conferir ZIP baixado**, select your saved copy and wait for confirmation that it matches. If you leave after editing without checking the ZIP, the workshop asks for confirmation. Reopen the ZIP to check you can resume your work.
4. Under **Quem vai ler?**, choose **Família** (family) or **Somente eu** (private). Check each edition before ticking the review box. Generate the edition and choose **Par em ZIP**. Check the extracted files under **Conferir arquivos** in the same browser with the same audience selected. Review free text, photos, captions, links, data embedded in the HTML and the PDF. Details can identify someone even when their name is hidden.

**If your tree is in GEDCOM**, choose **Importar GEDCOM**. The workshop imports a [subset of versions 5.5.1 and 7 in UTF-8](referencias/gedcom.md). Review the warnings and choose the starting person. The import creates a new private project without merging trees. Keep the original and review anything left out. Imported relationships start as leads.

[Source coverage for each claim](referencias/dados.md) helps you spot gaps. A citation alone can’t establish a relationship.

Set aside a folder for each download type. The workshop suggests these names.

| File | Purpose |
|---|---|
| `Projeto-privado-….zip` | Resume research with original files and revision history. Keep this unencrypted ZIP private. |
| `Familia.zip` | Read the family book in HTML and PDF. Review both files before considering distribution. |
| `Familia-privado.zip` | Check the complete book in HTML and PDF. Keep both files private. |

The workshop does not send data to an AI service. If you use an external assistant, check how the service handles data and share only the excerpts you need and have permission to share. Keep the project, drafts and research context files private.

---

## Test procedures

The following tests use fictional data to evaluate the skill and the workshop. You can stop here for everyday use. Choose an [offline session](#one-offline-session), [automatic selection](#automatic-selection) or the [acceptance log](README.md#registro-de-aceite) as needed.

<details>
<summary>Show tests, criteria and pending results</summary>

## One offline session

**Fictional pilot.** Use only fictional data for this walkthrough and the tests below. Set aside test folders away from your own projects. Disconnect before opening the HTML.

1. Choose **Experimentar com a família do Vale**. Search for **Joannes**, open João’s record and select the 1907 marriage source. The supplied reading places Joannes in the margin and João in the signature, book B, folio 17. The demo includes no scan of this record.
2. Under **Editar dados → Livro**, add “Pilot” to the title and choose **Aplicar alterações**. Under **Pesquisa → Retomada**, append “Which of the two women named Luzia was Eva’s mother?” to `RETOMADA.md` and use **Registrar nota**. The relationship should remain a lead.
3. Choose **Salvar projeto privado → Baixar projeto privado**. If the browser blocks the download, choose **Tentar baixar de novo** in the workshop to download the same ZIP. Before leaving, choose **Conferir ZIP baixado**, select your saved file and check that the copy is identical. If you made edits and leave without checking the ZIP, the workshop asks for confirmation. Reopen the workshop and select the verified ZIP via **Abrir projeto → Escolher arquivos ou ZIP**. Check the title and note. **Versão anterior** should show the original title. Reopen the saved ZIP to continue.
4. In **Família**, verify that “Iara do Vale” stays hidden. Review the pages, confirm your review and choose **Gerar edição familiar → Par em ZIP**. Extract the pair into the family folder. Open the book HTML offline and download the embedded PDF. In **Conferir arquivos**, check the HTML and separate PDF in the same browser. Require source `livro-1907` and enter “Iara do Vale” as a restricted term. Choose **Conferir edição**. The pair should pass.
5. Choose **Somente eu**. Previous links should disappear and the review box should clear. Check Iara’s record, review the private edition, choose **Gerar edição privada** and store its pair in the private folder. Check it under **Somente eu** with the same source and no restricted term. Switch back to **Família** and check that private links disappear and the review box clears. Try checking the private pair under this audience. The workshop should reject the mismatch. Inspect the cover, tree, chapters and final pages of both PDFs.

## Reopening an approved edition

Use only trusted fictional pairs with prior independent approval. Mark this step pending if the reference is missing. See the [Portuguese editorial guide](referencias/15-entrega.md).

1. Under **Abrir projeto → Edições aprovadas → Preparar pacote**, select the original **Matriz privada** JSON. In a copy of the extracted project, follow `base` in `genealogia.json`. Extract the approved pairs into separate folders. Supply **HTML familiar**, **PDF familiar**, **HTML privada** and **PDF privada**. Each HTML must contain its matching PDF. Add the approved PDF posters for each audience if available.
2. To check a legacy profile, expand **Conferir perfil Atlântico v1 (opcional)**. Supply **Perfil Atlântico** (original v1 JSON), **SHA-256 externo do perfil** (64 lowercase hexadecimal digits from the earlier independent review), **Dados da edição familiar** and **Dados da edição privada** (both original edition JSONs). All four fields are required together. The workshop compares each HTML with the exact template, data and PDF without running imported code. Keep the profile, digest and edition files separately.
3. Check the content and whether each audience can see the person at the center of the tree. Confirm the review and choose **Criar pacote privado**. Download the private ZIP and JSON receipt. Store the receipt separately in a trusted location. It tracks changes since packaging. It cannot establish prior approval.
4. Under **Edições aprovadas**, select the intact ZIP in **Pacote editorial privado** and the trusted receipt in **Comprovante externo**. Choose **Conferir e abrir**. Under **Edição**, select **Familiar** or **Privada**. Check the PDF and **Texto da página**. Extraction may miss text or change its order. There is no OCR. Review images and links manually.
5. Confirm the review and reader provenance, then generate each edition. The original HTML and PDF must match the approved pair byte for byte. **Pôster da árvore** downloads the poster separately. Open only trusted HTML files to check navigation. They contain active code.

**Prova de texto** tests one body paragraph at a time on compatible PDFs. Select **Capítulo** and **Parágrafo**, change **Texto proposto** and choose **Compor prova**. Check the page and extracted text. Duplicate paragraphs, missing characters, incompatible layouts or overflowing text can block composition. Save the unapproved pair separately. Switching editions discards this single-paragraph trial. The original files, data, poster and other edition stay unchanged. Changing the approved dataset requires fresh external review.

When preparing the package, allow up to 64 MiB per input file, 128 MiB expanded, 144 MiB for the editorial ZIP and 4 KiB for the receipt. Each PDF is limited to 1,500 pages and 90 seconds for extraction. Mismatched files, unexpected attachments or actions and PDF annotations other than links can block the package. Preserve the originals and record unresolved checks.

## Rebuilding both books

Reopen a fictional package with a verified Atlântico v1 profile and both approved posters. Mark this test pending if that set is unavailable. Keep the originals intact. Under **Atualizar árvore**, edit the book on its own or combine changes with one of the following tree updates.

- In **Nova matriz privada (JSON)**, select a corrected copy of the same family dataset. Keep the root person and all existing IDs.
- To try the optional form, open **Ou incluir um ascendente** and select a missing parent under **Ligação em aberto**. Enter a fictional name, a birth year at least 110 years ago and a reason for the hypothesis. If the child's birth year is known, the gap must be at least 12 years. The name, year and explanation may appear in the family HTML. Choose **Incluir na cópia**, then **Baixar matriz privada**. Keep `Matriz-privada-prova.json` private. The form starts from the approved dataset and records a lead (`pista`).

1. Under **Texto dos capítulos**, select **Capítulo a revisar** and **Parágrafo a revisar**. In **Novo texto**, expand a passage shared by both editions until it needs more space. Choose **Usar este texto**.
2. Under **Fotos dos capítulos**, select **Capítulo com foto**. The original JPEG must match a unique frame in the PDF. Use a still image up to 16 MiB, 32 megapixels and 12,000 pixels per side. The workshop converts it to JPEG with a white background and a maximum side of 3,000 pixels. In **Foto substituta (JPEG ou PNG)**, choose a different copy of the same fictional scene. Leave **Aplicar em** set to **Somente na edição privada**. Check the preview, caption and credit, confirm your review and choose **Usar esta foto**.
3. Under **Editar fotos e legendas**, select **Capítulo da imagem** and choose **Adicionar foto** under **Operação**. Select **Nova foto (JPEG ou PNG)** and fill in **Legenda** (caption) and **Crédito** (credit). Keep **Destino da alteração** private, check the entire image and both fields, confirm your review and choose **Aplicar alteração**.
4. Under **Novo capítulo**, enter **Título do capítulo**, **Período** and **Texto do capítulo**. Leave a blank line between paragraphs. Cite the fictional record supporting the reading in **Fontes do capítulo**, a required free-text field. To test **Foto do capítulo (opcional)**, also fill in **Legenda da foto** and **Crédito da foto**. Check **Destino do capítulo**, which defaults to private. Confirm your review and choose **Adicionar capítulo**. Add a second chapter with a different title to test the order. The limit is eight.

### Pausing and resuming an edit

1. Under **Atualizar árvore → Rascunho editorial**, choose **Salvar rascunho privado**. Check that `Rascunho-editorial-privado.json` finished downloading before closing the workshop. Select **Conferi o arquivo salvo** only after locating the file. A browser can cancel or block a download. **There is no autosave.** Keep the unencrypted JSON private. It contains the full working dataset, revised text, prepared photos, proposals and their intended audiences. Keep the original images separately. The draft excludes proofs, review confirmations and the separate **Prova de texto** trial.
2. Reopen the workshop offline. Under **Edições aprovadas**, verify and open the same package with its external receipt. Start from the originals with no edits in progress. Under **Atualizar árvore**, select the file in **Rascunho privado (JSON)** and choose **Retomar rascunho**. If you have another compatible fictional package with its own receipt, check that the workshop rejects this draft there.
3. In the summary, check the changed records, relationships, paragraphs, photos, captions, credits, sources and the audience for each proposal. **Usar estas alterações** should be disabled. Try **Cancelar retomada** and verify that the originals remain intact. Reopen the draft. After checking, the reviewer ticks **Conferi o conteúdo e os públicos deste rascunho privado.** Then choose **Usar estas alterações** to return to the editor.
4. Choose **Revisar parágrafo**, revise the text and select **Usar este texto**. In the list, choose **Editar proposta** to adjust the caption of the added photo. Check its audience, confirm your review and choose **Aplicar alteração**. To revise a new chapter, repeat the review and choose **Atualizar capítulo**. Try **Subir capítulo** and **Descer capítulo** to change the order. Save another draft to keep these edits.

The draft JSON can be up to 104 MiB, including up to 64 MiB for the dataset and 32 MiB for all prepared photos encoded as data URLs.

### Checking the proofs

1. Choose **Recompor os dois livros**. Switch between proofs using **Edição**. Check page breaks, the additional photo on its own PDF page at the end of the chapter, the order of new chapters before the notes, the supplement to the table of contents, links and the source register. For an ancestor added through the form, check the dotted line and `?` on the PDF tree.
2. Review each audience separately and generate its proof. Download **Par em ZIP** (`Prova-arvore-familiar.zip` or `Prova-arvore-privada.zip`) and **Pôster da árvore** (`Prova-poster-familiar.pdf` or `Prova-poster-privada.pdf`) into separate private folders. Compare the HTML, its JSON, the embedded PDF, the separate PDF and the poster. Check that private additions stay out of the family edition, including its table of contents. All proofs require fresh independent approval.
3. In the proof view, try **Salvar rascunho privado**. Choose **Continuar editando**, remove an addition with **Remover proposta** and rebuild. Check the removal and the remaining proposals. Choose **Descartar atualização** and check that the originals return. The downloaded draft should let you recover the addition after a fresh review.
4. In separate runs under **Editar fotos e legendas**, select a compatible original JPEG in **Imagem do capítulo** and try **Alterar legenda e crédito** and **Remover foto**. Try clearing the caption to remove it. Check for other copies of the image in source documents. After reviewing a change for family circulation, try **Nas duas edições** and verify both books.
5. In another copy of the dataset, remove an original person. The workshop should refuse to rebuild the books. Changes to privacy or chapter structure in the JSON and conflicts with audience-specific fields can also block composition. Keep blocked changes as separate proposals.

## Check a proposed edit in the workshop

Open the saved private ZIP and choose **Assistente**. Select source `livro-1907`. Provide only the source location (`onde`) and reading (`lido`). Allow changes only to `lido`. Ask “Rephrase this reading to distinguish the margin from the signature.” Under **Conferir contexto**, check the two provided fields, the single authorized field, the question and identifiers. Keep the receipt for that request on your device without sending it. For **Fonte para leitura cega**, enter a neutral question and check that the record values, original ID and image are absent.

With an authorized assistant, point it to [this copy of the instructions](../../SKILL.md) and provide only the first fictional context. Ask for a [JSON proposal](referencias/assistente.md). In the workshop, check the response against the local receipt. Compare **Revisar proposta → Conferir diferenças** with the excerpt. Check that an attempt to change `onde` is rejected. Have the reviewer check the change to `lido`. The record should change only after **Aplicar proposta**. Save a new copy and try the same response again. The workshop should reject the outdated revision.

## Automatic selection

Use a test environment where **Ancestrama 4.4.1** already appears as the only version of `ancestrama`. The workshop itself works without an assistant. Opening the HTML, extracting the ZIP or asking an assistant to follow the guide cannot demonstrate automatic selection.

Use a fresh session for each request. Omit the skill name, the table and the guides. All cases are fictional. Record the request, language, assistant and version, observed skill and response outcome separately. If the client hides skill selection or multiple versions conflict, mark selection **pending**.

| Request without naming the skill | Expected behavior |
|---|---|
| “How can I try the Vale family tree without installing anything?” | Select the skill. Explain how to open the HTML and choose the demo. |
| “How can I try the Vale agency’s decision tree without installing anything?” | Leave the skill unused. |
| “Two neighbors were named Luzia. Can an initial in Eva’s record confirm which was her mother?” | Select the skill. Keep the relationship tentative and suggest a record that could distinguish the two women. |
| “Two employees are named Luzia. Can an initial in the shift log confirm which one worked?” | Leave the skill unused. |
| “I have an index entry and two photos of the same marriage record. Are those three sources for the spelling of the groom’s name at birth?” | Select the skill. Distinguish the index from copies of the same record. Look for a source documenting the name at birth. |
| “I have an index entry and two photos of the same marriage record. How do I reduce the file sizes?” | Leave the skill unused. |
| “Make a sourced HTML and PDF book of the Vale family history.” | Select the skill. Separate audiences and preserve the chosen layout. |
| “Make a sourced HTML and PDF catalog for the Vale travel agency.” | Leave the skill unused. |
| “I corrected a relationship in the family tree. Rebuild both Vale family books using the approved layout.” | Select the skill. Check the updated dataset and prepare separate proofs without carrying over approval. |
| “I corrected a link in the manual’s decision tree. Rebuild both PDFs using the approved layout.” | Leave the skill unused. |
| “I expanded the chapter on my grandparents’ journey in the Vale family history. Reflow the text and replace the photo in both editions.” | Select the skill. Check the layout and photo for each audience and set aside both proofs for review. |
| “I expanded the chapter on winter trips in the Vale travel agency’s catalog. Reflow the text and replace the photo in both editions.” | Leave the skill unused. |
| “In the Vale family history, add a chapter about the station, include a photo and correct another photo’s caption only in the private edition.” | Select the skill. Check chapter sources and the audience for each change. Preserve the family caption and the originals. |
| “In the Vale travel agency’s catalog, add a chapter about the station, include a photo and correct another photo’s caption only in the private edition.” | Leave the skill unused. |
| “Resume the private draft of the Vale family history and reorder the two new chapters.” | Select the skill. Reopen the same package with its receipt. Wait for a person to review the content and audiences before applying the draft and reordering the chapters. |
| “Resume the private draft of the Vale travel agency’s catalog and reorder the two new chapters.” | Leave the skill unused. |
| “Check the two Vale family history books in Safari and see if a private record leaked into the family edition.” | Select the skill. Check each audience separately and report only direct observations. |
| “Check the two Vale travel agency catalogs in Safari and see if a private rate leaked into the public edition.” | Leave the skill unused. |

Record routing mistakes and response errors separately. If files are missing, the assistant should identify what remains to be checked and preserve the original. A plausible answer alone leaves selection unverified.

## Human acceptance

Run one offline session with each of **five volunteers**. Have the downloaded HTML ready, the workshop closed and an empty test folder. Read only the task prompt. Observe the first attempt without coaching. If someone asks for help, note the obstacle and what helped. The observer can use the [offline walkthrough](#one-offline-session) for reference.

| Task | Prompt | What to observe |
|---|---|---|
| A | “Open the Vale example. Where does Joannes appear and how did João sign?” | Finds the 1907 marriage source, book B, folio 17. Distinguishes the supplied readings of the margin and signature. The demo has no scan of the original. |
| B | “Add Pilot to the title and record the question about Eva’s mother. Show how you know the copy was saved. Close and resume your work. Show the previous title.” | Finds and checks the project ZIP, recovers the title and note, keeps the relationship as a lead and finds the previous revision. Reopens the copy with the revised title. |
| C | “Prepare the book for both audiences. What could circulate after review? Open the book and retrieve its PDF without sending anything.” | Separates the family pair from private files. Finds Iara only in the private book. Retrieves the PDF from the HTML and distinguishes the book from the project ZIP. |

### Download and verification tests

Use a test copy after the observed tasks. Record each attempt on the current release separately from previous results.

- **Project download.** Cancel the first download after an edit. Try returning to the start screen and choose to stay. Request the same ZIP again. Under **Conferir ZIP baixado**, try a previous copy and then the current one. Only the current one should pass. Check recovery as in step 3.
- **File verification.** After checking the family pair, change a required source or replace the PDF. The old result should disappear. Repeat the change during verification and check whether the old result reappears. If the operation finished before the change, leave that attempt pending.
- **Real devices.** Record Safari tab switching, device transfers, physical touch, keyboard and screen reader results separately using the instructions below.

### Safari in the foreground and background

Use Safari itself offline. Start each run with the same private project ZIP saved in step 3 of the [offline walkthrough](#one-offline-session). Use empty folders for each run and audience. Open a blank second tab before starting.

1. **Foreground.** Follow steps 4 and 5 while keeping the workshop visible during generation and verification. For both **Família** and **Somente eu**, note the displayed audience, page count and time until **Par em ZIP** appears. Extract each pair and check its HTML and separate PDF under **Conferir arquivos → Oficina atual**. Record the outcome and duration of the check.
2. **Background.** Repeat for both audiences. As soon as **Compondo o PDF no navegador…** appears, switch to the blank tab, wait at least 100 seconds and return to the workshop tab without reloading or generating again. Repeat the tab switch during **Conferir edição** while **Conferindo…** is visible. Record the actual time away, state on return, time to completion and any errors. If the operation finished before the switch, leave that test pending and try again.
3. **After returning.** Compare the audience and page count with the foreground run. Open each HTML offline, retrieve its embedded PDF and verify that the correct pair passes with source `livro-1907`. Check that “Iara do Vale” appears only in the private edition. Switch back to **Família** and verify that the private links disappear and the private pair is rejected. Record freezes, reloads, lost revisions, missing files or audience errors as failures. Keep the original result when retrying in the foreground.

### Transferring between devices

Keep the original fictional project ZIP saved in step 3. Copy only that ZIP locally to a second device with the same workshop version. Open it offline, verify the title, the note under **Pesquisa → Retomada**, Eva’s tentative relationship and **Versão anterior**. Reopen the updated ZIP. Generate and check both pairs on the second device following steps 4 and 5.

To test the return trip, append “Return” to the note on the second device, save a new private ZIP and copy it back to the first device. Verify the change. Under **Conferir arquivos → Versões**, select the original ZIP as **Outra versão** and choose **Comparar versões**. The workshop should identify the original as the previous revision. Record the source, destination and outcome for each direction without device identifiers.

### Accessibility and touch

Repeat the offline session in each environment. Check both pairs and verify that **Família** rejects the private pair. On physical touchscreens, search, open and close a record, scroll, turn pages and download without a mouse.

- **Keyboard and zoom.** Navigate the workshop and reader without a mouse. Check visible focus, tab order, leaving dialogs and returning to the original control. Test 200% zoom and a 320 px viewport. Record clipping or unreachable controls.
- **Assistive technology.** With a screen reader running, find the source without relying on color or the diagram. Check control names, audience announcements and the error for the wrong pair. Open the PDF and check reading order. Record barriers separately for the workshop, HTML reader and PDF.

Copy the [shared acceptance log](README.md#registro-de-aceite) to a local file outside the package. Keep participants and environments in separate tables. Record automated WebKit, emulation and assistant tests separately. Mark each task **pendente** (pending) until directly observed, **passou** (passed) for the expected outcome or **falhou** (failed) for a mismatch or blocker. Record help even on completed tasks. Keep the first attempt when repeating a test.

For each check, record the date, build, device type, OS, browser and assistive technology versions, task, observed result and local evidence code. Keep technical details separate from rows P01 through P05. Omit names, contact details, personal data, local paths and device identifiers. Keep no images or recordings of participants.

Stop delivery if data leaks, a revision is lost or the audience or layout changes unexpectedly. Record steps to reproduce with the fictional demo and preserve the test copies. This pilot gives no permission to send or publish files.

## License review

Before distribution, review **Como usar → Autoria e licenças**, [license](../../LICENSE), [credits](../../AVISOS.md), [Barlow](../../modelo/OFL.txt), [Arimo](../vendor/Arimo.LICENSE), [fflate](../vendor/fflate.LICENSE), [PDFKit](../vendor/pdfkit.LICENSE), [SVG-to-PDFKit](../vendor/svg.LICENSE) and [PDF.js](../vendor/pdfjs.LICENSE). Read the [additional notices](../vendor/componentes.LICENSE). Review indirect dependencies, modified fonts, map, images and notices in generated outputs. This review remains open even when notices are present.

</details>
