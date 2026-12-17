// Renders the frame: serves /home/user (so the page can import the Toon Lab
// library from /exploring-2d-graphics), opens index.html headless, saves the canvas.
//   node render.cjs [out.png]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '../../../docs/explore/lib-behave.png'));
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
server.listen(0, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  page.on('pageerror', (e) => console.log('pageerror:', e.message));
  await page.goto(`http://localhost:${server.address().port}/slime-game/art/explore/lib-behave/index.html`);
  await page.waitForFunction('window.__done === true', null, { timeout: 60000 }).catch((e) => console.log('timeout', e.message));
  await page.locator('canvas').screenshot({ path: OUT });
  console.log('saved', OUT);
  await browser.close(); server.close();
});
