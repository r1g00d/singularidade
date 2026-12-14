import { t, LOCAL } from './i18n.js';
import { promptIA, promptRevisao, promptCerebro } from './idiomas/prompts.js';
import { criarCena, COR_REGIAO, CORES_CEREBRO, TIPOS_ESTRELA, hex } from './cena.js';
import { montarGrafo, semAcento, grau, SOLTAS } from './grafo.js';
import { renderizarMarkdown } from './markdown.js';
import {
  suportaGravacao,
  trabalhoGuardado,
  guardarTrabalho,
  origensGuardadas,
  guardarOrigens,
  permissao,
  nomeUnico,
  sincronizar,
  lerTrabalho,
  lerDeLista,
  lerProjetos,
  gravarProjetos,
  nomeDeArquivo,
  modeloDeNota,
  gravarNotaNova,
  criarCerebro,
  salvarNota,
  renomearNota,
  moverNota,
  apagarNota,
  apagarPasta,
  renomearPastaNoDisco,
  renomearEstado,
  reescreverLinks,
  listarLixeira,
  restaurarDaLixeira,
  esvaziarLixeira,
} from './cofre.js';
import { DEMO } from './demo.js';
import {
  SEM_PROJETO,
  NOME_SEM_PROJETO,
  registroVazio,
  migrar,
  criarProjeto,
  projetoDe,
  agrupar,
  pendentes,
} from './projetos.js';

// Cópia do HTML como veio, antes de qualquer mudança: serve de base para exportar um arquivo só de leitura.
const HTML_ORIGINAL = '<!DOCTYPE html>' + document.documentElement.outerHTML;

// App instalável: só quando a página vem de um endereço http(s) (GitHub Pages ou localhost). O arquivo aberto do disco e o exportado ficam como estão.
if (location.protocol.startsWith('http') && !document.getElementById('dados')) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }));
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  // Versão nova: o service worker troca sozinho; se a página já estava aberta com a antiga, avisa para recarregar.
  const tinhaControle = Boolean(navigator.serviceWorker?.controller);
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    if (tinhaControle) document.getElementById('atualizar').hidden = false;
  });
}
// Botão de instalar visível: o Chrome só avisa quando o app é instalável (https ou localhost).
let convite = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  convite = e;
  for (const id of ['instalar', 'instalar-menu']) document.getElementById(id).hidden = false;
});
window.addEventListener('appinstalled', () => {
  convite = null;
  for (const id of ['instalar', 'instalar-menu']) document.getElementById(id).hidden = true;
});

const $ = (s) => document.querySelector(s);
const el = {
  estado: $('#estado'),
  busca: $('#busca'),
  contagem: $('#contagem'),
  resultados: $('#resultados'),
  adicionar: $('#adicionar'),
  novoCerebro: $('#novo-cerebro'),
  novaNota: $('#nova-nota'),
  inserirMd: $('#inserir-md'),
  reler: $('#reler'),
  higiene: $('#higiene'),
  instrucoes: $('#instrucoes'),
  conectarIa: $('#conectar-ia'),
  pausar: $('#pausar'),
  leve: $('#leve'),
  ligacoes: $('#p-ligacoes'),
  painel: $('#painel'),
  caminho: $('#p-caminho'),
  titulo: $('#p-titulo'),
  tags: $('#p-tags'),
  texto: $('#p-texto'),
  saem: $('#p-saem'),
  entram: $('#p-entram'),
  portao: $('#portao'),
  portaoTitulo: $('#portao-titulo'),
  portaoTexto: $('#portao-texto'),
  portaoErro: $('#portao-erro'),
  escolher: $('#escolher'),
  liberar: $('#liberar'),
  copiarLink: $('#copiar-link'),
  alternativa: $('#alternativa'),
  legenda: $('#legenda'),
  sistemas: $('#sistemas'),
  sisLista: $('#sis-lista'),
  sisVazio: $('#sis-vazio'),
  sisAdd: $('#sis-add'),
  sisAviso: $('#sis-aviso'),
  notasC: $('#notas-c'),
  notasCTitulo: $('#notas-c-titulo'),
  notasCVerTudo: $('#notas-c-ver-tudo'),
  notasCLista: $('#notas-c-lista'),
  aviso: $('#aviso'),
  avisoCancelar: $('#aviso-cancelar'),
  avisoOk: $('#aviso-ok'),
  faixa: $('#faixa'),
  faixaTexto: $('#faixa-texto'),
  faixaCampos: $('#faixa-campos'),
  faixaOk: $('#faixa-ok'),
  faixaErro: $('#faixa-erro'),
  dlg: $('#dlg'),
  dlgForm: $('#dlg-form'),
  dlgTitulo: $('#dlg-titulo'),
  dlgTexto: $('#dlg-texto'),
  dlgCampos: $('#dlg-campos'),
  dlgErro: $('#dlg-erro'),
  dlgCancelar: $('#dlg-cancelar'),
  dlgOk: $('#dlg-ok'),
  editar: $('#p-editar'),
  renomear: $('#p-renomear'),
  pAviso: $('#p-aviso'),
  centro: $('#p-centro'),
  excluir: $('#p-excluir'),
  tv: $('#tv'),
  menuBtn: $('#menu-btn'),
  ajudaBarra: $('#ajuda-barra'),
  lixeira: $('#lixeira'),
  mapa2d: $('#mapa-2d'),
  listaNotas: $('#lista-notas'),
  exportar: $('#exportar'),
  baixar: $('#p-baixar'),
  demo: $('#demo'),
  zero: $('#zero'),
  menu: $('#menu'),
  tvBarra: $('#tv-barra'),
  tvRotulo: $('#tv-rotulo'),
  tvSair: $('#tv-sair'),
  mover: $('#p-mover'),
};

const plural = (n, um, varios) => `${n} ${t(n === 1 ? um : varios)}`;

// Estado da página (declarado antes da cena, que pode chamar os retornos logo ao montar).
let grafo = null;
let trabalho = null; // pasta de trabalho (leitura e gravação); null no modo sem-api
let pendente = null; // alça guardada que ainda espera permissão
let origens = [];
let divergentes = {};
let semPermissao = [];
let semApi = false;
let leitura = false; // arquivo exportado ou exemplo: só ver e baixar
let quandoExport = null;
let abertoId = null;
let relogioLeitura = null;
let lixo = [];
let modoHigiene = false;
let modoAjuda = false;
const lateralAberto = () => Boolean(abertoId || modoHigiene || modoAjuda);
let cerebroAtual = null;
let lendo = false;
let ultimaLeitura = '';
let origemFoco = null;
let reg = registroVazio(); // projetos e a que projeto cada pasta pertence (.cerebro/projetos.json)
let regExistia = false; // false até ler o arquivo: se faltar e já houver pastas, cada uma vira um projeto
let notasAtuais = [];
let ocupado = false; // operação de disco em andamento: o ciclo espera
let modoEdicao = false;
let edicao = null;
const cache = new Map();
const modalAberto = () => el.aviso.open || el.dlg.open;

const cena = criarCena($('#palco'), $('#rotulos'), {
  aoClicar: abrir,
  aoClicarFora: () => abertoId && fechar(),
  aoClicarVazio: () => abrirInicio(),
  aoLeveAutomatico: (fps) => {
    mostrarLeve();
    el.estado.textContent = t('Tela lenta ({fps} quadros por segundo): modo leve ligado. Para voltar: Menu, Modo desempenho.', { fps });
  },
  aoMudarCerebro: (nome) => {
    cerebroAtual = nome;
    atualizarPainelNotas();
    renderSistemas();
  },
});

const horaAgora = () => new Date().toLocaleTimeString(LOCAL, { hour: '2-digit', minute: '2-digit' });
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---- Portão: escolher ou liberar a pasta de trabalho
function mostrarPortao(modo, nomePasta) {
  el.portao.classList.remove('some');
  el.portao.removeAttribute('aria-hidden');
  el.portao.inert = false;
  el.portaoErro.textContent = '';
  // Primeira abertura: só o botão, sem aviso nem fundo escuro (o texto fica em "Como funciona").
  el.portao.classList.toggle('leve', modo === 'escolher-trabalho');
  el.escolher.hidden = false;
  el.escolher.textContent = modo === 'liberar-trabalho' ? t('Escolher outra pasta') : t('Abrir uma pasta que já tenho');
  el.escolher.className = 'botao-sec';
  el.zero.className = 'botao'; // quem chega pela primeira vez não tem notas: começar do zero é o caminho principal
  el.liberar.hidden = modo !== 'liberar-trabalho';
  el.copiarLink.hidden = modo !== 'sem-api' || !location.protocol.startsWith('http');
  el.demo.className = modo === 'sem-api' ? 'botao' : 'botao-sec';
  el.demo.hidden = modo === 'liberar-trabalho';
  el.zero.hidden = modo !== 'escolher-trabalho'; // criar notas exige poder gravar na pasta
  if (modo === 'liberar-trabalho') {
    el.portaoTitulo.textContent = t('Pasta de trabalho');
    el.portaoTexto.textContent = t('O navegador pede a permissão de novo a cada visita, por segurança. Um clique e as notas voltam.');
    el.liberar.textContent = t('Continuar de onde parei: {nome}', { nome: nomePasta });
    el.liberar.focus();
  } else if (modo === 'sem-api') {
    el.portaoTitulo.textContent = t('Para editar, use o Chrome ou o Edge');
    el.escolher.hidden = true;
    el.portaoTexto.textContent =
      t('Este navegador só mostra as notas. Veja o exemplo ou abra uma pasta só para ler. Para escrever e gravar notas, abra este endereço no Chrome ou no Edge, no computador.');
  } else {
    el.portaoTitulo.textContent = t('Pasta de trabalho');
    el.portaoTexto.textContent = '';
    el.zero.focus();
  }
  ajustarVistaDoPortao();
}

// Tela inicial: o buraco negro sobe só o bastante para não ficar atrás das opções (telas baixas).
function ajustarVistaDoPortao() {
  if (!cena) return;
  const leve = !el.portao.classList.contains('some') && el.portao.classList.contains('leve');
  const caixa = document.querySelector('.portao-caixa').getBoundingClientRect();
  cena.subirVista(leve ? Math.max(0, (innerHeight / 2 - (caixa.top - 105)) / innerHeight) : 0);
}
addEventListener('resize', ajustarVistaDoPortao);

function esconderPortao() {
  el.portao.classList.add('some');
  el.portao.setAttribute('aria-hidden', 'true');
  el.portao.inert = true;
  ajustarVistaDoPortao();
}

function entrarSemApi() {
  semApi = true;
  el.instrucoes.hidden = el.conectarIa.hidden = true;
  el.reler.hidden = true;
  mostrarAcoesDeGravacao(false);
}

// Botões que só fazem sentido com a pasta de trabalho gravável.
function mostrarAcoesDeGravacao(ver) {
  el.adicionar.hidden = !ver;
  el.novoCerebro.hidden = !ver;
  el.novaNota.hidden = !ver;
  el.inserirMd.hidden = !ver || typeof showOpenFilePicker !== 'function';
  el.lixeira.hidden = !ver;
  el.exportar.hidden = !ver;
}

// Modo leitura: o arquivo exportado traz as notas dentro (#dados) e o exemplo vem do demo.js. Nada é gravado.
function iniciarLeitura({ reg: registro, notas, quando }) {
  leitura = true;
  quandoExport = quando;
  trabalho = null;
  clearInterval(relogioLeitura);
  entrarSemApi();
  reg = registro ?? registroVazio();
  regExistia = true;
  aplicar(notas.map((n) => ({ caminho: n.caminho, texto: n.texto, modificado: n.modificado ?? 0, tamanho: n.texto.length })));
  el.instrucoes.hidden = el.conectarIa.hidden = false;
  esconderPortao();
}

async function iniciar() {
  const dados = $('#dados');
  if (dados) {
    try {
      return iniciarLeitura(JSON.parse(dados.textContent));
    } catch (erro) {
      console.warn('[cerebro] dados do arquivo:', erro);
    }
  }
  if (!suportaGravacao()) {
    entrarSemApi();
    return mostrarPortao('sem-api');
  }
  origens = await origensGuardadas().catch(() => []);
  const guardada = await trabalhoGuardado().catch(() => null);
  if (guardada) {
    try {
      if (await permissao(guardada, 'readwrite')) return conectarTrabalho(guardada);
      pendente = guardada;
      return mostrarPortao('liberar-trabalho', guardada.name);
    } catch {
      // alça inválida: escolhe de novo
    }
  }
  mostrarPortao('escolher-trabalho');
}

async function escolherPasta(opcoes = {}) {
  try {
    const alca = await showDirectoryPicker({ id: 'trabalho', mode: 'readwrite', ...opcoes });
    await guardarTrabalho(alca).catch(() => {});
    await conectarTrabalho(alca);
  } catch (erro) {
    if (erro.name === 'AbortError') return;
    el.portaoErro.textContent =
      t('O Chrome não deixou escolher a pasta por aqui. Tente de novo ou use “Abrir sem atualização automática”.');
    console.warn('[cerebro] escolher pasta:', erro);
  }
}
el.escolher.addEventListener('click', () => escolherPasta());
// Começar do zero: o seletor abre em Documentos (lá dá para criar uma pasta nova) e, com a pasta vazia, a primeira pasta de notas é pedida na hora.
el.zero.addEventListener('click', () => escolherPasta({ startIn: 'documents' }));

el.copiarLink.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href.split('#')[0]);
    el.copiarLink.textContent = t('Link copiado');
  } catch {
    el.portaoErro.textContent = t('Não consegui copiar. Copie o endereço da barra do navegador.');
  }
});
const instalarApp = async () => {
  if (!convite) return;
  convite.prompt();
  await convite.userChoice.catch(() => {});
  convite = null;
  for (const id of ['instalar', 'instalar-menu']) document.getElementById(id).hidden = true;
};
document.getElementById('instalar').addEventListener('click', instalarApp);
document.getElementById('instalar-menu').addEventListener('click', instalarApp);
document.getElementById('atualizar-btn').addEventListener('click', () => location.reload());

el.liberar.addEventListener('click', async () => {
  try {
    if (await permissao(pendente, 'readwrite', true)) return conectarTrabalho(pendente);
    el.portaoErro.textContent = t('Sem permissão, as notas não aparecem. Clique de novo e escolha “Permitir”.');
  } catch (erro) {
    console.warn('[cerebro] liberar pasta:', erro);
    mostrarPortao('escolher-trabalho');
  }
});

el.alternativa.addEventListener('change', async () => {
  const lista = el.alternativa.files;
  if (!lista?.length) return;
  const nomePasta = lista[0].webkitRelativePath.split('/')[0];
  const { notas, lixo: lixoLido } = await lerDeLista(lista);
  if (!notas.length) {
    el.portaoErro.textContent = t('Nenhuma nota .md nessa pasta. Escolha uma pasta com notas.');
    return;
  }
  // O grafo agrupa por primeiro segmento: a pasta escolhida vira o único cérebro.
  for (const n of notas) n.caminho = `${nomePasta}/${n.caminho}`;
  lixo = lixoLido;
  trabalho = null;
  clearInterval(relogioLeitura);
  entrarSemApi();
  aplicar(notas);
  esconderPortao();
});

// ---- Conexão com a pasta de trabalho
let ofertouPrimeira = false;
async function conectarTrabalho(alca) {
  while (lendo) await dormir(100);
  trabalho = alca;
  cache.clear();
  grafo = null;
  divergentes = {};
  semPermissao = [];
  const lido = await lerProjetos(alca);
  reg = lido ?? registroVazio();
  regExistia = Boolean(lido);
  const ok = await ciclo();
  if (!ok) return;
  if (!grafo?.nos.length && !ofertouPrimeira) {
    ofertouPrimeira = true; // uma vez por sessão: quem cancelar usa o Menu depois
    novoCerebro({ primeira: true });
  }
  clearInterval(relogioLeitura);
  relogioLeitura = setInterval(() => {
    if (document.visibilityState === 'visible') ciclo();
  }, 10000);
}

// Um ciclo: copia as origens para a pasta de trabalho (se houver) e relê a pasta.
async function ciclo() {
  if (!trabalho || lendo || ocupado) return false;
  const alvo = trabalho;
  lendo = true;
  try {
    if (origens.length) {
      const r = await sincronizar(alvo, origens);
      divergentes = r.divergentes;
      semPermissao = r.semPermissao;
    } else {
      divergentes = {};
      semPermissao = [];
    }
    const { notas, mudou, lixo: lixoLido } = await lerTrabalho(alvo, cache);
    if (alvo !== trabalho) return false;
    const lixoMudou = lixoLido.join('|') !== lixo.join('|');
    lixo = lixoLido;
    if (mudou || !grafo) aplicar(notas);
    else {
      el.estado.textContent = textoEstado();
      if (lixoMudou && modoHigiene) preencherHigiene();
    }
    renderSistemas();
    esconderPortao();
    el.reler.hidden = false;
    mostrarAcoesDeGravacao(true);
    el.instrucoes.hidden = el.conectarIa.hidden = false;
    return true;
  } catch (erro) {
    console.warn('[cerebro] leitura:', erro);
    if (erro?.name === 'NotAllowedError' || erro?.name === 'SecurityError') {
      clearInterval(relogioLeitura);
      pendente = alvo;
      mostrarPortao('liberar-trabalho', alvo.name);
      return false;
    }
    // Arquivo apagado ou renomeado no meio da leitura: mantém o grafo e tenta no próximo ciclo.
    if (!grafo) {
      mostrarPortao('escolher-trabalho');
      el.portaoErro.textContent = t('Não consegui ler a pasta agora. Tente de novo.');
    }
    return Boolean(grafo);
  } finally {
    lendo = false;
  }
}

el.reler.addEventListener('click', () => ciclo());

const textoEstado = () => {
  if (!grafo) return t('Aguardando a pasta de trabalho…');
  if (!grafo.nos.length) return leitura ? t('Nenhuma nota neste arquivo.') : t('Nenhuma nota ainda. Clique no buraco negro para começar, ou use o Menu.');
  if (leitura) {
    const quando = quandoExport ? t('Exportado em {data}.', { data: new Date(quandoExport).toLocaleDateString(LOCAL) }) : t('Exemplo.');
    return `${t('Somente leitura.')} ${plural(grafo.nos.length, 'nota', 'notas')}, ${plural(grafo.links.length, 'ligação', 'ligações')}. ${quando}`;
  }
  const resumo = `${plural(grafo.nos.length, 'nota', 'notas')}, ${plural(grafo.links.length, 'ligação', 'ligações')}, ${plural(grafo.cerebros.length, 'pasta', 'pastas')}. ${t('Atualizado às {hora}.', { hora: ultimaLeitura })}`;
  return cena.mapa ? `${MODO_2D} ${resumo}` : resumo;
};
const MODO_2D = t('Modo 2D: arraste para andar, role para aproximar. M volta ao 3D.');

// Registro de projetos: grava o primeiro (cada pasta já existente vira um projeto de mesmo nome) e entrega ao mapa os grupos.
function montarProjetos() {
  if (semApi && !leitura) {
    grafo.projetos = grafo.cerebros.map((c) => ({ id: `c:${c.nome}`, nome: c.nome, cerebros: [c.nome] }));
    return;
  }
  if (!regExistia) {
    regExistia = true;
    reg = migrar(grafo.cerebros.map((c) => c.nome));
    salvarReg();
  }
  grafo.projetos = agrupar(reg, grafo.cerebros).map((p) => {
    const nomes = p.pastas.map((x) => x.nome);
    // Centro escolhido só vale se a nota ainda existe e está numa pasta do projeto.
    const c = reg.projetos.find((x) => x.id === p.id)?.centro;
    const nota = c && grafo.porId.get(c);
    return { id: p.id, nome: p.nome, cerebros: nomes, centro: nota && !nota.virtual && nomes.includes(nota.cerebro) ? c : null };
  });
}

// relido: false quando só o agrupamento mudou (a hora "Atualizado às" continua a da última leitura).
function aplicar(notas, relido = true) {
  notasAtuais = notas;
  grafo = montarGrafo(notas, new Set(reg.projetos.map((p) => p.centro).filter(Boolean)));
  montarProjetos();
  cena.montar(grafo);
  if (relido) ultimaLeitura = horaAgora();
  el.estado.textContent = textoEstado();
  el.busca.disabled = false;
  el.higiene.hidden = leitura;
  el.listaNotas.hidden = false;
  el.tv.hidden = false;
  if (el.busca.value) buscar();
  if (modoHigiene) preencherHigiene();
  else if (abertoId && !modoEdicao) {
    if (grafo.porId.has(abertoId)) preencherPainel(grafo.porId.get(abertoId));
    else fechar();
  }
  atualizarPainelNotas();
  renderSistemas();
  atualizarFaixa();
}

const remontar = () => aplicar(notasAtuais, false);

// Grava os projetos em fila: a última versão sempre vence.
let filaReg = Promise.resolve();
function salvarReg() {
  const alvo = trabalho;
  if (!alvo) return filaReg;
  filaReg = filaReg
    .then(() => gravarProjetos(alvo, reg))
    .catch((erro) => {
      console.warn('[cerebro] salvar projetos:', erro);
      avisoSistemas(t('Não consegui salvar os projetos. Tente de novo.'));
    });
  return filaReg;
}

// Projetos que aparecem no mapa (têm pasta), sem o "Sem projeto".
const projetosVisiveis = () => agrupar(reg, grafo?.cerebros ?? []).filter((p) => p.id !== SEM_PROJETO);
const resolverProjeto = (v) => v.id ?? criarProjeto(reg, v.novoNome);

function atribuir(pasta, idProjeto) {
  if (projetoDe(reg, pasta) === idProjeto) return;
  reg.pastas[pasta] = idProjeto;
  salvarReg();
  remontar();
}

// ---- Lista SISTEMAS (canto superior direito)
let assinaturaSis = '';
let confirmando = null;
let relogioConfirma = null;
let relogioAviso = null;

function avisoSistemas(texto, sucesso = false) {
  el.sisAviso.textContent = texto;
  el.sisAviso.classList.toggle('ok', sucesso);
  clearTimeout(relogioAviso);
  if (texto) relogioAviso = setTimeout(() => (el.sisAviso.textContent = ''), 6000);
}

function botaoSis(texto, classe, foco, aoClicar) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = classe;
  b.textContent = t(texto);
  b.dataset.foco = foco;
  b.addEventListener('click', aoClicar);
  return b;
}

function itensSistemas() {
  const lista = semApi ? [] : origens;
  const itens = (grafo?.cerebros ?? []).map((c, i) => ({
    nome: c.nome,
    notas: c.notas,
    cor: hex(CORES_CEREBRO[i % CORES_CEREBRO.length]),
    origem: lista.find((o) => o.subpasta === c.nome) ?? null,
  }));
  for (const o of lista) {
    if (itens.some((it) => it.nome === o.subpasta)) continue;
    itens.push({ nome: o.subpasta, notas: 0, cor: hex(CORES_CEREBRO[itens.length % CORES_CEREBRO.length]), origem: o });
  }
  return itens;
}

let arrastando = null; // nome da pasta que está sendo arrastada entre projetos

function linhaPasta(it) {
  const li = document.createElement('li');
  li.className = 'sis-item';
  const ponto = document.createElement('span');
  ponto.className = 'ponto';
  ponto.style.setProperty('--c', it.cor);
  const nome = document.createElement('span');
  nome.className = 'sis-nome';
  nome.textContent = it.nome;
  nome.title = it.nome;
  const n = document.createElement('span');
  n.className = 'sis-n';
  n.textContent = plural(it.notas, 'nota', 'notas');
  li.append(ponto, nome, n);
  const acoes = document.createElement('div');
  acoes.className = 'sis-acoes';
  li.append(acoes);

  if (it.notas > 0) {
    const aqui = cerebroAtual === it.nome;
    // "Aqui" continua clicável: recentraliza se a pessoa arrastou a câmera para longe.
    const ir = botaoSis(aqui ? 'Aqui' : 'Ir', 'sis-ir', `ir:${it.nome}`, () => {
      if (lateralAberto()) fechar();
      cena.irPara(it.nome);
    });
    ir.setAttribute('aria-label', aqui ? t('Você está em {nome}', { nome: it.nome }) : t('Ir para {nome}', { nome: it.nome }));
    acoes.append(ir);
  }
  if (!semApi && it.nome !== SOLTAS) {
    const mover = botaoSis('Mover', 'sis-ir', `mv:${it.nome}`, () => moverPasta(it.nome));
    mover.setAttribute('aria-label', t('Mover {nome} para outro projeto', { nome: it.nome }));
    acoes.append(mover);
    const renomear = botaoSis('Renomear', 'sis-ir', `rn:${it.nome}`, () => renomearPastaDe(it.nome));
    renomear.setAttribute('aria-label', t('Renomear a pasta {nome}', { nome: it.nome }));
    acoes.append(renomear);
    const excluir = botaoSis('Excluir', 'sis-x', `ex:${it.nome}`, () => excluirPastaDe(it.nome));
    excluir.setAttribute('aria-label', t('Excluir a pasta {nome}', { nome: it.nome }));
    acoes.append(excluir);
    li.draggable = true;
    li.addEventListener('dragstart', (e) => {
      arrastando = it.nome;
      e.dataTransfer.setData('text/plain', it.nome);
      e.dataTransfer.effectAllowed = 'move';
      li.classList.add('arrastando');
    });
    li.addEventListener('dragend', () => {
      arrastando = null;
      for (const x of el.sisLista.querySelectorAll('.arrastando, .alvo')) x.classList.remove('arrastando', 'alvo');
    });
  }
  if (it.origem) {
    const o = it.origem;
    const parar = confirmando === o.id;
    const x = botaoSis(parar ? 'Parar?' : 'x', 'sis-x', `x:${o.id}`, () => pararDeCopiar(o));
    const rotulo = parar ? t('Confirmar: parar de copiar {nome}', { nome: it.nome }) : t('Parar de copiar {nome}', { nome: it.nome });
    x.setAttribute('aria-label', rotulo);
    x.title = rotulo;
    acoes.append(x);

    const div = divergentes[it.nome] ?? 0;
    const extras = [];
    if (div > 0) {
      const selo = document.createElement('span');
      selo.className = 'selo';
      selo.textContent = plural(div, 'divergente', 'divergentes');
      selo.title = t('Notas que mudaram na origem e na cópia; a cópia foi mantida.');
      extras.push(selo);
    }
    if (semPermissao.includes(o.id)) {
      const lib = botaoSis('Liberar', 'sis-liberar', `lib:${o.id}`, () => liberarOrigem(o));
      lib.setAttribute('aria-label', t('Liberar a pasta {nome}', { nome: it.nome }));
      extras.push(lib);
    }
    if (extras.length) {
      const linha = document.createElement('div');
      linha.className = 'sis-extra';
      linha.append(...extras);
      li.append(linha);
    }
  }
  return li;
}

// Bloco de um projeto: título com "Ir" até o buraco negro e as pastas dele embaixo. Solta a pasta aqui para mudar de projeto.
function blocoProjeto(g) {
  const li = document.createElement('li');
  li.className = 'sis-projeto';
  const topo = document.createElement('div');
  topo.className = 'sis-proj-topo';
  const nome = document.createElement('span');
  nome.className = 'sis-proj-nome';
  nome.textContent = g.nome;
  nome.title = g.nome;
  topo.append(nome);
  if (g.pastas.some((p) => p.notas > 0)) {
    const alvo = `projeto:${g.id}`;
    const aqui = cerebroAtual === alvo;
    const ir = botaoSis(aqui ? 'Aqui' : 'Ir', 'sis-ir', `irp:${g.id}`, () => {
      if (lateralAberto()) fechar();
      cena.irPara(alvo);
    });
    ir.setAttribute('aria-label', aqui ? t('Você está em {nome}', { nome: g.nome }) : t('Ir para o projeto {nome}', { nome: g.nome }));
    topo.append(ir);
  }
  if (g.id !== SEM_PROJETO && !leitura) {
    const rn = botaoSis('Renomear', 'sis-ir', `rnp:${g.id}`, () => renomearProjeto(g));
    rn.setAttribute('aria-label', t('Renomear o projeto {nome}', { nome: g.nome }));
    topo.append(rn);
    const ex = botaoSis('Excluir', 'sis-x', `exp:${g.id}`, () => excluirProjeto(g));
    ex.setAttribute('aria-label', t('Excluir o projeto {nome}', { nome: g.nome }));
    topo.append(ex);
  }
  const ul = document.createElement('ul');
  ul.className = 'sis-pastas';
  ul.append(...g.pastas.map(linhaPasta));
  li.append(topo, ul);

  if (g.id !== SEM_PROJETO && !leitura) {
    li.addEventListener('dragover', (e) => {
      if (!arrastando) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      li.classList.add('alvo');
    });
    li.addEventListener('dragleave', (e) => {
      if (!li.contains(e.relatedTarget)) li.classList.remove('alvo');
    });
    li.addEventListener('drop', (e) => {
      e.preventDefault();
      const pasta = arrastando;
      arrastando = null;
      li.classList.remove('alvo');
      if (pasta) atribuir(pasta, g.id);
    });
  }
  return li;
}

function renderSistemas() {
  const itens = itensSistemas();
  const grupos = semApi && !leitura ? [] : agrupar(reg, itens);
  el.sistemas.hidden = !grafo;
  el.sisAdd.hidden = semApi;
  el.sisVazio.hidden = semApi || itens.length > 0;
  const assinatura = JSON.stringify([
    semApi,
    cerebroAtual,
    confirmando,
    divergentes,
    semPermissao,
    grupos.map((g) => [g.id, g.nome, g.pastas.map((p) => p.nome)]),
    itens.map((it) => [it.nome, it.notas, it.cor, it.origem?.id]),
  ]);
  if (assinatura === assinaturaSis) return;
  assinaturaSis = assinatura;

  const foco = el.sisLista.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
  el.sisLista.replaceChildren(...(semApi && !leitura ? itens.map(linhaPasta) : grupos.map(blocoProjeto)));
  if (foco) {
    for (const b of el.sisLista.querySelectorAll('button')) {
      if (b.dataset.foco === foco && !b.disabled) b.focus({ preventScroll: true });
    }
  }
}

// Só deixa de copiar: a subpasta e as notas continuam onde estão.
async function pararDeCopiar(origem) {
  if (confirmando !== origem.id) {
    confirmando = origem.id;
    clearTimeout(relogioConfirma);
    relogioConfirma = setTimeout(() => {
      confirmando = null;
      renderSistemas();
    }, 3000);
    renderSistemas();
    return;
  }
  clearTimeout(relogioConfirma);
  confirmando = null;
  try {
    const nova = origens.filter((o) => o.id !== origem.id);
    await guardarOrigens(nova);
    origens = nova;
    delete divergentes[origem.subpasta];
    semPermissao = semPermissao.filter((id) => id !== origem.id);
    avisoSistemas('');
  } catch (erro) {
    console.warn('[cerebro] parar de copiar:', erro);
    avisoSistemas(t('Não consegui salvar a lista. Tente de novo.'));
  }
  renderSistemas();
}

async function liberarOrigem(origem) {
  if (await permissao(origem.alca, 'read', true)) await ciclo();
  else avisoSistemas(t('Sem permissão para ler essa pasta. Clique em Liberar e escolha “Permitir”.'));
}

// ---- Adicionar pasta
const avisoVisto = () => {
  try {
    return localStorage.getItem('cerebro-aviso') === '1';
  } catch {
    return false;
  }
};
const marcarAvisoVisto = () => {
  try {
    localStorage.setItem('cerebro-aviso', '1');
  } catch {
    // sem localStorage: o aviso aparece de novo da próxima vez
  }
};

function perguntarAviso() {
  return new Promise((ok) => {
    const fim = () => {
      el.aviso.removeEventListener('close', fim);
      ok(el.aviso.returnValue === 'ok');
    };
    el.aviso.returnValue = '';
    el.aviso.addEventListener('close', fim);
    el.aviso.showModal();
    el.avisoCancelar.focus();
  });
}

el.avisoCancelar.addEventListener('click', () => el.aviso.close('cancelar'));
el.avisoOk.addEventListener('click', () => el.aviso.close('ok'));

async function adicionarPasta() {
  if (!trabalho || semApi) return;
  avisoSistemas('');
  if (!avisoVisto()) {
    if (!(await perguntarAviso())) return;
    marcarAvisoVisto();
  }
  let alca;
  try {
    alca = await showDirectoryPicker({ id: 'origem', mode: 'read' });
  } catch (erro) {
    if (erro?.name !== 'AbortError') avisoSistemas(t('O Chrome não deixou escolher essa pasta.'));
    return;
  }
  try {
    if (await alca.isSameEntry(trabalho)) return avisoSistemas(t('Essa é a própria pasta de trabalho.'));
    if ((await trabalho.resolve(alca)) !== null) return avisoSistemas(t('Essa pasta já está dentro da pasta de trabalho.'));
    if ((await alca.resolve(trabalho)) !== null) return avisoSistemas(t('Essa pasta contém a pasta de trabalho.'));
    for (const o of origens) if (await o.alca.isSameEntry(alca)) return avisoSistemas(t('Essa pasta já foi adicionada.'));

    const usados = new Set(origens.map((o) => o.subpasta));
    for await (const [nome] of trabalho.entries()) usados.add(nome);
    const subpasta = nomeUnico(alca.name, usados);
    // O projeto é escolhido na hora; cancelar aqui desiste de adicionar a pasta.
    const projeto = await perguntar({
      titulo: t('Em que projeto fica {nome}?', { nome: subpasta }),
      texto: t('Cada projeto é um buraco negro; as pastas dele giram em volta. Dá para mudar depois.'),
      ok: t('Adicionar pasta'),
      montar: (corpo) => campoProjeto(corpo),
    });
    if (!projeto) return;
    const nova = [...origens, { id: crypto.randomUUID(), nome: alca.name, subpasta, alca }];
    await guardarOrigens(nova);
    origens = nova;
    reg.pastas[subpasta] = resolverProjeto(projeto);
    await salvarReg();
    el.estado.textContent = t('Copiando…');
    while (lendo) await dormir(150);
    await ciclo();
    if (grafo?.cerebros.some((c) => c.nome === subpasta)) cena.irPara(subpasta);
  } catch (erro) {
    console.warn('[cerebro] adicionar pasta:', erro);
    avisoSistemas(t('Não consegui adicionar essa pasta. Tente de novo.'));
    el.estado.textContent = textoEstado();
  }
}

el.sisAdd.addEventListener('click', adicionarPasta);
el.adicionar.addEventListener('click', adicionarPasta);

// ---- Diálogo de formulário (serve a escolher projeto, nova nota, importar nota e novo cérebro)
function rotulado(texto, controle) {
  const l = document.createElement('label');
  l.className = 'campo';
  const s = document.createElement('span');
  s.textContent = t(texto);
  l.append(s, controle);
  return l;
}

function criarSelect(opcoes) {
  const s = document.createElement('select');
  for (const o of opcoes) s.append(new Option(o.texto, o.valor));
  return s;
}

function criarEntrada(max, area = false) {
  const i = document.createElement(area ? 'textarea' : 'input');
  if (!area) i.type = 'text';
  else i.rows = 8;
  i.maxLength = max;
  i.spellcheck = false;
  i.autocomplete = 'off';
  return i;
}

// Cada "campo" devolve uma função que lê o valor: { valor } se está certo, ou { erro, foco }.
const NOVO = '__novo';
function campoProjeto(corpo, { atual = null, rotulo = 'Projeto', padrao = '' } = {}) {
  const vis = projetosVisiveis();
  const sel = criarSelect([...vis.map((p) => ({ valor: p.id, texto: p.nome })), { valor: NOVO, texto: t('Novo projeto…') }]);
  const nome = criarEntrada(60);
  const linhaSel = rotulado(rotulo, sel);
  const linhaNome = rotulado(t('Nome do projeto'), nome);
  sel.value = vis.some((p) => p.id === atual) ? atual : vis.length ? vis[0].id : NOVO;
  linhaSel.hidden = !vis.length; // sem projeto nenhum, só pede o nome do primeiro
  const alternar = () => (linhaNome.hidden = sel.value !== NOVO);
  sel.addEventListener('change', alternar);
  alternar();
  if (padrao && sel.value === NOVO) nome.value = padrao;
  corpo.append(linhaSel, linhaNome);
  return () => {
    if (sel.value !== NOVO) return { valor: { id: sel.value } };
    const n = nome.value.replace(/\s+/g, ' ').trim();
    return n ? { valor: { novoNome: n } } : { erro: t('Dê um nome ao projeto.'), foco: nome };
  };
}

// Projetos com as pastas de cada um; "Novas notas" (raiz da pasta de trabalho) sempre aparece em "Sem projeto".
function destinos() {
  const grupos = agrupar(reg, grafo?.cerebros ?? []);
  let sem = grupos.find((g) => g.id === SEM_PROJETO);
  if (!sem) grupos.push((sem = { id: SEM_PROJETO, nome: NOME_SEM_PROJETO, pastas: [] }));
  if (!sem.pastas.some((p) => p.nome === SOLTAS)) sem.pastas.push({ nome: SOLTAS });
  return grupos;
}

// Primeiro o projeto, depois a pasta dele.
function campoDestino(corpo, atualPasta = cerebroAtual) {
  const grupos = destinos();
  const selP = criarSelect(grupos.map((g) => ({ valor: g.id, texto: g.nome })));
  const selF = criarSelect([]);
  const doAtual = grupos.find((g) => g.pastas.some((p) => p.nome === atualPasta));
  const preencher = () => {
    const g = grupos.find((x) => x.id === selP.value);
    selF.replaceChildren(...g.pastas.map((p) => new Option(p.nome, p.nome)));
    if (g === doAtual) selF.value = atualPasta;
  };
  if (doAtual) selP.value = doAtual.id;
  selP.addEventListener('change', preencher);
  preencher();
  corpo.append(rotulado('Projeto', selP), rotulado('Pasta', selF));
  return () => ({ valor: selF.value === SOLTAS ? '' : selF.value });
}

let dlgConfirmar = null;
el.dlgForm.addEventListener('submit', (e) => {
  e.preventDefault();
  dlgConfirmar?.();
});
el.dlgCancelar.addEventListener('click', () => el.dlg.close('cancelar'));

// montar(corpo) põe os campos no diálogo e devolve a função que lê tudo. Devolve o valor, ou null se cancelou.
function perguntar({ titulo, texto = '', ok = 'Confirmar', perigo = false, semCancelar = false, montar }) {
  return new Promise((fim) => {
    el.dlgTitulo.textContent = titulo;
    el.dlgTexto.textContent = texto;
    el.dlgTexto.hidden = !texto;
    el.dlgErro.textContent = '';
    el.dlgOk.textContent = t(ok);
    el.dlgOk.classList.toggle('perigo', perigo);
    el.dlgCancelar.hidden = semCancelar;
    el.dlgCampos.replaceChildren();
    const ler = montar(el.dlgCampos);
    let valor = null;
    dlgConfirmar = () => {
      const r = ler();
      if (r.erro) {
        el.dlgErro.textContent = r.erro;
        r.foco?.focus();
        return;
      }
      valor = r.valor;
      el.dlg.close('ok');
    };
    const aoFechar = () => {
      el.dlg.removeEventListener('close', aoFechar);
      dlgConfirmar = null;
      fim(el.dlg.returnValue === 'ok' ? valor : null);
    };
    el.dlg.returnValue = '';
    el.dlg.addEventListener('close', aoFechar);
    el.dlg.showModal();
  });
}

// ---- Faixa fixa: pasta nova sem projeto. Escolher é obrigatório; não tem como fechar, e o resto da tela segue usável.
let faixaChave = '';
let faixaLer = null;
let faixaPasta = null;

function atualizarFaixa() {
  const lista = grafo && !semApi ? pendentes(reg, grafo.cerebros) : [];
  const nome = lista[0] ?? null;
  const chave = nome ? `${nome}|${lista.length}|${projetosVisiveis().map((p) => p.id)}` : '';
  if (chave === faixaChave) return; // sem refazer: preserva o que a pessoa já digitou
  faixaChave = chave;
  faixaPasta = nome;
  el.faixa.hidden = !nome;
  el.faixaCampos.replaceChildren();
  el.faixaErro.textContent = '';
  if (!nome) {
    faixaLer = null;
    document.documentElement.style.removeProperty('--faixa');
    return;
  }
  el.faixaTexto.textContent = t('Pasta nova: {nome}{mais}. Escolha o projeto dela.', { nome, mais: lista.length > 1 ? ` (${t('mais {n} depois', { n: lista.length - 1 })})` : '' });
  faixaLer = campoProjeto(el.faixaCampos);
  medirFaixa();
}

function medirFaixa() {
  if (!el.faixa.hidden) document.documentElement.style.setProperty('--faixa', `${el.faixa.offsetHeight}px`);
}
if (typeof ResizeObserver === 'function') new ResizeObserver(medirFaixa).observe(el.faixa);

el.faixaOk.addEventListener('click', () => {
  if (!faixaLer || !faixaPasta) return;
  const r = faixaLer();
  if (r.erro) {
    el.faixaErro.textContent = r.erro;
    r.foco?.focus();
    return;
  }
  reg.pastas[faixaPasta] = resolverProjeto(r.valor);
  salvarReg();
  remontar();
});

// ---- Mover pasta para outro projeto (botão; o arrastar fica na lista)
async function moverPasta(nome) {
  const r = await perguntar({
    titulo: t('Mover {nome}', { nome }),
    texto: t('Só muda o agrupamento no mapa. Nenhum arquivo é movido.'),
    ok: 'Mover',
    montar: (corpo) => campoProjeto(corpo, { atual: projetoDe(reg, nome), rotulo: 'Projeto' }),
  });
  if (r) atribuir(nome, resolverProjeto(r));
}

const esperarLeitura = async () => {
  while (lendo) await dormir(150);
};

// ---- Novo cérebro: pasta nova na pasta de trabalho, já com a nota principal
async function novoCerebro({ primeira = false } = {}) {
  if (!trabalho || semApi) return;
  avisoSistemas('');
  const r = await perguntar({
    titulo: primeira ? t('Sua primeira pasta de notas') : t('Criar pasta nova'),
    texto: primeira
      ? t('Escolha um nome para a primeira pasta de notas e para o projeto dela (o projeto vira um buraco negro). Já deixei sugestões: é só clicar em Criar. Dá para trocar os nomes depois.')
      : t('Cria uma pasta nova na pasta de trabalho, com a nota principal dentro.'),
    ok: 'Criar',
    montar: (corpo) => {
      const nome = criarEntrada(80);
      if (primeira) nome.value = t('Minhas notas');
      corpo.append(rotulado(t('Nome da pasta'), nome));
      const lerProjeto = campoProjeto(corpo, { padrao: primeira ? t('Meu projeto') : '' });
      return () => {
        const n = nomeDeArquivo(nome.value);
        if (!n) return { erro: t('Dê um nome à pasta.'), foco: nome };
        const p = lerProjeto();
        return p.erro ? p : { valor: { nome: n, projeto: p.valor } };
      };
    },
  });
  if (!r) return;
  try {
    const usados = new Set(origens.map((o) => o.subpasta));
    for await (const [n] of trabalho.entries()) usados.add(n);
    // O projeto é gravado antes de a pasta existir: assim o mapa nunca vê a pasta "sem projeto" por um instante.
    const previsto = nomeUnico(nomeDeArquivo(r.nome), usados);
    reg.pastas[previsto] = resolverProjeto(r.projeto);
    await salvarReg();
    const sub = await criarCerebro(trabalho, r.nome, usados);
    if (sub !== previsto) {
      reg.pastas[sub] = reg.pastas[previsto];
      delete reg.pastas[previsto];
      await salvarReg();
    }
    await esperarLeitura();
    await ciclo();
    if (grafo?.cerebros.some((c) => c.nome === sub)) cena.irPara(sub);
    avisoSistemas(primeira ? t('Pasta {sub} criada. Use o Menu, Nova nota, para escrever.', { sub }) : t('Pasta {sub} criada.', { sub }), true);
  } catch (erro) {
    console.warn('[cerebro] novo cérebro:', erro);
    avisoSistemas(t('Não consegui criar a pasta. Tente de novo.'));
  }
}

// ---- Mapa vazio (tudo excluído): clicar no buraco negro abre o início de novo
async function abrirInicio() {
  if (!trabalho || semApi || leitura || grafo?.nos.length) return;
  let acao = null;
  await perguntar({
    titulo: t('Por onde começar?'),
    texto: t('O mapa está vazio. Escolha uma opção.'),
    ok: 'Fechar',
    semCancelar: true,
    montar: (corpo) => {
      const lista = document.createElement('div');
      lista.className = 'dlg-campos';
      const opcoes = [
        ['primeira', t('Criar a primeira pasta de notas')],
        ['existente', t('Adicionar uma pasta de notas que já tenho')],
        ['trocar', t('Escolher outra pasta de trabalho')],
      ];
      for (const [id, texto] of opcoes) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'botao-sec', textContent: texto });
        b.addEventListener('click', () => {
          acao = id;
          el.dlg.close('ok');
        });
        lista.append(b);
      }
      corpo.append(lista);
      return () => ({ valor: true });
    },
  });
  if (acao === 'primeira') novoCerebro({ primeira: true });
  else if (acao === 'existente') adicionarPasta();
  else if (acao === 'trocar') escolherPasta();
}

// ---- Nota própria: escrever uma nota ou inserir arquivos .md no projeto e na pasta escolhidos
const LIMITE_MD = 2 * 1024 * 1024;

async function gravarNotas(pasta, notas) {
  try {
    const feitas = [];
    for (const n of notas) feitas.push(await gravarNotaNova(trabalho, pasta, n.nome, n.texto));
    await esperarLeitura();
    await ciclo();
    avisoSistemas(feitas.length === 1 ? t('Nota criada em {caminho}.', { caminho: feitas[0] }) : t('{n} notas criadas.', { n: feitas.length }), true);
  } catch (erro) {
    console.warn('[cerebro] gravar nota:', erro);
    avisoSistemas(t('Não consegui gravar. Tente de novo.'));
  }
}

async function novaNota() {
  if (!trabalho || semApi) return;
  avisoSistemas('');
  const r = await perguntar({
    titulo: t('Nova nota'),
    texto: t('Escolha onde a nota fica. Ela é gravada na pasta de trabalho; as pastas originais não mudam.'),
    ok: t('Criar nota'),
    montar: (corpo) => {
      const lerDestino = campoDestino(corpo);
      const titulo = criarEntrada(80);
      const texto = criarEntrada(200000, true);
      corpo.append(rotulado(t('Título'), titulo), rotulado(t('Texto'), texto));
      return () => {
        const nomeNota = titulo.value.replace(/\s+/g, ' ').trim();
        if (!nomeDeArquivo(nomeNota)) return { erro: t('Dê um título à nota.'), foco: titulo };
        return { valor: { pasta: lerDestino().valor, titulo: nomeNota, texto: texto.value } };
      };
    },
  });
  if (r) await gravarNotas(r.pasta, [{ nome: r.titulo, texto: modeloDeNota(r.titulo, r.texto) }]);
}

async function inserirMd() {
  if (!trabalho || semApi) return;
  avisoSistemas('');
  let alcas;
  try {
    alcas = await showOpenFilePicker({
      multiple: true,
      types: [{ description: t('Notas em Markdown'), accept: { 'text/markdown': ['.md'] } }],
    });
  } catch (erro) {
    if (erro?.name !== 'AbortError') avisoSistemas(t('O Chrome não deixou escolher o arquivo.'));
    return;
  }
  const arquivos = [];
  const grandes = [];
  try {
    for (const a of alcas) {
      const f = await a.getFile();
      if (f.size > LIMITE_MD) grandes.push(f.name);
      else arquivos.push({ nome: f.name, texto: await f.text() });
    }
  } catch (erro) {
    console.warn('[cerebro] ler .md:', erro);
    return avisoSistemas(t('Não consegui ler o arquivo.'));
  }
  if (!arquivos.length) return avisoSistemas(t('{arquivos}: passa de 2 MB, não inseri.', { arquivos: grandes.join(', ') }));
  const r = await perguntar({
    titulo: arquivos.length === 1 ? t('Importar {nome}', { nome: arquivos[0].nome }) : t('Importar {n} arquivos', { n: arquivos.length }),
    texto: t('Escolha onde ficam. O arquivo original não é alterado.') + (grandes.length ? ` ${t('Não entram por passar de 2 MB: {arquivos}.', { arquivos: grandes.join(', ') })}` : ''),
    ok: 'Importar',
    montar: campoDestino,
  });
  if (r !== null) await gravarNotas(r, arquivos);
}

el.novoCerebro.addEventListener('click', novoCerebro);
el.novaNota.addEventListener('click', novaNota);
el.inserirMd.addEventListener('click', inserirMd);

// ---- Painel de notas do cérebro (canto esquerdo)
function atualizarPainelNotas() {
  const c = cerebroAtual && grafo?.cerebros.find((x) => x.nome === cerebroAtual);
  el.notasC.hidden = !c;
  document.body.classList.toggle('notas-c-aberto', Boolean(c));
  if (!c) return;
  el.notasCTitulo.textContent = t('Notas de {nome}', { nome: c.nome });
  const nos = grafo.nos
    .filter((n) => n.cerebro === c.nome && !n.virtual)
    .sort((a, b) => grau(b) - grau(a) || a.nome.localeCompare(b.nome, 'pt-BR'));
  const rolagem = el.notasCLista.scrollTop;
  el.notasCLista.replaceChildren(
    ...nos.map((no) => {
      const li = botaoNota(no);
      const pasta = no.partes.slice(1, -1).join('/');
      if (pasta) {
        const s = document.createElement('span');
        s.className = 'detalhe';
        s.textContent = pasta;
        li.append(s);
      }
      return li;
    }),
  );
  el.notasCLista.scrollTop = rolagem;
}

el.notasCVerTudo.addEventListener('click', () => cena.verTudo());

// ---- Painel de leitura
function botaoNota(no) {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = no.nome;
  b.title = no.id;
  b.addEventListener('click', () => abrir(no.id));
  li.append(b);
  return li;
}

function preencherLista(ul, ids) {
  const nos = [...ids].map((id) => grafo.porId.get(id)).filter(Boolean);
  nos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  ul.replaceChildren(...nos.map(botaoNota));
  if (!nos.length) {
    const li = document.createElement('li');
    li.className = 'vazio';
    li.textContent = t('Nenhuma');
    ul.append(li);
  }
}

// "(alterada há 3 dias)" para o painel; vazio quando a data é desconhecida.
function idadeCurta(quando) {
  if (!quando) return '';
  const dias = Math.max(0, Math.floor((Date.now() - quando) / 86400000));
  if (dias < 1) return t('hoje');
  if (dias < 31) return t('há {tempo}', { tempo: plural(dias, 'dia', 'dias') });
  if (dias < 365) return t('há {tempo}', { tempo: plural(Math.floor(dias / 30), 'mês', 'meses') });
  return t('há {tempo}', { tempo: plural(Math.floor(dias / 365), 'ano', 'anos') });
}
const idadeTexto = (quando) => (quando ? ` ${t('(alterada {quando})', { quando: idadeCurta(quando) })}` : '');

function preencherPainel(no) {
  const editavel = !no.virtual && !semApi;
  el.editar.hidden = !editavel;
  el.renomear.hidden = !editavel;
  el.mover.hidden = !editavel;
  el.excluir.hidden = !editavel;
  el.baixar.hidden = no.virtual;
  rotuloCentro(no);
  avisoPainel('');
  el.caminho.textContent = no.virtual ? t('Pasta {nome}', { nome: no.partes.join('/') }) : `${no.id}${idadeTexto(no.quando)}`;
  el.titulo.textContent = no.nome;
  el.tags.replaceChildren(
    ...no.tags.map((tag) => {
      const li = document.createElement('li');
      li.textContent = tag;
      return li;
    }),
  );
  if (no.meta?.atualizado && typeof no.meta.atualizado === 'string') {
    const li = document.createElement('li');
    li.className = 'data';
    li.textContent = t('atualizado {data}', { data: no.meta.atualizado });
    el.tags.append(li);
  }
  if (no.virtual) {
    const p = document.createElement('p');
    p.textContent = t('Núcleo da pasta {nome}: reúne {n} notas que não têm uma nota principal.', { nome: no.nome, n: no.sistema.planetas.length });
    el.texto.replaceChildren(p);
    preencherLista(el.saem, no.sistema.planetas.map((n) => n.id));
    el.entram.replaceChildren();
  } else {
    // Conteúdo escapado por renderizarMarkdown: só as tags geradas lá viram HTML.
    el.texto.innerHTML = renderizarMarkdown(no.corpo, (alvo) => grafo.resolver(alvo, no));
    preencherLista(el.saem, no.saem);
    preencherLista(el.entram, no.entram);
  }
  el.painel.querySelector('.painel-corpo').scrollTop = 0;
}

// A lista de sistemas some enquanto o painel de leitura (ou da higiene) está aberto.
const marcarPainel = () => document.body.classList.toggle('leitura-aberta', el.painel.classList.contains('aberto'));

function abrir(id) {
  const no = grafo?.porId.get(id);
  if (!no || pendeSaida(() => abrir(id))) return;
  if (!el.painel.contains(document.activeElement)) origemFoco = document.activeElement;
  sairDosModos();
  abertoId = id;
  preencherPainel(no);
  el.painel.classList.add('aberto');
  el.painel.setAttribute('aria-hidden', 'false');
  marcarPainel();
  $('#fechar').focus({ preventScroll: true });
  cena.focar(id);
}

function fechar() {
  if (pendeSaida(fechar)) return;
  sairDosModos();
  abertoId = null;
  el.painel.classList.remove('aberto');
  el.painel.setAttribute('aria-hidden', 'true');
  marcarPainel();
  cena.soltar();
  if (origemFoco?.isConnected) origemFoco.focus({ preventScroll: true });
  origemFoco = null;
}

$('#fechar').addEventListener('click', fechar);
el.texto.addEventListener('click', (e) => {
  const link = e.target.closest('a.wl');
  if (!link) return;
  e.preventDefault();
  abrir(link.dataset.id);
});

// ---- Renomear projeto, pasta e nota; editar o texto da nota (tudo só na pasta de trabalho)
const avisoPainel = (texto) => (el.pAviso.textContent = texto);
const MSG_ERRO = {
  existe: t('Já existe algo com esse nome ali. Escolha outro.'),
  vazio: t('Dê um nome.'),
  mudou: t('A nota mudou no disco enquanto você editava. Copie seu texto, cancele e edite de novo.'),
  sumiu: t('A nota não existe mais.'),
};

function campoNome(corpo, rotulo, atual, max, validar) {
  const i = criarEntrada(max);
  i.value = atual;
  corpo.append(rotulado(rotulo, i));
  setTimeout(() => i.select(), 0);
  return () => {
    const v = i.value.replace(/\s+/g, ' ').trim();
    if (!v) return { erro: t('Dê um nome.'), foco: i };
    const erro = validar?.(v);
    return erro ? { erro, foco: i } : { valor: v };
  };
}

async function renomearProjeto(g) {
  const p = reg.projetos.find((x) => x.id === g.id);
  if (!p) return;
  const r = await perguntar({
    titulo: t('Renomear projeto {nome}', { nome: p.nome }),
    texto: t('Só o nome do projeto muda; nenhuma pasta é mexida.'),
    ok: 'Renomear',
    montar: (corpo) =>
      campoNome(corpo, t('Novo nome'), p.nome, 60, (v) =>
        v.toLowerCase() === NOME_SEM_PROJETO.toLowerCase() || reg.projetos.some((x) => x.id !== p.id && x.nome.toLowerCase() === v.toLowerCase())
          ? t('Já existe um projeto com esse nome.')
          : null,
      ),
  });
  if (!r || r === p.nome) return;
  p.nome = r;
  salvarReg();
  remontar();
}

// Faz uma operação de disco sem que o ciclo de leitura/cópia rode no meio.
async function comPausa(fn) {
  ocupado = true;
  try {
    await esperarLeitura();
    return await fn();
  } finally {
    ocupado = false;
  }
}

async function renomearPastaDe(nome) {
  if (!trabalho || semApi) return;
  avisoSistemas('');
  const origem = origens.find((o) => o.subpasta === nome);
  const r = await perguntar({
    titulo: t('Renomear pasta {nome}', { nome }),
    texto: t('A pasta muda de nome na pasta de trabalho e os links com o nome dela nas notas são ajustados.') + (origem ? ` ${t('A cópia continua ligada à pasta original, que não é alterada.')}` : ''),
    ok: 'Renomear',
    montar: (corpo) => campoNome(corpo, t('Novo nome'), nome, 80, (v) => (nomeDeArquivo(v) ? null : t('Esse nome não serve para pasta.'))),
  });
  if (!r || r === nome) return;
  let novo = null;
  try {
    novo = await comPausa(async () => {
      const n = await renomearPastaNoDisco(trabalho, nome, r);
      if (n === nome) return n;
      if (reg.pastas[nome]) {
        reg.pastas[n] = reg.pastas[nome];
        delete reg.pastas[nome];
        await salvarReg();
      }
      if (origem) {
        await renomearEstado(trabalho, nome, n);
        const nova = origens.map((o) => (o === origem ? { ...o, subpasta: n } : o));
        await guardarOrigens(nova);
        origens = nova;
        delete divergentes[nome];
      }
      const prefixo = `${nome}/`;
      const notas = [...cache.values()].map((x) => ({ ...x, caminho: x.caminho.startsWith(prefixo) ? `${n}/${x.caminho.slice(prefixo.length)}` : x.caminho }));
      await reescreverLinks(
        trabalho,
        notas,
        (alvo) => {
          const segs = alvo.split('/');
          if (segs.length < 2 || segs[0].trim().toLowerCase() !== nome.toLowerCase()) return null;
          return [n, ...segs.slice(1)].join('/');
        },
        undefined,
      ).catch((e) => console.warn('[cerebro] links:', e));
      acompanharCentro((c) => (c.startsWith(prefixo) ? `${n}/${c.slice(prefixo.length)}` : c));
      cache.clear();
      return n;
    });
  } catch (erro) {
    console.warn('[cerebro] renomear pasta:', erro);
    avisoSistemas(MSG_ERRO[erro?.codigo] ?? t('Não consegui renomear a pasta. Tente de novo.'));
    return;
  }
  await ciclo();
  if (grafo?.cerebros.some((c) => c.nome === novo)) cena.irPara(novo);
  avisoSistemas(t('Pasta renomeada para {novo}.', { novo }), true);
}

async function renomearNotaAberta() {
  const no = grafo?.porId.get(abertoId);
  if (!no || no.virtual || semApi || pendeSaida(renomearNotaAberta)) return;
  avisoPainel('');
  const r = await perguntar({
    titulo: t('Renomear nota {nome}', { nome: no.nome }),
    texto: t('O arquivo muda de nome e os links [[assim]] nas outras notas são ajustados.'),
    ok: 'Renomear',
    montar: (corpo) => campoNome(corpo, t('Novo nome'), no.nome, 80, (v) => (nomeDeArquivo(v) ? null : t('Esse nome não serve para arquivo.'))),
  });
  if (!r || r === no.nome) return;
  const antigoId = no.id;
  const mesmoNome = grafo.nos.filter((n) => !n.virtual && n.nome.toLowerCase() === no.nome.toLowerCase()).length;
  let novoId = null;
  let ajustadas = 0;
  try {
    await comPausa(async () => {
      novoId = await renomearNota(trabalho, antigoId, r);
      const novoNome = novoId.split('/').at(-1).replace(/\.md$/i, '');
      const semMd = antigoId.replace(/\.md$/i, '').toLowerCase();
      ajustadas = await reescreverLinks(
        trabalho,
        [...cache.values()],
        (alvo) => {
          const segs = alvo.split('/').map((s) => s.trim());
          const ultimo = segs.at(-1).replace(/\.md$/i, '');
          if (ultimo.toLowerCase() !== no.nome.toLowerCase()) return null;
          // Só o nome: vale se nenhuma outra nota tem o mesmo nome. Com pasta: vale se o caminho bate.
          const certo = segs.length === 1 ? mesmoNome === 1 : semMd.endsWith(segs.join('/').replace(/\.md$/i, '').toLowerCase());
          return certo ? [...segs.slice(0, -1), novoNome].join('/') : null;
        },
        { de: antigoId, para: novoId },
      );
      acompanharCentro((c) => (c === antigoId ? novoId : c));
      cache.clear();
    });
  } catch (erro) {
    console.warn('[cerebro] renomear nota:', erro);
    return avisoPainel(MSG_ERRO[erro?.codigo] ?? t('Não consegui renomear. Tente de novo.'));
  }
  await ciclo();
  if (grafo?.porId.has(novoId)) abrir(novoId);
  avisoPainel(ajustadas ? t('Renomeada. Links ajustados em {notas}.', { notas: plural(ajustadas, 'nota', 'notas') }) : t('Renomeada.'));
}

function iniciarEdicao() {
  const no = grafo?.porId.get(abertoId);
  const nota = no && cache.get(no.id);
  if (!no || no.virtual || !nota || modoEdicao || semApi) return;
  avisoPainel('');
  const area = criarEntrada(2000000, true);
  area.className = 'pedido editor';
  area.value = nota.texto;
  area.setAttribute('aria-label', t('Texto de {nome}', { nome: no.nome }));
  const salvar = Object.assign(document.createElement('button'), { type: 'button', className: 'botao', textContent: t('Salvar') });
  const cancelar = Object.assign(document.createElement('button'), { type: 'button', className: 'botao-sec', textContent: t('Cancelar') });
  const linha = document.createElement('div');
  linha.className = 'editor-botoes';
  linha.append(salvar, cancelar);
  edicao = { id: no.id, original: nota.texto, esperado: nota.modificado, area, salvar };
  modoEdicao = true;
  el.editar.disabled = true;
  el.ligacoes.hidden = true;
  el.texto.replaceChildren(linha, area);
  salvar.addEventListener('click', salvarEdicao);
  cancelar.addEventListener('click', () => pendeSaida(() => sairEdicao(true)) || sairEdicao(true));
  area.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      salvarEdicao();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (!pendeSaida(() => sairEdicao(true))) sairEdicao(true);
    }
  });
  area.focus();
}

function sairEdicao(repintar) {
  modoEdicao = false;
  edicao = null;
  el.editar.disabled = false;
  el.ligacoes.hidden = false;
  if (repintar && grafo?.porId.has(abertoId)) preencherPainel(grafo.porId.get(abertoId));
}

// Avisa o navegador antes de fechar a aba ou recarregar com texto editado e não salvo.
addEventListener('beforeunload', (e) => {
  if (modoEdicao && edicao && edicao.area.value !== edicao.original) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Pergunta antes de largar um texto editado e não salvo.
// Há alterações sem salvar? Pergunta no diálogo do app e, se o usuário descartar, repete a ação (`retomar`). Devolve true enquanto espera.
function pendeSaida(retomar) {
  if (!modoEdicao || edicao.area.value === edicao.original) return false;
  perguntar({
    titulo: t('Descartar as alterações?'),
    texto: t('A nota tem alterações que ainda não foram salvas.'),
    ok: 'Descartar',
    perigo: true,
    montar: () => () => ({ valor: true }),
  }).then((sim) => {
    if (!sim || !modoEdicao) return;
    edicao.area.value = edicao.original;
    retomar();
  });
  return true;
}

async function salvarEdicao() {
  const e = edicao;
  if (!e || e.salvar.disabled) return;
  e.salvar.disabled = true;
  try {
    await comPausa(() => salvarNota(trabalho, e.id, e.area.value, e.esperado));
    sairEdicao(false);
    await ciclo();
    if (grafo?.porId.has(abertoId)) preencherPainel(grafo.porId.get(abertoId));
    avisoPainel(t('Salva.'));
  } catch (erro) {
    console.warn('[cerebro] salvar nota:', erro);
    e.salvar.disabled = false;
    if (erro?.codigo === 'mudou') {
      e.esperado = undefined;
      e.salvar.textContent = t('Sobrescrever');
      return avisoPainel(t('A nota mudou no disco enquanto você editava. Sobrescrever grava o seu texto por cima; Cancelar mostra a versão do disco.'));
    }
    avisoPainel(MSG_ERRO[erro?.codigo] ?? t('Não consegui salvar. Tente de novo.'));
  }
}

el.editar.addEventListener('click', iniciarEdicao);
el.renomear.addEventListener('click', renomearNotaAberta);

// ---- Centro do projeto e mover nota entre pastas
// Os caminhos guardados como centro acompanham renomeações e movimentos.
function acompanharCentro(mapear) {
  let mudou = false;
  for (const p of reg.projetos) {
    const novo = p.centro ? mapear(p.centro) : p.centro;
    if (novo !== p.centro) {
      p.centro = novo;
      mudou = true;
    }
  }
  if (mudou) salvarReg();
}

function projetoDaNota(no) {
  const id = projetoDe(reg, no.cerebro);
  return id === SEM_PROJETO ? null : reg.projetos.find((p) => p.id === id);
}

function alternarCentro() {
  const no = grafo?.porId.get(abertoId);
  const proj = no && !no.virtual && projetoDaNota(no);
  if (!proj || pendeSaida(alternarCentro)) return;
  if (proj.centro === no.id) delete proj.centro;
  else proj.centro = no.id;
  salvarReg();
  remontar();
  avisoPainel(proj.centro ? t('Agora é o centro do projeto {nome}.', { nome: proj.nome }) : t('Voltou ao centro automático (nota com a tag indice).'));
}

function rotuloCentro(no) {
  const proj = projetoDaNota(no);
  el.centro.hidden = !proj || semApi || no.virtual;
  el.centro.textContent = proj?.centro === no.id ? t('Tirar do centro') : t('Centro do projeto');
}

async function moverNotaAberta() {
  const no = grafo?.porId.get(abertoId);
  if (!no || no.virtual || semApi || pendeSaida(moverNotaAberta)) return;
  avisoPainel('');
  const r = await perguntar({
    titulo: t('Mover {nome}', { nome: no.nome }),
    texto: t('Escolha o projeto e a pasta de destino. A nota vai para a raiz da pasta e os links com caminho são ajustados.'),
    ok: 'Mover',
    montar: (corpo) => campoDestino(corpo, no.cerebro),
  });
  if (r === null) return;
  const antigoId = no.id;
  const semMd = antigoId.replace(/\.md$/i, '').toLowerCase();
  let novoId = null;
  let ajustadas = 0;
  try {
    await comPausa(async () => {
      novoId = await moverNota(trabalho, antigoId, r);
      if (novoId === antigoId) return;
      const novoSemMd = novoId.replace(/\.md$/i, '');
      ajustadas = await reescreverLinks(
        trabalho,
        [...cache.values()],
        (alvo) => {
          const segs = alvo.split('/').map((s) => s.trim());
          if (segs.length < 2) return null;
          const sem = segs.join('/').replace(/\.md$/i, '').toLowerCase();
          return semMd.endsWith(sem) ? novoSemMd : null;
        },
        { de: antigoId, para: novoId },
      );
      acompanharCentro((c) => (c === antigoId ? novoId : c));
      cache.clear();
    });
  } catch (erro) {
    console.warn('[cerebro] mover nota:', erro);
    return avisoPainel(MSG_ERRO[erro?.codigo] ?? t('Não consegui mover. Tente de novo.'));
  }
  if (novoId === antigoId) return avisoPainel(t('A nota já está nessa pasta.'));
  await ciclo();
  if (grafo?.porId.has(novoId)) abrir(novoId);
  avisoPainel(ajustadas ? t('Movida. Links ajustados em {notas}.', { notas: plural(ajustadas, 'nota', 'notas') }) : t('Movida.'));
}

el.centro.addEventListener('click', alternarCentro);
el.mover.addEventListener('click', moverNotaAberta);

// ---- Excluir (sempre pede confirmação; só mexe na pasta de trabalho, nunca nas pastas originais)
const confirmar = (titulo, texto, ok = 'Excluir') =>
  perguntar({ titulo, texto, ok, perigo: true, montar: () => () => ({ valor: true }) });

async function excluirNotaAberta() {
  const no = grafo?.porId.get(abertoId);
  if (!no || no.virtual || semApi || pendeSaida(excluirNotaAberta)) return;
  avisoPainel('');
  const sim = await confirmar(t('Excluir {nome}?', { nome: no.nome }), t('O arquivo sai da pasta de trabalho e vai para a Lixeira (Menu), de onde dá para restaurar. Links para ela ficam quebrados.'));
  if (!sim) return;
  try {
    await comPausa(async () => {
      await apagarNota(trabalho, no.id);
      acompanharCentro((c) => (c === no.id ? null : c));
      cache.clear();
    });
  } catch (erro) {
    console.warn('[cerebro] excluir nota:', erro);
    return avisoPainel(MSG_ERRO[erro?.codigo] ?? t('Não consegui excluir. Tente de novo.'));
  }
  await ciclo();
  avisoSistemas(t('Nota {nome} excluída. Para desfazer: Menu, Lixeira.', { nome: no.nome }), true);
}

async function excluirPastaDe(nome) {
  if (!trabalho || semApi) return;
  avisoSistemas('');
  const origem = origens.find((o) => o.subpasta === nome);
  const qtd = grafo?.cerebros.find((c) => c.nome === nome)?.notas ?? 0;
  const sim = await confirmar(
    t('Excluir a pasta {nome}?', { nome }),
    t('A pasta e {notas} saem da pasta de trabalho e vão para a Lixeira (Menu), de onde dá para restaurar.', { notas: plural(qtd, 'nota', 'notas') }) +
      (origem ? ` ${t('A pasta original não é alterada e a cópia automática dela para.')}` : ''),
  );
  if (!sim) return;
  try {
    await comPausa(async () => {
      await apagarPasta(trabalho, nome);
      delete reg.pastas[nome];
      await salvarReg();
      if (origem) {
        await renomearEstado(trabalho, nome, null);
        const nova = origens.filter((o) => o !== origem);
        await guardarOrigens(nova);
        origens = nova;
        delete divergentes[nome];
        semPermissao = semPermissao.filter((id) => id !== origem.id);
      }
      const prefixo = `${nome}/`;
      acompanharCentro((c) => (c.startsWith(prefixo) ? null : c));
      cache.clear();
    });
  } catch (erro) {
    console.warn('[cerebro] excluir pasta:', erro);
    return avisoSistemas(MSG_ERRO[erro?.codigo] ?? t('Não consegui excluir a pasta. Tente de novo.'));
  }
  await ciclo();
  avisoSistemas(t('Pasta {nome} excluída. Para desfazer: Menu, Lixeira.', { nome }), true);
}

// Excluir projeto só desfaz o agrupamento: nenhuma pasta é apagada; elas pedem um novo projeto na faixa do topo.
async function excluirProjeto(g) {
  const sim = await confirmar(
    t('Excluir o projeto {nome}?', { nome: g.nome }),
    t('As {pastas} dele não são apagadas: ficam sem projeto até você escolher outro.', { pastas: plural(g.pastas.length, 'pasta', 'pastas') }),
  );
  if (!sim) return;
  reg.projetos = reg.projetos.filter((p) => p.id !== g.id);
  for (const [pasta, id] of Object.entries(reg.pastas)) if (id === g.id) delete reg.pastas[pasta];
  salvarReg();
  remontar();
}

el.excluir.addEventListener('click', excluirNotaAberta);

// ---- Copiar para a área de transferência (higiene e instruções)
// Caixa editável com um pedido para a IA e o botão que copia o que estiver nela (a pessoa pode ajustar antes).
function caixaDePedido(texto, rotuloCaixa, rotuloBotao, linhas) {
  const caixa = Object.assign(document.createElement('textarea'), {
    className: 'pedido', rows: linhas, value: texto, name: 'pedido', spellcheck: false, autocomplete: 'off',
  });
  caixa.setAttribute('aria-label', rotuloCaixa);
  const copiar = Object.assign(document.createElement('button'), { type: 'button', className: 'botao', textContent: rotuloBotao });
  copiar.setAttribute('aria-live', 'polite'); // anuncia "Copiado" para leitor de tela
  copiar.addEventListener('click', () => copiarTexto(copiar, caixa.value, rotuloBotao, () => caixa.select()));
  return [copiar, caixa];
}

async function copiarTexto(botao, texto, rotulo, aoFalhar) {
  try {
    await navigator.clipboard.writeText(texto);
    botao.textContent = t('Copiado');
  } catch {
    aoFalhar?.();
    botao.textContent = t('Use Ctrl+C');
  }
  setTimeout(() => (botao.textContent = rotulo), 2500);
}

// Pedido para a IA: genérico, sem nomes de pastas ou notas da pessoa (o texto vai para um serviço externo).
function instrucoesIA() {
  return promptIA;
}

el.instrucoes.addEventListener('click', () => abrirAjuda());
el.conectarIa.addEventListener('click', () => abrirAjuda(true));

// ---- Higiene: só aponta. Quem limpa é a IA, a partir do pedido copiado.
function achados() {
  const notas = grafo.nos;
  const vazias = notas.filter((n) => n.vazia);
  const quebrados = notas.filter((n) => n.quebrados.length);
  const soltas = notas.filter(
    (n) => !n.vazia && !n.saem.size && !n.entram.size && semAcento(n.rel[0]) !== 'diario' && n.rel.length > 0,
  );
  return { vazias, quebrados, soltas, lixo };
}

// Pedido de revisão para a IA: texto fixo; a IA procura as falhas sozinha (nenhum nome ou caminho da pessoa sai do computador).
const pedidoDeHigiene = () => promptRevisao;

function secao(titulo, itens, criarItem) {
  const frag = document.createDocumentFragment();
  const h = document.createElement('h3');
  h.textContent = `${titulo} (${itens.length})`;
  frag.append(h);
  if (!itens.length) {
    const p = document.createElement('p');
    p.className = 'vazio';
    p.textContent = t('Nada aqui.');
    frag.append(p);
    return frag;
  }
  const ul = document.createElement('ul');
  ul.className = 'lista-higiene';
  ul.append(...itens.map(criarItem));
  frag.append(ul);
  return frag;
}

function itemNota(no, detalhe) {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = no.nome;
  b.title = no.id;
  b.addEventListener('click', () => abrir(no.id));
  li.append(b);
  if (detalhe) {
    const span = document.createElement('span');
    span.className = 'detalhe';
    span.textContent = detalhe;
    li.append(span);
  }
  return li;
}

function preencherHigiene() {
  const a = achados();
  const total = a.vazias.length + a.quebrados.length + a.soltas.length + a.lixo.length;
  el.caminho.textContent = t('Pasta de trabalho inteira');
  el.titulo.textContent = t('Revisão da pasta');
  el.editar.hidden = el.renomear.hidden = el.mover.hidden = el.centro.hidden = el.excluir.hidden = el.baixar.hidden = true;
  el.tags.replaceChildren();
  el.ligacoes.hidden = true;

  const intro = document.createElement('p');
  intro.textContent = total
    ? t('O que precisa de cuidado aparece aceso no mapa. A página não apaga nada: copie o pedido e cole para a sua IA.')
    : t('Pasta limpa pelos critérios da página. Para uma revisão mais completa, copie o pedido e cole para a sua IA.');
  const conteudo = [intro];

  conteudo.push(...caixaDePedido(pedidoDeHigiene(), t('Pedido de revisão para a IA'), t('Copiar pedido'), 8));

  conteudo.push(
    secao(t('Notas vazias'), a.vazias, (n) => itemNota(n)),
    secao(t('Links para notas que não existem'), a.quebrados, (n) =>
      itemNota(n, n.quebrados.map((q) => `[[${q}]]`).join(', ')),
    ),
    secao(t('Pastas de lixo'), a.lixo, (caminho) => {
      const li = document.createElement('li');
      li.className = 'detalhe';
      li.textContent = caminho;
      return li;
    }),
    secao(t('Notas sem nenhuma ligação'), a.soltas, (n) => itemNota(n)),
  );
  el.texto.replaceChildren(...conteudo);
  cena.buscar(new Set([...a.vazias, ...a.quebrados, ...a.soltas].map((n) => n.id)));
}

function abrirHigiene() {
  if (!grafo || pendeSaida(abrirHigiene)) return;
  if (!el.painel.contains(document.activeElement)) origemFoco = document.activeElement;
  sairDosModos();
  abertoId = null;
  cena.soltar();
  modoHigiene = true;
  preencherHigiene();
  el.painel.querySelector('.painel-corpo').scrollTop = 0;
  el.painel.classList.add('aberto');
  el.painel.setAttribute('aria-hidden', 'false');
  marcarPainel();
  $('#fechar').focus({ preventScroll: true });
}

function sairDaHigiene() {
  modoHigiene = false;
  el.ligacoes.hidden = false;
  buscar();
}

el.higiene.addEventListener('click', abrirHigiene);

// ---- Como funciona: explicação no painel lateral
function sairDaAjuda() {
  modoAjuda = false;
  el.ligacoes.hidden = false;
}

function sairDosModos() {
  if (modoEdicao) sairEdicao(false);
  if (modoHigiene) sairDaHigiene();
  if (modoAjuda) sairDaAjuda();
}

function preencherAjuda() {
  const h = (texto) => Object.assign(document.createElement('h3'), { textContent: texto });
  const p = (texto) => Object.assign(document.createElement('p'), { textContent: texto });
  el.caminho.textContent = 'Singularidade';
  el.titulo.textContent = t('Como funciona');
  el.editar.hidden = el.renomear.hidden = el.mover.hidden = el.centro.hidden = el.excluir.hidden = el.baixar.hidden = true;
  el.tags.replaceChildren();
  el.ligacoes.hidden = true;

  if (leitura) {
    el.texto.replaceChildren(
      h(t('O que é')),
      p(t('Um mapa 3D de notas em Markdown. Cada projeto é um buraco negro, cada pasta gira em volta dele e cada nota é uma estrela ou planeta; os links [[assim]] viram linhas entre elas. Esta versão é só de leitura.')),
      h(t('Usar o mapa')),
      p(t('Arraste para girar, role para aproximar e clique numa nota para ler. Segure o clique da rodinha e arraste para andar. A tecla / abre a busca. Modo TV passa sozinho de projeto em projeto; Esc sai.')),
      h(t('Baixar')),
      p(t('Abra uma nota e use Baixar .md para guardar o arquivo.')),
    );
    return;
  }

  const [copiar, caixa] = caixaDePedido(instrucoesIA(), t('Instruções para a IA'), t('Copiar instruções para a IA'), 12);

  el.texto.replaceChildren(
    h(t('O que é')),
    p(t('Um mapa 3D das suas notas em Markdown. Cada nota é uma estrela ou um planeta, e os links [[assim]] viram linhas entre elas.')),
    h(t('Projetos e pastas')),
    p(t('A pasta de trabalho é a pasta do seu computador que você escolhe para guardar as notas. Cada pasta que você adiciona é copiada para uma subpasta dela e vira uma pasta no mapa. Cada projeto é um buraco negro, e as pastas dele giram em volta, puxadas de leve.')),
    p(t('Na lista Projetos e pastas, arraste uma pasta para outro projeto (ou use Mover). Ir leva até o projeto ou a pasta e o x para de copiar (nada é apagado). As pastas originais só são lidas, nunca alteradas.')),
    h(t('Suas notas')),
    p(t('Nova nota escreve uma nota, Importar nota traz arquivos .md seus, Criar pasta nova cria uma pasta vazia e Adicionar pasta existente copia uma pasta do seu computador. Em todos você escolhe o projeto e a pasta. Tudo é gravado na pasta de trabalho.')),
    h(t('Usar o mapa')),
    p(t('Arraste para girar, role para aproximar e clique numa nota para ler. Segure o clique da rodinha e arraste para andar pelo espaço. Modo TV passa sozinho de projeto em projeto e de pasta em pasta; Esc sai. A tecla / abre a busca. Esc fecha a nota ou volta à visão geral.')),
    h(t('Com uma IA')),
    p(t('Uma IA conectada à pasta de trabalho pode criar arquivos .md nas subpastas. Em até 10 segundos a nota nova aparece no mapa. Se ela criar uma pasta nova, uma faixa no topo pede o projeto dela. Abra a IA dentro da pasta de trabalho, troque [ESCREVA AQUI] pela tarefa e copie as instruções para ela.')),
    copiar,
    caixa,
    h(t('Desempenho')),
    p(t('No computador mais fraco, use Modo leve: há menos estrelas no céu, menos partículas caindo no buraco negro e menos estrelas pulsando, e o buraco negro e o desfoque ficam menos nítidos para ganhar FPS. Para voltar a tudo, use Modo desempenho.')),
    h(t('Compartilhar')),
    p(t('Para mandar a alguém sem as suas notas, envie só o singularidade.html, nunca a pasta de trabalho. Para mostrar notas escolhidas, use Exportar para compartilhar: gera um arquivo só de leitura, que dá para publicar num site (GitHub Pages, Netlify). Quem abre vê o mapa e baixa as notas, sem editar. Para exigir login, ponha o site atrás de uma senha ou de acesso por e-mail (Cloudflare Access, Netlify).')),
    h(t('Se algo for excluído sem querer')),
    p(t('Excluir não apaga de vez: a nota ou pasta vai para a Lixeira no Menu, e dá para restaurar.')),
  );
}

// ---- Conectar minha IA: a pessoa escolhe a ferramenta e copia o pedido que faz a IA usar a pasta como memória
const FERRAMENTAS = [
  { id: 'antigravity', nome: 'Antigravity', ia: 'Gemini', arquivo: 'GEMINI.md', onde: () => t('Gemini · no editor Antigravity') },
  { id: 'claude-code', nome: 'Claude Code', ia: 'Claude', arquivo: 'CLAUDE.md', onde: () => t('Claude · na CLI ou no VS Code') },
  { id: 'codex', nome: 'Codex', ia: 'GPT', arquivo: 'AGENTS.md', onde: () => t('GPT · na CLI ou no VS Code') },
  { id: 'cursor', nome: 'Cursor', ia: 'Grok', arquivo: 'AGENTS.md', onde: () => t('Grok e outros · no editor Cursor') },
];
let ferramentaIA = 'claude-code';

function preencherConectarIA() {
  const h = (texto) => Object.assign(document.createElement('h3'), { textContent: texto });
  const p = (texto) => Object.assign(document.createElement('p'), { textContent: texto });
  el.caminho.textContent = 'Singularidade';
  el.titulo.textContent = t('Conectar minha IA');
  el.editar.hidden = el.renomear.hidden = el.mover.hidden = el.centro.hidden = el.excluir.hidden = el.baixar.hidden = true;
  el.tags.replaceChildren();
  el.ligacoes.hidden = true;

  const atual = () => FERRAMENTAS.find((f) => f.id === ferramentaIA);
  const [copiar, caixa] = caixaDePedido('', t('Pedido de memória para a IA'), t('Copiar o texto'), 14);
  const atualizar = () => {
    const f = atual();
    caixa.value = promptCerebro(f.ia, f.arquivo);
    for (const b of cartoes.children) b.setAttribute('aria-pressed', String(b.dataset.id === f.id));
  };
  const cartoes = Object.assign(document.createElement('div'), { className: 'cartoes-ia', role: 'group' });
  cartoes.setAttribute('aria-label', t('Qual ferramenta de IA você usa?'));
  for (const f of FERRAMENTAS) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'cartao-ia' });
    b.dataset.id = f.id;
    b.append(document.createTextNode(f.nome), Object.assign(document.createElement('small'), { textContent: f.onde() }));
    b.addEventListener('click', () => {
      ferramentaIA = f.id;
      atualizar();
    });
    cartoes.append(b);
  }
  atualizar();

  el.texto.replaceChildren(
    p(t('Copie o texto e cole na sua IA, aberta dentro da pasta de trabalho. Ela passa a usar a pasta como memória: lê ao começar, grava o que aprendeu e pergunta quando tiver dúvida de projeto. Nada é enviado: o texto só vai para a área de transferência.')),
    h(t('Qual ferramenta de IA você usa?')),
    cartoes,
    copiar,
    caixa,
  );
}

function abrirAjuda(ia = false) {
  if (pendeSaida(() => abrirAjuda(ia))) return;
  if (!el.painel.contains(document.activeElement)) origemFoco = document.activeElement;
  sairDosModos();
  abertoId = null;
  cena.soltar();
  modoAjuda = true;
  if (ia === true) preencherConectarIA();
  else preencherAjuda();
  el.painel.querySelector('.painel-corpo').scrollTop = 0;
  el.painel.classList.add('aberto');
  el.painel.setAttribute('aria-hidden', 'false');
  marcarPainel();
  $('#fechar').focus({ preventScroll: true });
}

// ---- Modo TV: a câmera passa sozinha de projeto em projeto e de pasta em pasta
let tv = null; // { i, relogio } enquanto ligado
const PAUSA_PROJETO = 9000;
const PAUSA_PASTA = 7000;

// Roteiro do momento (o mapa pode mudar enquanto passa): cada projeto, seguido das pastas dele que têm nota.
function roteiroTV() {
  const notas = new Map((grafo?.cerebros ?? []).map((c) => [c.nome, c.notas]));
  const passos = [];
  for (const p of grafo?.projetos ?? []) {
    const pastas = p.cerebros.filter((n) => notas.get(n) > 0);
    if (!pastas.length) continue;
    passos.push({ alvo: `projeto:${p.id}`, titulo: p.nome, detalhe: plural(pastas.length, 'pasta', 'pastas'), tempo: PAUSA_PROJETO });
    for (const n of pastas) passos.push({ alvo: n, titulo: n, detalhe: `${plural(notas.get(n), 'nota', 'notas')} · ${t('projeto {nome}', { nome: p.nome })}`, tempo: PAUSA_PASTA });
  }
  return passos;
}

function passoTV() {
  if (!tv) return;
  const passos = roteiroTV();
  if (!passos.length) return sairTV();
  tv.i = (tv.i + 1) % passos.length;
  const p = passos[tv.i];
  cena.irPara(p.alvo);
  el.tvRotulo.replaceChildren(document.createTextNode(p.titulo), Object.assign(document.createElement('small'), { textContent: p.detalhe }));
  tv.relogio = setTimeout(passoTV, p.tempo);
}

function entrarTV() {
  if (tv || !grafo || !roteiroTV().length || pendeSaida(entrarTV)) return;
  if (lateralAberto()) fechar();
  tv = { i: -1, relogio: null };
  document.body.classList.add('modo-tv');
  el.tvBarra.hidden = false;
  document.documentElement.requestFullscreen?.().catch(() => {});
  passoTV();
  el.tvSair.focus({ preventScroll: true });
}

function sairTV() {
  if (!tv) return;
  clearTimeout(tv.relogio);
  tv = null;
  document.body.classList.remove('modo-tv');
  el.tvBarra.hidden = true;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  cena.verTudo();
  el.menuBtn.focus({ preventScroll: true });
}

el.tv.addEventListener('click', entrarTV);
el.tvSair.addEventListener('click', sairTV);
// Saiu da tela cheia pelo navegador (Esc nativo): sai do modo TV também.
document.addEventListener('fullscreenchange', () => {
  if (tv && !document.fullscreenElement) sairTV();
});

// ---- Menu da barra de baixo: todas as opções, em ordem alfabética
const itensDoMenu = () => [...el.menu.children].filter((b) => !b.hidden);
function abrirMenu() {
  el.menu.append(...[...el.menu.children].sort((a, b) => a.textContent.localeCompare(b.textContent, 'pt-BR')));
  el.menu.hidden = false;
  el.menuBtn.setAttribute('aria-expanded', 'true');
}
function fecharMenu(devolverFoco = false) {
  if (el.menu.hidden) return;
  el.menu.hidden = true;
  el.menuBtn.setAttribute('aria-expanded', 'false');
  if (devolverFoco) el.menuBtn.focus({ preventScroll: true });
}
el.menuBtn.addEventListener('click', () => {
  if (!el.menu.hidden) return fecharMenu();
  abrirMenu();
  itensDoMenu()[0]?.focus({ preventScroll: true });
});
el.menu.addEventListener('click', (e) => {
  if (e.target.closest('button')) fecharMenu();
});
document.addEventListener('pointerdown', (e) => {
  if (!el.menu.hidden && !el.menu.contains(e.target) && !el.menuBtn.contains(e.target)) fecharMenu();
});
for (const alvo of [el.menu, el.menuBtn]) {
  alvo.addEventListener('keydown', (e) => {
    if (el.menu.hidden && alvo === el.menuBtn && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      abrirMenu();
      return itensDoMenu()[0]?.focus({ preventScroll: true });
    }
    if (el.menu.hidden) return;
    const itens = itensDoMenu();
    const i = itens.indexOf(document.activeElement);
    const ir = { ArrowDown: (i + 1) % itens.length, ArrowUp: (i <= 0 ? itens.length : i) - 1, Home: 0, End: itens.length - 1 }[e.key];
    if (ir !== undefined) {
      e.preventDefault();
      itens[ir]?.focus({ preventScroll: true });
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      fecharMenu(true);
    } else if (e.key === 'Tab') {
      fecharMenu();
    }
  });
}

// ---- Modo 2D (tecla M) e lista de notas por data (tecla L)
function alternarMapa2D() {
  if (tv || !grafo) return;
  if (lateralAberto()) fechar();
  const ligado = cena.mapa2D();
  el.mapa2d.textContent = ligado ? t('Modo 3D (M)') : t('Modo 2D (M)');
  $('#palco').setAttribute('aria-label', t('{vista} das suas notas. Para navegar pelo teclado, use a busca (tecla /) ou a lista de notas (tecla L).', { vista: ligado ? t('Vista 2D') : t('Vista 3D') }));
  el.estado.textContent = textoEstado();
}
el.mapa2d.addEventListener('click', alternarMapa2D);

async function abrirListaNotas() {
  if (!grafo || tv) return;
  const nos = grafo.nos.filter((n) => !n.virtual).sort((a, b) => (b.quando || 0) - (a.quando || 0));
  let escolhida = null;
  await perguntar({
    titulo: t('Lista de notas'),
    texto: t('Da mais recente para a mais antiga. Clique para abrir.'),
    ok: 'Fechar',
    semCancelar: true,
    montar: (corpo) => {
      const lista = document.createElement('ul');
      lista.className = 'lista-lixeira lista-notas';
      lista.append(
        ...nos.map((n) => {
          const li = document.createElement('li');
          const b = Object.assign(document.createElement('button'), { type: 'button', className: 'botao-sec', textContent: n.nome, title: n.id });
          b.addEventListener('click', () => {
            escolhida = n.id;
            el.dlg.close('ok');
          });
          const quando = Object.assign(document.createElement('small'), { textContent: `${n.cerebro}${n.quando ? `, ${idadeCurta(n.quando)}` : ''}` });
          li.append(b, quando);
          return li;
        }),
      );
      corpo.append(lista);
      return () => ({ valor: true });
    },
  });
  if (escolhida) abrir(escolhida);
}
el.listaNotas.addEventListener('click', abrirListaNotas);

// ---- Como funciona sempre à vista na barra
el.ajudaBarra.addEventListener('click', () => abrirAjuda());
document.getElementById('portao-ajuda').addEventListener('click', () => abrirAjuda());
document.getElementById('portao-ia').addEventListener('click', () => abrirAjuda(true));

// ---- Exemplo (sem pasta) e baixar uma nota
el.demo.addEventListener('click', () => {
  iniciarLeitura({ ...DEMO, quando: null });
  document.getElementById('demo-aviso').hidden = false; // só no exemplo aberto pela tela inicial: dá o caminho de volta às opções
});
document.getElementById('demo-voltar').addEventListener('click', () => location.reload());

function baixarArquivo(nome, texto, tipo) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

el.baixar.addEventListener('click', () => {
  const no = grafo?.porId.get(abertoId);
  const nota = no && notasAtuais.find((n) => n.caminho === no.id);
  if (!nota) return avisoPainel(t('Não consegui achar o texto dessa nota.'));
  baixarArquivo(no.id.split('/').at(-1), nota.texto, 'text/markdown;charset=utf-8');
});

// ---- Lixeira: notas e pastas excluídas, com restaurar
async function abrirLixeira() {
  if (!trabalho || semApi) return;
  await perguntar({
    titulo: t('Lixeira'),
    texto: t('O que você exclui fica aqui até esvaziar. Restaurar devolve ao lugar de origem (uma pasta restaurada pede o projeto de novo).'),
    ok: 'Fechar',
    semCancelar: true,
    montar: (corpo) => {
      const lista = document.createElement('ul');
      lista.className = 'lista-lixeira';
      const vazio = Object.assign(document.createElement('p'), { className: 'dlg-lixeira-vazio', textContent: t('A lixeira está vazia.') });
      const esvaziar = Object.assign(document.createElement('button'), { type: 'button', className: 'botao-sec perigo dlg-extra', textContent: t('Esvaziar a lixeira') });
      let armado = false;
      const desenhar = async () => {
        let itens = [];
        try {
          itens = await listarLixeira(trabalho);
        } catch (erro) {
          console.warn('[cerebro] lixeira:', erro);
        }
        lista.replaceChildren(
          ...itens.map((it) => {
            const li = document.createElement('li');
            const txt = document.createElement('span');
            txt.textContent = `${it.pasta ? t('Pasta') : t('Nota')} ${it.caminho}`;
            const quando = Object.assign(document.createElement('small'), { textContent: it.quando ? new Date(it.quando).toLocaleString(LOCAL) : '' });
            txt.append(quando);
            const b = Object.assign(document.createElement('button'), { type: 'button', className: 'botao-sec', textContent: t('Restaurar') });
            b.addEventListener('click', async () => {
              b.disabled = true;
              el.dlgErro.textContent = '';
              try {
                await comPausa(async () => {
                  await restaurarDaLixeira(trabalho, it.id);
                  cache.clear();
                });
                await ciclo();
              } catch (erro) {
                console.warn('[cerebro] restaurar:', erro);
                el.dlgErro.textContent = erro?.codigo === 'existe' ? t('Já existe algo com esse nome no lugar de origem. Renomeie ou exclua antes de restaurar.') : t('Não consegui restaurar. Tente de novo.');
              }
              desenhar();
            });
            li.append(txt, b);
            return li;
          }),
        );
        vazio.hidden = itens.length > 0;
        esvaziar.hidden = !itens.length;
      };
      esvaziar.addEventListener('click', async () => {
        if (!armado) {
          armado = true;
          esvaziar.textContent = t('Clique de novo: apaga de vez, sem volta');
          return;
        }
        armado = false;
        esvaziar.textContent = t('Esvaziar a lixeira');
        await comPausa(() => esvaziarLixeira(trabalho));
        desenhar();
      });
      corpo.append(lista, vazio, esvaziar);
      desenhar();
      return () => ({ valor: true });
    },
  });
}
el.lixeira.addEventListener('click', abrirLixeira);

// ---- Exportar: arquivo único, só de leitura, com as pastas escolhidas e baixar .md
async function exportar() {
  if (!grafo || semApi || !trabalho) return;
  const nomeProjeto = (pasta) => reg.projetos.find((p) => p.id === projetoDe(reg, pasta))?.nome ?? NOME_SEM_PROJETO;
  const escolhidas = await perguntar({
    titulo: t('Exportar para compartilhar'),
    texto: t('Gera um arquivo só de leitura com as pastas marcadas: quem abrir vê o mapa e baixa as notas, sem editar nada. Quem tiver o arquivo lê tudo que você marcar, então não inclua senhas nem dados pessoais.'),
    ok: t('Gerar arquivo'),
    montar: (corpo) => {
      const todas = Object.assign(document.createElement('input'), { type: 'checkbox' });
      const rotuloTodas = document.createElement('label');
      rotuloTodas.className = 'dlg-marca dlg-marca-tudo';
      rotuloTodas.append(todas, ` ${t('Selecionar tudo')}`);
      corpo.append(rotuloTodas);
      const caixas = grafo.cerebros.map((c) => {
        const cb = Object.assign(document.createElement('input'), { type: 'checkbox', value: c.nome });
        const rotulo = document.createElement('label');
        rotulo.className = 'dlg-marca';
        rotulo.append(cb, ` ${c.nome} (${plural(c.notas, 'nota', 'notas')}), ${t('projeto {nome}', { nome: nomeProjeto(c.nome) })}`);
        corpo.append(rotulo);
        cb.addEventListener('change', () => {
          todas.checked = caixas.every((x) => x.checked);
          todas.indeterminate = !todas.checked && caixas.some((x) => x.checked);
        });
        return cb;
      });
      todas.addEventListener('change', () => {
        todas.indeterminate = false;
        for (const c of caixas) c.checked = todas.checked;
      });
      return () => {
        const nomes = caixas.filter((c) => c.checked).map((c) => c.value);
        return nomes.length ? { valor: nomes } : { erro: t('Marque ao menos uma pasta.') };
      };
    },
  });
  if (!escolhidas) return;
  const sel = new Set(escolhidas);
  const pastaDe = (caminho) => (caminho.includes('/') ? caminho.split('/')[0] : SOLTAS);
  const notas = notasAtuais.filter((n) => sel.has(pastaDe(n.caminho))).map((n) => ({ caminho: n.caminho, texto: n.texto, modificado: n.quando ?? n.modificado }));
  const projetos = reg.projetos
    .filter((p) => escolhidas.some((s) => reg.pastas[s] === p.id))
    .map((p) => ({ id: p.id, nome: p.nome, centro: p.centro && sel.has(pastaDe(p.centro)) ? p.centro : undefined }));
  const pastas = Object.fromEntries(Object.entries(reg.pastas).filter(([nome]) => sel.has(nome)));
  const dados = JSON.stringify({ reg: { projetos, pastas }, notas, quando: new Date().toISOString() }).replace(/</g, '\\u003c');
  const i = HTML_ORIGINAL.indexOf('<script>');
  if (i < 0) return avisoSistemas(t('Não consegui montar o arquivo.'));
  const html = `${HTML_ORIGINAL.slice(0, i)}<script id="dados" type="application/json">${dados}</script>${HTML_ORIGINAL.slice(i)}`;
  baixarArquivo('singularidade-compartilhar.html', html, 'text/html;charset=utf-8');
  avisoSistemas(t('Arquivo gerado com {notas}. Publique em um site para virar link.', { notas: plural(notas.length, 'nota', 'notas') }), true);
}
el.exportar.addEventListener('click', exportar);

// Movimento contínuo precisa de um jeito de parar (diretriz de acessibilidade).
let pausado = cena.calmo;
el.pausar.hidden = cena.calmo;
el.pausar.addEventListener('click', () => {
  pausado = !pausado;
  cena.pausar(pausado);
  el.pausar.textContent = pausado ? t('Retomar movimento') : t('Pausar movimento');
});

// Modo leve: para computador mais fraco ou para economizar bateria.
const mostrarLeve = () => (el.leve.textContent = cena.leve ? t('Modo desempenho') : t('Modo leve'));
mostrarLeve();
el.leve.addEventListener('click', () => {
  cena.definirLeve(!cena.leve);
  mostrarLeve();
});

// ---- Medidor de FPS (perto da assinatura) e aviso de tela lenta
{
  const medidor = $('#fps');
  const aviso = $('#fps-aviso');
  const textoAviso = $('#fps-texto');
  const botaoLeve = $('#fps-leve');
  let quadros = 0;
  let t0 = performance.now();
  let lentas = 0;
  let rapidas = 0;
  const contar = (agora) => {
    quadros++;
    if (agora - t0 >= 500) {
      if (document.visibilityState === 'visible' && !tv && agora - t0 < 1500) {
        const fps = Math.round((quadros * 1000) / (agora - t0));
        medidor.textContent = `${fps} FPS`;
        medidor.className = `fps ${fps >= 50 ? 'ok' : fps >= 30 ? 'medio' : 'baixo'}`;
        lentas = fps < 30 ? lentas + 1 : 0;
        rapidas = fps >= 40 ? rapidas + 1 : 0;
        if (lentas >= 4) {
          // 2 s seguidos abaixo de 30
          botaoLeve.hidden = cena.leve;
          textoAviso.textContent = cena.leve
            ? t('Tela lenta ({fps} FPS) mesmo no modo leve. Feche outras abas ou use Pausar movimento.', { fps })
            : t('Tela lenta ({fps} FPS). O modo leve melhora.', { fps });
          aviso.hidden = false;
        } else if (rapidas >= 4) aviso.hidden = true;
      } else {
        lentas = rapidas = 0;
      }
      quadros = 0;
      t0 = agora;
    }
    requestAnimationFrame(contar);
  };
  requestAnimationFrame(contar);
  botaoLeve.addEventListener('click', () => {
    cena.definirLeve(true);
    mostrarLeve();
    aviso.hidden = true;
    lentas = 0;
  });
}

// ---- Busca
const MAX_RESULTADOS = 8;
let sugestoes = []; // notas mostradas na lista embaixo do campo
let ativa = -1; // posição escolhida com as setas

// Letras de q aparecem em ordem dentro do texto (tolera letra faltando: "fnanças" acha "Finanças").
function emSequencia(texto, q) {
  let i = 0;
  for (const c of texto) if (c === q[i] && ++i === q.length) return true;
  return false;
}

// Quanto menor, mais parecido: começa com, palavra começa com, contém, em sequência, só no caminho ou texto.
function pontuar(no, q) {
  const nome = semAcento(no.nome);
  if (nome.startsWith(q)) return 0;
  if (nome.split(/[\s\-_.]+/).some((p) => p.startsWith(q))) return 1;
  if (nome.includes(q)) return 2;
  if (q.length >= 3 && emSequencia(nome, q)) return 3;
  return no.busca.includes(q) ? 4 : -1;
}

function mostrarSugestoes(nos) {
  const idAtiva = sugestoes[ativa]?.id;
  sugestoes = nos;
  ativa = Math.max(-1, nos.findIndex((n) => n.id === idAtiva));
  const aberta = nos.length > 0 && document.activeElement === el.busca;
  el.resultados.hidden = !aberta;
  el.busca.setAttribute('aria-expanded', String(aberta));
  el.resultados.replaceChildren(
    ...nos.map((no, i) => {
      const li = document.createElement('li');
      li.id = `res-${i}`;
      li.setAttribute('role', 'option');
      li.title = no.id;
      const nome = document.createElement('span');
      nome.className = 'nome';
      nome.textContent = no.nome;
      const local = document.createElement('span');
      local.className = 'local';
      const pasta = no.rel.length > 1 ? no.rel.at(-2) : null; // pasta de dentro, sem repetir o cérebro
      local.textContent = [no.cerebro, pasta].filter((p, k, a) => p && a.indexOf(p) === k).join(' / ');
      li.append(nome, local);
      li.addEventListener('click', () => abrir(no.id));
      return li;
    }),
  );
  marcarAtiva();
}

function marcarAtiva() {
  [...el.resultados.children].forEach((li, i) => {
    li.classList.toggle('ativo', i === ativa);
    li.setAttribute('aria-selected', String(i === ativa));
  });
  if (ativa >= 0) {
    el.busca.setAttribute('aria-activedescendant', `res-${ativa}`);
    el.resultados.children[ativa].scrollIntoView({ block: 'nearest' });
  } else {
    el.busca.removeAttribute('aria-activedescendant');
  }
}

function buscar() {
  const q = semAcento(el.busca.value.trim());
  if (!q || !grafo) {
    cena.buscar(null);
    el.contagem.textContent = '';
    mostrarSugestoes([]);
    return [];
  }
  const achadas = [];
  for (const no of grafo.porId.values()) {
    const p = pontuar(no, q);
    if (p >= 0) achadas.push({ no, p });
  }
  achadas.sort((a, b) => a.p - b.p || grau(b.no) - grau(a.no));
  const nos = achadas.map((a) => a.no);
  cena.buscar(new Set(nos.map((n) => n.id)), nos.filter((n) => !n.virtual).map((n) => n.id));
  el.contagem.textContent = plural(nos.length, 'nota', 'notas');
  mostrarSugestoes(nos.filter((n) => !n.virtual).slice(0, MAX_RESULTADOS));
  return nos;
}

el.busca.addEventListener('input', buscar);
el.busca.addEventListener('focus', () => {
  if (el.busca.value) buscar();
});
el.busca.addEventListener('blur', () => {
  el.resultados.hidden = true;
  el.busca.setAttribute('aria-expanded', 'false');
});
// Clicar na lista não pode tirar o foco do campo antes do clique valer.
el.resultados.addEventListener('mousedown', (e) => e.preventDefault());
el.busca.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!sugestoes.length) return;
    e.preventDefault();
    el.resultados.hidden = false;
    const passo = e.key === 'ArrowDown' ? 1 : -1;
    ativa = (ativa + passo + sugestoes.length + (ativa < 0 && passo < 0 ? 1 : 0)) % sugestoes.length;
    marcarAtiva();
  } else if (e.key === 'Enter') {
    // Sem isto o Enter seguinte cai no botão Fechar (o foco vai para ele em abrir) e fecha o painel na hora.
    e.preventDefault();
    const nota = sugestoes[ativa] ?? sugestoes[0];
    if (nota) abrir(nota.id);
  } else if (e.key === 'Escape') {
    el.busca.value = '';
    buscar();
    el.busca.blur();
  }
});

addEventListener('keydown', (e) => {
  if (tv && e.key === 'Escape') {
    e.preventDefault();
    return sairTV();
  }
  const ativo = document.activeElement;
  const digitando = ['INPUT', 'TEXTAREA', 'SELECT'].includes(ativo?.tagName) || ativo?.isContentEditable;
  const teclaSolta = !e.ctrlKey && !e.metaKey && !e.altKey;
  if ((e.key === 'm' || e.key === 'M') && !digitando && !modalAberto() && teclaSolta) {
    alternarMapa2D();
  } else if ((e.key === 'l' || e.key === 'L') && !digitando && !modalAberto() && teclaSolta) {
    abrirListaNotas();
  } else if (e.key === '/' && !digitando && !el.busca.disabled && !modalAberto() && teclaSolta) {
    e.preventDefault();
    el.busca.focus();
  } else if (e.key === 'Escape' && !digitando && !modalAberto()) {
    if (lateralAberto()) fechar();
    else if (cena.cerebroAtual) cena.verTudo();
  }
});

// ---- Legenda (cores vêm da cena, um só lugar)
const LEGENDA = [
  [t('Índice: buraco negro do projeto'), '#ffd28a'],
  [t('Estrela vermelha: muito ligada (a maior)'), hex(TIPOS_ESTRELA.vermelha.cor)],
  [t('Estrela amarela: ligações médias'), hex(TIPOS_ESTRELA.amarela.cor)],
  [t('Estrela azul: poucas ligações (a menor)'), hex(TIPOS_ESTRELA.azul.cor)],
  [t('Nota parada há meses: esfria e escurece'), '#6a2a3c'],
  [t('Projetos'), hex(COR_REGIAO.projetos)],
  [t('Diário'), hex(COR_REGIAO.diario)],
  [t('Compartilhado'), hex(COR_REGIAO.compartilhado)],
  [t('Sistema'), hex(COR_REGIAO.sistema)],
];
el.legenda.replaceChildren(
  ...LEGENDA.map(([nome, cor]) => {
    const li = document.createElement('li');
    const ponto = document.createElement('span');
    ponto.className = 'ponto';
    ponto.style.setProperty('--c', cor);
    li.append(ponto, nome);
    return li;
  }),
);

// Assinatura digitada, letra por letra (sem movimento se a pessoa pediu menos animação).
{
  const alvo = $('#assinatura');
  const texto = 'by r1g0d';
  if (cena.calmo) alvo.textContent = texto;
  else {
    let i = 0;
    const digitar = () => {
      alvo.textContent = texto.slice(0, ++i);
      if (i < texto.length) setTimeout(digitar, 140);
    };
    setTimeout(digitar, 900);
  }
}

iniciar();
