// The still, single moments, the loop check and the film, all from scene.js `drawFrame(t)`.
//   node art/explore/lib-combo/render.mjs                          the still (t = STILL) -> docs/explore/lib-combo.png
//   node art/explore/lib-combo/render.mjs --out x.png --t 1.4      one moment, anywhere
//   node art/explore/lib-combo/render.mjs --frames <dir> --times 0,1.4,4.9     these moments as t<seconds>.png
//   node art/explore/lib-combo/render.mjs --frames <dir> --film [--out x.mp4]  192 frames -> docs/explore/lib-combo.mp4
//   node art/explore/lib-combo/render.mjs --check                  is t = 8 the same picture as t = 0?
// Frames are drawn at 1600x900 in headless Chromium and saved as PNGs in the frames folder (keep it
// outside the repo); ffmpeg scales them to 1280x720, 24 fps, H.264 yuv420p. Prints what a frame costs.
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const has = (k) => process.argv.includes(k);
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');            // holds slime-game/ and exploring-2d-graphics/
const docs = resolve(here, '../../../docs/explore');
const film = has('--film'), only = arg('--times') ? arg('--times').split(',').map(Number) : null;
const dir = arg('--frames') ? resolve(arg('--frames')) : null;
if ((film || only) && !dir) { console.error('give --frames <a scratch folder for the PNGs>'); process.exit(1); }
if (dir) await mkdir(dir, { recursive: true });
const FPS = 24, DUR = 8;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer(async (req, res) => {
  try {
    const file = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root)) throw new Error('outside');
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
await page.goto(`http://127.0.0.1:${server.address().port}/slime-game/art/explore/lib-combo/index.html`);
await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 60000 }).catch(() => {});
const err = await page.evaluate(() => window.__error);
if (err || errors.length) { console.error(err ?? '', errors.join('\n')); if (err) process.exit(1); }
const costs = [];
const shoot = async (t, file) => {
  const { cost, png } = await page.evaluate((tt) => { const cost = window.frame(tt); return { cost, png: document.getElementById('c').toDataURL('image/png').slice(22) }; }, t);
  costs.push(cost);
  if (file) await writeFile(file, Buffer.from(png, 'base64'));
  return png;
};
if (has('--check')) {
  const diff = await page.evaluate(() => {
    const c = document.getElementById('c'), x = c.getContext('2d');
    const grabAt = (t) => { window.frame(t); return x.getImageData(0, 0, c.width, c.height).data; };
    const cmp = (a, b) => {
      let worst = 0, n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let i = 0; i < a.length; i++) {
        const d = Math.abs(a[i] - b[i]);
        if (d > worst) worst = d;
        if (d > 2) { n++; const p = i >> 2, px = p % c.width, py = (p / c.width) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      }
      return { worst, n, box: n ? [x0, y0, x1, y1] : null };
    };
    for (let i = 0; i < 4; i++) grabAt(1 + i);         // Chromium changes how it draws a canvas once it has been read back; let it settle
    const a = grabAt(0), mid = grabAt(3.3), b = grabAt(8), again = grabAt(0);
    return { loop: cmp(a, b), same: cmp(a, again), other: cmp(a, mid).n };
  });
  const say = (d) => `largest channel difference ${d.worst} of 255, ${d.n} values off by more than 2${d.box ? ' (inside ' + d.box.join(',') + ')' : ''}`;
  console.log('loop: t = 0 against t = 8: ' + say(diff.loop));
  console.log('pure: t = 0 drawn twice, another moment drawn between: ' + say(diff.same) + ` (for scale, t = 0 against t = 3.3: ${diff.other} values)`);
} else if (film) {
  for (let f = 0; f < FPS * DUR; f++) await shoot(f / FPS, resolve(dir, `f${String(f).padStart(4, '0')}.png`));
} else if (only) {
  for (const t of only) await shoot(t, resolve(dir, `t${t.toFixed(2)}.png`));
} else {
  const t = arg('--t') ? Number(arg('--t')) : await page.evaluate(() => window.STILL);
  await shoot(t); costs.length = 0;                    // once to warm up, so the cost printed is a steady one
  for (let i = 0; i < 5; i++) await shoot(t + i * 0.37);
  const out = resolve(arg('--out', resolve(docs, 'lib-combo.png')));
  await shoot(t, out); costs.pop();
  console.log('saved', out, `(t = ${t})`);
}
await browser.close(); server.close();
if (costs.length) {
  const med = (k) => { const v = costs.map((c) => c[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
  const slow = Math.max(...costs.map((c) => c.ms));
  console.log(`${costs.length} drawings; one frame: median ${med('ms').toFixed(0)} ms, slowest ${slow.toFixed(0)} ms (1600x900, headless software canvas)`);
  console.log(`  of which: unions (blendFast) ${med('blend').toFixed(0)} ms, jelly painter ${med('paint').toFixed(0)} ms, library ink (cores, props) ${med('ink').toFixed(0)} ms`);
}
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
if (film) {
  const out = resolve(arg('--out', resolve(docs, 'lib-combo.mp4')));
  execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', resolve(dir, 'f%04d.png'), '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log('saved', out);
}
