// Monta dist/pwa/: o app instalável (PWA) para publicar numa página https (GitHub Pages).
// Uso: npm run pwa. O arquivo único dist/singularidade.html continua sendo o app; aqui só entram manifesto, ícones e service worker.
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pasta = path.join(raiz, 'dist', 'pwa');
const html = await readFile(path.join(raiz, 'dist', 'singularidade.html'));
await mkdir(path.join(pasta, 'telas'), { recursive: true });
// Capturas FHD (1920x1080) que o Chrome mostra na janela de instalação.
const TELAS = [['mapa-3d.jpg', 'Mapa 3D: cada projeto é um buraco negro'], ['modo-2d.jpg', 'Modo 2D: vista de cima com todos os nomes'], ['lista-de-notas.jpg', 'Lista de notas, da mais recente para a mais antiga']];
for (const [arq] of TELAS) await copyFile(path.join(raiz, 'docs', 'telas', arq), path.join(pasta, 'telas', arq));

// ---- Ícone: o buraco negro da marca, desenhado ponto a ponto (sem biblioteca de imagem).
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (b) => {
  let c = -1;
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const bloco = (tipo, dados) => {
  const b = Buffer.alloc(12 + dados.length);
  b.writeUInt32BE(dados.length, 0);
  b.write(tipo, 4, 'latin1');
  dados.copy(b, 8);
  b.writeUInt32BE(crc(b.subarray(4, 8 + dados.length)), 8 + dados.length);
  return b;
};
const png = (n, rgba) => {
  const lin = Buffer.alloc(n * (n * 4 + 1));
  for (let y = 0; y < n; y++) rgba.copy(lin, y * (n * 4 + 1) + 1, y * n * 4, (y + 1) * n * 4);
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(n, 0);
  cab.writeUInt32BE(n, 4);
  cab.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', cab), bloco('IDAT', deflateSync(lin)), bloco('IEND', Buffer.alloc(0))]);
};
const mistura = (f, c, a) => [f[0] + (c[0] - f[0]) * a, f[1] + (c[1] - f[1]) * a, f[2] + (c[2] - f[2]) * a];
const hex = (h) => [h >> 16, (h >> 8) & 255, h & 255];
const passo = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
function ponto(u, v) {
  // u, v em unidades do desenho de 64x64 (centro 32,32)
  let c = hex(0x04030c);
  const dx = u - 32, dy = v - 32;
  const r = Math.hypot(dx, dy);
  // halo
  if (r < 31) c = mistura(c, mistura(hex(0xff8a1f), hex(0xff5a1a), passo(15.5, 23.25, r)), r < 15.5 ? 0.9 : r < 23.25 ? 0.9 - 0.55 * passo(15.5, 23.25, r) : 0.35 * (1 - passo(23.25, 31, r)));
  const el = (largura) => {
    const ex = u - 32, ey = v - 34;
    const f = Math.hypot(ex / 29, ey / 7) || 1e-6;
    const grad = Math.hypot(ex / 841, ey / 49) / f;
    if (Math.abs(f - 1) / grad > largura / 2) return null;
    const t = passo(3, 61, u);
    return t < 0.5 ? mistura(hex(0xff6a1a), hex(0xffd9a0), t * 2) : mistura(hex(0xffd9a0), hex(0xff6a1a), (t - 0.5) * 2);
  };
  if (v < 34) {
    const d = el(3);
    if (d) c = mistura(c, d, 0.5);
  }
  if (r < 15) c = hex(0x05030f);
  if (r >= 14.2 && r < 15.8) c = hex(0xffb547);
  if (v >= 34) {
    const d = el(3.6);
    if (d) c = d;
  }
  return c;
}
function icone(n) {
  const px = Buffer.alloc(n * n * 4);
  const k = (n * 0.8) / 64; // o desenho ocupa 80% do quadrado: cabe na zona segura de ícone mascarável
  const off = (n - 64 * k) / 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let s = [0, 0, 0];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const c = ponto((x + (i + 0.5) / 3 - off) / k, (y + (j + 0.5) / 3 - off) / k);
        s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]];
      }
      px.set([s[0] / 9, s[1] / 9, s[2] / 9, 255].map(Math.round), (y * n + x) * 4);
    }
  }
  return png(n, px);
}
await writeFile(path.join(pasta, 'icon-192.png'), icone(192));
await writeFile(path.join(pasta, 'icon-512.png'), icone(512));

// ---- Manifesto e service worker
await writeFile(
  path.join(pasta, 'manifest.webmanifest'),
  JSON.stringify({
    name: 'Singularidade',
    short_name: 'Singularidade',
    description: 'Suas notas em Markdown num mapa 3D.',
    lang: 'pt-BR',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#04030c',
    theme_color: '#04030c',
    screenshots: TELAS.map(([arq, label]) => ({ src: 'telas/' + arq, sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label })),
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  }),
);
const versao = createHash('sha1').update(html).update(await readFile(path.join(pasta, 'manifest.webmanifest'))).digest('hex').slice(0, 10);
await writeFile(
  path.join(pasta, 'sw.js'),
  `// Guarda o app para abrir sem internet. A versão muda com o conteúdo, então cada publicação nova troca o cache sozinha.
const V = 'singularidade-${versao}';
const ARQUIVOS = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(ARQUIVOS)).then(() => skipWaiting()));
});
addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => clients.claim()));
});
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Página: tenta a rede (pega a versão nova) e cai no cache sem internet. O resto sai do cache.
  e.respondWith(
    e.request.mode === 'navigate'
      ? fetch(e.request).then((r) => (caches.open(V).then((c) => c.put('./', r.clone())), r)).catch(() => caches.match('./'))
      : caches.match(e.request).then((r) => r || fetch(e.request)),
  );
});
`,
);
await writeFile(path.join(pasta, 'index.html'), html);
console.log(`ok: ${pasta} (versão ${versao})`);
