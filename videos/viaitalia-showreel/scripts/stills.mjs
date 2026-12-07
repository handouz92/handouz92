// Render chosen timestamps to PNG for review: node scripts/stills.mjs 0.2 4.5 9.4 ...
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'out/stills'); fs.mkdirSync(outDir, { recursive: true });
const times = process.argv.slice(2).map(Number);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + path.join(root, 'dist/viaitalia-showreel.html'));
await p.evaluate(() => window.ready);
for (const t of times) {
  await p.evaluate((t) => window.seek(t), t);
  await p.screenshot({ path: path.join(outDir, `t${t.toFixed(2).padStart(5, '0')}.png`) });
}
if (errs.length) console.log('ERRORS', errs);
await b.close();
console.log('stills', times.join(' '));
