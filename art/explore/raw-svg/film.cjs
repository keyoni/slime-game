// Captures slimes.html?video frame by frame (draw(t) is a pure function of t)
// and encodes an 8 s loop: 1280x720, 24 fps, H.264 yuv420p.
// usage: node film.cjs [out.mp4] [--frames <dir>] [--twos] [--only 0,43,96]
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const out = args[0] && !args[0].startsWith('--') ? args[0] : path.join(__dirname, '../../../docs/explore/raw-svg.mp4');
const dir = flag('--frames') || '/tmp/claude-0/s/525387007584/scratchpad/raw-svg/frames';
const twos = args.includes('--twos');
const only = flag('--only') ? flag('--only').split(',').map(Number) : null;
const FPS = 24, DUR = 8, N = FPS * DUR;

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[error]', e.message));
  await page.goto('file://' + path.join(__dirname, 'slimes.html') + '?video');
  await page.waitForTimeout(300);
  const name = (i) => path.join(dir, 'f' + String(i).padStart(4, '0') + '.png');
  const list = only || Array.from({ length: N }, (_, i) => i).filter((i) => !twos || i % 2 === 0);
  const t0 = Date.now();
  for (const i of list) {
    await page.evaluate((t) => window.draw(t), i / FPS);
    await page.screenshot({ path: name(i) });
    if (twos && !only) fs.copyFileSync(name(i), name(i + 1));
  }
  console.log(`${list.length} drawings, ${Math.round((Date.now() - t0) / list.length)} ms each (draw + raster + PNG)`);
  // how long a frame takes when nothing is saved: draw, then wait for it to be presented
  const live = await page.evaluate(async () => {
    const next = () => new Promise((r) => requestAnimationFrame(() => r()));
    await next();
    const a = performance.now();
    for (let i = 0; i < 48; i++) { window.draw(i / 6); await next(); }
    return (performance.now() - a) / 48;
  });
  console.log(`live: ${live.toFixed(1)} ms a frame (draw + present, headless software raster, 1280x720)`);
  const js = await page.evaluate(() => { const a = performance.now(); for (let i = 0; i < 48; i++) window.draw(i / 6); return (performance.now() - a) / 48; });
  console.log(`of which building the SVG from t: ${js.toFixed(1)} ms`);
  await browser.close();
  if (only) return;
  execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], { stdio: 'inherit' });
  console.log('wrote', out);
})();
