// Cena 3D: nuvem de partículas em forma de cérebro, estrelas, planetas em órbita, links e pulsos.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { grau } from './grafo.js';
import { SEM_PROJETO, NOME_SEM_PROJETO } from './projetos.js';
import { criarSingularidades, HORIZONTE, DISCO_FORA } from './singularidade.js';
import { criarEspaco } from './espaco.js';

// Meio do mundo: o único buraco negro, ou o centro do anel de buracos negros (um por cérebro).
const CENTRO = new THREE.Vector3(0, 6, 0);
// Cada projeto é um buraco negro; os cérebros (pastas) dele orbitam numa elipse (o buraco fica num foco): ora chegam
// perto, ora se afastam, como se fossem puxados de leve. Cinco cérebros por anel; cada anel afasta mais 300.
const ORBITA = 440;
const EXCENTRICIDADE = 0.16;
const POR_ANEL = 5;
// Escala do cérebro e das âncoras: mais espaço entre os sistemas.
const ESCALA = 1.5;

const COR = { fundo: 0x04030c, ambar: 0xffb547 };
// Três tipos de estrela, como no céu de verdade: gigante vermelha (a maior, mais fria), amarela (como o Sol) e azul (pequena, quente e muito brilhante).
export const TIPOS_ESTRELA = {
  vermelha: { cor: 0xff4a28, nucleo: [1, 0.5, 0.3], nucleoBrilho: 2, brilho: 1.7, halo: 0.5, haloEsc: 5.6 },
  amarela: { cor: 0xffd05a, nucleo: [1, 0.96, 0.75], nucleoBrilho: 2.2, brilho: 2.2, halo: 0.55, haloEsc: 4.6 },
  azul: { cor: 0x6f9bff, nucleo: [0.7, 0.85, 1], nucleoBrilho: 1.15, brilho: 1.35, halo: 0.72, haloEsc: 6 },
};
// Tempo como temperatura: nota mexida nos últimos 20 dias fica quente; depois esfria aos poucos e, com uns 120 dias parada, fica escura e avinhada.
const DIA = 86400000;
const VINHO = new THREE.Color(0x5a1d2e);
const frioDe = (no) => (no.quando > 0 ? limitar((Date.now() - no.quando) / DIA - 20, 0, 100) / 100 : 0);
export const COR_REGIAO = {
  projetos: 0x19f0ff,
  diario: 0x9b7dff,
  compartilhado: 0xff2bd6,
  sistema: 0x9aa3ff,
  nucleo: 0xffd9a0,
  outros: 0x6fffe0,
};
// Uma cor por cérebro (pasta), repetindo depois da oitava.
export const CORES_CEREBRO = [0xffb547, 0x19f0ff, 0xff2bd6, 0x7b5cff, 0x4dff9a, 0xff6b4a, 0x5ca8ff, 0xe8ff4a];

// Aleatório com semente: a mesma nota cai sempre no mesmo lugar e na mesma órbita.
function aleatorio(texto) {
  let a = 2166136261;
  for (const c of texto) {
    a ^= c.codePointAt(0);
    a = Math.imul(a, 16777619);
  }
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HEMI = { cx: 34, rx: 60, ry: 64, rz: 98 };

function pontoDoCerebro(r) {
  const lado = r() < 0.5 ? -1 : 1;
  const u = r() * 2 - 1;
  const th = r() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  const dx = s * Math.cos(th);
  const dy = u;
  const dz = s * Math.sin(th);
  const casca = 0.88 + 0.12 * Math.sqrt(r());
  if (r() < 0.12) {
    // Cerebelo: atrás e embaixo, com sulcos horizontais finos.
    const sulco = 1 + 0.09 * Math.sin(dy * 34);
    return [lado * 20 + dx * 32 * sulco * casca, -50 + dy * 19 * casca, -66 + dz * 30 * sulco * casca];
  }
  // Giros: ondas cruzadas sobre o elipsoide de cada hemisfério.
  const dobra =
    1 + 0.055 * Math.sin(dx * 11 + dy * 7) * Math.cos(dz * 9 - dy * 6) + 0.03 * Math.sin(dy * 23 + dz * 17);
  let x = lado * HEMI.cx + dx * HEMI.rx * dobra * casca;
  let y = dy * HEMI.ry * dobra * casca;
  const z = dz * HEMI.rz * dobra * casca;
  if (lado * x < 3) x = lado * (3 + r() * 2.5); // fissura entre os hemisférios
  if (y < -38) y = -38 + (y + 38) * 0.35; // base achatada
  return [x, y, z];
}

const SOMBRA_VERTICE = /* glsl */ `
  uniform float uTempo, uMontagem, uVarredura, uTam, uCalmo;
  uniform vec3 uCor;
  attribute vec3 aInicio;
  attribute float aFase;
  varying vec3 vCor;
  varying float vBrilho;
  void main() {
    float k = clamp(uMontagem * 1.6 - aFase * 0.6, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    vec3 p = mix(aInicio, position, k);
    float pisca = mix(0.5 + 0.5 * sin(uTempo * (1.2 + aFase * 2.6) + aFase * 40.0), 0.75, uCalmo);
    float d = position.z - uVarredura;
    float onda = exp(-d * d / 180.0) * (1.0 - uCalmo);
    vBrilho = pisca * 0.5 + onda * 1.1;
    float z = clamp(position.z / 300.0 + 0.5, 0.0, 1.0);
    vec3 tras = vec3(0.10, 0.94, 1.0);
    vec3 meio = vec3(0.48, 0.36, 1.0);
    vec3 frente = vec3(1.0, 0.17, 0.84);
    vCor = z > 0.5 ? mix(meio, frente, (z - 0.5) * 2.0) : mix(tras, meio, z * 2.0);
    vCor = mix(vCor, uCor, 0.4);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    // Nunca menor que ~1.6 px: de longe (vários cérebros) os pontos não podem sumir.
    gl_PointSize = max(uTam * 0.75, uTam * (0.7 + 0.6 * vBrilho) * (260.0 / -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

const SOMBRA_FRAGMENTO = /* glsl */ `
  uniform float uOpac;
  varying vec3 vCor;
  varying float vBrilho;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vCor * vBrilho, smoothstep(0.5, 0.0, d) * uOpac);
  }
`;

function texturaBrilho() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, 'rgba(255,255,255,0.6)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.14)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const PLANETA_VERTICE = /* glsl */ `
  varying vec3 vN;
  varying vec3 vPos;
  void main() {
    vec4 mundo = modelMatrix * vec4(position, 1.0);
    vPos = mundo.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * mundo;
  }
`;

// Dia e noite: luz simples vinda da estrela-mãe, com borda atmosférica leve.
const PLANETA_FRAGMENTO = /* glsl */ `
  uniform vec3 uCor;
  uniform vec3 uSol;
  uniform float opacity;
  varying vec3 vN;
  varying vec3 vPos;
  void main() {
    vec3 n = normalize(vN);
    float luz = max(dot(n, normalize(uSol - vPos)), 0.0);
    vec3 vista = normalize(cameraPosition - vPos);
    vec3 c = uCor * (0.12 + 0.88 * luz) + pow(1.0 - max(dot(n, vista), 0.0), 3.0) * 0.25 * uCor;
    gl_FragColor = vec4(c, opacity);
  }
`;

// O resto do código usa material.color e material.opacity: ambos apontam para os uniformes.
function materialPlaneta(cor) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uCor: { value: cor }, uSol: { value: new THREE.Vector3() }, opacity: { value: 1 } },
    vertexShader: PLANETA_VERTICE,
    fragmentShader: PLANETA_FRAGMENTO,
    transparent: true,
  });
  Object.defineProperty(m, 'color', { get: () => m.uniforms.uCor.value });
  Object.defineProperty(m, 'opacity', {
    get: () => m.uniforms.opacity.value,
    set: (v) => (m.uniforms.opacity.value = v),
  });
  return m;
}

const suave = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const comRebote = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

export const hex = (cor) => `#${cor.toString(16).padStart(6, '0')}`;
// Câmera da visão geral: um pouco de lado e de cima, olhando para o centro.
const posGeral = (d, saida) => saida.set(-0.15 * d, 0.5 * d, 0.85 * d).add(CENTRO);
// Câmera do modo 2D: bem de cima, olhando reto para baixo.
const posMapa = (d, saida) => saida.set(0, 1.05 * d, 0.01 * d).add(CENTRO);

export function criarCena(canvas, camadaRotulos, { aoClicar, aoClicarFora, aoClicarVazio, aoMudarCerebro, aoLeveAutomatico }) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Modo leve (lembrado entre visitas): menos estrelas no céu, menos partículas (um quarto das que caem no buraco negro),
  // menos estrelas pulsando e menos custo de GPU (metade dos passos do
  // buraco negro e dos pontos do desfoque; resolução e brilho ficam iguais, pois baixá-los deixava quadrados em volta das estrelas). Desligar volta tudo ao normal sem recarregar.
  let leve = false;
  try {
    leve = localStorage.getItem('cerebro-leve') === '1';
  } catch {}
  // Resolução de desenho: normal, no máximo 1,5 e Full HD (1920x1080); leve, no máximo 1.
  const razao = () => Math.min(devicePixelRatio, 1.5, 1920 / innerWidth, 1080 / innerHeight);
  let dpr = razao();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(COR.fundo);
  cena.fog = new THREE.FogExp2(COR.fundo, 0.0004);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 6000);
  let distAtual = 900; // distância da visão geral para o tamanho atual do grafo
  posGeral(distAtual, camera.position);

  const controles = new OrbitControls(camera, canvas);
  controles.enableDamping = true;
  controles.dampingFactor = 0.06;
  controles.autoRotate = !calmo;
  controles.autoRotateSpeed = 0.35;
  controles.minDistance = 12;
  controles.maxDistance = 2600;
  controles.screenSpacePanning = true; // arrastar move a vista para os lados e para cima/baixo
  controles.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }; // clique da rodinha anda pelo espaço; a rodinha continua dando zoom
  controles.target.copy(CENTRO);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(cena, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.4, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let sujo = true; // algo mudou desde o último quadro desenhado (só importa em pausa)

  function redimensionar() {
    sujo = true;
    const w = innerWidth;
    const h = innerHeight;
    dpr = razao();
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    // Chamada só depois de criar partículas e céu (aplicarLeve), então ambos já existem.
    uniformes.uTam.value = 2.2 * dpr;
    espaco.escala(dpr);
    camera.aspect = w / h;
    aplicarVista();
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', redimensionar);

  // Sobe o centro da vista (fração da altura): na tela inicial o buraco negro fica acima das opções.
  let subir = 0;
  function aplicarVista() {
    if (subir > 0.001) camera.setViewOffset(innerWidth, innerHeight, 0, subir * innerHeight, innerWidth, innerHeight);
    else camera.clearViewOffset();
  }
  function subirVista(fracao) {
    if (Math.abs(fracao - subir) < 0.002) return;
    subir = fracao;
    aplicarVista();
    camera.updateProjectionMatrix();
    sujo = true;
  }

  // ---- Nuvens dos cérebros (uma por pasta; os uniformes de tempo são compartilhados)
  const uniformes = {
    uTempo: { value: 0 },
    uMontagem: { value: calmo ? 1 : 0 },
    uVarredura: { value: -300 },
    uTam: { value: 2.2 * dpr },
    uCalmo: { value: calmo ? 1 : 0 },
    uOpac: { value: 0.9 },
  };
  const metadeSeLeve = (qtd) => (leve ? Math.floor(qtd / 2) : qtd);
  function criarNuvem(c, qtd) {
    const r = aleatorio('cerebro:' + c.nome);
    const posicoes = new Float32Array(qtd * 3);
    const inicios = new Float32Array(qtd * 3);
    const fases = new Float32Array(qtd);
    for (let i = 0; i < qtd; i++) {
      posicoes.set(pontoDoCerebro(r).map((v) => v * c.escala), i * 3);
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const raio = r() * 3; // tudo nasce de um ponto, no centro local do cérebro
      inicios.set([s * Math.cos(th) * raio, u * raio, s * Math.sin(th) * raio], i * 3);
      fases[i] = r();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
    geo.setAttribute('aInicio', new THREE.BufferAttribute(inicios, 3));
    geo.setAttribute('aFase', new THREE.BufferAttribute(fases, 1));
    geo.setDrawRange(0, metadeSeLeve(qtd));
    const nuvem = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms: { ...uniformes, uCor: { value: new THREE.Color(c.cor) } },
        vertexShader: SOMBRA_VERTICE,
        fragmentShader: SOMBRA_FRAGMENTO,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    nuvem.frustumCulled = false;
    nuvem.position.copy(c.pos);
    grupo.add(nuvem); // descartar() remove e libera tudo o que está no grupo
    return nuvem;
  }

  // ---- Grafo
  const brilho = texturaBrilho();
  const geoEsfera = new THREE.SphereGeometry(1, 24, 16);
  const geoAnel = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: 128 }, (_, i) => {
      const a = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    }),
  );
  const grupo = new THREE.Group();
  cena.add(grupo);
  const singularidade = criarSingularidades(cena, brilho, calmo);
  singularidade.definir([{ centro: CENTRO, cerebros: [] }]); // aparece também antes da primeira pasta
  composer.insertPass(singularidade.lente, 1);
  const espaco = criarEspaco(cena, dpr, renderer);
  let cerebros = [];
  let projetosCena = []; // um por buraco negro: { id, nome, centro, cerebros, ... }
  const cerebroPorNome = new Map();
  let rotulosCer = []; // rótulos de cérebro: o próprio cérebro ({ rotulo, pos })
  function aplicarLeve() {
    singularidade.definirLeve(leve);
    espaco.definirLeve(leve);
    for (const c of cerebros) c.nuvem.geometry.setDrawRange(0, metadeSeLeve(c.qtd));
    redimensionar();
  }
  aplicarLeve();

  let nos = [];
  let ligados = []; // notas com o rótulo à mostra (classe `ver`); fora do Modo 2D são só passando, foco e o que acabou de sair
  const porId = new Map();
  let aneis = [];
  let linhas = null;
  let ligacoes = [];
  let pulsos = null;
  let estadoPulsos = [];
  let primeiraMontagem = true;
  let conjunto = null;
  let passando = null;
  let busca = null;
  let foco = null;
  let alvoCerebro = null; // cérebro que a câmera acompanha
  let moveuCamera = false; // a pessoa mexeu na câmera: não reajustar a visão geral
  let voo = null;
  let focoRecomecar = false;
  let tempo = 0; // relógio das animações: para quando a pessoa pausa
  let pausado = false;
  const ultimoFoco = new THREE.Vector3();
  const relogio = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const proj = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();

  // Busca acende constelações: as notas achadas ganham brilho e uma linha fina liga as mais relevantes, na ordem do resultado.
  let constelacao = null;
  let constelacaoNos = [];
  function desenharConstelacao(ordem) {
    if (constelacao) {
      grupo.remove(constelacao);
      constelacao.geometry.dispose();
      constelacao.material.dispose();
      constelacao = null;
    }
    constelacaoNos = (ordem ?? []).map((id) => porId.get(id)).filter(Boolean).slice(0, 12);
    if (constelacaoNos.length < 2) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((constelacaoNos.length - 1) * 6), 3));
    constelacao = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    constelacao.frustumCulled = false;
    grupo.add(constelacao);
    sujo = true;
  }

  function descartar() {
    for (const filho of [...grupo.children]) {
      grupo.remove(filho);
      if (filho.geometry && filho.geometry !== geoEsfera && filho.geometry !== geoAnel) filho.geometry.dispose();
      filho.material?.dispose();
    }
    camadaRotulos.replaceChildren();
    cerebros = [];
    projetosCena = [];
    cerebroPorNome.clear();
    rotulosCer = [];
    nos = [];
    ligados = [];
    constelacao = null; // já saiu do grupo acima; a busca refaz depois
    constelacaoNos = [];
    porId.clear();
    aneis = [];
    linhas = null;
    pulsos = null;
    ligacoes = [];
    estadoPulsos = [];
    passando = null;
    conjunto = null;
  }

  // Posições locais ao cérebro (origem no centro dele), na escala dele.
  function posicionarCerebro(sistemas, escala) {
    const da = (regiao) => sistemas.filter((s) => s.regiao === regiao);
    const nucleo = da('nucleo').sort(
      (a, b) =>
        Number(b.estrela.tags.includes('indice')) - Number(a.estrela.tags.includes('indice')) ||
        b.planetas.length - a.planetas.length,
    );
    nucleo.forEach((s, k) => {
      if (k === 0) s.ancora = new THREE.Vector3(0, 22, 0);
      else {
        const a = ((k - 1) / Math.max(1, nucleo.length - 1)) * Math.PI * 2 + 0.6;
        s.ancora = new THREE.Vector3(Math.cos(a) * 46, 2 + (k % 2) * 12, Math.sin(a) * 36);
      }
    });
    const projetos = da('projetos').sort((a, b) => b.planetas.length - a.planetas.length);
    projetos.forEach((s, k) => {
      const slot = k === 0 ? 0 : k % 2 ? -Math.ceil(k / 2) : Math.ceil(k / 2);
      const n = Math.abs(slot);
      s.ancora = new THREE.Vector3(slot * 70, 28 - n * 12, 60 - n * 16);
    });
    const fixos = { diario: [0, 6, -76], compartilhado: [-70, -20, 14], sistema: [70, -20, 14] };
    for (const [regiao, [x, y, z]] of Object.entries(fixos)) {
      da(regiao).forEach((s, k) => (s.ancora = new THREE.Vector3(x, y - k * 18, z + k * 14)));
    }
    const outros = da('outros');
    outros.forEach((s, k) => (s.ancora = new THREE.Vector3((k - (outros.length - 1) / 2) * 38, -52, -70)));
    for (const s of sistemas) if (s.ancora) s.ancora.multiplyScalar(escala);
  }

  function posicionar(sistemas) {
    const porCerebro = new Map();
    for (const s of sistemas) {
      if (!porCerebro.has(s.cerebro)) porCerebro.set(s.cerebro, []);
      porCerebro.get(s.cerebro).push(s);
    }
    for (const [nome, lista] of porCerebro) posicionarCerebro(lista, cerebroPorNome.get(nome)?.escala ?? ESCALA);
  }

  // Posição do cérebro na órbita, no instante t (a pausa para o relógio, então para tudo).
  // Elipse de Kepler com o buraco negro no foco: mais rápido e mais perto no periastro.
  function orbitar(c, t) {
    const o = c.orbita;
    const M = o.fase + t * o.vel;
    let E = M;
    for (let k = 0; k < 4; k++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
    const x = o.raio * (Math.cos(E) - o.e);
    const z = o.raio * Math.sqrt(1 - o.e * o.e) * Math.sin(E);
    const cw = Math.cos(o.omega);
    const sw = Math.sin(o.omega);
    const xr = x * cw - z * sw;
    const zr = x * sw + z * cw;
    c.pos.set(c.centro.x + xr, c.centro.y + zr * o.inclinacao, c.centro.z + zr);
  }

  // Até onde um projeto chega a partir do buraco negro: órbita do último anel no ponto mais longe + o cérebro.
  const extensaoDe = (qtd) => (ORBITA + 300 * (Math.ceil(qtd / POR_ANEL) - 1)) * (1 + EXCENTRICIDADE) + 170;

  // grupos: [{ id, nome, cerebros: [nome] }] vindos da página. Cérebro fora de todos os grupos cai em "Sem projeto".
  function criarCerebros(lista, grupos) {
    const porNome = new Map(lista.map((c) => [c.nome, c]));
    const usados = new Set();
    const projetos = [];
    for (const g of grupos ?? []) {
      const nomes = g.cerebros.filter((n) => porNome.has(n) && !usados.has(n));
      nomes.forEach((n) => usados.add(n));
      if (nomes.length) projetos.push({ id: g.id, nome: g.nome, nomes, centro: g.centro });
    }
    const resto = lista.filter((c) => !usados.has(c.nome)).map((c) => c.nome);
    if (resto.length) projetos.push({ id: SEM_PROJETO, nome: NOME_SEM_PROJETO, nomes: resto });

    let soma = 0;
    const qtds = lista.map((c) => {
      const q = limitar(3500 + c.notas * 60, 3500, 9000);
      soma += q;
      return q;
    });
    const fator = soma > 24000 ? 24000 / soma : 1;

    // Projetos num anel em volta do meio do mundo (um só fica no meio), longe o bastante para não encostar.
    const maior = Math.max(0, ...projetos.map((v) => extensaoDe(v.nomes.length)));
    const alcance = projetos.length > 1 ? (0.82 * maior) / Math.sin(Math.PI / projetos.length) : 0;
    projetos.forEach((v, pi) => {
      const rp = aleatorio('projeto:' + v.id);
      const ang = (pi / projetos.length) * Math.PI * 2;
      const centro = new THREE.Vector3(CENTRO.x + Math.cos(ang) * alcance, CENTRO.y, CENTRO.z + Math.sin(ang) * alcance);
      const extensao = extensaoDe(v.nomes.length);
      const omega = rp() * Math.PI * 2; // mesma elipse para todos os anéis do projeto: não se cruzam
      const proj = {
        id: v.id,
        nome: v.nome,
        centro,
        extensao,
        cerebros: [],
        buraco: null, // nota presa ao buraco negro, se houver
        centroId: v.centro ?? null, // nota escolhida pelo usuário para ser o centro
        inclX: 0.25 + rp() * 0.4, // inclinação do disco do buraco negro
        inclZ: (rp() - 0.5) * 0.4,
        rotulo: criarRotuloCerebro(v.nome, COR.ambar),
        pos: centro.clone().setY(centro.y + DISCO_FORA * 1.15), // rótulo acima do disco
      };
      proj.rotulo.classList.add('projeto');
      rotulosCer.push(proj);
      projetosCena.push(proj);
      // Para a câmera voar até o buraco do projeto (mesmo mecanismo de irPara).
      cerebroPorNome.set('projeto:' + v.id, { nome: 'projeto:' + v.id, pos: centro, escala: (extensao * 0.8) / 330 });

      v.nomes.forEach((nome, i) => {
        const item = porNome.get(nome);
        const idx = lista.indexOf(item);
        const anel = Math.floor(i / POR_ANEL);
        const noAnel = Math.min(POR_ANEL, v.nomes.length - anel * POR_ANEL);
        const raio = ORBITA + 300 * anel;
        const rb = aleatorio('orbita:' + nome);
        const c = {
          nome,
          indice: idx,
          cor: CORES_CEREBRO[idx % CORES_CEREBRO.length],
          escala: ESCALA * limitar(0.45 + Math.sqrt(item.notas) / 14, 0.5, 1.1),
          pos: new THREE.Vector3(),
          centro, // o buraco negro do projeto
          projeto: proj,
          orbita: {
            raio,
            e: EXCENTRICIDADE,
            omega,
            fase: (((i % POR_ANEL) / noAnel) * Math.PI * 2) + anel * 0.7 + (rb() - 0.5) * 0.3,
            vel: calmo ? 0 : 0.02 / Math.sqrt(raio / ORBITA),
            inclinacao: (0.08 + rp() * 0.14) * (anel % 2 ? -1 : 1),
          },
          qtd: Math.max(1, Math.floor(qtds[idx] * fator)),
          nuvem: null,
          rotulo: criarRotuloCerebro(nome, CORES_CEREBRO[idx % CORES_CEREBRO.length]),
        };
        // Projeto de uma pasta só com o mesmo nome: um rótulo basta (o do buraco negro).
        if (v.nomes.length === 1 && nome === v.nome) c.rotulo.style.display = 'none';
        orbitar(c, tempo);
        c.nuvem = criarNuvem(c, c.qtd);
        cerebros.push(c);
        proj.cerebros.push(c);
        cerebroPorNome.set(c.nome, c);
        rotulosCer.push(c);
      });
    });
  }

  function criarRotuloCerebro(texto, cor) {
    const rotulo = document.createElement('div');
    rotulo.className = 'rotulo cerebro';
    rotulo.textContent = texto;
    rotulo.style.color = hex(cor);
    camadaRotulos.append(rotulo);
    return rotulo;
  }

  // Tipo de cada estrela pela posição entre as mais ligadas: o terço de cima é vermelha (maior), o do meio amarela, o de baixo azul (menor).
  let tipoPorId = new Map();
  function classificarEstrelas(sistemas) {
    tipoPorId = new Map();
    const reais = sistemas.filter((s) => !s.estrela.virtual).sort((a, b) => grau(b.estrela) - grau(a.estrela));
    reais.forEach((s, i) => tipoPorId.set(s.estrela.id, reais.length === 1 ? 'amarela' : ['vermelha', 'amarela', 'azul'][Math.floor((i * 3) / reais.length)]));
  }
  const TAMANHO_ESTRELA = {
    vermelha: (g) => 9 + Math.min(3, Math.sqrt(g) * 0.35),
    amarela: (g) => 5.4 + Math.min(1.3, Math.sqrt(g) * 0.3),
    azul: (g) => 3.2 + Math.min(0.9, Math.sqrt(g) * 0.3),
  };

  function criarNo(no, estrela, sistema) {
    const g = grau(no);
    const tipo = estrela ? (tipoPorId.get(no.id) ?? 'azul') : null;
    const tam = estrela ? (no.virtual ? 3.2 : TAMANHO_ESTRELA[tipo](g)) : Math.min(2.6, 0.9 + Math.sqrt(g) * 0.35);
    const T = estrela ? TIPOS_ESTRELA[tipo] : null;
    const frio = frioDe(no);
    const cor = new THREE.Color(estrela ? T.cor : COR_REGIAO[sistema.regiao]).lerp(VINHO, frio * 0.75);
    const material = estrela
      ? new THREE.MeshBasicMaterial({ color: cor.clone().multiplyScalar(T.brilho * (1 - 0.55 * frio)), transparent: true })
      : materialPlaneta(cor.clone().multiplyScalar(1.2 * (1 - 0.45 * frio)));
    const malha = new THREE.Mesh(geoEsfera, material);
    if (estrela) {
      // Núcleo mais claro por dentro, como o centro quente de uma estrela.
      const nucleo = new THREE.Mesh(geoEsfera, new THREE.MeshBasicMaterial({ color: new THREE.Color(...T.nucleo).lerp(VINHO, frio * 0.75).multiplyScalar(T.nucleoBrilho * (1 - 0.55 * frio)), transparent: true }));
      nucleo.scale.setScalar(0.55);
      malha.add(nucleo);
      malha.userData.nucleo = nucleo;
    }
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: brilho,
        color: cor,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: (estrela ? T.halo : 0.3) * (1 - 0.6 * frio),
      }),
    );
    grupo.add(malha, halo);
    const rotulo = document.createElement('div');
    rotulo.className = `rotulo ${estrela ? 'estrela' : 'planeta'}${no.virtual ? ' nucleo' : ''}`;
    rotulo.textContent = no.nome;
    camadaRotulos.append(rotulo);
    const n = {
      no,
      estrela,
      tam,
      malha,
      halo,
      rotulo,
      pulsaLeve: Math.random() < 0.34, // no modo leve, só uma em cada três estrelas pulsa
      haloBase: (estrela ? T.halo : 0.3) * (1 - 0.6 * frio),
      frio,
      flash: -1,
      haloEsc: estrela ? T.haloEsc : 2.4,
      tipo,
      pos: new THREE.Vector3(),
      base: new THREE.Vector3(),
      cerebroObj: cerebroPorNome.get(sistema.cerebro) ?? null,
      fixo: false,
      pai: null,
      orbita: null,
      nasce: 0,
      fase: Math.random() * 6,
      planetas: [],
    };
    nos.push(n);
    porId.set(no.id, n);
    return n;
  }

  function montar(grafo) {
    const focoId = foco?.no.id;
    const alvoNome = alvoCerebro?.nome;
    const jaExistiam = primeiraMontagem ? null : new Set(porId.keys());
    descartar();
    criarCerebros(grafo.cerebros ?? [], grafo.projetos);
    posicionar(grafo.sistemas);
    classificarEstrelas(grafo.sistemas);
    const agora = tempo;
    let ordem = 0;
    const planetasParaDepois = [];

    for (const s of grafo.sistemas) {
      const e = criarNo(s.estrela, true, s);
      e.base.copy(s.ancora);
      e.pos.copy(s.ancora);
      if (e.cerebroObj) e.pos.add(e.cerebroObj.pos);
      const dono = e.cerebroObj?.projeto;
      const ehCentro = dono?.centroId ? s.estrela.id === dono.centroId : s.estrela.tags.includes('indice');
      if (dono && !dono.buraco && ehCentro && !s.estrela.virtual) {
        // A nota escolhida como centro do projeto (ou, sem escolha, a primeira de índice) vira o buraco negro dele, fixo no centro do sistema: a esfera e o halo
        // normais somem; a cor fica para os links.
        dono.buraco = e;
        e.buraco = true;
        e.fixo = true;
        e.base.copy(dono.centro);
        e.pos.copy(dono.centro);
        e.tam = HORIZONTE;
        e.malha.visible = false;
        e.halo.visible = false;
        e.malha.material.color.set(COR.ambar).multiplyScalar(1.6);
      }
      e.nasce = primeiraMontagem && !calmo ? agora + 0.9 + ordem++ * 0.09 : -10;
      const lista = [...s.planetas].sort((a, b) => grau(b) - grau(a));
      lista.forEach((p, k) => planetasParaDepois.push({ p, k, e, s }));
    }

    for (const { p, k, e, s } of planetasParaDepois) {
      const rr = aleatorio(p.id);
      const casca = Math.floor(k / 8);
      const raio = (e.buraco ? DISCO_FORA + 30 : e.tam * 1.4 + 12) + casca * 13 + (k % 8) * 1.0;
      const eixo = new THREE.Vector3((rr() - 0.5) * 1.3, 1, (rr() - 0.5) * 1.3).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), eixo);
      const pl = criarNo(p, false, s);
      pl.pai = e;
      e.planetas.push(pl);
      pl.orbita = {
        raio,
        q,
        fase: rr() * Math.PI * 2,
        vel: calmo ? 0 : (0.3 / Math.sqrt(raio / 12)) * (0.8 + rr() * 0.4) * (rr() < 0.15 ? -1 : 1),
      };
      pl.nasce = primeiraMontagem && !calmo ? agora + 1.6 + ordem++ * 0.025 : -10;
      const anel = new THREE.LineLoop(
        geoAnel,
        new THREE.LineBasicMaterial({
          color: COR_REGIAO[s.regiao],
          transparent: true,
          opacity: 0.07,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      anel.scale.setScalar(raio);
      anel.quaternion.copy(q);
      grupo.add(anel);
      aneis.push({ anel, pai: e, filho: pl, base: 0.07 });
    }

    // Nota que apareceu agora (não estava no mapa antes) nasce com um clarão de supernova.
    if (jaExistiam && !calmo) for (const n of nos) if (!jaExistiam.has(n.no.id)) n.flash = tempo;

    ligacoes = grafo.links.map(({ a, b }) => [porId.get(a), porId.get(b)]).filter(([a, b]) => a && b);
    const geoLinhas = new THREE.BufferGeometry();
    geoLinhas.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ligacoes.length * 6), 3));
    geoLinhas.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ligacoes.length * 8), 4));
    linhas = new THREE.LineSegments(
      geoLinhas,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    linhas.frustumCulled = false;
    grupo.add(linhas);

    const P = calmo || !ligacoes.length ? 0 : 120;
    estadoPulsos = Array.from({ length: P }, () => novoPulso({}));
    const geoPulsos = new THREE.BufferGeometry();
    geoPulsos.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(P, 1) * 3), 3));
    pulsos = new THREE.Points(
      geoPulsos,
      new THREE.PointsMaterial({
        map: brilho,
        size: 5,
        color: new THREE.Color(1.6, 2.2, 2.4),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    pulsos.frustumCulled = false;
    pulsos.visible = P > 0;
    grupo.add(pulsos);

    singularidade.definir(
      projetosCena.length
        ? projetosCena.map((p) => ({ centro: p.centro, cerebros: p.cerebros, inclX: p.inclX, inclZ: p.inclZ }))
        : [{ centro: CENTRO, cerebros: [] }],
    );
    primeiraMontagem = false;
    foco = focoId ? (porId.get(focoId) ?? null) : null;
    // Os objetos de cérebro são novos: religar o que apontava para os antigos.
    const mesmoCerebro = (c) => (c ? (cerebroPorNome.get(c.nome) ?? null) : null);
    alvoCerebro = alvoNome === undefined ? null : (cerebroPorNome.get(alvoNome) ?? null);
    if (alvoNome !== undefined && !alvoCerebro) aoMudarCerebro?.(null);
    for (const v of [vista, voo?.volta]) {
      if (v?.seg) v.seg = mesmoCerebro(v.seg);
    }
    if (vista?.seg === null && vista.relativo) vista = null;
    if (voo?.direcao && !foco && !alvoCerebro) voo = null; // nada mais para seguir
    if (voo?.volta?.relativo && !voo.volta.seg) voo = null;
    // A posição do foco só existe depois do próximo quadro; até lá a câmera não segue.
    focoRecomecar = Boolean(foco || alvoCerebro);
    ajustarLimites();
    ajustarVisaoGeral();
    aplicarConjunto(); // já repinta as linhas
  }

  function novoPulso(p) {
    let lista = ligacoes;
    if (conjunto) {
      const realcadas = ligacoes.filter(([a, b]) => conjunto.has(a.no.id) && conjunto.has(b.no.id));
      if (realcadas.length) lista = realcadas;
    }
    p.l = lista[Math.floor(Math.random() * lista.length)];
    p.t = Math.random() * 0.2;
    p.vel = 0.25 + Math.random() * 0.45;
    p.ida = Math.random() < 0.5;
    return p;
  }

  // ---- Realce (passar o mouse, busca, nota aberta)
  function vizinhanca(n) {
    const c = new Set([n.no.id]);
    for (const id of n.no.saem) c.add(id);
    for (const id of n.no.entram) c.add(id);
    if (n.pai) c.add(n.pai.no.id);
    for (const p of n.planetas) c.add(p.no.id);
    return c;
  }

  function aplicarConjunto() {
    sujo = true;
    conjunto = passando ? vizinhanca(passando) : busca ? busca : foco ? vizinhanca(foco) : null;
    for (const n of nos) {
      const apagado = conjunto && !conjunto.has(n.no.id);
      const emBusca = conjunto && conjunto === busca;
      const opac = apagado ? (emBusca ? 0.04 : 0.12) : 1;
      n.malha.material.opacity = opac;
      if (n.malha.userData.nucleo) n.malha.userData.nucleo.material.opacity = opac;
      n.haloAlvo = apagado ? 0.03 : emBusca ? Math.min(1, n.haloBase * 1.5 + 0.2) : n.haloBase;
      n.halo.material.opacity = n.haloAlvo;
      n.destaque = Boolean(conjunto?.has(n.no.id));
      n.rotulo.classList.toggle('apagado', Boolean(apagado));
    }
    for (const a of aneis) {
      const dentro = !conjunto || conjunto.has(a.filho.no.id);
      a.anel.material.opacity = dentro ? (conjunto ? 0.22 : a.base) : 0.025;
    }
    pintarLinhas();
  }

  function pintarLinhas() {
    if (!linhas) return;
    const cores = linhas.geometry.attributes.color.array;
    const ca = new THREE.Color();
    const cb = new THREE.Color();
    ligacoes.forEach(([a, b], i) => {
      const dentro = conjunto && conjunto.has(a.no.id) && conjunto.has(b.no.id);
      const alfa = conjunto ? (dentro ? 0.95 : 0.03) : 0.13;
      ca.copy(a.malha.material.color).multiplyScalar(dentro ? 0.7 : 0.45);
      cb.copy(b.malha.material.color).multiplyScalar(dentro ? 0.7 : 0.45);
      const o = i * 8;
      cores[o] = ca.r;
      cores[o + 1] = ca.g;
      cores[o + 2] = ca.b;
      cores[o + 3] = alfa;
      cores[o + 4] = cb.r;
      cores[o + 5] = cb.g;
      cores[o + 6] = cb.b;
      cores[o + 7] = alfa;
    });
    linhas.geometry.attributes.color.needsUpdate = true;
  }

  // ---- Mouse
  function noSob(x, y) {
    let melhor = null;
    let menor = Infinity;
    const escala = innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    for (const n of nos) {
      proj.copy(n.pos).project(camera);
      if (proj.z > 1) continue;
      const sx = (proj.x * 0.5 + 0.5) * innerWidth;
      const sy = (-proj.y * 0.5 + 0.5) * innerHeight;
      const d = Math.hypot(sx - x, sy - y);
      const raio = Math.max(9, (n.tam * escala) / camera.position.distanceTo(n.pos) + 5);
      if (d < raio && d < menor) {
        menor = d;
        melhor = n;
      }
    }
    return melhor;
  }

  // Sem nenhuma nota só resta o buraco negro do meio: clicar nele pede para começar.
  function sobBuracoVazio(x, y) {
    if (nos.length || !aoClicarVazio) return false;
    proj.copy(CENTRO).project(camera);
    if (proj.z > 1) return false;
    return Math.hypot((proj.x * 0.5 + 0.5) * innerWidth - x, (-proj.y * 0.5 + 0.5) * innerHeight - y) < Math.max(70, innerHeight * 0.13);
  }

  let toque = null;
  canvas.addEventListener('pointerdown', (e) => (toque = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener('pointerup', (e) => {
    if (!toque || Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 5) return;
    const n = noSob(e.clientX, e.clientY);
    if (n) aoClicar(n.no.id);
    else if (sobBuracoVazio(e.clientX, e.clientY)) aoClicarVazio();
    else aoClicarFora?.();
  });
  // Ao soltar o foco o cursor costuma ficar em cima da nota que acabou de fechar: sem isso o
  // realce de "passar o mouse" deixa tudo apagado em volta e parece que o foco não saiu.
  let ultimoPonteiro = { x: -999, y: -999 };
  let semRealce = null;
  canvas.addEventListener('pointermove', (e) => {
    ultimoPonteiro = { x: e.clientX, y: e.clientY };
    if (e.buttons) return;
    if (semRealce) {
      if (Math.hypot(e.clientX - semRealce.x, e.clientY - semRealce.y) < 60) return;
      semRealce = null;
    }
    const n = noSob(e.clientX, e.clientY);
    if (!n) canvas.style.cursor = sobBuracoVazio(e.clientX, e.clientY) ? 'pointer' : 'grab';
    if (n === passando) return;
    passando = n;
    canvas.style.cursor = n ? 'pointer' : 'grab';
    aplicarConjunto();
  });
  canvas.addEventListener('pointerleave', () => {
    if (!passando) return;
    passando = null;
    aplicarConjunto();
  });

  // ---- Câmera
  let retomarGiro = null;
  let vista = null; // onde a câmera estava antes de focar uma nota, para voltar ao soltar
  // Até onde o mundo chega a partir do meio: o projeto mais distante e a extensão dele.
  const raioExterno = () => projetosCena.reduce((m, p) => Math.max(m, p.centro.distanceTo(CENTRO) + p.extensao), 0);
  const distGeral = () => Math.max(900, raioExterno() * 1.7);

  // Com vários sistemas o mundo é maior: a câmera, o alcance de desenho e a névoa acompanham.
  function ajustarLimites() {
    const d = distGeral();
    controles.maxDistance = Math.max(2600, d * 1.5);
    camera.far = Math.max(6000, d * 3);
    camera.updateProjectionMatrix();
    cena.fog.density = 0.36 / d;
  }
  const giroDepois = () => {
    clearTimeout(retomarGiro);
    if (!calmo && !pausado) retomarGiro = setTimeout(() => (controles.autoRotate = true), 6000);
  };

  // Se o grafo mudou de tamanho e a pessoa não mexeu na câmera, ajusta a distância da visão geral.
  function ajustarVisaoGeral() {
    const d = distGeral();
    if (Math.abs(d - distAtual) < 1) return;
    distAtual = d;
    if (moveuCamera || foco || alvoCerebro || voo) return;
    tmp.subVectors(camera.position, controles.target).setLength(d * Math.hypot(0.15, 0.5, 0.85));
    camera.position.copy(controles.target).add(tmp);
    sujo = true;
  }

  function focar(id) {
    const n = porId.get(id);
    if (!n) return;
    if (!foco) {
      // Com um cérebro seguido, a vista é guardada relativa a ele (ele continua andando).
      const seg = alvoCerebro;
      vista = { camera: camera.position.clone(), alvo: controles.target.clone(), seg, relativo: Boolean(seg) };
      if (seg) {
        vista.camera.sub(seg.pos);
        vista.alvo.sub(seg.pos);
      }
    }
    foco = n;
    clearTimeout(retomarGiro);
    controles.autoRotate = false;
    const direcao = camera.position.clone().sub(controles.target).normalize();
    voo = {
      t0: relogio.getElapsedTime(),
      dur: calmo ? 0.001 : 1.3,
      deCamera: camera.position.clone(),
      deAlvo: controles.target.clone(),
      dist: n.estrela ? Math.max(75, n.tam * 14) : 32,
      direcao,
    };
    aplicarConjunto();
  }

  function soltar() {
    foco = null;
    semRealce = { ...ultimoPonteiro };
    passando = null;
    canvas.style.cursor = 'grab';
    // Volta a câmera para a vista de antes do foco (sem apagar um voo novo, como o de irPara).
    if (vista) {
      voo = {
        t0: relogio.getElapsedTime(),
        dur: calmo ? 0.001 : 1.1,
        deCamera: camera.position.clone(),
        deAlvo: controles.target.clone(),
        volta: vista,
      };
    }
    vista = null;
    aplicarConjunto();
    clearTimeout(retomarGiro);
    if (!alvoCerebro && !calmo && !pausado) retomarGiro = setTimeout(() => (controles.autoRotate = true), 6000);
  }

  // Vai até um cérebro e passa a acompanhá-lo na órbita.
  function irPara(nome) {
    const c = cerebroPorNome.get(nome);
    if (!c) return;
    const tinhaFoco = Boolean(foco);
    foco = null;
    vista = null; // a vista de antes não vale mais; soltar() não deve desfazer este voo
    alvoCerebro = c;
    clearTimeout(retomarGiro);
    controles.autoRotate = false;
    voo = {
      t0: relogio.getElapsedTime(),
      dur: calmo ? 0.001 : 1.5,
      deCamera: camera.position.clone(),
      deAlvo: controles.target.clone(),
      dist: 330 * c.escala,
      direcao: camera.position.clone().sub(controles.target).normalize(),
    };
    ultimoFoco.copy(c.pos);
    if (tinhaFoco) aplicarConjunto();
    sujo = true;
    aoMudarCerebro?.(nome);
  }

  // Modo 2D: vista reta de cima, arrastar anda pelo mapa (sem girar) e todos os rótulos ficam à mostra.
  let mapa = false;
  function mapa2D(ligar = !mapa) {
    mapa = ligar;
    controles.minPolarAngle = 0;
    controles.maxPolarAngle = mapa ? 0 : Math.PI;
    controles.mouseButtons.LEFT = mapa ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controles.touches.ONE = mapa ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controles.autoRotate = false;
    verTudo();
    sujo = true;
    return mapa;
  }

  // Volta à visão geral e religa o giro automático depois de 6 s.
  function verTudo() {
    const tinhaFoco = Boolean(foco);
    foco = null;
    vista = null;
    alvoCerebro = null;
    moveuCamera = false;
    distAtual = distGeral();
    voo = {
      t0: relogio.getElapsedTime(),
      dur: calmo ? 0.001 : 1.5,
      deCamera: camera.position.clone(),
      deAlvo: controles.target.clone(),
      volta: { camera: (mapa ? posMapa : posGeral)(distAtual, new THREE.Vector3()), alvo: CENTRO.clone(), seg: null, relativo: false },
    };
    if (tinhaFoco) aplicarConjunto();
    giroDepois();
    sujo = true;
    aoMudarCerebro?.(null);
  }

  controles.addEventListener('start', () => {
    moveuCamera = true;
    if (voo?.volta) voo = null; // a pessoa pegou a câmera: para a volta
    clearTimeout(retomarGiro);
    controles.autoRotate = false;
  });
  controles.addEventListener('end', () => {
    if (!foco && !alvoCerebro && !calmo && !pausado) retomarGiro = setTimeout(() => (controles.autoRotate = true), 6000);
  });

  // ---- Laço de animação
  function quadro() {
    const dt = Math.min(relogio.getDelta(), 0.05);
    const real = relogio.getElapsedTime();
    const dtAnim = pausado ? 0 : dt;
    tempo += dtAnim;
    const t = tempo;
    uniformes.uTempo.value = t;
    espaco.atualizar(calmo ? 0 : t);
    if (!calmo) {
      uniformes.uMontagem.value = Math.min(1, t / 2.6);
      uniformes.uVarredura.value = ((t * 60) % 510) - 255;
    }

    for (const c of cerebros) {
      orbitar(c, t);
      c.nuvem.position.copy(c.pos);
    }

    for (const n of nos) {
      const k = limitar((t - n.nasce) / 0.9, 0, 1);
      const surgir = n.nasce < 0 ? 1 : comRebote(k);
      if (n.buraco) {
        n.pos.copy(n.cerebroObj.centro);
      } else if (n.orbita) {
        const a = n.orbita.fase + t * n.orbita.vel;
        tmp.set(Math.cos(a) * n.orbita.raio, 0, Math.sin(a) * n.orbita.raio).applyQuaternion(n.orbita.q);
        n.pos.copy(n.pai.pos).add(tmp);
      } else {
        n.pos.copy(n.base);
        if (n.cerebroObj) n.pos.add(n.cerebroObj.pos);
        if (!calmo) n.pos.y += Math.sin(t * 0.6 + n.fase) * 1.2;
      }
      const pulsa = n.estrela && !calmo && (!leve || n.pulsaLeve);
      const pulsar = pulsa ? 1 + 0.08 * Math.sin(t * 2.2 + n.fase) : 1;
      if (!n.estrela) n.malha.material.uniforms.uSol.value.copy(n.pai ? n.pai.pos : CENTRO);
      n.malha.position.copy(n.pos);
      n.malha.scale.setScalar(Math.max(0.0001, n.tam * surgir * pulsar));
      n.halo.position.copy(n.pos);
      const haloPulso = pulsa ? 1 + 0.2 * Math.sin(t * 2.2 + n.fase) : 1;
      const clarao = n.flash >= 0 ? Math.max(0, 1 - (t - n.flash) / 2.4) : 0;
      const base = n.haloAlvo ?? n.haloBase;
      if (clarao > 0) n.halo.material.opacity = Math.min(1, base + clarao);
      else if (n.flash >= 0) {
        n.flash = -1;
        n.halo.material.opacity = base;
      }
      n.halo.scale.setScalar(Math.max(0.0001, n.tam * n.haloEsc * surgir * haloPulso * (1 + 4 * clarao * clarao)));
    }
    for (const a of aneis) a.anel.position.copy(a.pai.pos);

    if (constelacao) {
      const p = constelacao.geometry.attributes.position.array;
      for (let i = 0; i < constelacaoNos.length - 1; i++) {
        constelacaoNos[i].pos.toArray(p, i * 6);
        constelacaoNos[i + 1].pos.toArray(p, i * 6 + 3);
      }
      constelacao.geometry.attributes.position.needsUpdate = true;
    }

    if (linhas) {
      const pos = linhas.geometry.attributes.position.array;
      ligacoes.forEach(([a, b], i) => {
        pos[i * 6] = a.pos.x;
        pos[i * 6 + 1] = a.pos.y;
        pos[i * 6 + 2] = a.pos.z;
        pos[i * 6 + 3] = b.pos.x;
        pos[i * 6 + 4] = b.pos.y;
        pos[i * 6 + 5] = b.pos.z;
      });
      linhas.geometry.attributes.position.needsUpdate = true;
    }

    if (pulsos?.visible) {
      const pos = pulsos.geometry.attributes.position.array;
      estadoPulsos.forEach((p, i) => {
        p.t += dtAnim * p.vel;
        if (p.t >= 1) novoPulso(p);
        const [a, b] = p.ida ? p.l : [p.l[1], p.l[0]];
        tmp.lerpVectors(a.pos, b.pos, p.t);
        pos[i * 3] = tmp.x;
        pos[i * 3 + 1] = tmp.y;
        pos[i * 3 + 2] = tmp.z;
      });
      pulsos.geometry.attributes.position.needsUpdate = true;
    }

    // Seguido pela câmera: a nota em foco (tem prioridade) ou, sem ela, o cérebro escolhido.
    const seg = foco ?? alvoCerebro;
    if (focoRecomecar && seg) {
      ultimoFoco.copy(seg.pos);
      focoRecomecar = false;
    }
    if (voo?.direcao && seg) {
      const k = suave(limitar((real - voo.t0) / voo.dur, 0, 1));
      controles.target.lerpVectors(voo.deAlvo, seg.pos, k);
      tmp.copy(seg.pos).addScaledVector(voo.direcao, voo.dist);
      camera.position.lerpVectors(voo.deCamera, tmp, k);
      if (k >= 1) {
        voo = null;
        ultimoFoco.copy(seg.pos);
      }
    } else if (voo?.volta) {
      const k = suave(limitar((real - voo.t0) / voo.dur, 0, 1));
      const v = voo.volta;
      tmp.copy(v.alvo);
      tmp2.copy(v.camera);
      if (v.seg) {
        tmp.add(v.seg.pos);
        tmp2.add(v.seg.pos);
      }
      controles.target.lerpVectors(voo.deAlvo, tmp, k);
      camera.position.lerpVectors(voo.deCamera, tmp2, k);
      if (k >= 1) {
        voo = null;
        if (seg) ultimoFoco.copy(seg.pos);
      }
    } else if (seg) {
      tmp.subVectors(seg.pos, ultimoFoco);
      camera.position.add(tmp);
      controles.target.add(tmp);
      ultimoFoco.copy(seg.pos);
    }

    const emVoo = Boolean(voo);
    if (mapa) controles.autoRotate = false;
    const mexeu = controles.update();
    singularidade.atualizar(t, dtAnim, camera);
    // Em pausa, só redesenha se algo mudou.
    if (!pausado || sujo || mexeu || emVoo) {
      composer.render();
      atualizarRotulos();
      sujo = false;
    }
    medirFps();
    requestAnimationFrame(quadro);
  }

  // Se a tela ficar lenta nos primeiros segundos, liga o modo leve sozinho (sem gravar; a escolha manual vence).
  let amostra = null;
  let medido = false;
  function medirFps() {
    if (medido) return;
    const agora = performance.now();
    if (document.visibilityState !== 'visible' || pausado || !nos.length || tempo < 2) {
      amostra = null;
      return;
    }
    if (!amostra) amostra = { t0: agora, n: 0 };
    else if (++amostra.n >= 30 && agora - amostra.t0 > 3000) {
      medido = true;
      const fps = (amostra.n * 1000) / (agora - amostra.t0);
      if (fps < 22 && !leve) {
        leve = true;
        aplicarLeve();
        aoLeveAutomatico?.(Math.round(fps));
      }
    }
  }

  function atualizarRotulos() {
    const w = innerWidth;
    const h = innerHeight;
    // Nomes de notas escondidos: só aparecem com o mouse em cima, na nota aberta ou no Modo 2D (projetos e pastas ficam sempre).
    // Fora do Modo 2D só passa por `ligados` (o que estava à mostra) mais passando e foco; no Modo 2D varre todas e descarta as fora da tela.
    if (mapa) {
      ligados.length = 0;
      for (const n of nos) {
        let ver = false;
        if (n.nasce < 0 || tempo > n.nasce + 0.4) {
          proj.copy(n.pos).project(camera);
          if (proj.z < 1) {
            const x = (proj.x * 0.5 + 0.5) * w;
            const y = (-proj.y * 0.5 + 0.5) * h;
            if (x > -MARGEM_ROTULO && x < w + MARGEM_ROTULO && y > -MARGEM_ROTULO && y < h + MARGEM_ROTULO) {
              ver = true;
              posicionarRotulo(n, x, y, n.estrela ? -170 : -150);
            }
          }
        }
        if (ver) {
          n.ligado = true;
          ligados.push(n);
        } else if (n.ligado) desligarRotulo(n);
      }
      return rotulosDeCerebro(w, h);
    }
    entrarEmLigados(passando);
    entrarEmLigados(foco);
    let k = 0;
    for (const n of ligados) {
      let ver = false;
      if ((n === passando || n === foco) && (n.nasce < 0 || tempo > n.nasce + 0.4)) {
        proj.copy(n.pos).project(camera);
        if (proj.z < 1) {
          ver = true;
          posicionarRotulo(n, (proj.x * 0.5 + 0.5) * w, (-proj.y * 0.5 + 0.5) * h, n.estrela ? -170 : -150);
        }
      }
      if (ver) ligados[k++] = n;
      else desligarRotulo(n);
    }
    ligados.length = k;
    rotulosDeCerebro(w, h);
  }

  const MARGEM_ROTULO = 80;
  // Liga o rótulo (se preciso) e só escreve o transform quando o ponto arredondado mudou.
  function posicionarRotulo(n, x, y, dy) {
    if (!n.vis) {
      n.vis = true;
      n.rotulo.classList.add('ver');
    }
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (rx === n.rx && ry === n.ry) return;
    n.rx = rx;
    n.ry = ry;
    n.rotulo.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, ${dy}%)`;
  }
  function entrarEmLigados(n) {
    if (n && !n.ligado) {
      n.ligado = true;
      ligados.push(n);
    }
  }
  function desligarRotulo(n) {
    n.ligado = false;
    n.vis = false;
    n.rx = n.ry = undefined;
    n.rotulo.classList.remove('ver');
  }
  function rotulosDeCerebro(w, h) {
    for (const c of rotulosCer) {
      proj.copy(c.pos).project(camera);
      const visivel = proj.z < 1;
      if (visivel !== c.ver) {
        c.ver = visivel;
        c.rotulo.classList.toggle('ver', visivel);
      }
      if (!visivel) {
        c.rx = c.ry = undefined;
        continue;
      }
      const rx = Math.round((proj.x * 0.5 + 0.5) * w);
      const ry = Math.round((-proj.y * 0.5 + 0.5) * h);
      if (rx === c.rx && ry === c.ry) continue;
      c.rx = rx;
      c.ry = ry;
      c.rotulo.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -260%)`;
    }
  }

  requestAnimationFrame(quadro);

  return {
    montar,
    focar,
    soltar,
    irPara,
    verTudo,
    mapa2D,
    subirVista,
    get mapa() {
      return mapa;
    },
    get cerebroAtual() {
      return alvoCerebro?.nome ?? null;
    },
    pausar(sim) {
      pausado = sim;
      sujo = true;
      clearTimeout(retomarGiro);
      controles.autoRotate = !sim && !calmo && !foco && !alvoCerebro;
    },
    calmo,
    get leve() {
      return leve;
    },
    definirLeve(sim) {
      medido = true;
      leve = sim;
      try {
        localStorage.setItem('cerebro-leve', sim ? '1' : '0');
      } catch {}
      aplicarLeve();
    },
    buscar(ids, ordem) {
      busca = ids;
      desenharConstelacao(ids ? ordem : null);
      aplicarConjunto();
    },
  };
}
