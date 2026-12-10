// Idiomas: pt (padrão: é o próprio texto do código), en e es.
// t('texto em português', { nome }) devolve a tradução, trocando {nome}; sem tradução, cai no português.
import { EN_MAIN, ES_MAIN } from './idiomas/main.js';
import { EN_OUTROS, ES_OUTROS } from './idiomas/outros.js';

const CHAVE = 'singularidade-idioma';
const DICIONARIOS = { en: { ...EN_OUTROS, ...EN_MAIN }, es: { ...ES_OUTROS, ...ES_MAIN } };
export const IDIOMAS = [
  ['pt', 'PT', 'Português'],
  ['en', 'EN', 'English'],
  ['es', 'ES', 'Español'],
];

function detectar() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (DICIONARIOS[salvo] || salvo === 'pt') return salvo;
  } catch {
    // sem armazenamento: usa o idioma do navegador
  }
  const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  return nav === 'pt' || DICIONARIOS[nav] ? nav : 'en';
}

export const idioma = detectar();
export const LOCAL = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[idioma];
document.documentElement.lang = LOCAL;

export function t(texto, vars) {
  let s = idioma !== 'pt' && Object.hasOwn(DICIONARIOS[idioma], texto) ? DICIONARIOS[idioma][texto] : texto;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

// Troca o idioma e recarrega: tudo (mapa, painéis, avisos) nasce de novo já traduzido.
export function mudarIdioma(novo) {
  if (novo === idioma) return;
  try {
    localStorage.setItem(CHAVE, novo);
  } catch {
    // sem armazenamento: vale só para esta visita
  }
  location.reload();
}

// Traduz o HTML estático (textos e atributos) uma vez, na abertura. O original em português fica no próprio texto.
const ATRIBUTOS = ['aria-label', 'title', 'placeholder'];
export function traduzirHtml(raiz = document.body) {
  if (idioma === 'pt') return;
  const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  const nos = [];
  while (andador.nextNode()) nos.push(andador.currentNode);
  for (const no of nos) {
    if (no.parentElement?.closest('script,style,[data-sem-traducao]')) continue;
    const txt = no.nodeValue;
    const miolo = txt.trim();
    if (miolo && DICIONARIOS[idioma][miolo]) no.nodeValue = txt.replace(miolo, DICIONARIOS[idioma][miolo]);
  }
  for (const e of raiz.querySelectorAll('*')) {
    for (const a of ATRIBUTOS) {
      const v = e.getAttribute(a);
      if (v && DICIONARIOS[idioma][v.trim()]) e.setAttribute(a, DICIONARIOS[idioma][v.trim()]);
    }
  }
}

// Seletor PT · EN · ES na barra de baixo (sempre visível, também na tela inicial).
function montarSeletor() {
  const barra = document.querySelector('.barra');
  if (!barra) return;
  const grupo = document.createElement('div');
  grupo.className = 'idiomas';
  grupo.setAttribute('role', 'group');
  grupo.setAttribute('aria-label', t('Idioma'));
  for (const [cod, rotulo, nome] of IDIOMAS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'idioma-btn';
    b.textContent = rotulo;
    b.title = nome;
    b.lang = cod;
    b.setAttribute('aria-pressed', String(cod === idioma));
    b.addEventListener('click', () => mudarIdioma(cod));
    grupo.append(b);
  }
  barra.insertBefore(grupo, barra.querySelector('.credito'));
}

traduzirHtml();
montarSeletor();
