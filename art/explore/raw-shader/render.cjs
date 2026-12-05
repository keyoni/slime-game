// Renders slimes.html in headless Chromium (WebGL on SwiftShader) and saves the canvas.
//   node render.js [out.png] [ss]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const out = path.resolve(process.argv[2] || path.join(__dirname, '../../../docs/explore/raw-shader.png'));
  const ss = process.argv[3] || '2';
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  await page.goto('file://' + path.join(__dirname, 'slimes.html') + '?ss=' + ss);
  await page.waitForFunction('window.__done || window.__err', null, { timeout: 180000 });
  const err = await page.evaluate('window.__err');
  if (err) { console.error('shader error:\n' + err); await browser.close(); process.exit(1); }
  const url = await page.evaluate("document.getElementById('out').toDataURL('image/png')");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', out);
  await browser.close();
})();
