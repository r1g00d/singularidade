// Um buraco negro por cérebro: horizonte negro, anel de fótons, disco de acreção girando,
// matéria espiralando para dentro e lente gravitacional (pós-processamento na tela).

import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Maior que um cérebro (o disco inteiro tem ~340 de diâmetro): o buraco negro domina a cena sem tomar a tela.
export const HORIZONTE = 40;
const K = HORIZONTE / 9; // as constantes de movimento foram calibradas com horizonte 9
const DISCO_DENTRO = HORIZONTE * 1.45;
export const DISCO_FORA = HORIZONTE * 4.2;
const QUEDA = 450; // partículas caindo no disco, por buraco negro
const FIO = 140; // partículas do fio que o buraco negro puxa de cada cérebro dele
const FIO_MAX = 420; // teto por buraco negro (com mais de 3 cérebros, eles dividem)

const DISCO_VERTICE = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DISCO_FRAGMENTO = /* glsl */ `
  uniform float uTempo, uDentro, uFora;
  uniform vec3 uCamLocal;
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    float r = length(vP);
    float t = clamp((r - uDentro) / (uFora - uDentro), 0.0, 1.0);
    // Rotação diferencial: o lado de dentro gira mais rápido (Kepler).
    float giro = atan(vP.y, vP.x) + uTempo * (0.9 / pow(0.25 + t, 1.5));
    vec2 c = vec2(cos(giro), sin(giro));
    float faixas = ruido(c * 3.0 + vec2(t * 9.0, 0.0)) * 0.6 + ruido(c * 9.0 + vec2(t * 26.0, 3.0)) * 0.4;
    vec3 quente = vec3(2.8, 2.2, 1.6);
    vec3 meio = vec3(2.3, 0.95, 0.25);
    vec3 frio = vec3(1.1, 0.12, 0.85);
    vec3 cor = t < 0.35 ? mix(quente, meio, t / 0.35) : mix(meio, frio, (t - 0.35) / 0.65);
    float borda = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.65, 1.0, t));
    float a = borda * (0.3 + 0.8 * faixas);
    // Doppler: o lado que vem na direção da câmera fica mais claro e azulado; o que se afasta, mais escuro e avermelhado.
    // O padrão do disco anda no sentido horário (o ângulo de um traço fixo cai com o tempo).
    vec3 vel = normalize(vec3(vP.y, -vP.x, 0.0));
    float beta = 0.45 * sqrt(uDentro / max(r, 0.001));
    float cosT = dot(vel, normalize(uCamLocal - vec3(vP, 0.0)));
    float gama = 1.0 / sqrt(1.0 - beta * beta);
    float D = 1.0 / (gama * (1.0 - beta * cosT));
    a *= clamp(pow(D, 3.0), 0.2, 2.0);
    cor = mix(cor, cor * vec3(0.8, 0.9, 1.25), clamp(D - 1.0, 0.0, 1.0) * 0.5);
    cor = mix(cor, cor * vec3(1.2, 0.75, 0.6), clamp(1.0 - D, 0.0, 1.0) * 0.6);
    // Disco grande cobre muitos pixels: emissão menor para o bloom não estourar tudo em branco.
    gl_FragColor = vec4(cor * a * 0.42, a);
  }
`;

const LENTE = {
  uniforms: {
    tDiffuse: { value: null },
    uCentro: { value: new THREE.Vector2(0.5, 0.5) },
    uRaio: { value: 0 },
    uAspecto: { value: 1 },
    uDesfoque: { value: 1 },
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
    uniform float uRaio, uAspecto, uDesfoque, uAltura;
    uniform vec4 uEl;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - uCentro;
      d.x *= uAspecto;
      float r = length(d);
      vec2 uv = vUv;
      if (uRaio > 0.0 && r > uRaio * 1.02) {
        // Lente fina: a luz de trás aparece deslocada para fora (anel de Einstein em r = uRaio).
        float desvio = uRaio * uRaio / r * (1.0 - smoothstep(uRaio * 4.0, uRaio * 9.0, r));
        vec2 o = normalize(d) * desvio;
        o.x /= uAspecto;
        uv = vUv - o;
      }
      // Desfoque do espaço colado no contorno do disco (que fica nítido): faixa de poucos pixels, medida a partir
      // da elipse do disco na tela. Só gasta as amostras extras dentro da faixa.
      float peso = 0.0;
      float det = uEl.x * uEl.w - uEl.z * uEl.y;
      if (uRaio > 0.0 && uDesfoque > 0.5 && abs(det) > 1e-10) {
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
          // Disco de Vogel: amostras espalhadas pelo ângulo de ouro.
          float fi = float(i);
          float a = fi * 2.39996 + giro;
          vec2 o = vec2(cos(a), sin(a)) * sqrt(fi / 15.0) * raioBorrao;
          o.x /= uAspecto;
          soma += texture2D(tDiffuse, uv + o);
        }
        gl_FragColor = soma / 16.0;
      } else {
        gl_FragColor = texture2D(tDiffuse, uv);
      }
    }
  `,
};

function texturaAnel() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.36, 'rgba(255,255,255,0)');
  gr.addColorStop(0.4, 'rgba(255,255,255,1)');
  gr.addColorStop(0.46, 'rgba(255,255,255,0.35)');
  gr.addColorStop(0.7, 'rgba(255,255,255,0.06)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  // Anéis de fótons secundários: luz que deu 2, 3, 4 voltas; cada um mais fino e mais fraco,
  // apertados logo depois do anel principal (como na visualização da NASA Goddard).
  for (const [raio, largura, alfa] of [[0.418, 1.4, 0.55], [0.428, 0.9, 0.3], [0.434, 0.55, 0.15]]) {
    g.beginPath();
    g.arc(128, 128, raio * 128, 0, Math.PI * 2);
    g.lineWidth = largura;
    g.strokeStyle = `rgba(255,255,255,${alfa})`;
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}


const suave = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// Um buraco negro por cérebro (pasta). A matéria em queda e o fio puxado do cérebro são de cada um;
// a lente e o desfoque (tela inteira) ficam no buraco que aparece maior na tela.
export function criarSingularidades(cena, brilho, calmo) {
  const geoHorizonte = new THREE.SphereGeometry(HORIZONTE, 48, 32);
  const matHorizonte = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  const matAnel = new THREE.SpriteMaterial({
    map: texturaAnel(),
    color: new THREE.Color(1.5, 1.1, 0.7),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const geoDisco = new THREE.RingGeometry(DISCO_DENTRO, DISCO_FORA, 192, 8);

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
    raiz.add(new THREE.Mesh(geoHorizonte, matHorizonte));
    const anel = new THREE.Sprite(matAnel);
    anel.scale.setScalar(HORIZONTE * 3.2);
    raiz.add(anel);

    // Plano do disco, inclinado; disco e matéria em queda giram nele.
    const plano = new THREE.Group();
    raiz.add(plano);
    const uniformesDisco = {
      uTempo: { value: 0 },
      uDentro: { value: DISCO_DENTRO },
      uFora: { value: DISCO_FORA },
      uCamLocal: { value: new THREE.Vector3(0, 0, 1000) },
    };
    const disco = new THREE.Mesh(
      geoDisco,
      new THREE.ShaderMaterial({
        uniforms: uniformesDisco,
        vertexShader: DISCO_VERTICE,
        fragmentShader: DISCO_FRAGMENTO,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    disco.rotation.x = -Math.PI / 2;
    plano.add(disco);

    // Matéria caindo: espiral para dentro, mais rápida e mais quente perto do horizonte.
    const raios = new Float32Array(QUEDA);
    const angulos = new Float32Array(QUEDA);
    const alturas = new Float32Array(QUEDA);
    const renascer = (i, longe) => {
      raios[i] = longe ? DISCO_FORA * (1.1 + Math.random() * 1.6) : HORIZONTE + Math.random() * DISCO_FORA * 2.5;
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
        size: 1.6 * K,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    queda.frustumCulled = false;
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
    fio.visible = false;
    raiz.add(fio);

    const b = {
      raiz,
      plano,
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
        uniformesDisco.uCamLocal.value.copy(camera.position);
        disco.worldToLocal(uniformesDisco.uCamLocal.value);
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
          cores.set([cor.r, cor.g, cor.b], i * 3);
        }
        geoQueda.attributes.position.needsUpdate = true;
        geoQueda.attributes.color.needsUpdate = true;

        const n = this.cerebros.length;
        if (!n) return;
        // O braço gira junto com o cérebro: as partículas só andam ao longo dele (de leve, acelerando para dentro).
        for (let k = 0; k < n; k++) this.rel[k].copy(this.cerebros[k].pos).sub(raiz.position);
        const fpos = geoFio.attributes.position.array;
        const fcores = geoFio.attributes.color.array;
        for (let i = 0; i < this.total; i++) {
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
  const contagemFio = (b) => (leve ? b.total >> 1 : b.total);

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
      lente.uniforms.uDesfoque.value = sim ? 0 : 1;
      for (const b of buracos) b.geoFio.setDrawRange(0, contagemFio(b));
    },
  };
}
