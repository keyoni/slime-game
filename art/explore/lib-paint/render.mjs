// Renders index.html to a PNG: serves /home/user (so the page can import the
// Toon Lab from ../exploring-2d-graphics) and screenshots the canvas.
//   node render.mjs [out.png] [--crop x,y,w,h]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = '/home/user';
const args = process.argv.slice(2);
const ci = args.indexOf('--crop'); const crop = ci >= 0 ? args.splice(ci, 2)[1].split(',').map(Number) : null;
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
await page.goto(`http://localhost:${server.address().port}/slime-game/art/explore/lib-paint/index.html`);
await page.waitForFunction('window.DONE', null, { timeout: 120000 });
await page.screenshot({ path: out, clip: crop ? { x: crop[0], y: crop[1], width: crop[2], height: crop[3] } : { x: 0, y: 0, width: 1600, height: 900 } });
await browser.close(); server.close();
console.log('saved', out);
