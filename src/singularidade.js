// Um buraco negro por cérebro: horizonte negro, anel de fótons, disco de acreção girando,
// matéria espiralando para dentro e lente gravitacional (pós-processamento na tela).

import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Maior que um cérebro (o disco inteiro tem ~340 de diâmetro): o buraco negro domina a cena sem tomar a tela.
export const HORIZONTE = 40;
const K = HORIZONTE / 9; // as constantes de movimento foram calibradas com horizonte 9
const RS = HORIZONTE / 2.598; // raio de Schwarzschild: a sombra (parâmetro crítico) tem 2,6 rs e fica do tamanho do HORIZONTE
const DISCO_DENTRO = HORIZONTE * 1.15; // última órbita estável: 3 rs
export const DISCO_FORA = HORIZONTE * 4.2;
const QUEDA = 450; // partículas caindo no disco, por buraco negro
const FIO = 140; // partículas do fio que o buraco negro puxa de cada cérebro dele
const FIO_MAX = 420; // teto por buraco negro (com mais de 3 cérebros, eles dividem)

// Disco de acreção visto por traçado de raios na métrica de Schwarzschild (rs = 1): cada pixel segue um raio de luz
// curvado pelo buraco negro e vê o disco onde ele cruza o plano. Daí saem o arco do lado de trás do disco passando por
// cima do horizonte, o arco de baixo e o anel fino de fótons, como nas visualizações da NASA.
const DISCO_VERTICE = /* glsl */ `
  uniform float uS;
  varying vec2 vP;
  void main() {
    vP = position.xy;
    // Quadro sempre de frente para a câmera, centrado no buraco negro.
    vec4 centro = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * (centro + vec4(position.xy * uS, 0.0, 0.0));
  }
`;

const DISCO_FRAGMENTO = /* glsl */ `
  uniform float uTempo, uS, uRs, uDentro, uFora, uH, uBrilho;
  uniform int uPassos;
  uniform vec3 uD, uR, uU; // câmera (de dentro do buraco), direita e cima da tela, no plano do disco (disco = plano XZ)
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float acel(float u) { return -u + 1.5 * u * u; }

  // Cor do disco no ponto de raio rd (em rs) e ângulo psi; p = direção do ponto, tr = direção do raio traçado.
  vec4 disco(float rd, vec3 p, vec3 tr) {
    float t = clamp((rd - uDentro) / (uFora - uDentro), 0.0, 1.0);
    float psi = atan(p.z, p.x);
    // Rotação diferencial: por dentro gira mais rápido.
    float giro = psi - uTempo * (0.5 / pow(0.2 + t, 1.5));
    vec2 c = vec2(cos(giro), sin(giro));
    // Fios finos no sentido do raio e suaves no do ângulo (como as faixas da imagem da NASA).
    float fios = ruido(c * 1.6 + vec2(rd * 17.0, 0.0)) * 0.55 + ruido(c * 2.6 + vec2(rd * 61.0, 4.0)) * 0.45;
    float mancha = ruido(c * 3.0 + vec2(rd * 2.0, 9.0));
    // Doppler e desvio para o vermelho: o lado que vem na direção da câmera brilha mais.
    vec3 vd = normalize(vec3(-p.z, 0.0, p.x));
    float beta = sqrt(1.0 / (2.0 * max(rd - 1.0, 0.3)));
    float D = 1.0 / (1.0 / sqrt(1.0 - beta * beta) * (1.0 - beta * dot(vd, -tr))) * sqrt(max(1.0 - 1.0 / rd, 0.02));
    vec3 quente = vec3(2.6, 1.9, 1.15);
    vec3 meio = vec3(2.2, 0.85, 0.2);
    vec3 frio = vec3(0.95, 0.2, 0.04);
    vec3 cor = t < 0.3 ? mix(quente, meio, t / 0.3) : mix(meio, frio, (t - 0.3) / 0.7);
    cor = mix(cor, cor * vec3(1.15, 1.0, 0.9), clamp(D - 1.0, 0.0, 1.0) * 0.5);
    float borda = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.7, 1.0, t));
    float a = borda * (0.28 + 0.9 * fios) * (0.75 + 0.5 * mancha);
    float gan = clamp(pow(D, 2.2), 0.25, 1.7);
    return vec4(cor * a * gan * uBrilho, clamp(a * 1.25, 0.0, 0.93));
  }

  void main() {
    vec2 s = vP * uS / uRs;
    float bb = length(s);
    if (bb < 0.0001) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 e = normalize(uR * s.x + uU * s.y);
    vec3 col = vec3(0.0);
    float T = 1.0;
    bool fim = false;
    float u = 0.0, du = 1.0 / bb, phi = 0.0;
    float hAnt = uD.y;
    for (int i = 0; i < 200; i++) {
      if (i >= uPassos) break;
      float uAnt = u, phiAnt = phi;
      float km = acel(u);
      float um = u + 0.5 * uH * du;
      float dm = du + 0.5 * uH * km;
      u += uH * dm;
      du += uH * acel(um);
      phi += uH;
      if (u >= 1.0) { T = 0.0; fim = true; break; } // dentro do horizonte
      if (u < 0.0) { fim = true; break; } // escapou
      float hn = cos(phi) * uD.y + sin(phi) * e.y;
      if (hn * hAnt < 0.0) {
        float f = hAnt / (hAnt - hn);
        float uc = max(mix(uAnt, u, f), 0.0001);
        float rd = 1.0 / uc;
        if (rd > uDentro && rd < uFora) {
          float pc = mix(phiAnt, phi, f);
          vec3 p = cos(pc) * uD + sin(pc) * e;
          vec3 dp = (-sin(pc) * uD + cos(pc) * e) / uc - p * (du / (uc * uc));
          vec4 d = disco(rd, p, normalize(dp));
          col += T * d.rgb;
          T *= 1.0 - d.a;
          if (T < 0.02) { fim = true; break; }
        }
      }
      hAnt = hn;
    }
    // Anel de fótons: o que ainda daria voltas além do que o laço seguiu, fino e claro.
    float anel = exp(-pow((bb - 2.6) / 0.04, 2.0));
    col += vec3(1.7, 1.2, 0.75) * anel * 0.5 * T * uBrilho;
    float alfa = 1.0 - T + anel * 0.5 * T;
    gl_FragColor = vec4(col, clamp(alfa, 0.0, 1.0));
  }
`;

// Traçado de raios do disco e borrão da lente: normal e leve (o leve dobra o passo angular para cobrir a mesma volta).
const PASSOS = 140;
const PASSO_H = 0.045;
const PASSOS_LEVE = 70;
const PASSO_H_LEVE = 0.09;
const TAPS = 16;
const TAPS_LEVE = 8;

const LENTE = {
  uniforms: {
    uTaps: { value: TAPS }, // amostras do borrão (laço até 16)
    tDiffuse: { value: null },
    uCentro: { value: new THREE.Vector2(0.5, 0.5) },
    uRaio: { value: 0 },
    uAspecto: { value: 1 },
    uEl: { value: new THREE.Vector4() }, // eixos do disco na tela (elipse do contorno)
    uAltura: { value: 1080 }, // altura da imagem em pixels
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uCentro;
    uniform float uRaio, uAspecto, uAltura, uTaps;
    uniform vec4 uEl;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - uCentro;
      d.x *= uAspecto;
      vec2 uv = vUv; // a curvatura da luz é calculada no próprio disco (traçado de raios)
      // Desfoque do espaço colado no contorno do disco (que fica nítido): faixa de poucos pixels, medida a partir
      // da elipse do disco na tela. Só gasta as amostras extras dentro da faixa.
      float peso = 0.0;
      float det = uEl.x * uEl.w - uEl.z * uEl.y;
      if (uRaio > 0.0 && abs(det) > 1e-10) {
        vec2 q = vec2(uEl.w * d.x - uEl.z * d.y, uEl.x * d.y - uEl.y * d.x) / det; // posição no plano do disco; 1 = borda
        float esc = uAltura / 1080.0;
        float px = length(d) * (1.0 - 1.0 / max(length(q), 0.0001)) * uAltura; // pixels além da borda
        peso = smoothstep(0.0, 6.0 * esc, px) * (1.0 - smoothstep(18.0 * esc, 55.0 * esc, px));
      }
      if (peso > 0.01) {
        float raioBorrao = 4.5 / 1080.0 * peso; // no máximo ~4 px (em 1080p)
        // Giro aleatório por pixel: troca as cópias fantasmas por um grão fino.
        float giro = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
        vec4 soma = texture2D(tDiffuse, uv);
        for (int i = 1; i < 16; i++) {
          if (float(i) >= uTaps) break;
          // Disco de Vogel: amostras espalhadas pelo ângulo de ouro.
          float fi = float(i);
          float a = fi * 2.39996 + giro;
          vec2 o = vec2(cos(a), sin(a)) * sqrt(fi / (uTaps - 1.0)) * raioBorrao;
          o.x /= uAspecto;
          soma += texture2D(tDiffuse, uv + o);
        }
        gl_FragColor = soma / uTaps;
      } else {
        gl_FragColor = texture2D(tDiffuse, uv);
      }
    }
  `,
};

const suave = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// Um buraco negro por cérebro (pasta). A matéria em queda e o fio puxado do cérebro são de cada um;
// a lente e o desfoque (tela inteira) ficam no buraco que aparece maior na tela.
export function criarSingularidades(cena, brilho, calmo) {
  const geoHorizonte = new THREE.SphereGeometry(HORIZONTE, 48, 32);
  const matHorizonte = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  const geoQuadro = new THREE.PlaneGeometry(2, 2);
  const QUADRO = DISCO_FORA * 1.15; // meio lado do quadro de traçado de raios
  const qMundo = new THREE.Quaternion();

  const lente = new ShaderPass(LENTE);
  lente.setSize = (_, altura) => (lente.uniforms.uAltura.value = altura);

  const proj = new THREE.Vector3();
  const pontoU = new THREE.Vector3();
  const pontoV = new THREE.Vector3();
  const rel = new THREE.Vector3();
  const quente = new THREE.Color(2.4, 1.8, 1.2);
  const frio = new THREE.Color(1.0, 0.15, 0.8);
  const cor = new THREE.Color();

  const buracos = [];
  let ativos = 0;

  function criar() {
    const raiz = new THREE.Group();
    raiz.visible = false;
    cena.add(raiz);
    const horizonte = new THREE.Mesh(geoHorizonte, matHorizonte);
    horizonte.scale.setScalar(0.97); // fica por dentro da sombra: só oculta a matéria que passa por trás
    raiz.add(horizonte);

    // Plano do disco, inclinado; disco e matéria em queda giram nele.
    const plano = new THREE.Group();
    raiz.add(plano);
    const uniformesDisco = {
      uTempo: { value: 0 },
      uS: { value: QUADRO },
      uRs: { value: RS },
      uDentro: { value: DISCO_DENTRO / RS },
      uFora: { value: DISCO_FORA / RS },
      uH: { value: PASSO_H },
      uPassos: { value: PASSOS },
      uBrilho: { value: 0.5 },
      uD: { value: new THREE.Vector3(0, 0, 1) },
      uR: { value: new THREE.Vector3(1, 0, 0) },
      uU: { value: new THREE.Vector3(0, 1, 0) },
    };
    const quadro = new THREE.Mesh(
      geoQuadro,
      new THREE.ShaderMaterial({
        uniforms: uniformesDisco,
        vertexShader: DISCO_VERTICE,
        fragmentShader: DISCO_FRAGMENTO,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending, // cor já multiplicada pelo alfa: a sombra cobre o que está atrás, o disco soma luz
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    quadro.frustumCulled = false;
    quadro.renderOrder = 1;
    plano.add(quadro);
    // Só dá a orientação do disco (plano XZ do buraco negro) para o contorno usado pelo desfoque.
    const disco = new THREE.Object3D();
    disco.rotation.x = -Math.PI / 2;
    plano.add(disco);

    // Matéria caindo: espiral para dentro, mais rápida e mais quente perto do horizonte.
    const raios = new Float32Array(QUEDA);
    const angulos = new Float32Array(QUEDA);
    const alturas = new Float32Array(QUEDA);
    const renascer = (i, longe) => {
      raios[i] = longe ? DISCO_FORA * (1.1 + Math.random() * 1.6) : HORIZONTE + Math.random() * DISCO_FORA * 1.6;
      angulos[i] = Math.random() * Math.PI * 2;
      alturas[i] = (Math.random() - 0.5) * 2;
    };
    for (let i = 0; i < QUEDA; i++) renascer(i, false);
    const geoQueda = new THREE.BufferGeometry();
    geoQueda.setAttribute('position', new THREE.BufferAttribute(new Float32Array(QUEDA * 3), 3));
    geoQueda.setAttribute('color', new THREE.BufferAttribute(new Float32Array(QUEDA * 3), 3));
    const queda = new THREE.Points(
      geoQueda,
      new THREE.PointsMaterial({
        map: brilho,
        size: 1.1 * K,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    queda.frustumCulled = false;
    queda.renderOrder = 2;
    plano.add(queda);

    // Fio puxado do cérebro: braço em espiral do cérebro até o buraco negro, preso ao cérebro enquanto ele anda.
    const progresso = new Float32Array(FIO_MAX);
    const velocidade = new Float32Array(FIO_MAX);
    const desvio = new Float32Array(FIO_MAX * 3);
    const geoFio = new THREE.BufferGeometry();
    geoFio.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FIO_MAX * 3), 3));
    geoFio.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FIO_MAX * 3), 3));
    const fio = new THREE.Points(
      geoFio,
      new THREE.PointsMaterial({
        map: brilho,
        size: 1.9 * K,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    fio.frustumCulled = false;
    fio.renderOrder = 2;
    fio.visible = false;
    raiz.add(fio);

    const b = {
      raiz,
      plano,
      uniformesDisco,
      disco,
      fio,
      geoFio,
      cerebros: [], // cérebros que giram em volta deste buraco negro: { nome, pos, cor, escala }
      rel: [],
      cores: [],
      total: 0, // partículas do fio em uso
      nome: null,
      fase: Math.random() * 100,
      raioTela: 0,
      semear() {
        for (let i = 0; i < FIO_MAX; i++) {
          progresso[i] = Math.random();
          velocidade[i] = 0.05 + Math.random() * 0.04;
          this.desviar(i);
        }
      },
      desviar(i) {
        // Ponto qualquer dentro do cérebro (a partícula i é do cérebro i mod n), achatado: de onde a matéria sai.
        const escala = this.cerebros.length ? this.cerebros[i % this.cerebros.length].escala : 1;
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const r = Math.cbrt(Math.random()) * 60 * escala;
        desvio[i * 3] = s * Math.cos(th) * r;
        desvio[i * 3 + 1] = u * r * 0.7;
        desvio[i * 3 + 2] = s * Math.sin(th) * r;
      },
      atualizar(t, dt, camera) {
        // Doppler não é movimento: segue ativo no modo calmo. Posição real (não unitária), pois o shader subtrai o ponto do disco.
        // Câmera e eixos da tela no sistema do disco (o plano do disco é o plano XZ).
        plano.getWorldQuaternion(qMundo).invert();
        uniformesDisco.uD.value.copy(camera.position).sub(raiz.position).normalize().applyQuaternion(qMundo);
        uniformesDisco.uR.value.set(1, 0, 0).applyQuaternion(camera.quaternion).applyQuaternion(qMundo);
        uniformesDisco.uU.value.set(0, 1, 0).applyQuaternion(camera.quaternion).applyQuaternion(qMundo);
        if (calmo) return;
        uniformesDisco.uTempo.value = t + this.fase;
        const pos = geoQueda.attributes.position.array;
        const cores = geoQueda.attributes.color.array;
        for (let i = 0; i < QUEDA; i++) {
          const r = raios[i];
          angulos[i] += dt * 2.2 * Math.pow(DISCO_DENTRO / r, 1.5);
          raios[i] -= dt * K * (1.5 + (70 * K) / r);
          if (raios[i] < HORIZONTE * 1.02) renascer(i, true);
          const k = Math.min(1, Math.max(0, (raios[i] - HORIZONTE) / (DISCO_FORA * 2)));
          pos[i * 3] = Math.cos(angulos[i]) * raios[i];
          pos[i * 3 + 1] = alturas[i] * Math.min(6 * K, raios[i] * 0.08);
          pos[i * 3 + 2] = Math.sin(angulos[i]) * raios[i];
          cor.copy(quente).lerp(frio, k).multiplyScalar(1.2 - k * 0.7);
          cores[i * 3] = cor.r;
          cores[i * 3 + 1] = cor.g;
          cores[i * 3 + 2] = cor.b;
        }
        geoQueda.attributes.position.needsUpdate = true;
        geoQueda.attributes.color.needsUpdate = true;

        const n = this.cerebros.length;
        if (!n) return;
        // O braço gira junto com o cérebro: as partículas só andam ao longo dele (de leve, acelerando para dentro).
        for (let k = 0; k < n; k++) this.rel[k].copy(this.cerebros[k].pos).sub(raiz.position);
        const fpos = geoFio.attributes.position.array;
        const fcores = geoFio.attributes.color.array;
        const ate = contagemFio(this); // no modo leve só se calcula o que se desenha
        for (let i = 0; i < ate; i++) {
          const k = i % n;
          const rc = this.rel[k];
          let s = progresso[i] + dt * velocidade[i] * (1 + 2.5 * progresso[i]);
          const f = Math.pow(Math.max(0, 1 - s), 1.3);
          const ang = 1.6 * s * s; // o que está mais perto gira mais rápido: o braço se enrola
          const c = Math.cos(ang);
          const sn = Math.sin(ang);
          const x0 = rc.x + desvio[i * 3];
          const y0 = rc.y + desvio[i * 3 + 1];
          const z0 = rc.z + desvio[i * 3 + 2];
          const x = (x0 * c - z0 * sn) * f;
          const z = (x0 * sn + z0 * c) * f;
          const y = y0 * f;
          const raio = Math.hypot(x, y, z);
          if (s >= 1 || raio < HORIZONTE * 1.05) {
            s = 0;
            this.desviar(i);
          }
          progresso[i] = s;
          const luz = suave(0, 0.15, s) * suave(HORIZONTE * 1.05, HORIZONTE * 2.2, raio) * 1.15;
          cor.copy(this.cores[k]).lerp(quente, s * s).multiplyScalar(luz);
          fpos[i * 3] = x;
          fpos[i * 3 + 1] = y;
          fpos[i * 3 + 2] = z;
          fcores[i * 3] = cor.r;
          fcores[i * 3 + 1] = cor.g;
          fcores[i * 3 + 2] = cor.b;
        }
        geoFio.attributes.position.needsUpdate = true;
        geoFio.attributes.color.needsUpdate = true;
      },
    };
    b.semear();
    return b;
  }

  function atualizar(t, dt, camera) {
    let melhor = null;
    for (let k = 0; k < ativos; k++) {
      const b = buracos[k];
      b.atualizar(t, dt, camera);
      proj.copy(b.raiz.position).project(camera);
      const dist = camera.position.distanceTo(b.raiz.position);
      const naFrente = proj.z < 1 && dist > HORIZONTE * 1.5;
      b.raioTela = naFrente ? HORIZONTE / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist) : 0;
      if (b.raioTela > 0 && (!melhor || b.raioTela > melhor.raioTela)) melhor = b;
    }
    if (!melhor) {
      lente.uniforms.uRaio.value = 0;
      return;
    }
    proj.copy(melhor.raiz.position).project(camera);
    lente.uniforms.uCentro.value.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5);
    lente.uniforms.uAspecto.value = camera.aspect;
    lente.uniforms.uRaio.value = melhor.raioTela * 2.0;
    // Contorno do disco na tela: os dois eixos do plano do disco projetados (sem contorno se a borda passa atrás da câmera).
    pontoU.set(DISCO_FORA, 0, 0);
    pontoV.set(0, DISCO_FORA, 0);
    melhor.disco.localToWorld(pontoU).project(camera);
    melhor.disco.localToWorld(pontoV).project(camera);
    const visivel = pontoU.z < 1 && pontoV.z < 1;
    const meio = camera.aspect * 0.5;
    lente.uniforms.uEl.value.set(
      visivel ? (pontoU.x - proj.x) * meio : 0,
      visivel ? (pontoU.y - proj.y) * 0.5 : 0,
      visivel ? (pontoV.x - proj.x) * meio : 0,
      visivel ? (pontoV.y - proj.y) * 0.5 : 0,
    );
  }

  let leve = false;
  const contagemFio = (b) => (leve ? b.total >> 2 : b.total);
  // Leve: metade dos passos do traçado de raios, com o passo angular dobrado (mesma volta de 2π, integração mais grossa).
  const aplicarTracado = (u) => {
    u.uPassos.value = leve ? PASSOS_LEVE : PASSOS;
    u.uH.value = leve ? PASSO_H_LEVE : PASSO_H;
  };

  return {
    lente,
    atualizar,
    // lista: [{ centro, cerebros, inclX, inclZ }]; cerebros = [{ nome, pos, cor, escala }] (podem ser vários, ou nenhum).
    // Lista vazia: nenhum buraco negro.
    definir(lista) {
      while (buracos.length < lista.length) buracos.push(criar());
      ativos = lista.length;
      buracos.forEach((b, k) => {
        const item = lista[k];
        aplicarTracado(b.uniformesDisco);
        b.raiz.visible = Boolean(item);
        if (!item) return;
        b.raiz.position.copy(item.centro);
        b.plano.rotation.set(item.inclX ?? 0.38, 0, item.inclZ ?? 0.12);
        const cerebros = item.cerebros ?? [];
        const nome = cerebros.map((c) => c.nome).join('|');
        b.cerebros = cerebros;
        b.rel = cerebros.map(() => new THREE.Vector3());
        b.cores = cerebros.map((c) => new THREE.Color(c.cor));
        b.total = Math.min(FIO_MAX, FIO * cerebros.length);
        if (nome !== b.nome) b.semear();
        b.nome = nome;
        b.fio.visible = !calmo && cerebros.length > 0;
        b.geoFio.setDrawRange(0, contagemFio(b));
      });
    },
    definirLeve(sim) {
      leve = sim;
      lente.uniforms.uTaps.value = sim ? TAPS_LEVE : TAPS;
      for (const b of buracos) {
        b.geoFio.setDrawRange(0, contagemFio(b));
        aplicarTracado(b.uniformesDisco);
      }
    },
  };
}
