// Projeto privado portátil. Nunca executa arquivos recebidos nem escreve na origem.
(function () {
  'use strict';

  const MANIFESTO = 'genealogia.json', INDICE = 'ancestrama.projeto.json';
  const MiB = 1024 * 1024;
  const limites = Object.freeze({ arquivos: 4096, arquivo: 64 * MiB, total: 128 * MiB, zip: 144 * MiB });
  const utf8 = new TextEncoder();
  const decodificar = new TextDecoder('utf-8', { fatal: true });
  const codificar = valor => utf8.encode(JSON.stringify(valor, null, 2) + '\n');
  const diretorio = nome => nome ? nome.slice(0, nome.lastIndexOf('/') + 1) : '';
  const chavesPerfis = new WeakMap();
  const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  const id = () => hex(crypto.getRandomValues(new Uint8Array(16)));
  const identificador = valor => typeof valor === 'string' && /^[0-9a-f]{32}$/.test(valor);

  function exigir(ok, mensagem) {
    if (!ok) throw new Error(mensagem);
  }

  function lerJSON(arquivos, nome) {
    const bytes = arquivos.get(nome);
    exigir(bytes, 'Arquivo ausente no projeto. Confira ' + nome);
    try {
      return (globalThis.Verificar?.lerDados || JSON.parse)(decodificar.decode(bytes));
    } catch {
      throw new Error('JSON ou UTF-8 inválido em ' + nome);
    }
  }

  function caminho(nome) {
    exigir(typeof nome === 'string' && nome && nome.length <= 1024 &&
      !/[\\:*?"<>|\x00-\x1f\x7f-\x9f\ufeff]/.test(nome) && nome.split('/').length <= 64 &&
      nome.split('/').every(p => p && !/[. ]$/.test(p) && utf8.encode(p).length <= 255 &&
        !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p)) && nome !== '__proto__',
    'Caminho inválido. Use um nome relativo e sem ambiguidades dentro do projeto.');
    return nome;
  }

  // A pasta implícita de cada arquivo também precisa ter grafia única.
  function catalogo() {
    const nomes = new Map(), entradas = new Set();
    let total = 0;
    return (nome, tamanho, pasta = false) => {
      caminho(nome);
      exigir(Number.isSafeInteger(tamanho) && tamanho >= 0 && tamanho <= limites.arquivo &&
        (total += tamanho) <= limites.total, 'Limite de tamanho excedido (64 MiB por arquivo e 128 MiB no projeto).');
      exigir(entradas.size < limites.arquivos, 'Limite de 4096 entradas por projeto excedido.');
      exigir(!entradas.has(nome), 'Caminho duplicado no projeto. Confira ' + nome);
      entradas.add(nome);
      let atual = '';
      const partes = nome.split('/');
      partes.forEach((parte, i) => {
        atual += parte;
        const chave = atual.normalize('NFC').toLowerCase().toUpperCase().normalize('NFC');
        if (pasta || i < partes.length - 1) atual += '/';
        exigir(!nomes.has(chave) || nomes.get(chave) === atual, 'Colisão de caminhos no projeto. Confira ' + nome);
        nomes.set(chave, atual);
      });
    };
  }

  const tabelaCRC = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });

  function crc32(bytes) {
    let n = -1;
    for (let i = 0; i < bytes.length; i++) n = tabelaCRC[(n ^ bytes[i]) & 255] ^ (n >>> 8);
    return ~n >>> 0;
  }

  // Conferir o diretório inteiro ANTES de expandir. Um objeto JS com chaves
  // por nome já teria perdido entradas duplicadas e atributos de links.
  function descompactar(bytes) {
    const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const u16 = i => d.getUint16(i, true), u32 = i => d.getUint32(i, true);
    const invalido = 'ZIP inválido, truncado ou incompatível.';
    let fim = bytes.length - 22;
    while (fim >= Math.max(0, bytes.length - 65557) &&
      (u32(fim) !== 0x06054b50 || fim + 22 + u16(fim + 20) !== bytes.length)) fim--;
    exigir(fim >= Math.max(0, bytes.length - 65557) && !u32(fim + 4) && u16(fim + 8) === u16(fim + 10), invalido);
    const quantidade = u16(fim + 10), conferir = catalogo(), entradas = [];
    let p = u32(fim + 16);
    exigir(quantidade <= limites.arquivos && p + u32(fim + 12) === fim, 'Limite de entradas excedido ou diretório ZIP inválido.');
    for (let i = 0; i < quantidade; i++) {
      exigir(p + 46 <= fim && u32(p) === 0x02014b50 && !u16(p + 34), invalido);
      const flags = u16(p + 8), metodo = u16(p + 10), crc = u32(p + 16);
      const tamanho = u32(p + 24), comprimido = u32(p + 20), n = u16(p + 28);
      const tipo = u32(p + 38) >>> 28, local = u32(p + 42);
      exigir(!(flags & ~0x80e) && (metodo === 8 || metodo === 0), 'Use um ZIP comum, sem senha e com compressão padrão.');
      exigir(local + 30 <= u32(fim + 16) && u32(local) === 0x04034b50 &&
        u16(local + 6) === flags && u16(local + 8) === metodo && u16(local + 26) === n, invalido);
      const inicio = local + 30 + n + u16(local + 28);
      exigir(inicio + comprimido <= u32(fim + 16) && (metodo || tamanho === comprimido), invalido);
      const nomeBytes = bytes.subarray(p + 46, p + 46 + n);
      exigir(nomeBytes.every((b, j) => b === bytes[local + 30 + j]) &&
        !(nomeBytes[0] === 239 && nomeBytes[1] === 187 && nomeBytes[2] === 191), invalido);
      let bruto;
      try { bruto = decodificar.decode(nomeBytes); }
      catch { throw new Error('Use UTF-8 nos nomes do ZIP.'); }
      const pasta = bruto.endsWith('/'), nome = pasta ? bruto.slice(0, -1) : bruto;
      exigir((!tipo || tipo === (pasta ? 4 : 8)) && !(u16(p + 38) & 0x400),
        'ZIP contém link ou arquivo especial. Escolha apenas arquivos comuns.');
      exigir(!pasta || !tamanho, invalido);
      conferir(nome, tamanho, pasta);
      entradas.push({ nome, pasta, local, inicio, comprimido, tamanho, metodo, crc });
      p += 46 + n + u16(p + 30) + u16(p + 32);
    }
    exigir(p === fim, invalido);
    entradas.sort((a, b) => a.local - b.local);
    for (let i = 1; i < entradas.length; i++) {
      const anterior = entradas[i - 1];
      exigir(anterior.inicio + anterior.comprimido <= entradas[i].local, invalido);
    }
    const arquivos = new Map();
    for (const { nome, pasta, inicio, comprimido, tamanho, metodo, crc } of entradas) {
      if (pasta) continue;
      const dados = bytes.subarray(inicio, inicio + comprimido);
      let saida;
      try {
        // Um byte sentinela detecta expansão acima do declarado, com memória fixa.
        saida = metodo ? fflate.inflateSync(dados, { out: new Uint8Array(tamanho + 1) }) : dados.slice();
      } catch { throw new Error(invalido); }
      exigir(saida.length === tamanho && crc32(saida) === crc, 'Falha de integridade do ZIP em ' + nome);
      arquivos.set(nome, saida);
    }
    return arquivos;
  }

  async function inventario(arquivos) {
    exigir(globalThis.crypto?.subtle, 'O navegador precisa oferecer SHA-256 local para conferir o projeto.');
    const itens = [];
    for (const [nome, bytes] of arquivos) {
      if (nome === INDICE) continue;
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      itens.push({ nome, tamanho: bytes.length, sha256: hex(new Uint8Array(hash)) });
    }
    return itens;
  }

  function validarArquivos(arquivos) {
    const conferir = catalogo();
    for (const [nome, bytes] of arquivos) conferir(nome, bytes.length);
    return conferir;
  }

  async function preparar(arquivos, avulso = false, chave = null) {
    const conferir = validarArquivos(arquivos);
    if (!arquivos.has(MANIFESTO)) {
      const bases = [...arquivos.keys()].filter(n => /\.json$/i.test(n));
      exigir(avulso && bases.length === 1 && !arquivos.has(INDICE),
        'Selecione genealogia.json com a base indicada, uma pasta de projeto ou uma única base JSON avulsa.');
      conferir(MANIFESTO, 0);
      arquivos.set(MANIFESTO, codificar({ versao: 1, base: bases[0], diario: 'diario' }));
    }
    const manifesto = lerJSON(arquivos, MANIFESTO);
    exigir((manifesto?.versao === 1 || (manifesto?.versao === 2 && manifesto.afirmacoes === 1)), 'Versão do manifesto genealogia.json incompatível.');
    const base = manifesto.base == null ? null : caminho(manifesto.base);
    caminho(manifesto.diario);
    exigir(base !== INDICE && base !== MANIFESTO && !arquivos.has(manifesto.diario), 'Confira os caminhos da base e do diário.');
    exigir(!base || arquivos.has(base),
      'Base ausente. Confira ' + base + ' e selecione a pasta ou o ZIP para manter os caminhos relativos.');
    const dados = base ? lerJSON(arquivos, base) : { pessoas: [], documentos: [], lugares: [], livro: [] };
    exigir(Array.isArray(dados?.pessoas), 'A base indicada precisa da lista pessoas.');
    const itens = await inventario(arquivos);
    let indice;
    if (arquivos.has(INDICE)) {
      indice = lerJSON(arquivos, INDICE);
      exigir(indice?.versao === 1 && identificador(indice.projeto) && identificador(indice.revisao) &&
        (indice.antecessor === null || identificador(indice.antecessor)) &&
        indice.base === base && Array.isArray(indice.arquivos) && itens.length === indice.arquivos.length &&
        (!manifesto.ancestrama4 || manifesto.ancestrama4 === indice.revisao), 'Índice do projeto incompatível ou incompleto.');
      const porNome = new Map(indice.arquivos.map(item => [item?.nome, item]));
      for (const item of itens) {
        const original = porNome.get(item.nome);
        exigir(original?.tamanho === item.tamanho && original.sha256 === item.sha256,
          'Falha de integridade do projeto em ' + item.nome);
      }
    } else {
      exigir(!Object.hasOwn(manifesto, 'ancestrama4'), 'Falta o índice do projeto salvo.');
      indice = { versao: 1, projeto: id(), revisao: id(), antecessor: null, base, arquivos: itens };
    }
    const temPerfil = Object.hasOwn(manifesto, 'perfil') || [...arquivos.keys()].some(n =>
      !n.startsWith('historico/') && /(?:\.atlantico|(?:^|\/)edicao)\.json$/i.test(n));
    exigir(!temPerfil || globalThis.Perfil, 'Perfil editorial incompatível com esta versão.');
    const perfil = globalThis.Perfil?.abrir({ arquivos, manifesto, base, dados, itens, chave, caminho }) ?? null;
    exigir(!chave || perfil, 'Perfil editorial ausente.');
    const projeto = { arquivos, manifesto, base, dados, indice, perfil };
    if (perfil) chavesPerfis.set(projeto, chave);
    return projeto;
  }

  async function abrir(files, chavePerfil = null) {
    const lista = Array.from(files || []);
    exigir(lista.length, 'Nenhum arquivo selecionado.');
    const pasta = lista.some(f => f.webkitRelativePath);
    const zip = !pasta && lista.length === 1 && /\.zip$/i.test(lista[0].name);
    let arquivos = new Map();
    if (zip) {
      exigir(lista[0].size <= limites.zip, 'Limite de 144 MiB para o ZIP excedido.');
      arquivos = descompactar(new Uint8Array(await lista[0].arrayBuffer()));
    } else {
      const conferir = catalogo();
      for (const f of lista) conferir(f.webkitRelativePath || f.name, f.size);
      for (const f of lista) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        exigir(bytes.length === f.size, 'O arquivo mudou durante a leitura. Selecione novamente.');
        arquivos.set(f.webkitRelativePath || f.name, bytes);
      }
    }
    const nomes = [...arquivos.keys()];
    const manifestos = nomes.filter(n => n === MANIFESTO || n.endsWith('/' + MANIFESTO));
    exigir(manifestos.length <= 1, 'Selecione apenas um projeto com um único manifesto.');
    const prefixo = diretorio(manifestos[0] || '');
    if (prefixo) {
      exigir(nomes.every(n => n.startsWith(prefixo)), 'Há arquivos fora da pasta do manifesto. Selecione só o projeto.');
      arquivos = new Map(nomes.map(n => [n.slice(prefixo.length), arquivos.get(n)]));
    }
    return preparar(arquivos, !pasta && !zip, chavePerfil);
  }

  async function novo(dados) {
    return preparar(new Map([['familia.json', codificar(dados)]]), true);
  }

  function tipoImagem(bytes) {
    if (!(bytes instanceof Uint8Array)) return null;
    const comeca = assinatura => assinatura.every((byte, i) => bytes[i] === byte);
    if (comeca([255, 216, 255])) return 'jpg';
    if (comeca([137, 80, 78, 71, 13, 10, 26, 10])) return 'png';
    if (comeca([71, 73, 70, 56, 55, 97]) || comeca([71, 73, 70, 56, 57, 97])) return 'gif';
    if (comeca([82, 73, 70, 70]) && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) return 'webp';
    return null;
  }

  function novaImagem(projeto, bytes) {
    exigir(!projeto.perfil, 'O perfil editorial vinculado precisa ser revisado antes de alterar a mídia.');
    exigir(bytes instanceof Uint8Array && bytes.length <= limites.arquivo, 'Limite de 64 MiB por imagem excedido.');
    const tipo = tipoImagem(bytes);
    exigir(tipo, 'Imagem incompatível. Escolha JPEG, PNG, GIF ou WebP.');
    const nome = 'midia/' + id() + '.' + tipo;
    const local = diretorio(projeto.base) + nome;
    exigir(!projeto.arquivos.has(local), 'Colisão com imagem existente no projeto. Selecione novamente a imagem.');
    return { nome, local, bytes };
  }

  function midia(projeto, nome) {
    const bytes = projeto.arquivos.get(diretorio(projeto.base) + caminho(nome));
    exigir(bytes, 'Mídia ausente na pasta da base. Confira ' + nome);
    return bytes;
  }

  function historico(revisao) {
    return 'historico/' + revisao + '/';
  }

  async function anterior(projeto) {
    const { arquivos, indice } = projeto;
    exigir(indice.antecessor, 'Não há revisão anterior neste projeto.');
    const prefixo = historico(indice.antecessor);
    const antigo = lerJSON(arquivos, prefixo + 'indice.json');
    exigir(antigo?.revisao === indice.antecessor && antigo.projeto === indice.projeto &&
      Array.isArray(antigo.arquivos), 'A revisão anterior não corresponde ao projeto.');
    const copia = new Map([[INDICE, arquivos.get(prefixo + 'indice.json')]]);
    for (const item of antigo.arquivos) {
      const copiaAntiga = prefixo + 'arquivos/' + item.nome;
      let nome = item.nome;
      if (nome === MANIFESTO) nome = prefixo + 'manifesto.json';
      else if (arquivos.has(copiaAntiga)) nome = copiaAntiga;
      exigir(arquivos.has(nome) && item.nome !== INDICE, 'Revisão anterior incompleta.');
      copia.set(item.nome, arquivos.get(nome));
    }
    const revisao = await preparar(copia, false, chavesPerfis.get(projeto));
    // O índice inicial de um projeto legado só existia em memória.
    if (!revisao.manifesto.ancestrama4 && !antigo.antecessor) copia.delete(INDICE);
    return revisao;
  }

  async function salvar(projeto, dados = projeto.dados, alteracoes = new Map(), criarIndices = null) {
    const { indice, manifesto, perfil } = projeto;
    const arquivos = new Map(projeto.arquivos), revisao = id();
    const chave = chavesPerfis.get(projeto);
    exigir(!perfil || chave, 'O perfil editorial precisa ser reaberto com a autorização externa.');
    if (perfil) {
      exigir(JSON.stringify(dados) === JSON.stringify(lerJSON(arquivos, projeto.base)),
        'A matriz está vinculada ao perfil editorial revisado. Revise o perfil e as duas edições antes de alterar a matriz.');
    } else if (globalThis.Nucleo) {
      const antes = projeto.base ? lerJSON(arquivos, projeto.base) : projeto.dados;
      dados = Nucleo.preservarNomesReservados(antes, dados);
    }
    if (!projeto.base) {
      exigir(dados?.pessoas?.some(p => p?.id === dados.raiz && typeof p.id === 'string' &&
        p.id && typeof p.nome === 'string' && p.nome.trim()),
      'Cadastre uma pessoa inicial antes de salvar a primeira base.');
    }
    const base = perfil ? projeto.base : diretorio(projeto.base) + 'base-' + revisao + '.json';
    const prefixo = historico(indice.revisao);
    exigir((perfil || !arquivos.has(base)) && ![...arquivos.keys()].some(n => n.startsWith(prefixo)),
      'Colisão com a revisão salva.');
    const ativos = new Set([projeto.base, base, MANIFESTO, INDICE]);
    const revisoes = new Set([indice.revisao]);
    // A base de qualquer revisão recuperável deve continuar intacta no lugar.
    for (let i = indice; i.antecessor;) {
      exigir(identificador(i.antecessor) && !revisoes.has(i.antecessor), 'Histórico de bases inválido.');
      i = lerJSON(arquivos, historico(i.antecessor) + 'indice.json');
      exigir(identificador(i.revisao) && !revisoes.has(i.revisao), 'Histórico de bases inválido.');
      revisoes.add(i.revisao);
      ativos.add(i.base);
    }
    if (perfil) {
      ativos.add(perfil.nome);
      for (const edicao of Object.values(perfil.edicoes)) ativos.add(edicao.arquivo);
    }
    const alterados = new Set(), pastaMidia = diretorio(base) + 'midia/';
    function aplicar(mudancas) {
      exigir(mudancas instanceof Map, 'Forneça um mapa de alterações por caminho.');
      for (const [nome, bytes] of mudancas) {
        caminho(nome);
        const imagem = nome.startsWith(pastaMidia) && /^[a-f0-9]{32}\.(jpg|png|gif|webp)$/.test(nome.slice(pastaMidia.length));
        exigir(!ativos.has(nome) && !nome.startsWith('historico/') && !nome.endsWith('/' + MANIFESTO) &&
          (imagem || nome.startsWith(manifesto.diario + '/') || nome.startsWith('indices/') || /\.md$/i.test(nome)),
        'Caminho protegido em ' + nome + '. Salve imagens novas, notas, diário ou índices.');
        exigir(bytes instanceof Uint8Array, 'Forneça os bytes de ' + nome);
        if (imagem) exigir(!perfil && !arquivos.has(nome) && tipoImagem(bytes) === nome.split('.').pop(),
          'A imagem é inválida ou seria gravada sobre um arquivo existente.');
        exigir(!alterados.has(nome), 'Alterações duplicadas em ' + nome);
        alterados.add(nome);
        if (arquivos.has(nome)) arquivos.set(prefixo + 'arquivos/' + nome, arquivos.get(nome));
        arquivos.set(nome, bytes);
      }
      validarArquivos(arquivos);
    }
    const proximo = { ...manifesto, base, ancestrama4: revisao };
    // Impede que clientes anteriores descartem a revisão de afirmações ao salvar.
    if (dados.pessoas.some(p => [p.nasc, p.morte, p.ligacao_pai, p.ligacao_mae,
      ...(p.fatos || [])].some(ev => ev?.afirmacoes?.length))) {
      proximo.versao = 2;
      proximo.afirmacoes = 1;
    }
    arquivos.set(prefixo + 'manifesto.json', arquivos.get(MANIFESTO));
    arquivos.set(prefixo + 'indice.json', arquivos.get(INDICE) || codificar(indice));
    arquivos.delete(INDICE);
    if (!perfil) arquivos.set(base, codificar(dados));
    arquivos.set(MANIFESTO, codificar(proximo));
    aplicar(alteracoes);
    const novoIndice = {
      versao: 1, projeto: indice.projeto, revisao, antecessor: indice.revisao, base,
      arquivos: await inventario(arquivos),
    };
    if (criarIndices) {
      const mudancas = await criarIndices({ arquivos: new Map(arquivos), base, dados, manifesto: proximo, indice: novoIndice });
      aplicar(mudancas);
      novoIndice.arquivos = await inventario(arquivos);
    }
    arquivos.set(INDICE, codificar(novoIndice));
    validarArquivos(arquivos);
    const zip = fflate.zipSync(Object.fromEntries(arquivos), { level: 1 });
    exigir(zip.length <= limites.zip, 'O ZIP gerado excede o limite de 144 MiB.');
    const conferido = await preparar(descompactar(zip), false, chave);
    await anterior(conferido);
    return zip;
  }

  globalThis.Projeto = Object.freeze({ abrir, novo, salvar, anterior, midia, novaImagem, limites, caminho, descompactar });
})();
