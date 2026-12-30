'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { dirname, join, resolve } = require('node:path');
const { test } = require('node:test');
const { guiaInstalado } = require('../skill.cjs');

const caminho = 'referencias/fontes-brasil.md';
const raiz = resolve(__dirname, '../..');
const ler = nome => readFileSync(join(raiz, nome), 'utf8');
const guia = ler(caminho);
const links = texto => [...texto.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]);

test('A entrada e os guias de busca chegam ao catálogo na fonte e na instalação', () => {
  function chega(origem, texto) {
    assert.ok(links(texto).some(link => resolve(raiz, dirname(origem), link) === join(raiz, caminho)), origem);
  }
  chega('SKILL.md', ler('SKILL.md'));
  chega('v4/skill/referencias/busca.md', ler('v4/skill/referencias/busca.md'));
  chega('referencias/busca.md', guiaInstalado('referencias/busca.md').toString());
  const ancoras = [...guia.matchAll(/^#{2,3} (.+)$/gm)].map(m => '#' + m[1].toLowerCase().replaceAll(' ', '-'));
  for (const link of links(guia)) {
    if (link.startsWith('#')) assert.ok(ancoras.includes(link), link);
    else assert.equal(new URL(link).protocol, 'https:', link);
  }
});

// Verifica a estrutura offline. Só a leitura da página permite renovar a data e o estado da ficha.
test('Cada percurso mantém fontes distintas, recortes datados e testes de cobertura', () => {
  const percursos = guia.split(/^### /m).slice(1);
  const ids = new Set();
  assert.equal(percursos.length, 3);
  for (const percurso of percursos) {
    const [introducao, ...fichas] = percurso.split(/^#### /m);
    const fontes = new Set();
    for (const ficha of fichas) {
      const [titulo, ...linhas] = ficha.trim().split(/\r?\n/);
      const [id, fonte, estado, data] = titulo.split(' · ');
      assert.ok(!ids.has(id), id);
      ids.add(id);
      assert.equal(links(fonte).length, 1, id);
      fontes.add(links(fonte)[0]);
      assert.ok(['verificada', 'parcial', 'pendente'].includes(estado), titulo);
      assert.equal(new Date(data).toISOString().slice(0, 10), data, titulo);
      const campos = new Map();
      for (const linha of linhas) {
        const entrada = linha.match(/^- \*\*(.+?)\*\* (.+)$/);
        if (entrada) campos.set(entrada[1], entrada[2].trim());
      }
      for (const nome of ['Recorte', 'Consulta', 'Indexação', 'Acesso e custo', 'Controle', 'Alternativa']) {
        assert.ok(campos.get(nome), id + ' · ' + nome);
      }
      assert.match(campos.get('Recorte'), /\b\d{4}\b/, id);
      assert.notEqual(campos.get('Controle'), campos.get('Alternativa'), id);
    }
    assert.ok(fontes.size >= 4, introducao);
  }
});
