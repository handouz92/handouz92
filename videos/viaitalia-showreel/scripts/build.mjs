// Inline fonts, captured plates and the logo into ONE self-contained HTML file.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (...p) => fs.readFileSync(path.join(root, ...p));
const man = JSON.parse(rd('assets/web/manifest.json'));
const assets = {};
for (const [k, v] of Object.entries(man)) assets[k] = { src: 'data:image/webp;base64,' + rd('assets/web', v.file).toString('base64'), x: v.x, y: v.y, w: v.w, h: v.h };
const font = (pkg, f) => 'data:font/woff2;base64,' + rd('node_modules/@fontsource', pkg, 'files', f).toString('base64');
const faces = [
  ['Bricolage Grotesque', 700, font('bricolage-grotesque', 'bricolage-grotesque-latin-700-normal.woff2')],
  ['Plus Jakarta Sans', 600, font('plus-jakarta-sans', 'plus-jakarta-sans-latin-600-normal.woff2')],
  ['Plus Jakarta Sans', 700, font('plus-jakarta-sans', 'plus-jakarta-sans-latin-700-normal.woff2')],
].map(([f, w, s]) => `@font-face{font-family:'${f}';font-style:normal;font-weight:${w};font-display:block;src:url(${s}) format('woff2')}`).join('\n');
const logo = 'data:image/svg+xml;base64,' + rd('assets/logo.svg').toString('base64');
const html = rd('src/showreel.html').toString()
  .replace('/*@FONTFACES@*/', () => faces)
  .replace('"@ASSETS@"', () => JSON.stringify(assets))
  .replace('"@LOGO@"', () => JSON.stringify(logo));
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/viaitalia-showreel.html'), html);
console.log('dist/viaitalia-showreel.html', (html.length / 1048576).toFixed(2), 'MB');
