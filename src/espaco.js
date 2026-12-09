// Fundo de espaço sideral: nebulosa procedural (assada uma vez num cubemap) com a via láctea
// no plano galáctico real, mais estrelas por classe espectral que cintilam. Tudo longe, girando devagar.

import * as THREE from 'three';

const RAIO_CEU = 2600;
const ESTRELAS = 7000;
// Plano galáctico real: polo norte galáctico (RA 12h51,4m, Dec +27,13) e centro (RA 17h45,6m, Dec -28,94).
const NORMAL_FAIXA = raDecParaDirecao(12 + 51.4 / 60, 27.13);
const CENTRO_GAL = raDecParaDirecao(17 + 45.6 / 60, -28.94);

const RUIDO = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float ruido(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * ruido(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`;

const NEBULOSA_VERTICE = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULOSA_FRAGMENTO = /* glsl */ `
  uniform vec3 uFaixa;
  uniform vec3 uCentro;
  varying vec3 vDir;
  ${RUIDO}
  void main() {
    vec3 d = normalize(vDir);
    float bojo = smoothstep(0.2, 0.95, dot(d, uCentro)); // bojo galáctico, em Sagitário
    float faixa = exp(-pow(dot(d, uFaixa), 2.0) * (9.0 - 5.0 * bojo)); // mais larga perto do centro
    float n2 = fbm(d * 5.0 + 7.3);
    // Uma máscara de fbm por cor, cada uma com escala e deslocamento próprios.
    float mAmbar = smoothstep(0.60, 0.85, fbm(d * 2.0 + vec3(1.7, 0.0, 3.1))) * (0.5 + 0.5 * faixa);
    float mPetroleo = smoothstep(0.62, 0.87, fbm(d * 2.6 + vec3(-4.2, 2.5, 0.9))) * (0.5 + 0.5 * faixa);
    float mFerrugem = smoothstep(0.64, 0.86, fbm(d * 3.4 + vec3(2.2, 7.7, -5.0))) * (0.5 + 0.5 * faixa);
    float mReflexo = smoothstep(0.58, 0.83, fbm(d * 1.6 + vec3(6.3, -1.1, 2.4))) * (0.6 + 0.4 * faixa);
    vec3 c = vec3(0.010, 0.007, 0.025);
    c += vec3(0.45, 0.32, 0.08) * mAmbar * 0.30;      // Hα dourado-esverdeado
    c += vec3(0.05, 0.33, 0.40) * mPetroleo * 0.32;   // OIII azul-petróleo
    c += vec3(0.50, 0.14, 0.07) * mFerrugem * 0.30;   // SII ferrugem
    c += vec3(0.08, 0.14, 0.45) * mReflexo * 0.32;    // azul de reflexão
    c += vec3(0.07, 0.06, 0.1) * faixa * n2 * 0.55 * (1.0 + 1.8 * bojo); // faixa mais clara no bojo
    c *= 1.0 - smoothstep(0.55 - 0.1 * bojo, 0.8, fbm(d * 6.0 + 3.0)) * (0.55 + 0.3 * bojo) * faixa; // poeira escura, mais marcada no bojo
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= min(1.0, 0.2 / max(l, 1e-4)); // teto de luminância: fundo, nunca competir com o grafo
    gl_FragColor = vec4(c, 1.0);
  }
`;

const ESTRELA_VERTICE = /* glsl */ `
  uniform float uTempo, uDpr;
  attribute float aTam, aFase;
  attribute vec3 aCor;
  varying vec3 vCor;
  void main() {
    float pisca = 0.72 + 0.28 * sin(uTempo * (0.4 + aFase * 2.6) + aFase * 60.0);
    vCor = aCor * pisca;
    gl_PointSize = aTam * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ESTRELA_FRAGMENTO = /* glsl */ `
  varying vec3 vCor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d2 = dot(p, p);
    // Halo some antes da borda do sprite; sem isso as estrelas fortes viram quadrados.
    float a = (exp(-d2 * 60.0) + 0.22 * exp(-d2 * 10.0)) * (1.0 - smoothstep(0.12, 0.25, d2));
    if (a < 0.01) discard;
    gl_FragColor = vec4(vCor * a, a);
  }
`;

// Picos de difração: cruz fina de 4 pontas, só nas estrelas mais brilhantes.
const PICO_FRAGMENTO = /* glsl */ `
  varying vec3 vCor;
  void main() {
    vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
    float a = exp(-p.y * 70.0) * pow(max(1.0 - p.x, 0.0), 2.5) + exp(-p.x * 70.0) * pow(max(1.0 - p.y, 0.0), 2.5);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vCor * a * 0.55, a);
  }
`;

// Cores por classe espectral (tabela de M. Charity) e peso no céu visível.
const CLASSES = {
  O: { cor: 0x9bb0ff, peso: 0.005 },
  B: { cor: 0xaabfff, peso: 0.10 },
  A: { cor: 0xcad7ff, peso: 0.20 },
  F: { cor: 0xf8f7ff, peso: 0.15 },
  G: { cor: 0xfff4ea, peso: 0.15 },
  K: { cor: 0xffd2a1, peso: 0.30 },
  M: { cor: 0xffcc6f, peso: 0.095 },
};
const rgb = (hex) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const CLASSE_COR = Object.fromEntries(Object.entries(CLASSES).map(([k, v]) => [k, rgb(v.cor)]));
function sortearClasse() {
  let r = Math.random();
  for (const [k, v] of Object.entries(CLASSES)) if ((r -= v.peso) < 0) return k;
  return 'K';
}
// Constelações em J2000 (com a classe espectral de cada estrela): estrelas [ascensão reta em horas, declinação em graus] e linhas por índice.
const CONSTELACOES = [
  { nome: 'Cruzeiro do Sul', classes: 'BBMB', estrelas: [[12.443, -63.10], [12.795, -59.69], [12.519, -57.11], [12.252, -58.75]], linhas: [[0, 2], [1, 3]] },
  { nome: 'Órion', classes: 'MBBBBBBO', estrelas: [[5.919, 7.41], [5.242, -8.20], [5.419, 6.35], [5.796, -9.67], [5.679, -1.94], [5.604, -1.20], [5.533, -0.30], [5.585, 9.93]], linhas: [[7, 0], [7, 2], [0, 4], [2, 6], [4, 5], [5, 6], [4, 3], [6, 1]] },
  { nome: 'Escorpião', classes: 'MBBBBBKBBFFFBBB', estrelas: [[16.490, -26.43], [16.091, -19.81], [16.006, -22.62], [15.981, -26.11], [16.353, -25.59], [16.598, -28.22], [16.836, -34.29], [16.864, -38.05], [16.909, -42.36], [17.203, -43.24], [17.622, -43.00], [17.793, -40.13], [17.708, -39.03], [17.560, -37.10], [17.513, -37.30]], linhas: [[1, 2], [2, 3], [2, 4], [4, 0], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14]] },
  { nome: 'Ursa Maior', classes: 'KAAAAAB', estrelas: [[11.062, 61.75], [11.031, 56.38], [11.897, 53.69], [12.257, 57.03], [12.900, 55.96], [13.399, 54.93], [13.792, 49.31]], linhas: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]] },
  { nome: 'Cassiopeia', classes: 'BABKF', estrelas: [[1.907, 63.67], [1.430, 60.24], [0.945, 60.72], [0.675, 56.54], [0.153, 59.15]], linhas: [[4, 3], [3, 2], [2, 1], [1, 0]] },
  { nome: 'Leão', classes: 'BAKAAAFK', estrelas: [[10.139, 11.97], [10.122, 16.76], [10.333, 19.84], [11.235, 20.52], [11.818, 14.57], [11.237, 15.43], [10.278, 23.42], [9.879, 26.01]], linhas: [[0, 1], [1, 2], [2, 6], [6, 7], [2, 3], [3, 4], [4, 5], [5, 0], [3, 5]] },
  { nome: 'Cisne', classes: 'AFKKB', estrelas: [[20.690, 45.28], [20.370, 40.26], [19.512, 27.96], [20.770, 33.97], [19.749, 45.13]], linhas: [[0, 1], [1, 2], [4, 1], [1, 3]] },
  { nome: 'Gêmeos', classes: 'AKAMGF', estrelas: [[7.577, 31.89], [7.755, 28.03], [6.629, 16.40], [6.383, 22.51], [6.732, 25.13], [7.335, 21.98]], linhas: [[0, 4], [4, 3], [1, 5], [5, 2], [4, 5]] },
  { nome: 'Touro', classes: 'KBBKK', estrelas: [[4.599, 16.51], [5.438, 28.61], [5.627, 21.14], [4.477, 19.18], [4.330, 15.63]], linhas: [[4, 0], [0, 1], [0, 2], [3, 4]] },
  { nome: 'Sagitário', classes: 'BKKBAKKB', estrelas: [[18.403, -34.38], [18.350, -29.83], [18.466, -25.42], [18.921, -26.30], [19.043, -29.88], [19.116, -27.67], [18.098, -30.42], [18.761, -26.99]], linhas: [[6, 1], [1, 2], [2, 7], [7, 3], [3, 5], [5, 4], [4, 0], [0, 6]] },
  { nome: 'Lira', classes: 'ABBAM', estrelas: [[18.616, 38.78], [18.835, 33.36], [18.982, 32.69], [18.739, 39.67], [18.746, 37.60]], linhas: [[0, 4], [4, 1], [1, 2], [2, 4]] },
  { nome: 'Centauro', classes: 'GBBBABKK', estrelas: [[14.660, -60.84], [14.064, -60.37], [13.665, -53.47], [13.925, -47.29], [12.692, -48.96], [12.139, -50.72], [14.592, -42.16], [14.111, -36.37]], linhas: [[0, 1], [1, 2], [2, 5], [5, 4], [2, 3], [3, 7], [3, 6]] },
];

// RA (horas) e Dec (graus) para direção unitária.
export function raDecParaDirecao(ra, dec) {
  const a = ra * 15 * (Math.PI / 180), d = dec * (Math.PI / 180);
  return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
}

function criarRotulo(texto) {
  const tela = document.createElement('canvas');
  tela.width = 512;
  tela.height = 64;
  const textura = new THREE.CanvasTexture(tela);
  const desenhar = () => {
    const g = tela.getContext('2d');
    g.clearRect(0, 0, 512, 64);
    g.font = '600 28px "Chakra Petch", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(170, 160, 255, 0.55)';
    g.fillText(texto, 256, 32);
    textura.needsUpdate = true;
  };
  desenhar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenhar);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false, sizeAttenuation: true, fog: false, toneMapped: false }));
  sprite.scale.set(800, 100, 1); // altura ~100 a 2340 de distância
  return sprite;
}

export function criarEspaco(cena, dpr, renderer) {
  const ceu = new THREE.Group();
  cena.add(ceu);

  // Assa a nebulosa uma vez num cubemap e usa como fundo da cena (sem custo por quadro).
  const esfera = new THREE.SphereGeometry(RAIO_CEU, 64, 32);
  const matNeb = new THREE.ShaderMaterial({
    uniforms: { uFaixa: { value: NORMAL_FAIXA }, uCentro: { value: CENTRO_GAL } },
    vertexShader: NEBULOSA_VERTICE,
    fragmentShader: NEBULOSA_FRAGMENTO,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const cenaTmp = new THREE.Scene();
  cenaTmp.add(new THREE.Mesh(esfera, matNeb));
  const cubeRT = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter });
  new THREE.CubeCamera(1, RAIO_CEU * 2, cubeRT).update(renderer, cenaTmp);
  esfera.dispose();
  matNeb.dispose();
  cena.background = cubeRT.texture;

  // Estrelas (campo e constelações) acumuladas aqui; as mais brilhantes ganham picos de difração.
  const candidatas = [];

  const pos = new Float32Array(ESTRELAS * 3);
  const tam = new Float32Array(ESTRELAS);
  const fase = new Float32Array(ESTRELAS);
  const cor = new Float32Array(ESTRELAS * 3);
  const d = new THREE.Vector3();
  for (let i = 0; i < ESTRELAS; ) {
    d.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    const l = d.length();
    if (l > 1 || l < 0.01) continue;
    d.divideScalar(l);
    // Mais estrelas na faixa da via láctea.
    const faixa = Math.exp(-(d.dot(NORMAL_FAIXA) ** 2) * 9);
    const bojo = Math.max(0, d.dot(CENTRO_GAL)) ** 2; // mais estrelas rumo ao centro galáctico
    if (Math.random() > 0.15 + 0.45 * faixa + 0.4 * faixa * bojo) continue;
    d.multiplyScalar(RAIO_CEU * (0.7 + Math.random() * 0.25));
    pos.set([d.x, d.y, d.z], i * 3);
    // Muitas fracas, pouquíssimas fortes (lei de potência); tamanho segue o brilho.
    const forca = 0.35 + 2.2 * Math.random() ** 6;
    tam[i] = 1 + 2.2 * forca;
    fase[i] = Math.random();
    const base = CLASSE_COR[sortearClasse()];
    cor.set([base[0] * forca, base[1] * forca, base[2] * forca], i * 3);
    candidatas.push({ p: d.toArray(), tam: tam[i], fase: fase[i], cor: [base[0] * forca, base[1] * forca, base[2] * forca] });
    i++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aTam', new THREE.BufferAttribute(tam, 1));
  geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
  geo.setAttribute('aCor', new THREE.BufferAttribute(cor, 3));
  const uniformes = { uTempo: { value: 0 }, uDpr: { value: dpr } };
  const estrelas = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: uniformes,
      vertexShader: ESTRELA_VERTICE,
      fragmentShader: ESTRELA_FRAGMENTO,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  estrelas.renderOrder = -1;
  estrelas.frustumCulled = false;
  ceu.add(estrelas);

  // Constelações: estrelas fixas, linhas que respiram e nomes discretos.
  const raio = RAIO_CEU * 0.9;
  const cPos = [], cTam = [], cFase = [], cCor = [], segmentos = [];
  const Y = new THREE.Vector3(0, 1, 0);
  CONSTELACOES.forEach((c, k) => {
    const inicio = cPos.length / 3;
    const centro = new THREE.Vector3();
    c.estrelas.forEach(([ra, dec], i) => {
      const p = raDecParaDirecao(ra, dec).multiplyScalar(raio);
      cPos.push(p.x, p.y, p.z);
      cTam.push(6 + ((i * 7 + k * 3) % 5));
      cFase.push(((i * 37 + k * 11) % 100) / 100);
      const base = CLASSE_COR[c.classes[i]] || CLASSE_COR.F;
      const cor = base.map((v) => v * 2);
      cCor.push(...cor);
      candidatas.push({ p: [p.x, p.y, p.z], tam: cTam[cTam.length - 1], fase: cFase[cFase.length - 1], cor });
      centro.add(p);
    });
    c.linhas.forEach(([a, b]) => {
      const i = (inicio + a) * 3, j = (inicio + b) * 3;
      segmentos.push(cPos[i], cPos[i + 1], cPos[i + 2], cPos[j], cPos[j + 1], cPos[j + 2]);
    });
    const rotulo = criarRotulo(c.nome);
    const dir = centro.divideScalar(c.estrelas.length).normalize();
    // Deslocamento para o "alto" tangente à esfera (com fallback perto do polo).
    const alto = Y.clone().sub(dir.clone().multiplyScalar(dir.dot(Y)));
    if (alto.lengthSq() < 1e-4) alto.set(1, 0, 0);
    rotulo.position.copy(dir.multiplyScalar(raio)).add(alto.normalize().multiplyScalar(90));
    rotulo.renderOrder = -1;
    rotulo.frustumCulled = false;
    ceu.add(rotulo);
  });
  const geoC = new THREE.BufferGeometry();
  geoC.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  geoC.setAttribute('aTam', new THREE.Float32BufferAttribute(cTam, 1));
  geoC.setAttribute('aFase', new THREE.Float32BufferAttribute(cFase, 1));
  geoC.setAttribute('aCor', new THREE.Float32BufferAttribute(cCor, 3));
  const estrelasC = new THREE.Points(geoC, estrelas.material);
  estrelasC.renderOrder = -1;
  estrelasC.frustumCulled = false;
  ceu.add(estrelasC);

  // Picos de difração nas ~20 estrelas mais brilhantes, 3x o tamanho e cintilando junto.
  const top = candidatas.sort((x, y) => y.tam - x.tam).slice(0, 20);
  const geoP = new THREE.BufferGeometry();
  geoP.setAttribute('position', new THREE.Float32BufferAttribute(top.flatMap((e) => e.p), 3));
  geoP.setAttribute('aTam', new THREE.Float32BufferAttribute(top.map((e) => e.tam * 3), 1));
  geoP.setAttribute('aFase', new THREE.Float32BufferAttribute(top.map((e) => e.fase), 1));
  geoP.setAttribute('aCor', new THREE.Float32BufferAttribute(top.flatMap((e) => e.cor), 3));
  const picos = new THREE.Points(geoP, new THREE.ShaderMaterial({
    uniforms: uniformes,
    vertexShader: ESTRELA_VERTICE,
    fragmentShader: PICO_FRAGMENTO,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  }));
  picos.renderOrder = -1;
  picos.frustumCulled = false;
  ceu.add(picos);

  const geoL = new THREE.BufferGeometry();
  geoL.setAttribute('position', new THREE.Float32BufferAttribute(segmentos, 3));
  const matL = new THREE.LineBasicMaterial({ color: 0x8fa8ff, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const linhas = new THREE.LineSegments(geoL, matL);
  linhas.renderOrder = -1;
  linhas.frustumCulled = false;
  ceu.add(linhas);

  return {
    escala(v) {
      uniformes.uDpr.value = v;
    },
    // Modo leve: menos estrelas no céu (as das constelações ficam).
    definirLeve(sim) {
      geo.setDrawRange(0, sim ? Math.floor(ESTRELAS * 0.4) : ESTRELAS);
    },
    atualizar(t) {
      uniformes.uTempo.value = t;
      matL.opacity = 0.18 + 0.05 * Math.sin(t * 0.5);
      ceu.rotation.y = t * 0.004;
      cena.backgroundRotation.y = t * 0.004;
    },
  };
}
