// Renders the 8 second loop to an mp4 (1280x720, 24 fps, H.264 yuv420p).
//   node art/explore/lib-jelly/film.mjs --frames <scratch dir> [--out docs/explore/lib-jelly.mp4] [--twos]
//   node art/explore/lib-jelly/film.mjs --frames <dir> --times 0,1.6,3.3     only these moments (t<seconds>.png), no video
// Every frame is drawn from t alone (scene.js), at 1600x900, saved as a PNG in the
// frames folder (keep it outside the repo), then ffmpeg scales and encodes them.
// --twos draws 96 pictures and holds each for two frames. Prints the time one frame takes to draw.
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');            // holds slime-game/ and exploring-2d-graphics/
const out = resolve(arg('--out', resolve(here, '../../../docs/explore/lib-jelly.mp4')));
const dir = resolve(arg('--frames', ''));
if (!arg('--frames')) { console.error('give --frames <a scratch folder for the PNGs>'); process.exit(1); }
const FPS = 24, DUR = 8, step = process.argv.includes('--twos') ? 2 : 1;
const only = arg('--times') ? arg('--times').split(',').map(Number) : null;
await mkdir(dir, { recursive: true });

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
await page.goto(`http://127.0.0.1:${server.address().port}/slime-game/art/explore/lib-jelly/index.html`);
await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 60000 });
const err = await page.evaluate(() => window.__error);
if (err) { console.error(err); process.exit(1); }
const shoot = async (t, file) => {
  const { ms, png } = await page.evaluate((tt) => { const ms = window.frame(tt); return { ms, png: document.getElementById('c').toDataURL('image/png').slice(22) }; }, t);
  await writeFile(file, Buffer.from(png, 'base64'));
  return ms;
};
const times = [];
if (only) for (const t of only) times.push(await shoot(t, resolve(dir, `t${t.toFixed(2)}.png`)));
else {
  for (let f = 0; f < FPS * DUR; f += step) {
    const ms = await shoot(f / FPS, resolve(dir, `f${String(f).padStart(4, '0')}.png`));
    times.push(ms);
    for (let k = 1; k < step; k++) await writeFile(resolve(dir, `f${String(f + k).padStart(4, '0')}.png`), await readFile(resolve(dir, `f${String(f).padStart(4, '0')}.png`)));
  }
}
await browser.close(); server.close();
times.sort((a, b) => a - b);
console.log(`${times.length} drawings; one frame: median ${times[times.length >> 1].toFixed(0)} ms, slowest ${times[times.length - 1].toFixed(0)} ms (1600x900, headless software canvas)`);
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
if (!only) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', resolve(dir, 'f%04d.png'), '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log('saved', out);
}
