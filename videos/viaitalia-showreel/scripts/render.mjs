// Frame-accurate render: Playwright seeks window.seek(i/60) for every frame, pipes PNGs into x264
// (4 parallel workers -> segments -> lossless concat), renders the Web Audio score offline,
// normalises it (two-pass loudnorm) and muxes the final MP4.
import { createRequire } from 'module';
import { spawn, spawnSync, execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = 'file://' + path.join(root, 'dist/viaitalia-showreel.html');
const OUT = path.join(root, 'out'), SEG = path.join(OUT, 'seg');
fs.mkdirSync(SEG, { recursive: true });
const FPS = 60, DUR = 30, N = FPS * DUR, WORKERS = +(process.env.WORKERS || 4);

async function open() {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  await p.goto(html); await p.evaluate(() => window.ready);
  return { b, p };
}

async function audio() {
  const { b, p } = await open();
  const a = await p.evaluate(() => window.renderAudio());
  await b.close();
  const pcm = Buffer.from(a.b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(48000 * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(OUT, 'score_raw.wav'), Buffer.concat([h, pcm]));
  const raw = path.join(OUT, 'score_raw.wav');
  const st = spawnSync('ffmpeg', ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']).stderr.toString();
  const js = JSON.parse(st.slice(st.lastIndexOf('{')));
  console.log('score measured', js.input_i, 'LUFS', js.input_tp, 'dBTP', 'raw peak', a.peak.toFixed(3));
  const af = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${js.input_i}:measured_TP=${js.input_tp}:measured_LRA=${js.input_lra}:measured_thresh=${js.input_thresh}:offset=${js.target_offset}:linear=true`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s16le', path.join(OUT, 'score.wav')]);
}

async function worker(i, from, to) {
  const { b, p } = await open();
  const cdp = await p.context().newCDPSession(p);
  const seg = path.join(SEG, `seg${i}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-profile:v', 'high', '-level:v', '4.2', '-g', '120',
    '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  const t0 = Date.now();
  for (let f = from; f < to; f++) {
    await p.evaluate((t) => window.seek(t), f / FPS);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - from) % 120 === 0) console.log(`worker ${i}: frame ${f} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end(); await done; await b.close();
  return seg;
}

const t0 = Date.now();
if (process.env.SKIP_AUDIO !== '1') await audio();
if (process.env.AUDIO_ONLY === '1') process.exit(0);
const per = Math.ceil(N / WORKERS);
const segs = await Promise.all([...Array(WORKERS)].map((_, i) => worker(i, i * per, Math.min(N, (i + 1) * per))));
fs.writeFileSync(path.join(SEG, 'list.txt'), segs.map((s) => `file '${s}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(SEG, 'list.txt'), '-c', 'copy', path.join(OUT, 'video.mp4')]);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(OUT, 'video.mp4'), '-i', path.join(OUT, 'score.wav'), '-map', '0:v', '-map', '1:a',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', '30', '-movflags', '+faststart', path.join(OUT, 'viaitalia-showreel.mp4')]);
console.log('done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
