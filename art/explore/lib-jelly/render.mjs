// Renders index.html to a PNG: serves /home/user (so the page can import the
// Toon Lab from the sibling repo), opens it in headless Chromium, saves the canvas.
//   node art/explore/lib-jelly/render.mjs [out.png]
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');            // holds slime-game/ and exploring-2d-graphics/
const out = resolve(process.argv[2] ?? resolve(here, '../../../docs/explore/lib-jelly.png'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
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
try { await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 60000 }); } catch { errors.push('timed out'); }
const err = await page.evaluate(() => window.__error);
if (err) errors.push(err);
await page.locator('#c').screenshot({ path: out });
await browser.close(); server.close();
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no errors', '\nsaved', out);
