// Renders index.html: serves /home/user (so the page can import the Toon Lab
// from ../exploring-2d-graphics) and screenshots the canvas.
//   node render.mjs [out.png] [--t 2.2] [--crop x,y,w,h]        one moment (default t = 0)
//   node render.mjs --film <frames dir> [--out x.mp4] [--fps 24] [--step 1]   the 8 s loop: frames, then ffmpeg
//       (--step 2 animates on twos: every second drawing, each held two frames)
import http from 'node:http';
import { readFile, mkdir, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = '/home/user';
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const crop = opt('--crop', null)?.split(',').map(Number), t = Number(opt('--t', 0)), film = opt('--film', null);
const fps = Number(opt('--fps', 24)), step = Number(opt('--step', 1)), mp4 = opt('--out', '/home/user/slime-game/docs/explore/lib-paint.mp4');
const out = args[0] ?? '/home/user/slime-game/docs/explore/lib-paint.png';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  try {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT)) throw new Error('outside');
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); res.end(await readFile(p));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`http://localhost:${server.address().port}/slime-game/art/explore/lib-paint/index.html?t=${t}`);
await page.waitForFunction('window.DONE', null, { timeout: 120000 });
const clip = crop ? { x: crop[0], y: crop[1], width: crop[2], height: crop[3] } : { x: 0, y: 0, width: 1600, height: 900 };
if (!film) { await page.screenshot({ path: out, clip }); console.log('saved', out); }
else {
  await mkdir(film, { recursive: true });
  const n = 8 * fps, name = (i) => path.join(film, `f${String(i).padStart(4, '0')}.png`), ms = [];
  for (let i = 0; i < n; i++) {
    if (i % step) { await copyFile(name(i - (i % step)), name(i)); continue; }
    ms.push(await page.evaluate((s) => window.drawAt(s), i / fps));
    await page.screenshot({ path: name(i), clip });
  }
  ms.sort((a, b) => a - b);
  console.log(`${ms.length} drawings; ms per drawing: median ${ms[ms.length >> 1].toFixed(0)}, max ${ms[ms.length - 1].toFixed(0)}`);
  execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(film, 'f%04d.png'), '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
  console.log('saved', mp4);
}
await browser.close(); server.close();
