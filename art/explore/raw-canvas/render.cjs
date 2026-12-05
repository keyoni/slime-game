// Opens slimes.html in headless Chromium and saves the canvas as a PNG.
//   node render.cjs [out.png] [t]
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const out = path.resolve(process.argv[2] || path.join(__dirname, '../../../docs/explore/raw-canvas.png'));
  const t = process.argv[3] || '0';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('file://' + path.join(__dirname, 'slimes.html') + '?t=' + t);
  await page.waitForFunction('window.__done === true', null, { timeout: 30000 }).catch(() => {});
  await page.locator('#c').screenshot({ path: out });
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('wrote ' + out);
})();
