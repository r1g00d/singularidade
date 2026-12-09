// Pasta de trabalho pelo Chrome (File System Access API): leitura, e réplica das origens (só leitura) em subpastas.
// Única gravação: sincronizar(), dentro da pasta de trabalho.

const IGNORAR = new Set(['node_modules']);
const ignorado = (nome) => nome.startsWith('.') || IGNORAR.has(nome);

// Pastas que não deveriam estar no cofre: sobra de comando rodado com a pasta atual dentro dele.
const LIXO = new Set(['node_modules', '.temp', '.vitest-cache', '.next', 'dist', 'coverage', '.cache', '.turbo', 'supabase']);
const PROTEGIDAS = new Set(['.obsidian', '.git', '.trash']);
const ehLixo = (nome, prefixo) => LIXO.has(nome) || (!prefixo && nome === 'src');

async function* arquivosMd(pasta, lixo, prefixo = '') {
  for await (const [nome, alca] of pasta.entries()) {
    if (PROTEGIDAS.has(nome)) continue;
    const caminho = prefixo ? `${prefixo}/${nome}` : nome;
    if (alca.kind === 'directory' && ehLixo(nome, prefixo)) {
      lixo.push(caminho);
      continue;
    }
    if (ignorado(nome)) continue;
    if (alca.kind === 'directory') yield* arquivosMd(alca, lixo, caminho);
    else if (nome.toLowerCase().endsWith('.md')) yield { caminho, alca };
  }
}

const MAX_BYTES = 2 * 1024 * 1024;
const assinatura = (arquivo) => `${arquivo.lastModified}:${arquivo.size}`;

// Relê a pasta de trabalho. Arquivo com mesma data e tamanho sai do cache, sem ler o texto de novo.
export async function lerTrabalho(pasta, cache) {
  const notas = [];
  const lixo = [];
  const vistos = new Set();
  let mudou = false;
  const estado = await lerEstado(pasta);
  for await (const { caminho, alca } of arquivosMd(pasta, lixo)) {
    const arquivo = await alca.getFile();
    if (arquivo.size > MAX_BYTES) continue;
    vistos.add(caminho);
    const antigo = cache.get(caminho);
    if (antigo && antigo.modificado === arquivo.lastModified && antigo.tamanho === arquivo.size) {
      notas.push(antigo);
      continue;
    }
    // "quando": a data da nota para esfriar no mapa. Se é cópia ainda não editada aqui, vale a data do original.
    const [sub, ...resto] = caminho.split('/');
    const cop = estado[sub]?.[resto.join('/')];
    const quando = (cop && assinatura(arquivo) === cop.r && Number(String(cop.o).split(':')[0])) || arquivo.lastModified;
    const nota = { caminho, texto: await arquivo.text(), modificado: arquivo.lastModified, quando, tamanho: arquivo.size };
    cache.set(caminho, nota);
    notas.push(nota);
    mudou = true;
  }
  for (const caminho of [...cache.keys()]) {
    if (!vistos.has(caminho)) {
      cache.delete(caminho);
      mudou = true;
    }
  }
  return { notas, mudou, lixo: lixo.sort() };
}

// Plano B: pasta escolhida por <input webkitdirectory> (lê uma vez, sem atualização automática).
export async function lerDeLista(lista) {
  const notas = [];
  const lixo = new Set();
  for (const arquivo of lista) {
    const partes = arquivo.webkitRelativePath.split('/').slice(1);
    const pastas = partes.slice(0, -1);
    if (pastas.some((p) => PROTEGIDAS.has(p))) continue;
    const i = pastas.findIndex((p, k) => ehLixo(p, k ? 'x' : ''));
    if (i >= 0) {
      lixo.add(pastas.slice(0, i + 1).join('/'));
      continue;
    }
    if (!arquivo.name.toLowerCase().endsWith('.md') || pastas.some(ignorado)) continue;
    notas.push({ caminho: partes.join('/'), texto: await arquivo.text(), modificado: arquivo.lastModified, tamanho: arquivo.size });
  }
  return { notas, lixo: [...lixo].sort() };
}

// Segmento de caminho seguro para criar dentro da pasta de trabalho.
const segmentoOk = (s) => s !== '' && s !== '.' && s !== '..' && !/[\\/:]/.test(s);

// Alça do arquivo se existir; null se não existe; outros erros sobem.
async function buscarArquivo(raiz, segmentos) {
  try {
    let pasta = raiz;
    for (const s of segmentos.slice(0, -1)) pasta = await pasta.getDirectoryHandle(s);
    return await pasta.getFileHandle(segmentos.at(-1));
  } catch (erro) {
    if (erro?.name === 'NotFoundError') return null;
    throw erro;
  }
}

async function gravar(raiz, segmentos, texto) {
  let pasta = raiz;
  for (const s of segmentos.slice(0, -1)) pasta = await pasta.getDirectoryHandle(s, { create: true });
  const alca = await pasta.getFileHandle(segmentos.at(-1), { create: true });
  const w = await alca.createWritable();
  await w.write(texto);
  await w.close();
  return alca.getFile();
}

async function lerEstado(trabalho) {
  try {
    const pasta = await trabalho.getDirectoryHandle('.cerebro');
    const arquivo = await (await pasta.getFileHandle('estado.json')).getFile();
    const estado = JSON.parse(await arquivo.text());
    return estado && typeof estado === 'object' && !Array.isArray(estado) ? estado : {};
  } catch {
    return {};
  }
}

// Copia as origens (só leitura) para subpastas da pasta de trabalho. Nunca apaga nem sobrescreve trabalho da IA.
export async function sincronizar(trabalho, origens) {
  const r = { copiados: 0, atualizados: 0, divergentes: {}, semPermissao: [], erros: 0 };
  const estado = await lerEstado(trabalho);
  let mudouEstado = false;
  for (const origem of origens) {
    if (!(await permissao(origem.alca, 'read'))) {
      r.semPermissao.push(origem.id);
      continue;
    }
    const sub = origem.subpasta;
    const reg = (estado[sub] ??= {});
    const diverge = () => (r.divergentes[sub] = (r.divergentes[sub] ?? 0) + 1);
    for await (const { caminho, alca } of arquivosMd(origem.alca, [])) {
      try {
        const segmentos = [sub, ...caminho.split('/')];
        if (!segmentos.every(segmentoOk)) {
          r.erros++;
          continue;
        }
        const arquivo = await alca.getFile();
        if (arquivo.size > MAX_BYTES) continue;
        const o = assinatura(arquivo);
        if (reg[caminho]?.o === o) continue; // origem igual à última cópia: nada a fazer, nem olhar a réplica
        const replica = await buscarArquivo(trabalho, segmentos);
        const copiar = async (tipo) => {
          const rep = await gravar(trabalho, segmentos, await arquivo.text());
          reg[caminho] = { o, r: assinatura(rep) };
          mudouEstado = true;
          r[tipo]++;
        };
        if (!replica) {
          await copiar('copiados');
          continue;
        }
        const atual = await replica.getFile();
        const antigo = reg[caminho];
        if (!antigo) {
          if ((await atual.text()) === (await arquivo.text())) {
            reg[caminho] = { o, r: assinatura(atual) };
            mudouEstado = true;
          } else diverge();
          continue;
        }
        const replicaMudou = assinatura(atual) !== antigo.r;
        const origemMudou = o !== antigo.o;
        if (origemMudou && !replicaMudou) await copiar('atualizados');
        else if (origemMudou && replicaMudou) diverge();
      } catch (erro) {
        r.erros++;
        console.warn('[cerebro] sincronizar:', erro);
      }
    }
  }
  if (mudouEstado) {
    try {
      const pasta = await trabalho.getDirectoryHandle('.cerebro', { create: true });
      const w = await (await pasta.getFileHandle('estado.json', { create: true })).createWritable();
      await w.write(JSON.stringify(estado));
      await w.close();
    } catch (erro) {
      r.erros++;
      console.warn('[cerebro] sincronizar:', erro);
    }
  }
  return r;
}

// As alças ficam no IndexedDB do navegador para não precisar escolher de novo.
function abrirBanco() {
  return new Promise((ok, falha) => {
    const pedido = indexedDB.open('cerebro', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('alcas');
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error);
  });
}

async function guardar(chave, valor) {
  const banco = await abrirBanco();
  await new Promise((ok, falha) => {
    const tx = banco.transaction('alcas', 'readwrite');
    tx.objectStore('alcas').put(valor, chave);
    tx.oncomplete = ok;
    tx.onerror = () => falha(tx.error);
  });
}

async function guardado(chave) {
  try {
    const banco = await abrirBanco();
    return await new Promise((ok) => {
      const pedido = banco.transaction('alcas').objectStore('alcas').get(chave);
      pedido.onsuccess = () => ok(pedido.result ?? null);
      pedido.onerror = () => ok(null);
    });
  } catch {
    return null;
  }
}

export const suportaGravacao = () => 'showDirectoryPicker' in window;
export const trabalhoGuardado = () => guardado('trabalho');
export const guardarTrabalho = (alca) => guardar('trabalho', alca);
export const origensGuardadas = async () => (await guardado('origens')) ?? [];
export const guardarOrigens = (lista) => guardar('origens', lista);

export async function permissao(alca, modo, pedir = false) {
  try {
    const o = { mode: modo };
    if ((await alca.queryPermission(o)) === 'granted') return true;
    return pedir && (await alca.requestPermission(o)) === 'granted';
  } catch {
    return false;
  }
}

// Nome de subpasta que não colide com os já em uso: base, base-2, base-3...
// Compara sem diferenciar maiúsculas (Windows trata Proj e proj como a mesma pasta), não aceita nome
// começando com ponto e reserva a pasta de controle e o grupo das notas soltas.
const RESERVADOS = ['.cerebro', 'novas notas'];
export function nomeUnico(base, usados) {
  const limpo = base.replace(/^\.+/, '').trim() || 'pasta';
  const em = new Set([...usados].map((u) => u.toLowerCase()).concat(RESERVADOS));
  if (!em.has(limpo.toLowerCase())) return limpo;
  let n = 2;
  while (em.has(`${limpo}-${n}`.toLowerCase())) n++;
  return `${limpo}-${n}`;
}

// ---- Projetos (agrupamento no mapa) e notas do próprio usuário
// O agrupamento fica em .cerebro/projetos.json, separado de estado.json (que a sincronização reescreve inteiro).
// Nada aqui move arquivo: só diz a que projeto cada subpasta pertence.
const ARQ_PROJETOS = 'projetos.json';

// { projetos: [{ id, nome }], pastas: { subpasta: idDoProjeto } }; null se ainda não existe ou não dá para ler.
export async function lerProjetos(trabalho) {
  try {
    const pasta = await trabalho.getDirectoryHandle('.cerebro');
    const arquivo = await (await pasta.getFileHandle(ARQ_PROJETOS)).getFile();
    const d = JSON.parse(await arquivo.text());
    if (!d || !Array.isArray(d.projetos) || !d.pastas || typeof d.pastas !== 'object') return null;
    const projetos = d.projetos.filter((p) => p && typeof p.id === 'string' && typeof p.nome === 'string');
    const pastas = {};
    for (const [k, v] of Object.entries(d.pastas)) if (typeof v === 'string') pastas[k] = v;
    return { projetos, pastas };
  } catch {
    return null;
  }
}

export async function gravarProjetos(trabalho, reg) {
  const pasta = await trabalho.getDirectoryHandle('.cerebro', { create: true });
  const w = await (await pasta.getFileHandle(ARQ_PROJETOS, { create: true })).createWritable();
  await w.write(JSON.stringify({ versao: 1, projetos: reg.projetos, pastas: reg.pastas }, null, 1));
  await w.close();
}

// Texto digitado vira nome de arquivo ou de pasta aceito pelo Windows (sem \ / : * ? " < > |, sem ponto ou espaço no fim).
export function nomeDeArquivo(texto) {
  const limpo = texto
    .normalize('NFC')
    .replace(/[\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .replace(/[. ]+$/, '')
    .slice(0, 80);
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(limpo) ? `_${limpo}` : limpo;
}

const dataHoje = () => {
  const d = new Date();
  const dois = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
};

export const modeloDeNota = (titulo, corpo = '') =>
  `---\ntipo: nota\natualizado: ${dataHoje()}\ntags: []\n---\n\n# ${titulo}\n\n${corpo}${corpo && !corpo.endsWith('\n') ? '\n' : ''}`;

// Grava uma nota nova em <pasta>/ (pasta '' = raiz da pasta de trabalho). Nunca sobrescreve: se o nome já
// existe, acrescenta " 2", " 3"... Devolve o caminho gravado.
export async function gravarNotaNova(trabalho, pasta, nomeBase, texto) {
  const base = nomeDeArquivo(nomeBase.replace(/\.md$/i, ''));
  if (!base) throw new Error('nome vazio');
  if (pasta && !segmentoOk(pasta)) throw new Error('pasta inválida');
  const dir = pasta ? await trabalho.getDirectoryHandle(pasta) : trabalho;
  for (let n = 1; n <= 200; n++) {
    const nome = `${base}${n > 1 ? ` ${n}` : ''}.md`;
    try {
      await dir.getFileHandle(nome);
    } catch (erro) {
      if (erro?.name !== 'NotFoundError') throw erro;
      await gravar(trabalho, [...(pasta ? [pasta] : []), nome], texto);
      return `${pasta ? `${pasta}/` : ''}${nome}`;
    }
  }
  throw new Error('nomes demais iguais');
}

// Cérebro novo = pasta nova na pasta de trabalho, já com a nota principal (mesmo nome da pasta), senão ela
// não aparece no mapa. Devolve o nome da subpasta.
export async function criarCerebro(trabalho, nome, usados) {
  const base = nomeDeArquivo(nome);
  if (!base) throw new Error('nome vazio');
  const sub = nomeUnico(base, usados);
  await trabalho.getDirectoryHandle(sub, { create: true });
  await gravar(trabalho, [sub, `${sub}.md`], modeloDeNota(sub));
  return sub;
}

// ---- Editar e renomear (sempre dentro da pasta de trabalho; as origens nunca são tocadas)
async function copiarArvore(de, para) {
  for await (const [nome, alca] of de.entries()) {
    if (alca.kind === 'directory') await copiarArvore(alca, await para.getDirectoryHandle(nome, { create: true }));
    else {
      const w = await (await para.getFileHandle(nome, { create: true })).createWritable();
      await w.write(await alca.getFile());
      await w.close();
    }
  }
}

// Usa move() quando o Chrome deixa; senão copia para o nome novo e só então apaga o antigo.
async function renomearEntrada(pai, nome, tipo, novoNome) {
  const pegar = (n, criar) => (tipo === 'directory' ? pai.getDirectoryHandle(n, { create: criar }) : pai.getFileHandle(n, { create: criar }));
  const alca = await pegar(nome, false);
  if (typeof alca.move === 'function') {
    try {
      await alca.move(novoNome);
      return;
    } catch {
      // segue para a cópia
    }
  }
  if (nome.toLowerCase() === novoNome.toLowerCase()) {
    // Mudar só maiúsculas: copiar por cima de si mesmo apagaria tudo; passa por um nome provisório.
    const provisorio = `${novoNome}-provisorio-${Date.now()}`;
    await renomearEntrada(pai, nome, tipo, provisorio);
    return renomearEntrada(pai, provisorio, tipo, novoNome);
  }
  const nova = await pegar(novoNome, true);
  try {
    if (tipo === 'directory') await copiarArvore(alca, nova);
    else {
      const w = await nova.createWritable();
      await w.write(await alca.getFile());
      await w.close();
    }
    await pai.removeEntry(nome, { recursive: tipo === 'directory' });
  } catch (erro) {
    await pai.removeEntry(novoNome, { recursive: tipo === 'directory' }).catch(() => {});
    throw erro;
  }
}

const erroCodigo = (codigo) => Object.assign(new Error(codigo), { codigo });

async function nomeLivre(pai, novo, atual) {
  for await (const [n] of pai.entries()) {
    if (n.toLowerCase() === novo.toLowerCase() && n.toLowerCase() !== atual.toLowerCase()) throw erroCodigo('existe');
  }
}

// Grava o texto novo de uma nota. Se o arquivo mudou no disco depois de aberto para edição (esperado = data de então), não grava.
export async function salvarNota(trabalho, caminho, texto, esperado) {
  const segs = caminho.split('/');
  if (!segs.every(segmentoOk)) throw new Error('caminho inválido');
  const alca = await buscarArquivo(trabalho, segs);
  if (!alca) throw erroCodigo('sumiu');
  if (esperado !== undefined && (await alca.getFile()).lastModified !== esperado) throw erroCodigo('mudou');
  await gravar(trabalho, segs, texto);
}

// Devolve o caminho novo da nota.
export async function renomearNota(trabalho, caminho, novoNome) {
  const segs = caminho.split('/');
  if (!segs.every(segmentoOk)) throw new Error('caminho inválido');
  const base = nomeDeArquivo(novoNome.replace(/\.md$/i, ''));
  if (!base) throw erroCodigo('vazio');
  const novo = `${base}.md`;
  let pai = trabalho;
  for (const s of segs.slice(0, -1)) pai = await pai.getDirectoryHandle(s);
  await nomeLivre(pai, novo, segs.at(-1));
  if (novo !== segs.at(-1)) await renomearEntrada(pai, segs.at(-1), 'file', novo);
  return [...segs.slice(0, -1), novo].join('/');
}

// Renomeia a subpasta de primeiro nível; devolve o nome novo.
export async function renomearPastaNoDisco(trabalho, antigo, novoNome) {
  const novo = nomeDeArquivo(novoNome);
  if (!novo) throw erroCodigo('vazio');
  if (RESERVADOS.includes(novo.toLowerCase())) throw erroCodigo('existe');
  await nomeLivre(trabalho, novo, antigo);
  if (novo !== antigo) await renomearEntrada(trabalho, antigo, 'directory', novo);
  return novo;
}

// A cópia de uma origem é guardada em estado.json pelo nome da subpasta: acompanha a mudança de nome.
export async function renomearEstado(trabalho, de, para) {
  const estado = await lerEstado(trabalho);
  if (!(de in estado)) return;
  if (para) estado[para] = estado[de];
  delete estado[de];
  const pasta = await trabalho.getDirectoryHandle('.cerebro', { create: true });
  const w = await (await pasta.getFileHandle('estado.json', { create: true })).createWritable();
  await w.write(JSON.stringify(estado));
  await w.close();
}

// Reescreve [[links]] em todas as notas da pasta de trabalho. mapear(alvo) devolve o alvo novo ou null (não mexe).
// troca: { de, para } quando a própria nota mudou de caminho. Devolve quantas notas foram regravadas.
// Nota alterada no disco depois da última leitura (Obsidian, IA) fica como está: o link dela aparece na revisão.
export async function reescreverLinks(trabalho, notas, mapear, troca) {
  let n = 0;
  for (const nota of notas) {
    const novo = nota.texto.replace(/\[\[([^\]|#\n]+)([^\]\n]*)\]\]/g, (m, alvo, resto) => {
      const t = mapear(alvo);
      return t === null ? m : `[[${t}${resto}]]`;
    });
    if (novo === nota.texto) continue;
    const movida = troca && nota.caminho === troca.de;
    const caminho = movida ? troca.para : nota.caminho;
    if (!movida && nota.modificado !== undefined) {
      const alca = await buscarArquivo(trabalho, caminho.split('/'));
      if (!alca || (await alca.getFile()).lastModified !== nota.modificado) continue;
    }
    await gravar(trabalho, caminho.split('/'), novo);
    n++;
  }
  return n;
}

// Move a nota para a raiz de outra subpasta ('' = raiz da pasta de trabalho). Devolve o caminho novo.
export async function moverNota(trabalho, caminho, pasta) {
  const segs = caminho.split('/');
  if (!segs.every(segmentoOk) || (pasta && !segmentoOk(pasta))) throw new Error('caminho inválido');
  const nome = segs.at(-1);
  let origem = trabalho;
  for (const s of segs.slice(0, -1)) origem = await origem.getDirectoryHandle(s);
  const destino = pasta ? await trabalho.getDirectoryHandle(pasta) : trabalho;
  const novo = [...(pasta ? [pasta] : []), nome].join('/');
  if (await destino.isSameEntry(origem)) return caminho;
  await nomeLivre(destino, nome, '');
  const alca = await origem.getFileHandle(nome);
  if (typeof alca.move === 'function') {
    try {
      await alca.move(destino, nome);
      return novo;
    } catch {
      // segue para a cópia
    }
  }
  const nova = await destino.getFileHandle(nome, { create: true });
  try {
    const w = await nova.createWritable();
    await w.write(await alca.getFile());
    await w.close();
    await origem.removeEntry(nome);
  } catch (erro) {
    await destino.removeEntry(nome).catch(() => {});
    throw erro;
  }
  return novo;
}

// Apagam só dentro da pasta de trabalho. Quem chama confirma antes.
// Lixeira: excluir copia para .cerebro/lixeira/<id>/ (dados + meta.json) antes de apagar; dá para restaurar.

async function pastaLixeira(trabalho, criar) {
  try {
    const c = await trabalho.getDirectoryHandle('.cerebro', { create: criar });
    return await c.getDirectoryHandle('lixeira', { create: criar });
  } catch {
    return null;
  }
}

async function guardarNaLixeira(trabalho, caminho, ehPasta, alca) {
  const lixeira = await pastaLixeira(trabalho, true);
  if (!lixeira) throw new Error('sem lixeira');
  let n = Date.now();
  for (;;) {
    try {
      await lixeira.getDirectoryHandle(String(n));
      n++;
    } catch (erro) {
      if (erro?.name !== 'NotFoundError') throw erro;
      break;
    }
  }
  const id = String(n);
  const dir = await lixeira.getDirectoryHandle(id, { create: true });
  try {
    if (ehPasta) await copiarArvore(alca, await dir.getDirectoryHandle('dados', { create: true }));
    else {
      const w = await (await (await dir.getDirectoryHandle('dados', { create: true })).getFileHandle('nota.md', { create: true })).createWritable();
      await w.write(await alca.getFile());
      await w.close();
    }
    const m = await (await dir.getFileHandle('meta.json', { create: true })).createWritable();
    await m.write(JSON.stringify({ caminho, pasta: ehPasta, quando: new Date().toISOString() }));
    await m.close();
  } catch (erro) {
    await lixeira.removeEntry(id, { recursive: true }).catch(() => {});
    throw erro;
  }
}

export async function apagarNota(trabalho, caminho) {
  const segs = caminho.split('/');
  if (!segs.every(segmentoOk)) throw new Error('caminho inválido');
  let pai = trabalho;
  for (const s of segs.slice(0, -1)) pai = await pai.getDirectoryHandle(s);
  await guardarNaLixeira(trabalho, caminho, false, await pai.getFileHandle(segs.at(-1)));
  await pai.removeEntry(segs.at(-1));
}

export async function apagarPasta(trabalho, nome) {
  if (!segmentoOk(nome) || RESERVADOS.includes(nome.toLowerCase())) throw new Error('pasta inválida');
  await guardarNaLixeira(trabalho, nome, true, await trabalho.getDirectoryHandle(nome));
  await trabalho.removeEntry(nome, { recursive: true });
}

// Itens da lixeira, do mais novo para o mais antigo.
export async function listarLixeira(trabalho) {
  const lixeira = await pastaLixeira(trabalho, false);
  const itens = [];
  if (!lixeira) return itens;
  for await (const [id, dir] of lixeira.entries()) {
    if (dir.kind !== 'directory') continue;
    try {
      const meta = JSON.parse(await (await (await dir.getFileHandle('meta.json')).getFile()).text());
      if (typeof meta.caminho === 'string') itens.push({ id, caminho: meta.caminho, pasta: Boolean(meta.pasta), quando: meta.quando });
    } catch {
      // item incompleto: ignora
    }
  }
  return itens.sort((a, b) => Number(b.id) - Number(a.id));
}

export async function restaurarDaLixeira(trabalho, id) {
  const lixeira = await pastaLixeira(trabalho, false);
  if (!lixeira || !segmentoOk(id)) throw erroCodigo('sumiu');
  const dir = await lixeira.getDirectoryHandle(id);
  const meta = JSON.parse(await (await (await dir.getFileHandle('meta.json')).getFile()).text());
  const segs = String(meta.caminho).split('/');
  if (!segs.every(segmentoOk) || (meta.pasta && RESERVADOS.includes(segs[0].toLowerCase()))) throw new Error('caminho inválido');
  const dados = await dir.getDirectoryHandle('dados');
  if (meta.pasta) {
    await nomeLivre(trabalho, segs[0], '');
    await copiarArvore(dados, await trabalho.getDirectoryHandle(segs[0], { create: true }));
  } else {
    let pai = trabalho;
    for (const s of segs.slice(0, -1)) pai = await pai.getDirectoryHandle(s, { create: true });
    await nomeLivre(pai, segs.at(-1), '');
    const w = await (await pai.getFileHandle(segs.at(-1), { create: true })).createWritable();
    await w.write(await (await dados.getFileHandle('nota.md')).getFile());
    await w.close();
  }
  await lixeira.removeEntry(id, { recursive: true });
  return meta.caminho;
}

export async function esvaziarLixeira(trabalho) {
  const c = await trabalho.getDirectoryHandle('.cerebro').catch(() => null);
  if (c) await c.removeEntry('lixeira', { recursive: true }).catch(() => {});
}
