(function (global) {
  'use strict';

  const niveis = ['provado', 'certo', 'provavel', 'pista', 'familia'];
  const lados = ['pai', 'mae'];
  const camposInformante = ['nasc', 'morte', 'ligacao_pai', 'ligacao_mae'];
  const historicoNomes = 'grafias_reservadas_anteriores';
  const tiposGrafia = [
    'assinatura', 'registro', 'documentado', 'índice', 'indice',
    'possivel', 'possível', 'tradução', 'equivalente',
  ];
  const camposCompostos = new Set([
    'afirmacoes',
    'pessoas', 'lugares', 'documentos', 'livro', 'capa', 'nasc', 'morte', 'origemMapa',
    'ligacao_pai', 'ligacao_mae', 'origem', 'nome_paralelo', 'fatos', 'grafias',
    'foto', 'imagem', 'comparar', 'link', 'diagrama',
  ]);
  const tem = (obj, chave) => Object.prototype.hasOwnProperty.call(obj, chave);
  const objeto = valor => valor !== null && typeof valor === 'object' && !Array.isArray(valor);
  const lista = valor => Array.isArray(valor) ? valor : [];
  const preenchido = valor => {
    if (Array.isArray(valor)) return valor.length > 0;
    if (objeto(valor)) return Object.keys(valor).length > 0;
    return Boolean(valor);
  };
  const aparar = texto => texto.replace(/^[\p{White_Space}\u001c-\u001f]+|[\p{White_Space}\u001c-\u001f]+$/gu, '');
  const textoValido = valor => typeof valor === 'string' && aparar(valor) !== '';
  const inteiro = valor => Number.isInteger(valor) || typeof valor === 'boolean';
  const codigoPais = valor => typeof valor === 'string' && valor.length === 2 && /^[A-Za-z]{2}$/.test(valor);
  const publico = obj => !preenchido(obj.privado) && !preenchido(obj.privada);

  function dobrarCaixa(texto) {
    // O casefold trata o I sem ponto, o eszett maiúsculo e o Cherokee separadamente.
    return texto.replace(/[\u0000-\u007f]+|[^\u0000-\u007f]/gu, letra => {
      if (letra === 'ı') return letra;
      if (letra === 'ẞ') return 'ss';
      if (/[\u13a0-\u13ff\uab70-\uabbf]/u.test(letra)) return letra.toUpperCase();
      return letra.toUpperCase().toLowerCase();
    });
  }

  function chaveReservada(texto) {
    return dobrarCaixa(texto).normalize('NFKD').replace(/[\p{Cf}\u034f\ufe00-\ufe0f]/gu,'')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function descricao(valor) {
    if (valor == null) return 'None';
    if (typeof valor === 'boolean') return valor ? 'True' : 'False';
    if (objeto(valor) || Array.isArray(valor)) {
      const representar = item => typeof item === 'string'
        ? `'${item.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
        : descricao(item);
      if (Array.isArray(valor)) return `[${valor.map(representar).join(', ')}]`;
      return `{${Object.entries(valor).map(([k, v]) => `${representar(k)}: ${representar(v)}`).join(', ')}}`;
    }
    return String(valor);
  }

  function* objetos(valor) {
    if (objeto(valor)) {
      yield valor;
      for (const [chave, item] of Object.entries(valor)) {
        // Cada declaração de informante é conferida com o documento a que pertence.
        if (chave !== 'informantes') yield* objetos(item);
      }
    } else if (Array.isArray(valor)) {
      for (const item of valor) yield* objetos(item);
    }
  }

  function indice(dados, chave, campo, erros) {
    const resultado = new Map();
    if (tem(dados, chave) && !Array.isArray(dados[chave])) {
      erros.push(`${chave} exige uma lista.`);
    }
    for (const item of lista(dados[chave])) {
      if (!objeto(item) || typeof item.id !== 'string' || !item.id || !preenchido(item[campo])) {
        erros.push(`${chave} exige id textual e ${campo}.`);
      } else if (resultado.has(item.id)) {
        erros.push(`${chave} duplicado ${item.id}`);
      } else {
        resultado.set(item.id, item);
      }
    }
    return resultado;
  }

  function lerInformante(item, gente) {
    if (!objeto(item)) throw new Error('Use um objeto para cada informante.');
    const { sobre } = item;
    if (!objeto(sobre)) throw new Error('Preencha sobre com um objeto que tenha pessoa e campo.');
    const { pessoa, campo } = sobre;
    if (typeof pessoa !== 'string' || !gente.has(pessoa)) {
      throw new Error('Informe em sobre.pessoa o ID de uma pessoa cadastrada.');
    }
    if (!camposInformante.includes(campo)) {
      throw new Error('Use nasc, morte, ligacao_pai ou ligacao_mae em sobre.campo.');
    }
    const conhecimento = tem(item, 'conhecimento') ? item.conhecimento : 'desconhecido';
    if (!['direto', 'indireto', 'desconhecido'].includes(conhecimento)) {
      throw new Error('Use direto, indireto ou desconhecido em conhecimento.');
    }
    if (tem(item, 'informante') === tem(item, 'informante_nome')) {
      throw new Error('Preencha exatamente um dos campos informante e informante_nome.');
    }
    if (tem(item, 'informante')) {
      if (item.informante === 'desconhecido') return null;
      if (typeof item.informante !== 'string' || !gente.has(item.informante)) {
        throw new Error('Use um ID de pessoa cadastrada ou desconhecido em informante.');
      }
      return { pessoa, campo, identidade: `id:${item.informante}` };
    }
    if (!textoValido(item.informante_nome)) {
      throw new Error('Escreva o nome em texto no campo informante_nome.');
    }
    const nome = aparar(dobrarCaixa(item.informante_nome)).replace(/[\p{White_Space}\u001c-\u001f]+/gu, ' ');
    return { pessoa, campo, identidade: `nome:${nome}` };
  }

  function conferirInformantes(gente, obras, erros, avisos) {
    const origens = new Map();
    for (const [doc, obra] of obras) {
      const itens = tem(obra, 'informantes') ? obra.informantes : [];
      if (!Array.isArray(itens)) {
        erros.push(`Documento ${doc}: use uma lista em informantes.`);
        continue;
      }
      for (const [pos, item] of itens.entries()) {
        let declaracao;
        try {
          declaracao = lerInformante(item, gente);
        } catch (erro) {
          erros.push(`Documento ${doc}, informantes item ${pos + 1}. ${erro.message}`);
          continue;
        }
        if (!declaracao) continue;
        const { pessoa, campo, identidade } = declaracao;
        const chave = JSON.stringify([pessoa, campo]);
        if (!origens.has(chave)) origens.set(chave, { pessoa, campo, porDoc: new Map() });
        const { porDoc } = origens.get(chave);
        if (!porDoc.has(doc)) porDoc.set(doc, new Set());
        porDoc.get(doc).add(identidade);
      }
    }
    for (const { pessoa, campo, porDoc } of origens.values()) {
      const afirmacao = gente.get(pessoa)[campo];
      const docs = objeto(afirmacao) ? lista(afirmacao.docs) : [];
      const grupos = new Map();
      for (const doc of new Set(docs.filter(ref => typeof ref === 'string'))) {
        const identidades = porDoc.get(doc);
        if (identidades?.size !== 1) continue;
        const [identidade] = identidades;
        if (!grupos.has(identidade)) grupos.set(identidade, []);
        grupos.get(identidade).push(doc);
      }
      for (const [identidade, citados] of grupos) {
        if (citados.length < 2) continue;
        const mensagem = identidade.startsWith('id:') ? 'mesmo informante' : 'possível mesmo informante';
        avisos.push(`${pessoa} ${campo} · ${citados.join(', ')} · ${mensagem}, não conte como provas independentes.`);
      }
    }
  }

  function conferirEventos(pessoa, erros) {
    const eventos = ['nasc', 'morte'].filter(campo => tem(pessoa, campo)).map(campo => [campo, pessoa[campo]]);
    if (tem(pessoa, 'fatos') && !Array.isArray(pessoa.fatos)) {
      erros.push(`${pessoa.id} fatos exige uma lista.`);
    }
    for (const [i, fato] of lista(pessoa.fatos).entries()) eventos.push([`fatos[${i}]`, fato]);
    for (const [campo, evento] of eventos) {
      const onde = `${pessoa.id} ${campo}`;
      if (!objeto(evento)) {
        erros.push(`${onde} exige um objeto.`);
        continue;
      }
      if (!tem(evento, 'nivel')) continue;
      const { nivel } = evento;
      if (!niveis.includes(nivel)) {
        erros.push(`${onde} com nível inválido. Use ${niveis.join(', ')}.`);
      } else if (!preenchido(evento.docs)) {
        if (nivel === 'provado') {
          erros.push(`${onde} marcado como provado exige uma fonte em docs.`);
        } else if (nivel === 'certo' && !textoValido(evento.texto)) {
          erros.push(`${onde} marcado como certo exige docs ou justificativa em texto.`);
        }
      }
    }
  }

  function conferirReferencias(dados, gente, locais, obras, erros) {
    const indices = [['docs', obras], ['fontes', obras], ['conjuges', gente], ['pessoas', gente]];
    for (const obj of objetos(dados)) {
      for (const [chave, base] of indices) {
        if ((chave === 'pessoas' && obj === dados) || !tem(obj, chave)) continue;
        const refs = obj[chave];
        if (!Array.isArray(refs)) {
          const tipo = chave === 'docs' || chave === 'fontes' ? 'documentos' : 'pessoas';
          erros.push(`${chave} exige uma lista de IDs de ${tipo}.`);
          continue;
        }
        for (const ref of refs) {
          if (typeof ref !== 'string' || !base.has(ref)) erros.push(`${chave} desconhecido ${descricao(ref)}`);
        }
      }
      if (preenchido(obj.doc) && !obras.has(obj.doc)) erros.push(`Documento ausente ${descricao(obj.doc)}`);
      if (preenchido(obj.lugar) && !locais.has(obj.lugar)) erros.push(`Local sem ficha ${descricao(obj.lugar)}`);
    }
  }

  function conferirCapitulos(dados, erros, avisos) {
    if (tem(dados, 'livro') && !Array.isArray(dados.livro)) erros.push('livro exige uma lista.');
    for (const capitulo of lista(dados.livro)) {
      if (!objeto(capitulo)) {
        erros.push('Cada capítulo exige um objeto.');
        continue;
      }
      if (!preenchido(capitulo.titulo) || (tem(capitulo, 'texto') && !Array.isArray(capitulo.texto))) {
        erros.push('Capítulo sem título ou texto em lista.');
      }
      if (tem(capitulo, 'diagrama') &&
          (!Array.isArray(capitulo.diagrama) || !capitulo.diagrama.every(par =>
            Array.isArray(par) && par.length === 2 && par.every(item => typeof item === 'string')))) {
        erros.push('Use pares de textos no diagrama.');
      }
      if (tem(capitulo, 'paises') &&
          (!Array.isArray(capitulo.paises) || !capitulo.paises.every(codigoPais))) {
        erros.push('Use uma lista de países com códigos de duas letras.');
      }
      if (!preenchido(capitulo.fontes)) avisos.push(`Capítulo sem fontes ${descricao(capitulo.titulo)}`);
    }
  }

  function conferirPessoas(gente, obras, erros, avisos) {
    const ativos = new Set();
    const lidos = new Set();

    function entrar(id) {
      lidos.add(id);
      ativos.add(id);
      const pessoa = gente.get(id);
      if (lista(pessoa.conjuges).includes(id)) erros.push(`${id} é o próprio cônjuge`);
      conferirEventos(pessoa, erros);
      if (inteiro(pessoa.nasc?.ano) && inteiro(pessoa.morte?.ano) && pessoa.morte.ano < pessoa.nasc.ano) {
        erros.push(`${id} morte anterior ao nascimento`);
      }
      if (preenchido(pessoa.pai) && pessoa.pai === pessoa.mae) erros.push(`${id} mesmo ascendente em dois lugares`);
      return { id, pessoa, lado: 0 };
    }

    function conferirVinculo(id, pessoa, lado, ascendente) {
      const chave = `ligacao_${lado}`;
      const ligacao = tem(pessoa, chave) ? pessoa[chave] : {};
      if (!objeto(ligacao)) {
        erros.push(`${id} ${chave} exige um objeto.`);
        return;
      }
      const { nivel, porque } = ligacao;
      const docs = lista(ligacao.docs);
      if (nivel != null && !niveis.includes(nivel)) erros.push(`${id} nível inválido`);
      const citados = new Set(docs.filter(ref => obras.has(ref)));
      for (const ref of citados) {
        const { pessoas } = obras.get(ref);
        if (Array.isArray(pessoas) && pessoas.length && !pessoas.includes(id) && !pessoas.includes(ascendente)) {
          avisos.push(`${id} vínculo ${lado}: o documento ${ref} lista apenas outras pessoas.`);
        }
      }
      if (nivel === 'provado' && !docs.length) erros.push(`${id} vínculo sem prova`);
      if (nivel === 'certo' && !citados.size && !textoValido(porque)) {
        erros.push(`${id} vínculo ${lado} marcado como certo sem evidência. Cite um documento, escreva a justificativa ou baixe o nível.`);
      } else if (!docs.length && !preenchido(porque)) {
        avisos.push(`${id} revisar vínculo ${lado}`);
      }
      const anoPai = gente.get(ascendente).nasc?.ano;
      const anoPessoa = pessoa.nasc?.ano;
      if (inteiro(anoPai) && inteiro(anoPessoa) && (anoPessoa - anoPai < 12 || anoPessoa - anoPai > 80)) {
        avisos.push(`${id} rever cronologia ${ascendente}`);
      }
    }

    function sair({ id, pessoa }) {
      ativos.delete(id);
      const paralelo = pessoa.nome_paralelo;
      if (preenchido(paralelo) &&
          (!preenchido(paralelo.nome) || !['possivel', 'documentado'].includes(paralelo.tipo) || !preenchido(paralelo.docs))) {
        erros.push(`${id} revisar segundo nome e fonte`);
      }
      const { origem } = pessoa;
      if (preenchido(origem) && !preenchido(origem.docs)) {
        avisos.push(`${id} bandeira omitida sem fonte`);
      } else if (preenchido(origem) && (!codigoPais(origem.codigo) || !preenchido(origem.nota))) {
        erros.push(`${id} revisar bandeira, nota e fonte`);
      }
    }

    // Uma pilha mantém a ordem da busca legada também nas genealogias profundas.
    for (const id of gente.keys()) {
      if (lidos.has(id)) continue;
      const pilha = [entrar(id)];
      while (pilha.length) {
        const quadro = pilha[pilha.length - 1];
        if (quadro.lado === lados.length) {
          sair(pilha.pop());
          continue;
        }
        const lado = lados[quadro.lado++];
        const ascendente = quadro.pessoa[lado];
        if (!preenchido(ascendente)) continue;
        if (!gente.has(ascendente)) {
          erros.push(`${quadro.id} ascendente ausente ${descricao(ascendente)}`);
          continue;
        }
        conferirVinculo(quadro.id, quadro.pessoa, lado, ascendente);
        if (ativos.has(ascendente)) erros.push(`Ciclo de parentesco em ${ascendente}`);
        if (!lidos.has(ascendente)) pilha.push(entrar(ascendente));
      }
    }
  }

  function conferirEstruturas(dados, gente, erros) {
    if (tem(dados, 'capa') && !objeto(dados.capa)) erros.push('capa exige um objeto.');
    if (tem(dados, 'grupos') && !Array.isArray(dados.grupos)) erros.push('grupos exige uma lista.');
    if (tem(dados, historicoNomes) &&
        (!Array.isArray(dados[historicoNomes]) || !dados[historicoNomes].every(textoValido))) {
      erros.push('O histórico de grafias reservadas exige uma lista de textos.');
    }
    for (const grupo of lista(dados.grupos)) {
      if (!objeto(grupo)) erros.push('Cada grupo exige um objeto.');
      else if (tem(grupo, 'lista') && !Array.isArray(grupo.lista)) erros.push('lista do grupo exige uma lista.');
    }
    for (const pessoa of gente.values()) {
      for (const chave of ['origemMapa', 'ligacao_pai', 'ligacao_mae', 'origem', 'nome_paralelo']) {
        if (preenchido(pessoa[chave]) && !objeto(pessoa[chave]) &&
            !(chave.startsWith('ligacao_') && preenchido(pessoa[chave.slice(8)]))) {
          erros.push(`${pessoa.id} ${chave} exige um objeto.`);
        }
      }
      if (tem(pessoa, 'grafias') && (!Array.isArray(pessoa.grafias) || !pessoa.grafias.every(objeto))) {
        erros.push(`${pessoa.id} grafias exige uma lista de objetos.`);
      }
      if (tem(pessoa, 'outros_nomes') &&
          (!Array.isArray(pessoa.outros_nomes) || !pessoa.outros_nomes.every(nome => typeof nome === 'string'))) {
        erros.push(`${pessoa.id} outros_nomes exige uma lista de textos.`);
      }
    }
  }

  // Um evento pode reunir afirmações de forças diferentes. O papel de uma
  // citação é local à afirmação e não é deduzido do texto ou da contagem.
  const forte = nivel => nivel === 'provado' || nivel === 'certo';
  function* alvos(p) {
    for (const chave of camposInformante) if (objeto(p[chave])) yield [chave, p[chave]];
    for (const [i, f] of lista(p.fatos).entries()) if (objeto(f)) yield ['fatos[' + i + ']', f];
  }
  function conferirAfirmacoes(gente, erros, avisos, projecao) {
    for (const p of gente.values()) for (const [campo, ev] of alvos(p)) {
      if (!tem(ev, 'afirmacoes')) continue;
      const onde = p.id + ' · ' + campo;
      if (!Array.isArray(ev.afirmacoes) || !ev.afirmacoes.length) {
        erros.push(onde + ' exige uma lista não vazia de afirmações.');
        continue;
      }
      const usados = new Set();
      for (const a of ev.afirmacoes) {
        const tipos = campo.startsWith('ligacao_') ? ['vinculo'] : ['data', 'local', 'fato'];
        if (!objeto(a) || !tipos.includes(a.campo) || usados.has(a.campo) ||
            !textoValido(a.texto) || !niveis.includes(a.nivel) || !Array.isArray(a.citacoes) ||
            !textoValido(a.motivo) || ['rever','revisado_circulacao'].some(k=>tem(a,k)&&typeof a[k]!=='boolean') ||
            (a.rever && (forte(a.nivel)||a.revisado_circulacao)) || (tem(a,'proximo') && !textoValido(a.proximo))) {
          erros.push(onde + ' · confira campo único, conclusão, nível, motivo e citações.');
          continue;
        }
        usados.add(a.campo);
        const origens = new Set();
        let apoio = false;
        for (const c of a.citacoes) {
          if (!objeto(c) || !lista(ev.docs).includes(c.doc) ||
              !['apoio','contraria','contexto'].includes(c.papel) ||
              !['trecho','localizador'].every(k => textoValido(c[k])) || (!projecao && !textoValido(c.origem)) ||
              (tem(c,'informante') && !textoValido(c.informante))) {
            erros.push(onde + ' · citação inválida. Selecione a fonte também no evento ou vínculo e indique papel, trecho, localizador e origem.');
            continue;
          }
          if (c.papel === 'apoio') {
            apoio = true;
            const origem = chaveReservada(c.origem || c.doc);
            if (origens.has(origem)) avisos.push(onde + ' · reproduções da mesma origem contam uma vez.');
            origens.add(origem);
          }
        }
        if (forte(a.nivel) && !apoio) erros.push(onde + ' · uma conclusão confirmada exige citação de apoio.');
        if (forte(ev.nivel) && !forte(a.nivel)) erros.push(onde + ' · o nível geral não pode confirmar uma afirmação ainda em aberto.');
      }
    }
  }

  function projetarAfirmacoes(ev, citaveis) {
    const completas = lista(ev.afirmacoes);
    const perdeu = lista(ev.docs).some(id => !citaveis.has(id));
    const visiveis = [];
    for (const a of completas) {
      // Excertos e sínteses só circulam após revisão. Dados sobre informante,
      // origem e notas de trabalho ficam exclusivamente na matriz privada.
      if (!publico(a) || a.revisado_circulacao !== true || a.rever === true) continue;
      const citacoes = a.citacoes.filter(c => publico(c) && citaveis.has(c.doc));
      if (citacoes.length !== a.citacoes.length) continue;
      const item = {campo:a.campo, texto:a.texto, nivel:a.nivel, motivo:a.motivo,
        citacoes:citacoes.map(({doc,papel,trecho,localizador}) => ({doc,papel,trecho,localizador}))};
      if (a.proximo) item.proximo = a.proximo;
      visiveis.push(item);
    }
    if (visiveis.length) ev.afirmacoes = visiveis;
    else delete ev.afirmacoes;
    const integral = visiveis.length && visiveis.length === completas.length &&
      visiveis.every(a => forte(a.nivel) && a.citacoes.some(c => c.papel === 'apoio'));
    // Em registros antigos não há indicação de qual referência era favorável.
    if (perdeu) delete ev.porque;
    if (forte(ev.nivel) && !integral && (perdeu || completas.length)) {
      ev.nivel = 'pista';
      delete ev.porque;
    }
  }

  function reabrirAfirmacoes(antes, depois) {
    const originais = new Map(lista(antes.documentos).map(d => [d.id,d]));
    const mudou = new Set(lista(depois.documentos).filter(d => {
      const antigo = originais.get(d.id);
      return antigo && ['titulo','onde','lido','transcricao','explicacao','informantes','imagem','link','acervo','pais_nome','credito'].some(k =>
        JSON.stringify(antigo[k]) !== JSON.stringify(d[k]));
    }).map(d => d.id));
    const pessoas = new Map(antes.pessoas.map(p => [p.id,p]));
    for (const p of depois.pessoas) for (const [chave, ev] of alvos(p)) {
      const anterior = pessoas.get(p.id);
      const velho = anterior && new Map(alvos(anterior)).get(chave);
      function alterada(a) {
        if (lista(a.citacoes).some(c => mudou.has(c.doc))) return true;
        if (!lista(velho?.afirmacoes).some(x => x.campo === a.campo)) return false;
        if (a.campo === 'vinculo') {
          const lado = chave.slice('ligacao_'.length);
          return p[lado] !== anterior[lado];
        }
        const campos = a.campo === 'data' ? ['ano','texto'] :
          a.campo === 'local' ? ['lugar'] : ['tipo','ano','texto','lugar'];
        return campos.some(k => velho[k] !== ev[k]);
      }
      for (const a of lista(ev.afirmacoes)) if (alterada(a)) {
        a.rever = true;
        delete a.revisado_circulacao;
        if (forte(a.nivel)) a.nivel = 'pista';
        if (forte(ev.nivel)) ev.nivel = 'pista';
      }
    }
  }

  function conferir(dados) {
    const erros = [];
    const avisos = [];
    if (!objeto(dados)) return { erros: ['Esperava um objeto JSON.'], avisos };
    const gente = indice(dados, 'pessoas', 'nome', erros);
    const locais = indice(dados, 'lugares', 'nome', erros);
    const obras = indice(dados, 'documentos', 'titulo', erros);
    if (!gente.has(dados.raiz)) erros.push('Pessoa inicial inválida.');
    for (const [id, local] of locais) {
      for (const [chave, limite] of [['lat', 90], ['lon', 180]]) {
        if (!tem(local, chave)) continue;
        const coordenada = local[chave];
        if (!(typeof coordenada === 'number' || typeof coordenada === 'boolean') ||
            !(coordenada >= -limite && coordenada <= limite)) erros.push(`${id} coordenada inválida`);
      }
    }
    conferirReferencias(dados, gente, locais, obras, erros);
    conferirCapitulos(dados, erros, avisos);
    conferirPessoas(gente, obras, erros, avisos);
    conferirInformantes(gente, obras, erros, avisos);
    conferirEstruturas(dados, gente, erros);
    conferirAfirmacoes(gente, erros, avisos, dados.edicao === 'Familiar');
    return { erros, avisos };
  }

  function reservado(pessoa) {
    if (pessoa.reservado || !publico(pessoa)) return true;
    if (tem(pessoa, 'vivo')) return pessoa.vivo !== false;
    const firme = evento => (evento?.nivel == null || forte(evento.nivel)) &&
      lista(evento?.afirmacoes).every(a => forte(a.nivel) && !a.rever);
    const anoValido = ano => Number.isInteger(ano) && ano > 0;
    const { nasc, morte } = pessoa;
    const anoAtual = new Date().getFullYear();
    const historico = firme(nasc) && anoValido(nasc?.ano) && nasc.ano <= anoAtual - 110;
    const obito = objeto(morte) && firme(morte) && (
      (anoValido(morte.ano) && morte.ano <= anoAtual) || textoValido(morte.lugar) ||
      (forte(morte.nivel) && textoValido(morte.texto)) || lista(morte.docs).some(textoValido)
    );
    return !(textoValido(pessoa.evidencia_historica) || obito || historico);
  }

  function limitar(obj, campos) {
    const aceitos = new Set(campos.split(' '));
    for (const chave of Object.keys(obj)) {
      if (!aceitos.has(chave)) {
        delete obj[chave];
      } else if (!camposCompostos.has(chave)) {
        const valor = obj[chave];
        if (objeto(valor) || (Array.isArray(valor) && valor.some(item => objeto(item) || Array.isArray(item)))) {
          throw new Error(`Campo ${chave} contém uma estrutura fora do modelo familiar.`);
        }
      }
    }
  }

  function referenciasReservadas(pessoas, sigilo) {
    const documentos = new Set();
    const lugares = new Set();
    const visiveis = new Set();
    for (const pessoa of pessoas) {
      for (const obj of objetos(pessoa)) {
        const oculto = sigilo.has(pessoa.id) || !publico(obj);
        if (oculto) {
          for (const doc of lista(obj.docs)) documentos.add(doc);
          if (preenchido(obj.doc)) documentos.add(obj.doc);
        }
        if (preenchido(obj.lugar)) (oculto ? lugares : visiveis).add(obj.lugar);
      }
      for (const lado of lados) {
        if (sigilo.has(pessoa[lado])) {
          for (const doc of lista(pessoa[`ligacao_${lado}`]?.docs)) documentos.add(doc);
        }
      }
    }
    for (const id of visiveis) lugares.delete(id);
    return { documentos, lugares };
  }

  function protegerFichas(dados, sigilo, mudar, locais, citaveis) {
    for (const [i, original] of dados.pessoas.entries()) {
      if (sigilo.has(original.id)) {
        const ficha = Object.fromEntries(Object.entries(original)
          .filter(([chave]) => ['id', 'pai', 'mae', 'conjuges'].includes(chave)));
        ficha.id = mudar(original.id);
        ficha.nome = 'Pessoa reservada';
        dados.pessoas[i] = ficha;
      }
      const ficha = dados.pessoas[i];
      for (const lado of lados) if (tem(ficha, lado)) ficha[lado] = mudar(ficha[lado]);
      if (tem(ficha, 'conjuges')) ficha.conjuges = ficha.conjuges.map(mudar);
      limitar(ficha, 'id nome pai mae conjuges ligacao_pai ligacao_mae nasc morte fatos origemMapa resumo foto duvidas grafias nome_paralelo origem outros_nomes revisado_circulacao');
      for (const chave of ['nasc', 'morte', 'origemMapa', 'ligacao_pai', 'ligacao_mae', 'origem', 'nome_paralelo']) {
        if (tem(ficha, chave) && (!preenchido(ficha[chave]) || !publico(ficha[chave]))) delete ficha[chave];
      }
      for (const [,ev] of alvos(ficha)) projetarAfirmacoes(ev, citaveis);
      for (const lado of lados) {
        if (tem(ficha, `ligacao_${lado}`)) limitar(ficha[`ligacao_${lado}`], 'nivel docs porque afirmacoes');
      }
      if (tem(ficha, 'origem')) limitar(ficha.origem, 'codigo nota docs');
      if (tem(ficha, 'nome_paralelo')) limitar(ficha.nome_paralelo, 'nome tipo docs rotulo');
      if (tem(ficha, 'fatos')) ficha.fatos = ficha.fatos.filter(publico);
      const fatos = ['nasc', 'morte', 'origemMapa'].filter(chave => tem(ficha, chave)).map(chave => ficha[chave]);
      for (const fato of [...fatos, ...lista(ficha.fatos)]) {
        limitar(fato, fato === ficha.origemMapa ? 'ano lugar texto docs' : 'ano lugar texto docs nivel afirmacoes');
        if (!locais.has(fato.lugar)) delete fato.lugar;
      }
      if (tem(ficha, 'grafias')) {
        ficha.grafias = ficha.grafias.filter(grafia => publico(grafia) && citaveis.has(grafia.doc));
        for (const grafia of ficha.grafias) limitar(grafia, 'nome tipo doc');
      }
    }
  }

  function protegerMidiaECitacoes(dados, citaveis) {
    for (const obj of objetos(dados)) {
      for (const chave of ['foto', 'imagem', 'comparar', 'link', 'url', 'fonteURL', 'anexo']) {
        if (!tem(obj, chave)) continue;
        const midia = objeto(obj[chave]) ? obj[chave] : {};
        const revisada = tem(midia, 'revisado_circulacao') ? midia.revisado_circulacao : obj.revisado_circulacao;
        if ((!objeto(obj[chave]) && typeof obj[chave] !== 'string') || !publico(midia) || revisada !== true) {
          delete obj[chave];
          if (chave === 'imagem') {
            delete obj.legenda;
            delete obj.credito;
          }
        } else {
          if (['link','url','fonteURL'].includes(chave)) {
            const link=obj[chave];
            let permitido=false;
            if(typeof link==='string' && /^https?:\/\//i.test(link) && !/[\s\\\p{Cc}\p{Cf}]/u.test(link)){
              try{const url=new URL(link);permitido=!!url.hostname&&!url.username&&!url.password}catch{}
            }
            if(!permitido)throw new Error('Link incompatível com a edição familiar. Revise o endereço e remova credenciais.');
          }
          if (objeto(obj[chave]) && (!textoValido(midia.src) ||
              ['legenda', 'credito'].some(k => tem(midia, k) && midia[k] != null && typeof midia[k] !== 'string'))) {
            throw new Error('Imagem inválida para circulação. Confira o caminho, a legenda e o crédito.');
          }
          limitar(midia, 'src legenda credito');
        }
      }
      for (const chave of ['docs', 'fontes']) {
        if (!tem(obj, chave)) continue;
        const antes = obj[chave];
        obj[chave] = antes.filter(id => citaveis.has(id));
        if (antes.length && !obj[chave].length && ['provado', 'certo'].includes(obj.nivel)) obj.nivel = 'pista';
      }
    }
  }

  function proteger(dados) {
    const sigilo = new Map(dados.pessoas.filter(reservado).map(pessoa => [pessoa.id, pessoa]));
    const anteriores = dados[historicoNomes];
    const ids = new Set(dados.pessoas.map(pessoa => pessoa.id));
    const troca = new Map();
    let ordem = 0;
    for (const id of sigilo.keys()) {
      let novo = `reservado-${++ordem}`;
      while (ids.has(novo)) novo += 'x';
      troca.set(id, novo);
    }
    const mudar = id => troca.get(id) ?? id;
    dados.raiz = mudar(dados.raiz);
    if (dados.assinatura_publica !== true) delete dados.assinatura;
    const grupos = lista(dados.grupos);
    limitar(dados, 'titulo raiz pessoas lugares documentos livro capa assinatura fichas_pdf');

    const reservadas = referenciasReservadas(dados.pessoas, sigilo);
    dados.lugares = lista(dados.lugares).filter(local => publico(local) && !reservadas.lugares.has(local.id));
    for (const local of dados.lugares) limitar(local, 'id nome lat lon nota pais');
    const locais = new Set(dados.lugares.map(local => local.id));

    dados.documentos = lista(dados.documentos).filter(doc =>
      publico(doc) && !reservadas.documentos.has(doc.id) &&
      !lista(doc.pessoas).some(id => sigilo.has(id)) &&
      !lista(doc.informantes).some(item => sigilo.has(item.sobre.pessoa)));
    for (const doc of dados.documentos) {
      limitar(doc, 'id titulo pessoas pais_nome acervo onde lido transcricao explicacao credito imagem link revisado_circulacao');
    }
    const citaveis = new Set(dados.documentos.map(doc => doc.id));

    for (const grupo of grupos) {
      if (!publico(grupo) || grupo.revisado_circulacao !== true) continue;
      limitar(grupo, 'pais tema intro flags lista');
      grupo.lista = lista(grupo.lista).filter(id => citaveis.has(id));
      if (grupo.lista.length) (dados.grupos ??= []).push(grupo);
    }

    protegerFichas(dados, sigilo, mudar, locais, citaveis);
    if (tem(dados, 'capa')) {
      if (publico(dados.capa)) limitar(dados.capa, 'titulo subtitulo imagem revisado_circulacao');
      else delete dados.capa;
    }
    dados.livro = lista(dados.livro).filter(publico);
    for (const capitulo of dados.livro) {
      if (capitulo.revisado_circulacao !== true) {
        delete capitulo.diagrama;
        if (!tem(capitulo, 'imagem')) delete capitulo.legenda;
      }
      limitar(capitulo, 'titulo ramo paises periodo texto pessoas fontes imagem comparar diagrama legenda referencia revisado_circulacao');
      if (tem(capitulo, 'pessoas')) capitulo.pessoas = capitulo.pessoas.map(mudar);
    }
    protegerMidiaECitacoes(dados, citaveis);

    for (const pessoa of dados.pessoas) {
      if (!lista(pessoa.nome_paralelo?.docs).length) delete pessoa.nome_paralelo;
      if (preenchido(pessoa.origem) && !lista(pessoa.origem.docs).length) pessoa.origem = { docs: [] };
    }
    conferirNomes(dados, sigilo.values(), anteriores);
    return `Fichas protegidas · ${sigilo.size}. Confira texto e imagens antes de circular.`;
  }

  function nomesDaFicha(pessoa) {
    return [pessoa.nome, ...lista(pessoa.outros_nomes), pessoa.nome_paralelo?.nome,
      ...lista(pessoa.formas), ...lista(pessoa.variantes_busca),
      ...lista(pessoa.grafias).map(grafia => grafia?.nome)].filter(textoValido);
  }

  function preservarNomesReservados(antes, depois) {
    const nomes = new Set(lista(depois[historicoNomes]));
    const tamanho = nomes.size;
    for (const nome of lista(antes[historicoNomes])) nomes.add(nome);
    const pessoas = new Map(lista(depois.pessoas).map(pessoa => [pessoa.id, pessoa]));
    for (const pessoa of lista(antes.pessoas)) {
      const atual = pessoas.get(pessoa.id);
      if (!reservado(pessoa) && !(atual && reservado(atual))) continue;
      const mantidos = new Set(atual ? nomesDaFicha(atual) : []);
      for (const nome of nomesDaFicha(pessoa)) if (!mantidos.has(nome)) nomes.add(nome);
    }
    if (nomes.size === tamanho) return depois;
    return { ...depois, [historicoNomes]: [...nomes] };
  }

  function conferirNomes(dados, pessoas, anteriores = []) {
    const partes=[];
    function ler(x,campo){
      if(typeof x==='string'){
        if(['foto','imagem','comparar','src'].includes(campo)&&/^data:image\/(?:jpeg|png|gif|webp);base64,[a-z0-9+/]+=*$/i.test(x))return;
        partes.push(x);
        for(let n=0;n<4&&/%[0-9a-f]{2}/i.test(x);n++){
          let anterior=x;
          x=x.replace(/(?:%[0-9a-f]{2})+/ig,s=>{try{return decodeURIComponent(s)}catch{return s}});
          if(anterior===x)break;
          partes.push(x);
        }
      }else if(Array.isArray(x)){for(const v of x)ler(v)}
      else if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){partes.push(k);ler(v,k)}
    }
    ler(dados);
    // Uma quebra invisível pode separar palavras ou interromper uma palavra.
    // Em transcrições, o hífen no fim da linha pode cortar uma palavra
    // ou separar dois termos. Preserve as duas leituras, sem mudar o original.
    const quebra = /([\p{L}\p{M}])[-\u00ad\u2010\u2011][ \t]*(?:\r\n?|[\n\u2028\u2029])[ \t]*(?=\p{L})/gu;
    const juntar = t => t.replace(quebra, '$1\u200b');
    const bruto = partes.map(juntar).join(' ');
    const texto = ' ' + chaveReservada(bruto) + ' ';
    const invisiveis = /[\p{Cf}\u034f\ufe00-\ufe0f]+/gu;
    // Conserve os pontos ambíguos em separado. Cada um pode representar uma
    // fronteira ou fazer parte da palavra, sem enumerar todas as combinações.
    function marcar(valor) {
      return dobrarCaixa(valor).normalize('NFKD').replace(invisiveis, '\0')
        .replace(/[\u0300-\u036f]/gu, '').replace(/[^\p{L}\p{N}\0]+/gu, ' ')
        .replace(/[ \0]+/g, s => s.includes(' ') ? ' ' : '\0');
    }
    const marcado = bruto.search(invisiveis) < 0 ? '' : ' ' + marcar(bruto) + ' ';
    const particulas = new Set(['de', 'da', 'das', 'do', 'dos']);
    function contem(nome, simples = texto, especial = marcado) {
      nome = juntar(nome);
      const chave = chaveReservada(nome);
      if (!chave) return false;
      if (simples.includes(' ' + chave + ' ')) return true;
      const ambiguo = nome.search(invisiveis) >= 0;
      const reduzir = / (?:de|das?|dos?) /.test(chave);
      if (!especial && !ambiguo && !reduzir) return false;
      // A ambiguidade pode vir da ficha ou do texto. Cada fronteira tem
      // uma só posição possível, sem expandir combinações de grafias.
      const termo = ambiguo ? marcar(nome).replace(/^[ \0]|[ \0]$/g, '') : chave;
      const termos = termo.split(' ');
      const limite = '[ \\x00]';
      // Cada partícula entre duas palavras pode ser omitida. Manter as
      // vizinhas obrigatórias evita cadeias de alternativas sobrepostas.
      const padrao = termos.map((p,i) => {
        const palavra = p.split('\0').map(t => [...t].join('\\x00?')).join('[ \\x00]?') + limite;
        const opcional = reduzir && i > 0 && i < termos.length-1 && particulas.has(p)
          && !particulas.has(termos[i-1]) && !particulas.has(termos[i+1]);
        return opcional ? '(?:' + palavra + ')?' : palavra;
      }).join('');
      return new RegExp(limite + padrao, 'u').test(especial || simples);
    }
    const nomes = new Set(anteriores);
    for (const pessoa of pessoas) {
      if (reservado(pessoa)) for (const nome of nomesDaFicha(pessoa)) nomes.add(nome);
    }
    for (const nome of nomes) if (contem(nome)) {
      // Só posições e rótulos conhecidos. O diagnóstico nunca reproduz nomes,
      // valores, IDs, chaves livres ou o caminho do arquivo privado.
      const campos = ['nome','resumo','titulo','texto','legenda','nasc','morte','fatos','duvidas',
        'ligacao_pai','ligacao_mae','grafias','outros_nomes','lido','transcricao','explicacao',
        'credito','onde','link','nota','imagem','foto','referencia','pais_nome','acervo','intro'];
      function localizar() {
        for (const grupo of ['pessoas','livro','documentos','lugares','grupos']) {
          for (const [i,item] of lista(dados[grupo]).entries()) {
            for (const campo of campos) {
              const valor = item?.[campo];
              if (!valor || (['imagem','foto'].includes(campo) && typeof valor === 'string')) continue;
              const texto = typeof valor === 'string' ? juntar(valor) : JSON.stringify(valor,
                (k,v) => k === 'src' ? undefined : typeof v === 'string' ? juntar(v) : v);
              if (contem(nome, ' ' + chaveReservada(texto) + ' ', ' ' + marcar(texto) + ' '))
                return ' Confira no recorte familiar · ' + grupo + ' · item ' + (i+1) + ' · ' + campo + '.';
            }
          }
        }
        return '';
      }
      throw new Error('Nome reservado em texto livre. Revise a cópia de circulação.' + localizar());
    }
  }

  function derivarRotulos(dados) {
    const fontes = new Set(lista(dados.documentos).map(doc => doc.id));
    const pessoas = new Map(dados.pessoas.map(pessoa => [pessoa.id, pessoa]));
    for (const pessoa of pessoas.values()) {
      if (preenchido(pessoa.nome_paralelo)) continue;
      for (const grafia of lista(pessoa.grafias)) {
        const tipo = String(grafia.tipo ?? '').toLowerCase();
        if (!tiposGrafia.includes(tipo) || !fontes.has(grafia.doc) ||
            !preenchido(grafia.nome) || grafia.nome === pessoa.nome) continue;
        pessoa.nome_paralelo = {
          nome: grafia.nome,
          rotulo: tipo[0].toUpperCase() + tipo.slice(1),
          tipo: tipo === 'possível' ? 'possivel' : tipo,
          docs: [grafia.doc],
        };
        break;
      }
    }
    for (const capitulo of lista(dados.livro)) {
      if (preenchido(capitulo.ramo)) continue;
      const nomes = lista(capitulo.pessoas).filter(id => pessoas.has(id))
        .map(id => pessoas.get(id).nome).filter(nome => nome !== 'Pessoa reservada');
      capitulo.ramo = nomes.length ? nomes[0] : (preenchido(capitulo.periodo) ? capitulo.periodo : 'Nossa família');
    }
  }

  function preparar(dados, privado = false) {
    const { erros, avisos } = conferir(dados);
    if (erros.length) throw new Error(erros.join('\n'));
    const copia = JSON.parse(JSON.stringify(dados));
    if (!privado) {
      avisos.push(proteger(copia));
      const obras = new Set(copia.documentos.map(d => d.id));
      for (const p of dados.pessoas) {
        if (reservado(p)) continue;
        for (const [campo,ev] of alvos(p)) {
          if (forte(ev.nivel) && lista(ev.docs).some(d => obras.has(d)) && lista(ev.docs).some(d => !obras.has(d)))
            avisos.push(p.id + ' · ' + campo + ' · reveja o apoio e o texto após a retirada de fontes.');
        }
      }
      // Diagnóstico privado. Não alterar nem repetir o conteúdo do texto.
      for (const grupo of ['pessoas','documentos','livro']) copia[grupo].forEach((obj,i) => {
        for (const [campo,valor] of Object.entries(obj)) {
          if (['foto','imagem','comparar','diagrama'].includes(campo)) continue;
          const texto = typeof valor === 'string' ? valor : JSON.stringify(valor);
          if (texto?.includes('@') && /[a-z0-9_.+-]{1,80}@[a-z0-9_.-]{1,180}\.[a-z]{2,}/i.test(texto))
            avisos.push(grupo + ' · item ' + (i+1) + ' · ' + campo + ' · confira possível e-mail antes de circular.');
        }
      });
    }
    delete copia[historicoNomes];
    copia.edicao = privado ? 'Privada' : 'Familiar';
    derivarRotulos(copia);
    return { dados: copia, avisos };
  }

  global.Nucleo = Object.freeze({ conferir, preparar, reabrirAfirmacoes, conferirNomes, preservarNomesReservados, reservado });
})(globalThis);
