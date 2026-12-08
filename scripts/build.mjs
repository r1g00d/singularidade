// Junta src/ num único singularidade.html (JS, CSS e fonte embutidos; nenhuma chamada de rede).
// Uso: npm run build
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(raiz, 'src');
const modulos = path.join(raiz, 'node_modules');
const saida = path.join(raiz, 'dist', 'singularidade.html');

const resultado = await build({
  entryPoints: [path.join(src, 'main.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'chrome110',
  write: false,
  legalComments: 'eof',
  nodePaths: [modulos],
});
const js = resultado.outputFiles[0].text.replace(/<\/script/gi, '<\/script');

const fonte = async (peso) => {
  const arquivo = path.join(modulos, '@fontsource/chakra-petch/files', `chakra-petch-latin-${peso}-normal.woff2`);
  const base64 = (await readFile(arquivo)).toString('base64');
  return `@font-face{font-family:"Chakra Petch";font-style:normal;font-weight:${peso};font-display:block;src:url(data:font/woff2;base64,${base64}) format("woff2")}`;
};
const css = (await fonte(500)) + (await fonte(600)) + (await readFile(path.join(src, 'estilo.css'), 'utf8'));

const html = (await readFile(path.join(src, 'index.html'), 'utf8'))
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js);
await mkdir(path.dirname(saida), { recursive: true });
await writeFile(saida, html);
console.log(`ok: ${path.relative(raiz, saida)} (${(html.length / 1024).toFixed(0)} KB)`);
