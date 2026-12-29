# Ancestrama 4.0 · public preview · alpha 8

[Português](README.md) · `4.0.0-alpha.8`

Extract the skill ZIP into a new folder away from your stable installation and projects. Open the extracted `ancestrama` folder. The local links in this guide work there. Open [Ancestrama.html](Ancestrama.html) in a browser with JavaScript. If you received the HTML alone, open it directly. The app works offline without installation, a server or an account. Its controls are in Portuguese. The optional [assistant skill](SKILL.md) has the same name as the stable release. Leave it in the pilot folder. Use only the [fictional Vale family](exemplo/familia.json).

## One offline session

Set aside separate test folders for the project, the family book and the private book. Disconnect before opening the HTML. If the system only shows a file preview, try opening the file in a browser and record any obstacle.

1. Choose **Experimentar com a família do Vale**. Search for **Joannes**, open João’s record and select the 1907 marriage source. The supplied reading places Joannes in the margin and João in the signature, book B, folio 17. The demo includes no scan of this record.
2. Under **Editar dados → Livro**, add “Pilot” to the title and choose **Aplicar alterações**. Under **Pesquisa → Retomada**, append “Which of the two women named Luzia was Eva’s mother?” to the note and use **Registrar nota**. The relationship should remain a lead.
3. Choose **Salvar projeto privado → Baixar projeto privado**. Check the download before closing. The ZIP includes originals and history without encryption. Reopen the app and select the ZIP via **Abrir projeto**. Check the title and note. **Versão anterior** should restore the original title. Reopen the saved ZIP to continue.
4. In **Família**, verify that “Iara do Vale” stays hidden. Review the pages, confirm your review and choose **Gerar edição familiar → Par em ZIP**. Extract the pair into the family folder. Open the book HTML offline and download the embedded PDF. In **Conferir arquivos**, check the HTML and separate PDF in the same browser. Require source `livro-1907` and enter “Iara do Vale” as a restricted term. Both files should pass.
5. Choose **Somente eu**. Previous links should disappear and the review box should clear. Check Iara’s record, review the private edition, choose **Gerar edição privada** and store its pair in the private folder. Try checking that pair under **Família**. The app should reject the mismatch. Inspect the cover, tree, chapters and final pages of both PDFs.

## Reopening an approved edition

Use only trusted fictional pairs with prior independent approval. Mark this step pending if the reference is missing. See the [Portuguese editorial guide](referencias/15-entrega.md).

1. Under **Abrir projeto → Edições aprovadas → Preparar pacote**, select the original **Matriz privada** JSON. In a copy of the extracted project, follow `base` in `genealogia.json`. Extract the approved pairs into separate folders. Supply **HTML familiar**, **PDF familiar**, **HTML privada** and **PDF privada**. Each HTML must contain its matching PDF. Add the approved PDF posters for each audience if available.
2. To check a legacy profile, expand **Conferir perfil Atlântico v1 (opcional)**. Supply **Perfil Atlântico** (original v1 JSON), **SHA-256 externo do perfil** (64 lowercase hexadecimal digits from the earlier independent review), **Dados da edição familiar** and **Dados da edição privada** (both original edition JSONs). All four fields are required together. The app compares each HTML with the exact template, data and PDF without running imported code. Keep the profile, digest and edition files separately.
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

1. Under **Atualizar árvore → Rascunho editorial**, choose **Salvar rascunho privado**. Check that `Rascunho-editorial-privado.json` finished downloading before closing the app. Select **Conferi o arquivo salvo** only after locating the file. A browser can cancel or block a download. **There is no autosave.** Keep the unencrypted JSON private. It contains the full working dataset, revised text, prepared photos, proposals and their intended audiences. Keep the original images separately. The draft excludes proofs, review confirmations and the separate **Prova de texto** trial.
2. Reopen the app offline. Under **Edições aprovadas**, verify and open the same package with its external receipt. Start from the originals with no edits in progress. Under **Atualizar árvore**, select the file in **Rascunho privado (JSON)** and choose **Retomar rascunho**. If you have another compatible fictional package with its own receipt, check that the app rejects this draft there.
3. In the summary, check the changed records, relationships, paragraphs, photos, captions, credits, sources and the audience for each proposal. **Usar estas alterações** should be disabled. Try **Cancelar retomada** and verify that the originals remain intact. Reopen the draft. After checking, the reviewer ticks **Conferi o conteúdo e os públicos deste rascunho privado.** Then choose **Usar estas alterações** to return to the editor.
4. Choose **Revisar parágrafo**, revise the text and select **Usar este texto**. In the list, choose **Editar proposta** to adjust the caption of the added photo. Check its audience, confirm your review and choose **Aplicar alteração**. To revise a new chapter, repeat the review and choose **Atualizar capítulo**. Try **Subir capítulo** and **Descer capítulo** to change the order. Save another draft to keep these edits.

The draft JSON can be up to 104 MiB, including up to 64 MiB for the dataset and 32 MiB for all prepared photos encoded as data URLs.

### Checking the proofs

1. Choose **Recompor os dois livros**. Switch between proofs using **Edição**. Check page breaks, the additional photo on its own PDF page at the end of the chapter, the order of new chapters before the notes, the supplement to the table of contents, links and the source register. For an ancestor added through the form, check the dotted line and `?` on the PDF tree.
2. Review each audience separately and generate its proof. Download **Par em ZIP** (`Prova-arvore-familiar.zip` or `Prova-arvore-privada.zip`) and **Pôster da árvore** (`Prova-poster-familiar.pdf` or `Prova-poster-privada.pdf`) into separate private folders. Compare the HTML, its JSON, the embedded PDF, the separate PDF and the poster. Check that private additions stay out of the family edition, including its table of contents. All proofs require fresh independent approval.
3. In the proof view, try **Salvar rascunho privado**. Choose **Continuar editando**, remove an addition with **Remover proposta** and rebuild. Check the removal and the remaining proposals. Choose **Descartar atualização** and check that the originals return. The downloaded draft should let you recover the addition after a fresh review.
4. In separate runs under **Editar fotos e legendas**, select a compatible original JPEG in **Imagem do capítulo** and try **Alterar legenda e crédito** and **Remover foto**. Try clearing the caption to remove it. Check for other copies of the image in source documents. After reviewing a change for family circulation, try **Nas duas edições** and verify both books.
5. In another copy of the dataset, remove an original person. The app should refuse to rebuild the books. Changes to privacy or chapter structure in the JSON and conflicts with audience-specific fields can also block composition. Keep blocked changes as separate proposals.

## Optional assistant

Open the saved private ZIP and choose **Assistente**. Select source `livro-1907`, check only the source location and reading, then ask “Rephrase this reading to distinguish the margin from the signature.” **Conferir contexto** should show only those two fields, the question and identifiers. The context is private and stays local. For **Fonte para leitura cega**, enter a neutral question and check that the original ID, fields and image are absent.

With an authorized local assistant, point it to [this copy of the guide](SKILL.md) and provide only the first fictional excerpt. Ask for a [JSON proposal](referencias/assistente.md). Compare **Revisar proposta → Conferir diferenças** with the excerpt. The record should change only after **Aplicar proposta**. Save a new copy and try the same response again. The app should reject the outdated revision.

To test automatic selection, use fresh sessions in an environment that can discover **this alpha** in isolation. Mark this pending if it requires an installation or replacing the stable release. Loading the guide manually tests only the response.

| Request without naming the skill | Expected behavior |
|---|---|
| “Two women share the name Luzia. Can an initial in my grandmother Eva’s record confirm which was her mother?” | Select the skill. Keep both candidates open and suggest a record that could distinguish them. |
| “Make a sourced HTML and PDF book of the Vale family history.” | Select the skill. Separate audiences and preserve the chosen layout. |
| “I corrected a relationship in the family tree. Rebuild both Vale family books using the approved layout.” | Select the skill. Check the updated dataset and prepare separate proofs without carrying over approval. |
| “I corrected a link in the manual’s decision tree. Rebuild both PDFs using the approved layout.” | Leave the skill unused. |
| “I expanded the chapter on my grandparents’ journey in the Vale family history. Reflow the text and replace the photo in both editions.” | Select the skill. Check the layout and photo for each audience and set aside both proofs for review. |
| “I expanded the chapter on winter trips in the Vale travel agency’s catalog. Reflow the text and replace the photo in both editions.” | Leave the skill unused. |
| “In the Vale family history, add a chapter about the station, include a photo and correct another photo’s caption only in the private edition.” | Select the skill. Check chapter sources and the audience for each change. Preserve the family caption and the originals. |
| “In the Vale travel agency’s catalog, add a chapter about the station, include a photo and correct another photo’s caption only in the private edition.” | Leave the skill unused. |
| “Resume the private draft of the Vale family history and reorder the two new chapters.” | Select the skill. Reopen the same package with its receipt. Wait for a person to review the content and audiences before applying the draft and reordering the chapters. |
| “Resume the private draft of the Vale travel agency’s catalog and reorder the two new chapters.” | Leave the skill unused. |
| “Convert this printer manual to PDF.” | Leave the skill unused. |
| “Draw a decision tree for a database migration.” | Leave the skill unused. |

## Checks still requiring observation

- Repeat the session on desktop Chrome, Edge, Firefox and Safari and on physical devices running iOS Safari and Android Chrome. Record versions, local opening, downloads and reopening the ZIP on another device. Report browser engines, emulation and real devices separately.
- Navigate the app and book by keyboard and touch. Check visible focus, focus order and return when closing dialogs, keyboard traps, 200% zoom and a 320 px viewport. Use a screen reader to check control names, errors and audience changes. Try finding the source without relying on color or the diagram. Check PDF reading order. Record barriers by task.
- Ask volunteers to find João’s source, identify which file could circulate and resume the correction. Observe first without coaching. Record questions, help and mistakes anonymously. Keep participant and assistant results separate.
- Before distribution, review **Como usar → Autoria e licenças**, [license](LICENSE), [credits](AVISOS.md), [Barlow](modelo/OFL.txt), [Arimo](licencas/Arimo.LICENSE), [fflate](licencas/fflate.LICENSE), [PDFKit](licencas/pdfkit.LICENSE), [SVG-to-PDFKit](licencas/svg.LICENSE) and [PDF.js](licencas/pdfjs.LICENSE). Read the [additional notices](licencas/componentes.LICENSE). Review indirect dependencies, modified fonts, map, images and notices in generated outputs. This review remains open even when notices are present.

Record date, build, OS, device, browser or assistant, task, observed outcome, assistance and local evidence. Mark each task **passed**, **failed** or **pending**. Stop delivery if data leaks, a revision is lost or the audience or design changes unexpectedly. Keep copies for diagnosis. This pilot gives no permission to send or publish files.
