// Renders slimes.html (one inline SVG, built by plain JS) to a 1600x900 PNG.
// usage: node render.js [out.png] [x,y,w,h crop]
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const out = process.argv[2] || path.join(__dirname, '../../../docs/explore/raw-svg.png');
  const crop = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[error]', e.message));
  await page.goto('file://' + path.join(__dirname, 'slimes.html'));
  await page.waitForTimeout(300);
  const opts = { path: out };
  if (crop) opts.clip = { x: crop[0], y: crop[1], width: crop[2], height: crop[3] };
  await page.screenshot(opts);
  await browser.close();
  console.log('wrote', out);
})();
