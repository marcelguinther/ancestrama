# Matriz de paridade da Ancestrama 4.4

A referência é a suíte 3.5.0 da revisão `d99a0d116c53cdb736940a135c45601d57a47b3b`. Os 114 métodos em 15 arquivos usam material fictício. O código de cada caso abrevia `testes/teste_GRUPO.py` e o método correspondente. A prova informa o arquivo em `v4/test` e o nome exato do teste depois de `#`. Duas provas ligadas por `+` são cumulativas.

**Direta** identifica uma prova do comportamento original na nova API ou na CLI. A coluna final registra as condições e eventuais mudanças de contrato. **Parcial** indica que resta uma condição sem prova. **Pendente** indica ausência de teste correspondente. As classificações descrevem a cobertura e dependem da execução atual das provas. Os testes da CLI usam o adaptador de bancada em diretórios temporários. Não demonstram as mesmas permissões em um navegador. O resultado não autoriza publicação nem certifica fidelidade visual.

Com os dois artefatos locais já construídos, execute `node v4/test/paridade.cjs --relatorio` na raiz do repositório com Node 24, Python 3, Chrome e Playwright Core disponível no ambiente de desenvolvimento. O relatório em Markdown sai pelo terminal. O comando executa a referência e os módulos JS mapeados sem criar nem alterar arquivos de distribuição. Para repetir os 13 cenários de CLI com ambos os motores, use também `node v4/test/cli.cjs --referencia`. Prova ausente, pulada ou com erro causa falha. Use `--estrito` para também bloquear qualquer caso parcial ou pendente. Executar este arquivo por `node --test` apenas confere o inventário. O módulo legado lê PDFs reais em Chrome. O restante da navegação, a inspeção visual das páginas e a validação em outros navegadores têm ensaios próprios.

| Caso 3.5 | Cobertura | Prova 4.4 | Comportamento ou limite |
| --- | --- | --- | --- |
| `atlantico.test_modelo_unico` | direta | `paridade_extra.cjs#atlantico.test_modelo_unico` | Modelo, capa, pôster, marcadores e público nas duas edições. |
| `atlantico.test_reserva` | direta | `paridade_extra.cjs#atlantico.test_reserva` | Assinatura, diagrama e comparação sem revisão saem da cópia familiar. |
| `atlantico.test_linha_e_bandeira` | direta | `paridade_extra.cjs#atlantico.test_linha_e_bandeira` | Par incompleto e país sem código produzem erros distintos. |
| `atlantico.test_familia_sem_livro` | direta | `paridade_extra.cjs#atlantico.test_familia_sem_livro` | Árvore sem capítulos preserva o oceano e oculta o nome. |
| `composicao.test_publico` | direta | `paridade_extra.cjs#composicao.test_publico` | Grupo revisado, referência remanescente, grafia e ramo derivados. |
| `composicao.test_sem_evidencia` | direta | `paridade_extra.cjs#composicao.test_sem_evidencia` | Sem a fonte retirada, a grafia perde o rótulo paralelo. |
| `composicao.test_perfil_revisado` | direta | `paridade_extra.cjs#composicao.test_perfil_revisado + legado.cjs#composicao.test_perfil_revisado` | Perfil v1 válido exibe A &amp; B com escape correto. Soma ou público incorreto bloqueia o pacote inteiro na 4.0. |
| `diario.test_preserva_ultimo_registro_com_e_sem_quebra` | direta | `memoria.cjs#acrescenta sem regravar bytes, com e sem quebra, inclusive decisões` | Registros UTF-8 sem quebra, com LF e com CRLF mantêm bytes e ordem. |
| `diario.test_decisao_importada_sem_quebra` | direta | `paridade_extra.cjs#diario.test_decisao_importada_sem_quebra` | Decisão sem quebra recebe confirmação depois de revisão e volta pelo ZIP. |
| `diario.test_recusa_consultar_e_anotar_em_link` | direta | `paridade_extra.cjs#diario.test_recusa_consultar_e_anotar_em_link + cli.cjs#diario.test_recusa_consultar_e_anotar_em_link` | A CLI bloqueia consulta e escrita em links de páginas e buscas sem tocar o destino. O ZIP recusa a entrada. |
| `diario.test_recusa_link_sem_destino` | direta | `paridade_extra.cjs#diario.test_recusa_link_sem_destino + cli.cjs#diario.test_recusa_link_sem_destino` | A CLI não cria o alvo de link sem destino. O ZIP recusa o link. |
| `diario.test_recusa_consultar_e_registrar_decisoes_em_link` | direta | `paridade_extra.cjs#diario.test_recusa_consultar_e_registrar_decisoes_em_link + cli.cjs#diario.test_recusa_consultar_e_registrar_decisoes_em_link` | A CLI recusa consultar e gravar decisões em link simbólico. O ZIP recusa a entrada. |
| `edicao.test_reserva_tambem_apaga_grafia_e_bandeira_sem_prova` | direta | `paridade_extra.cjs#edicao.test_reserva_tambem_apaga_grafia_e_bandeira_sem_prova` | Grafia e bandeira perdem apoio ao retirar documento de pessoa viva. |
| `edicao.test_mantem_grafia_documentada_na_edicao_publica` | direta | `paridade_extra.cjs#edicao.test_mantem_grafia_documentada_na_edicao_publica` | Grafia documentada de pessoa histórica mantém a referência pública. |
| `edicao.test_grafia_sem_fonte_valida_nao_passa` | direta | `paridade_extra.cjs#edicao.test_grafia_sem_fonte_valida_nao_passa` | Fonte desconhecida em nome paralelo bloqueia a ficha. |
| `eventos.test_sem_nivel` | direta | `paridade_extra.cjs#eventos.test_sem_nivel` | Eventos sem nível permanecem sem nível. |
| `eventos.test_nascimento_documentado` | direta | `paridade_extra.cjs#eventos.test_nascimento_documentado` | Batismo citado mantém nascimento provado. |
| `eventos.test_sem_fonte` | direta | `paridade_extra.cjs#eventos.test_sem_fonte` | Nível provado sem documentos sinaliza nascimento e ficha. |
| `eventos.test_certo` | direta | `paridade_extra.cjs#eventos.test_certo` | Justificativa ausente, vazia ou numérica falha. Texto válido conserva o nível certo. |
| `eventos.test_fato_invalido` | direta | `paridade_extra.cjs#eventos.test_fato_invalido` | Quatro níveis inválidos identificam o índice do fato. |
| `eventos.test_perda_das_fontes` | direta | `paridade_extra.cjs#eventos.test_perda_das_fontes` | Mudança na 4.2. Perda mesmo parcial sem apoio revisto reduz o grau em nascimento, morte e fato. |
| `eventos.test_integral` | direta | `paridade_extra.cjs#eventos.test_integral` | Edição privada conserva documento restrito e evento. |
| `eventos.test_viva` | direta | `paridade_extra.cjs#eventos.test_viva` | Evento de pessoa viva não muda a projeção protegida. |
| `eventos.test_niveis_nao_documentais` | direta | `paridade_extra.cjs#eventos.test_niveis_nao_documentais` | Provável e família permanecem. Mapa omite o nível. |
| `fila.test_alternativa` | direta | `paridade_extra.cjs#fila.test_alternativa` | Bloqueio abre via alternativa. Inconclusivo pede avaliação das rotas. |
| `fila.test_negativo` | direta | `paridade_extra.cjs#fila.test_negativo` | Resultado negativo exige controle no mesmo recorte. |
| `fila.test_revisao` | direta | `paridade_extra.cjs#fila.test_revisao` | Confirmação exige inspeção e revisão. Conflito libera via alternativa. |
| `fila.test_retomada` | direta | `paridade_extra.cjs#fila.test_retomada` | Reabertura invalida dependências e preserva sete decisões no diário. |
| `fila.test_suspensao` | direta | `paridade_extra.cjs#fila.test_suspensao` | Suspensão do canal normalizado mantém lote de outros canais. |
| `fila.test_nao_repetir` | direta | `paridade_extra.cjs#fila.test_nao_repetir` | Recusa repetição do resultado e tarefa duplicada. |
| `fila.test_ciclo` | direta | `paridade_extra.cjs#fila.test_ciclo` | Ciclo manual entre tarefas impede decisão. |
| `fila.test_lote_ja_distribuido` | direta | `paridade_extra.cjs#fila.test_lote_ja_distribuido` | Mesmo após mudar o lote, aceita o retorno da tarefa antes distribuída. |
| `fila.test_foco` | direta | `paridade_extra.cjs#fila.test_foco` | Foco por ramo inclui pré-requisito. Ramo desconhecido falha. |
| `fila.test_prioridade` | direta | `paridade_extra.cjs#fila.test_prioridade` | Impacto prevalece sobre a ordem inicial. Limite informa o saldo. |
| `informantes.test_base_sem_informantes` | direta | `paridade_extra.cjs#informantes.test_base_sem_informantes` | Base sem informantes continua válida. |
| `informantes.test_um_documento_com_duas_afirmacoes` | direta | `paridade_extra.cjs#informantes.test_um_documento_com_duas_afirmacoes` | Um único documento tem duas afirmações com graus de conhecimento distintos. |
| `informantes.test_mesmo_informante_em_dois_documentos` | direta | `paridade_extra.cjs#informantes.test_mesmo_informante_em_dois_documentos` | Mesma identidade citada em dois documentos gera um aviso sem mudar a base. |
| `informantes.test_informantes_diferentes` | direta | `paridade_extra.cjs#informantes.test_informantes_diferentes` | Informantes distintos não geram aviso de coincidência. |
| `informantes.test_informantes_desconhecidos` | direta | `paridade_extra.cjs#informantes.test_informantes_desconhecidos` | Dois desconhecidos não demonstram identidade. |
| `informantes.test_nomes_sem_ficha` | direta | `paridade_extra.cjs#informantes.test_nomes_sem_ficha` | Nome normalizado sem ficha indica possível coincidência sem revelar o nome no aviso. |
| `informantes.test_dados_invalidos` | direta | `paridade_extra.cjs#informantes.test_dados_invalidos` | Dezesseis entradas inválidas exigem um erro localizado e nenhum aviso. |
| `informantes.test_informantes_saem_na_edicao_familiar` | direta | `paridade_extra.cjs#informantes.test_informantes_saem_na_edicao_familiar` | Retira declarações e nomes do HTML e dos dados sem eliminar a fonte pública. |
| `informantes.test_informantes_permanecem_na_edicao_privada` | direta | `paridade_extra.cjs#informantes.test_informantes_permanecem_na_edicao_privada` | Conserva declarações na matriz e no HTML privados. |
| `informantes.test_compara_so_fontes_citadas_na_ligacao` | direta | `paridade_extra.cjs#informantes.test_compara_so_fontes_citadas_na_ligacao` | Apenas fontes citadas distintas no vínculo contam. |
| `informantes.test_compara_apenas_uma_identidade_conhecida_por_documento` | direta | `paridade_extra.cjs#informantes.test_compara_apenas_uma_identidade_conhecida_por_documento` | Distingue identidade ambígua, duplicação e nome textual sem ficha. |
| `modelo.test_html_conserva_licenca_da_interface` | direta | `paridade_extra.cjs#modelo.test_html_conserva_licenca_da_interface` | Licença da interface antes do HTML sem marcador residual. |
| `modelo.test_evento_impossivel` | direta | `paridade_extra.cjs#modelo.test_evento_impossivel` | Recusa morte anterior ao nascimento. |
| `modelo.test_lacos` | direta | `paridade_extra.cjs#modelo.test_lacos` | Recusa ciclo que volta à pessoa inicial. |
| `modelo.test_marcacao` | direta | `paridade_extra.cjs#modelo.test_marcacao` | Escapa fechamento de script e preserva o JSON original na releitura. |
| `modelo.test_original_reservado` | direta | `paridade_extra.cjs#modelo.test_original_reservado` | Ocultação do ID reservado retira a fonte que o cita. |
| `modelo.test_imagem_fora` | direta | `paridade_extra.cjs#modelo.test_imagem_fora` | Recusa saída da pasta, URL remota e URI de HTML como imagem. |
| `modelo.test_busca` | direta | `paridade_extra.cjs#modelo.test_busca` | Página 2, hífen interno e grafia Mueller. |
| `modelo.test_busca_grafia` | direta | `paridade_extra.cjs#modelo.test_busca_grafia` | Joannes no texto da demonstração identifica João no ano de 1907. |
| `modelo.test_diario` | direta | `paridade_extra.cjs#modelo.test_diario` | Consulta sem acento dentro e fora do intervalo. |
| `modelo.test_validade` | direta | `paridade_extra.cjs#modelo.test_validade` | A base e sua projeção familiar passam na validação. |
| `pacote.test_distribuicao` | direta | `paridade_extra.cjs#pacote.test_distribuicao` | Compara 28 caminhos, versão, conteúdo e ZIP recomposto em memória. |
| `pacote.test_mesma_versao_com_conteudo_diferente` | direta | `paridade_extra.cjs#pacote.test_mesma_versao_com_conteudo_diferente` | Uma mudança de byte no HTML mantendo versão impede aprovação. |
| `pacote.test_pai_inexistente` | direta | `paridade_extra.cjs#pacote.test_pai_inexistente + cli.cjs#pacote.test_pai_inexistente` | A API impede a geração. A CLI termina com erro e identifica o pai inexistente. |
| `pacote.test_caminhos` | direta | `paridade_extra.cjs#pacote.test_caminhos` | Caminhos fora da lista, externos e ambíguos não são extraídos. |
| `pacote.test_sem_skill` | direta | `paridade_extra.cjs#pacote.test_sem_skill` | Arquivo sem SKILL.md é recusado. |
| `pacote.test_versoes` | direta | `paridade_extra.cjs#pacote.test_versoes` | Versão divergente no cabeçalho da skill é recusada. |
| `portabilidade.test_diario_antes_e_depois_da_migracao` | direta | `cli.cjs#portabilidade.test_diario_antes_e_depois_da_migracao` | A escrita respeita GENEALOGIA_DIARIO. ANCESTRAMA_DIARIO tem precedência para escrita e consulta. |
| `portabilidade.test_diario_sem_destino` | direta | `paridade_extra.cjs#portabilidade.test_diario_sem_destino + cli.cjs#portabilidade.test_diario_sem_destino` | Sem diário definido, a CLI falha sem criar arquivos. A API recusa manifesto sem pasta. |
| `portabilidade.test_projeto_e_diario_personalizado` | direta | `paridade_extra.cjs#portabilidade.test_projeto_e_diario_personalizado + cli.cjs#portabilidade.test_projeto_e_diario_personalizado` | Diretório Unicode, diário personalizado, grafia e nome japonês após reabertura do ZIP e na CLI. |
| `portabilidade.test_indice_independente` | direta | `paridade_extra.cjs#portabilidade.test_indice_independente` | Índice criado, serializado, reaberto e consultado por grafia paralela. |
| `portabilidade.test_privacidade_de_campos_e_lugares` | direta | `paridade_extra.cjs#portabilidade.test_privacidade_de_campos_e_lugares` | Remove campos extras, lugar e fato privados, imagem e crédito. |
| `portabilidade.test_reserva_explicita` | direta | `paridade_extra.cjs#portabilidade.test_reserva_explicita` | Reserva explícita protege nome, grafia e fonte. |
| `portabilidade.test_html_versoes` | direta | `paridade_extra.cjs#portabilidade.test_html_versoes + cli.cjs#portabilidade.test_html_versoes` | As duas edições preservam o público. A CLI recusa regravar o HTML existente e preserva seus bytes. |
| `portabilidade.test_capitulos_na_mesma_pagina` | direta | `reconciliar.cjs#ordem e página, extração ausente, exigência do documento e sigilo dos erros` | Dois capítulos na mesma página, com ordem invertida ou faltando texto. |
| `projeto.test_reativar` | direta | `paridade_extra.cjs#projeto.test_reativar + cli.cjs#projeto.test_reativar` | Reinicialização preserva notas e recusa troca de base. Busca normalizada e índices obsoletos e regenerados. |
| `projeto.test_caminhos` | direta | `paridade_extra.cjs#projeto.test_caminhos` | Recusa caminhos absolutos de base e diário no manifesto. |
| `projeto.test_edicao` | direta | `paridade_extra.cjs#projeto.test_edicao` | Recusa índices antigos e mostra primeiro a base do manifesto atual. |
| `projeto.test_fora` | direta | `paridade_extra.cjs#projeto.test_fora + cli.cjs#projeto.test_fora` | Recusa saída da raiz e link ZIP nos índices. A CLI recusa pasta simbólica sem gravar fora. |
| `projeto.test_migracao_dos_dois_cabecalhos` | direta | `paridade_extra.cjs#projeto.test_migracao_dos_dois_cabecalhos` | Dois cabeçalhos antigos, divergência posterior e nota manual preservada. |
| `projeto.test_colisao` | direta | `paridade_extra.cjs#projeto.test_colisao` | Índice manual bloqueia a atualização e permanece intacto. |
| `projeto.test_diario` | direta | `memoria.cjs#índices, marca anterior, colisões e retomada sem modificar notas` | Índice de campanhas exibe apenas o último resultado por tarefa. |
| `reconciliacao.test_html_avulso_sem_download` | direta | `paridade_extra.cjs#reconciliacao.test_html_avulso_sem_download + legado.cjs#reconciliacao.test_html_avulso_sem_download` | A conferência da edição anterior aceita HTML avulso com ou sem PDF separado e explicita o alcance. |
| `reconciliacao.test_pdf_identico_lido_uma_vez` | direta | `paridade_extra.cjs#reconciliacao.test_pdf_identico_lido_uma_vez` | Uma leitura do PDF do par e outra de uma nova geração independente. Extração simulada como no caso 3.5. |
| `reconciliacao.test_download_trocado_mesmo_sem_termos_restritos` | direta | `paridade_extra.cjs#reconciliacao.test_download_trocado_mesmo_sem_termos_restritos` | Recusa PDF trocado mesmo sem termos reservados. |
| `reconciliacao.test_download_privado_com_e_sem_pdf_externo` | direta | `paridade_extra.cjs#reconciliacao.test_download_privado_com_e_sem_pdf_externo + legado.cjs#reconciliacao.test_download_privado_com_e_sem_pdf_externo` | A conferência da edição anterior acusa termo reservado no PDF incorporado real com ou sem PDF externo e sinaliza a troca. |
| `reconciliacao.test_bloco_corrompido_ou_ambiguo` | direta | `paridade_extra.cjs#reconciliacao.test_bloco_corrompido_ou_ambiguo` | Recusa duplicação, base64 corrompida, cabeçalho inválido ou bytes divergentes. |
| `reconciliacao.test_perfil_com_posicao_propria_de_download` | direta | `paridade_extra.cjs#reconciliacao.test_perfil_com_posicao_propria_de_download + legado.cjs#reconciliacao.test_perfil_com_posicao_propria_de_download` | A leitura da edição anterior encontra o anexo em posição livre e detecta a troca sem executar o leitor. |
| `reconciliacao.test_edicao_privada_mesmo_sem_fichas_reservadas` | direta | `paridade_extra.cjs#reconciliacao.test_edicao_privada_mesmo_sem_fichas_reservadas` | Bloqueia edição privada mesmo sem pessoa a proteger. |
| `reconciliacao.test_dados_desatualizados_com_os_mesmos_ids` | direta | `paridade_extra.cjs#reconciliacao.test_dados_desatualizados_com_os_mesmos_ids` | IDs preservados com ano, leitura documental, nome, pai ou raiz alterados causam divergência. |
| `reconciliacao.test_grafia_afeta_descendente_e_capitulo` | direta | `reconciliar.cjs#ano, nome, leitura, ordem, IDs especiais e referências nas duas versões` | Documento citado em grafia inclui a descendência e o capítulo na revisão. |
| `reserva.test_citacao_inversa` | direta | `paridade_extra.cjs#reserva.test_citacao_inversa` | Remove fontes e local exclusivos. Preserva local compartilhado sem marcador no HTML. |
| `reserva.test_ponte_com_ficha_publica` | direta | `paridade_extra.cjs#reserva.test_ponte_com_ficha_publica` | Ligação cruzada perde a prova restrita e mantém a referência pública do capítulo. |
| `reserva.test_integral` | direta | `paridade_extra.cjs#reserva.test_integral` | Preserva toda a matriz privada. A preparação também deriva um nome paralelo. |
| `reserva.test_sujeito_e_informante_sao_papeis_diferentes` | direta | `paridade_extra.cjs#reserva.test_sujeito_e_informante_sao_papeis_diferentes` | Pessoa protegida como sujeito retira o documento, mesmo com informante público. |
| `reserva.test_hipotese_de_morte_ou_idade_nao_libera_ficha` | direta | `paridade_extra.cjs#reserva.test_hipotese_de_morte_ou_idade_nao_libera_ficha` | Seis combinações de evento e nível sem prova mantêm a proteção. |
| `sessao.test_combinacao` | direta | `campanhas.cjs#gera as estratégias da referência em script clássico sem Node ou acesso ao disco` | Composição de temas, primeira tarefa e exclusão de norma em casamento. |
| `sessao.test_conflito_e_reabertura` | direta | `campanhas.cjs#compara todos os campos após conflito, revisão, suspensão e reabertura em cadeia` | Conflito e reabertura invalidam duas dependências na comparação com Python. |
| `sessao.test_ciclo` | direta | `campanhas.cjs#gera as estratégias da referência em script clássico sem Node ou acesso ao disco` | Ciclo em vínculos gerados falha nas duas implementações. |
| `sessao.test_suspender` | direta | `campanhas.cjs#compara todos os campos após conflito, revisão, suspensão e reabertura em cadeia` | Canal suspenso gera bloqueios e mantém alternativas na comparação com Python. |
| `sessao.test_nomes` | direta | `busca.cjs#seis idiomas, tradução reversa, flexões e formas originais distintas + busca.cjs#acentos, caracteres compostos, Ł e ß são comparados por palavras inteiras` | João, Müller, polonês, russo e normalização de Ł e ß. |
| `sessao.test_volta_polones` | direta | `busca.cjs#seis idiomas, tradução reversa, flexões e formas originais distintas` | Tradução reversa de Jan para João. |
| `sessao.test_composto` | direta | `busca.cjs#prenomes compostos e termos desconhecidos permanecem na ordem de leitura` | Carlos e Henrique mantêm ordem e formas em tcheco e alemão. |
| `sessao.test_sem_datas` | direta | `paridade_extra.cjs#sessao.test_sem_datas` | Sem datas, nome, ID, mídia, capa e link sem revisão não circulam. |
| `sessao.test_privado` | direta | `paridade_extra.cjs#sessao.test_privado + cli.cjs#sessao.test_privado` | Foto incorporada na edição privada. A CLI recusa as duas opções de público simultâneas. |
| `sessao.test_nome_em_texto` | direta | `nucleo.cjs#recusa nome reservado e grafias em texto livre com pontuação, caixa e acentos variantes` | Outros nomes e grafias em texto livre bloqueiam a circulação. |
| `sessao.test_origem` | direta | `paridade_extra.cjs#sessao.test_origem` | Origem cita documento inexistente. |
| `sessao.test_fonte_ausente` | direta | `paridade_extra.cjs#sessao.test_fonte_ausente` | Capítulo cita fonte inexistente. |
| `sessao.test_documento_afeta_livro` | direta | `paridade_extra.cjs#sessao.test_documento_afeta_livro` | Documento alterado, descendente e capítulo afetados sem mudar o texto do livro. |
| `sessao.test_reenvio` | direta | `reconciliar.cjs#reenvios por bytes, inclusive subarray e arquivo vazio` | Arquivos idênticos agrupados por bytes, incluindo subarray e arquivo vazio. |
| `sessao.test_livro_antigo` | direta | `paridade_extra.cjs#sessao.test_livro_antigo` | Confere fonte exigida, novo texto e termo restrito no leitor antigo. |
| `vinculos.test_familia_original` | direta | `paridade_extra.cjs#vinculos.test_familia_original` | Matriz original sem erros ou avisos. |
| `vinculos.test_certo_vazio_impede_geracao` | direta | `paridade_extra.cjs#vinculos.test_certo_vazio_impede_geracao + cli.cjs#vinculos.test_certo_vazio_impede_geracao` | Certeza vazia impede HTML e par. CLI informa o escopo uma vez e não grava saída. |
| `vinculos.test_certo_com_justificativa_indireta` | direta | `paridade_extra.cjs#vinculos.test_certo_com_justificativa_indireta` | Justificativa indireta mantém o vínculo certo. |
| `vinculos.test_documento_alheio_ao_par` | direta | `paridade_extra.cjs#vinculos.test_documento_alheio_ao_par` | Fonte que só cita terceiros gera aviso. Lista vazia ou ausente não gera aviso. |
| `vinculos.test_documento_relacionado_sem_prova_da_filiacao` | direta | `paridade_extra.cjs#vinculos.test_documento_relacionado_sem_prova_da_filiacao + cli.cjs#vinculos.test_documento_relacionado_sem_prova_da_filiacao` | Documento relacionado passa. A CLI informa o escopo uma vez na conferência e na geração do HTML. |
| `vinculos.test_certo_perde_documento_na_edicao_familiar` | direta | `paridade_extra.cjs#vinculos.test_certo_perde_documento_na_edicao_familiar` | Mudança na 4.2. Rebaixa o vínculo e oculta a justificativa que poderia expor a fonte. |
| `vinculos.test_certo_conserva_documento_na_edicao_privada` | direta | `paridade_extra.cjs#vinculos.test_certo_conserva_documento_na_edicao_privada` | Documento privado e grau do vínculo permanecem na edição integral. |
| `vinculos.test_certo_com_documento_remanescente` | direta | `paridade_extra.cjs#vinculos.test_certo_com_documento_remanescente` | Mudança na 4.2. Fonte remanescente sem papel revisto deixa o vínculo em aberto na edição familiar. |
| `vinculos.test_certo_exige_documento_valido_ou_justificativa_textual` | direta | `paridade_extra.cjs#vinculos.test_certo_exige_documento_valido_ou_justificativa_textual` | Quatro formatos inválidos de documentos não sustentam certeza com justificativa booleana. |
