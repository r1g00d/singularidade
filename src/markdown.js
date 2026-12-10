// Markdown -> HTML para o painel de leitura. Todo texto da nota é escapado ANTES de virar HTML;
// só as tags geradas aqui entram como marcação. Links externos só http(s).

import { RE_WIKILINK } from './grafo.js';
import { t as traduzir } from './i18n.js';

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => s.replace(/[&<>"']/g, (c) => MAPA[c]);
const desesc = (s) =>
  s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);

function emLinha(texto, resolver) {
  // Código e links viram marcadores antes da ênfase, para * _ == ~~ não entrarem nos atributos.
  const guardados = [];
  const guardar = (html) => {
    guardados.push(html);
    return `\u0000${guardados.length - 1}\u0000`;
  };
  let s = esc(texto.replace(/\u0000/g, '')).replace(/`([^`]+)`/g, (_, c) => guardar(`<code>${c}</code>`));
  s = s.replace(RE_WIKILINK, (_, alvo, rotulo) => {
    const no = resolver(desesc(alvo));
    const texto = rotulo ?? alvo.split('/').at(-1);
    return guardar(
      no
        ? `<a class="wl" href="#" data-id="${esc(no.id)}">${texto}</a>`
        : `<span class="wl-orfao" title="${traduzir('Nota não encontrada')}">${texto}</span>`,
    );
  });
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, t, url) =>
    guardar(`<a href="${url}" target="_blank" rel="noopener noreferrer">${t}</a>`),
  );
  s = s
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/==([^=]+)==/g, '<mark>$1</mark>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[Number(i)] ?? '');
}

const celulas = (linha) =>
  linha
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

export function renderizarMarkdown(md, resolver, profundidade = 0) {
  const linhas = md.replace(/\r/g, '').split('\n');
  const saida = [];
  let i = 0;
  while (i < linhas.length) {
    const linha = linhas[i];

    if (/^\s*```/.test(linha)) {
      const bloco = [];
      i++;
      while (i < linhas.length && !/^\s*```/.test(linhas[i])) bloco.push(linhas[i++]);
      i++;
      saida.push(`<pre><code>${esc(bloco.join('\n'))}</code></pre>`);
      continue;
    }

    const titulo = linha.match(/^(#{1,6})\s+(.*)$/);
    if (titulo) {
      const nivel = Math.min(titulo[1].length + 1, 6);
      saida.push(`<h${nivel}>${emLinha(titulo[2], resolver)}</h${nivel}>`);
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(linha)) {
      saida.push('<hr>');
      i++;
      continue;
    }

    if (/^\s*>/.test(linha)) {
      const bloco = [];
      while (i < linhas.length && /^\s*>/.test(linhas[i])) bloco.push(linhas[i++].replace(/^\s*>\s?/, ''));
      if (profundidade >= 20) {
        saida.push(`<p>${esc(bloco.join(' '))}</p>`);
        continue;
      }
      const chamada = bloco[0]?.match(/^\[!(\w+)\][+-]?\s*(.*)$/);
      if (chamada) {
        const titulo2 = chamada[2] || chamada[1];
        saida.push(
          `<div class="chamada"><p class="chamada-titulo">${emLinha(titulo2, resolver)}</p>${renderizarMarkdown(bloco.slice(1).join('\n'), resolver, profundidade + 1)}</div>`,
        );
      } else {
        saida.push(`<blockquote>${renderizarMarkdown(bloco.join('\n'), resolver, profundidade + 1)}</blockquote>`);
      }
      continue;
    }

    if (/^\s*\|/.test(linha) && /^\s*\|?\s*:?-{2,}/.test(linhas[i + 1] ?? '')) {
      const cab = celulas(linha);
      i += 2;
      const corpo = [];
      while (i < linhas.length && /^\s*\|/.test(linhas[i])) corpo.push(celulas(linhas[i++]));
      saida.push(
        `<table><thead><tr>${cab.map((c) => `<th>${emLinha(c, resolver)}</th>`).join('')}</tr></thead><tbody>${corpo
          .map((l) => `<tr>${l.map((c) => `<td>${emLinha(c, resolver)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table>`,
      );
      continue;
    }

    const item = linha.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
    if (item) {
      const ordenada = /\d/.test(item[2]);
      const itens = [];
      while (i < linhas.length) {
        const m = linhas[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
        if (!m) break;
        const nivel = Math.min(Math.floor(m[1].replace(/\t/g, '  ').length / 2), 6);
        const tarefa = m[3].match(/^\[( |x|X)\]\s+(.*)$/);
        const conteudo = tarefa
          ? `<span class="caixa${tarefa[1] === ' ' ? '' : ' feita'}" aria-hidden="true"></span>${emLinha(tarefa[2], resolver)}`
          : emLinha(m[3], resolver);
        itens.push(`<li class="${tarefa ? 'tarefa ' : ''}n${nivel}">${conteudo}</li>`);
        i++;
      }
      const tag = ordenada ? 'ol' : 'ul';
      saida.push(`<${tag}>${itens.join('')}</${tag}>`);
      continue;
    }

    if (!linha.trim()) {
      i++;
      continue;
    }

    const paragrafo = [emLinha(linhas[i++], resolver)];
    while (
      i < linhas.length &&
      linhas[i].trim() &&
      !/^(#{1,6}\s|\s*```|\s*>|\s*\||\s*([-*+]|\d+[.)])\s)/.test(linhas[i])
    ) {
      paragrafo.push(emLinha(linhas[i++], resolver));
    }
    saida.push(`<p>${paragrafo.join('<br>')}</p>`);
  }
  return saida.join('\n');
}
