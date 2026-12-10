// Notas -> grafo: frontmatter, links [[...]], cérebros (subpastas), estrelas, planetas e sistemas (um por projeto ou pasta).
import { t } from './i18n.js';

export const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const RE_WIKILINK = /!?\[\[([^\]|#^]+)(?:[#^][^\]|]*)?(?:\|([^\]]*))?\]\]/g;

// Notas que são estrela mesmo sem ter o nome da pasta.
const ESTRELAS_FIXAS = new Set(['perfil/usuario.md']);

const limpar = (s) => s.trim().replace(/^["']|["']$/g, '').replace(/^#/, '');

function lerYamlSimples(yaml) {
  const meta = {};
  let chave = null;
  for (const linha of yaml.split(/\r?\n/)) {
    const item = linha.match(/^\s*-\s+(.*)$/);
    if (item && chave) {
      if (!Array.isArray(meta[chave])) meta[chave] = [];
      meta[chave].push(limpar(item[1]));
      continue;
    }
    const par = linha.match(/^([\w-]+):\s*(.*)$/);
    if (!par) continue;
    chave = par[1];
    const valor = par[2].trim();
    if (valor.startsWith('[') && valor.endsWith(']')) {
      meta[chave] = valor.slice(1, -1).split(',').map(limpar).filter(Boolean);
    } else {
      meta[chave] = valor ? limpar(valor) : [];
    }
  }
  return meta;
}

function separarFrontmatter(texto) {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, corpo: texto };
  return { meta: lerYamlSimples(m[1]), corpo: texto.slice(m[0].length) };
}

export const SOLTAS = t('Novas notas'); // grupo virtual das notas soltas na raiz: só aparece na tela, não é gravado

// Grupo dentro do cérebro, pelo caminho relativo a ele (no.rel).
const grupoDe = (no) => {
  const p = no.rel;
  if (p.length === 1) return '';
  if (semAcento(p[0]) === 'projetos' && p.length >= 3) return `${p[0]}/${p[1]}`;
  return p[0];
};

function regiaoDe(grupo) {
  const topo = semAcento(grupo.split('/')[0]);
  if (topo === '' || topo === 'perfil' || topo === 'aprendizados') return 'nucleo';
  if (topo === 'projetos') return 'projetos';
  if (topo === 'diario') return 'diario';
  if (topo === 'compartilhado') return 'compartilhado';
  if (topo === '_sistema') return 'sistema';
  return 'outros';
}

export const grau = (no) => no.saem.size + no.entram.size;

// centros: ids de notas que o usuário escolheu como centro de projeto; cada uma vira estrela sozinha (pode ser o buraco negro).
export function montarGrafo(notas, centros = new Set()) {
  const nos = notas.map((n) => {
    const { meta, corpo } = separarFrontmatter(n.texto);
    const partes = n.caminho.split('/');
    const nome = partes.at(-1).replace(/\.md$/i, '');
    const cerebro = partes.length > 1 ? partes[0] : SOLTAS;
    const rel = partes.length > 1 ? partes.slice(1) : [SOLTAS, partes[0]];
    const tags = [].concat(meta.tags ?? []).map((t) => String(t).toLowerCase());
    return {
      id: n.caminho,
      nome,
      partes,
      cerebro,
      rel,
      meta,
      tags,
      corpo,
      busca: semAcento(`${nome} ${n.caminho} ${corpo}`),
      quando: n.quando ?? n.modificado ?? 0, // data da nota (0 = desconhecida)
      saem: new Set(),
      entram: new Set(),
      quebrados: [],
      vazia: !corpo.replace(/\s/g, ''),
      estrela: false,
      virtual: false,
    };
  });

  // Índices globais (caminho completo) e por cérebro (caminho relativo a ele).
  const indice = () => ({ caminho: new Map(), nome: new Map() });
  const global = indice();
  const porCerebro = new Map();
  const indexar = (ix, caminho, no) => {
    ix.caminho.set(semAcento(caminho.replace(/\.md$/i, '')), no);
    const chave = semAcento(no.nome);
    if (!ix.nome.has(chave)) ix.nome.set(chave, no);
  };
  for (const no of nos) {
    indexar(global, no.id, no);
    if (!porCerebro.has(no.cerebro)) porCerebro.set(no.cerebro, indice());
    indexar(porCerebro.get(no.cerebro), no.partes.length > 1 ? no.partes.slice(1).join('/') : no.id, no);
  }

  // Mesma regra do Obsidian: caminho completo, fim do caminho ou só o nome da nota.
  const achar = (ix, a) => {
    if (ix.caminho.has(a)) return ix.caminho.get(a);
    if (a.includes('/')) {
      for (const [chave, no] of ix.caminho) if (chave.endsWith(`/${a}`)) return no;
    }
    return ix.nome.get(a.split('/').at(-1)) ?? null;
  };
  // Com deNo, tenta primeiro dentro do mesmo cérebro.
  const resolver = (alvo, deNo) => {
    const a = semAcento(alvo.trim().replace(/\.md$/i, ''));
    const local = deNo && porCerebro.get(deNo.cerebro);
    return (local && achar(local, a)) || achar(global, a);
  };

  for (const no of nos) {
    for (const m of no.corpo.matchAll(RE_WIKILINK)) {
      const alvo = resolver(m[1], no);
      if (alvo && alvo !== no) {
        no.saem.add(alvo.id);
        alvo.entram.add(no.id);
      } else if (
        !alvo &&
        !/\.(?!md$)[a-z0-9]{2,5}$/i.test(m[1].trim()) && // anexo (imagem, pdf) não é nota
        !no.quebrados.includes(m[1].trim())
      ) {
        no.quebrados.push(m[1].trim());
      }
    }
  }

  const links = [];
  const vistos = new Set();
  for (const no of nos) {
    for (const alvo of no.saem) {
      const chave = [no.id, alvo].sort().join('\u0001');
      if (!vistos.has(chave)) {
        vistos.add(chave);
        links.push({ a: no.id, b: alvo });
      }
    }
  }

  // Sistemas, dentro de cada cérebro: cada projeto ou pasta tem uma estrela (a nota com o nome da pasta,
  // ou tag indice); sem ela, um núcleo virtual com o nome da pasta. Notas soltas na raiz da origem são estrelas sozinhas.
  const grupos = new Map();
  const centrosSoltos = [];
  for (const no of nos) {
    const g = grupoDe(no);
    if (g !== '' && centros.has(no.id)) {
      centrosSoltos.push(no);
      continue;
    }
    const k = `${no.cerebro}${g}`;
    if (!grupos.has(k)) grupos.set(k, { cerebro: no.cerebro, g, lista: [] });
    grupos.get(k).lista.push(no);
  }

  const pontos = (no, pasta) =>
    (no.tags.includes('indice') ? 2 : 0) +
    (semAcento(no.nome) === semAcento(pasta) ? 1 : 0) +
    (ESTRELAS_FIXAS.has(semAcento(no.rel.join('/'))) ? 1 : 0);

  const sistemas = [];
  const nucleos = [];
  for (const { cerebro, g, lista } of grupos.values()) {
    if (g === '') {
      for (const no of lista) {
        no.estrela = true;
        sistemas.push({ cerebro, regiao: 'nucleo', estrela: no, planetas: [] });
      }
      continue;
    }
    const pasta = g.split('/').at(-1);
    let estrela = lista
      .filter((no) => pontos(no, pasta) > 0)
      .sort((x, y) => pontos(y, pasta) - pontos(x, pasta) || grau(y) - grau(x))[0];
    if (!estrela) {
      estrela = {
        id: `#${cerebro}/${g}`,
        nome: pasta,
        partes: [cerebro, ...g.split('/')],
        cerebro,
        meta: {},
        tags: [],
        corpo: '',
        busca: semAcento(pasta),
        saem: new Set(),
        entram: new Set(),
        estrela: true,
        virtual: true,
      };
      nucleos.push(estrela);
    }
    estrela.estrela = true;
    sistemas.push({ cerebro, regiao: regiaoDe(g), estrela, planetas: lista.filter((no) => no !== estrela) });
  }

  for (const no of centrosSoltos) {
    no.estrela = true;
    sistemas.push({ cerebro: no.cerebro, regiao: regiaoDe(grupoDe(no)), estrela: no, planetas: [] });
  }

  const porId = new Map([...nos, ...nucleos].map((no) => [no.id, no]));
  for (const s of sistemas) for (const p of s.planetas) p.sistema = s;
  for (const s of sistemas) s.estrela.sistema = s;

  const cerebros = [...porCerebro.keys()]
    .sort((x, y) => (x === SOLTAS) - (y === SOLTAS) || semAcento(x).localeCompare(semAcento(y)))
    .map((nome) => ({
      nome,
      notas: nos.filter((no) => no.cerebro === nome).length,
      sistemas: sistemas.filter((s) => s.cerebro === nome),
    }));

  return { nos, links, sistemas, cerebros, porId, resolver };
}
