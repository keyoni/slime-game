// Renders the 8 second loop: every frame drawn in headless Chromium, then ffmpeg.
//   node film.cjs <framesDir> [out.mp4] [--twos] [--from a --to b]   (frames are numbered at 24 fps)
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

(async () => {
  const args = process.argv.slice(2);
  const flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
  const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--from', '--to'].includes(args[i - 1])));
  const dir = path.resolve(pos[0] || 'frames');
  const out = path.resolve(pos[1] || path.join(__dirname, '../../../docs/explore/raw-canvas.mp4'));
  const fps = 24, dur = 8, n = fps * dur, step = args.includes('--twos') ? 2 : 1;
  const from = +flag('--from', 0), to = +flag('--to', n);
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { console.error(String(e)); process.exit(1); });
  await page.goto('file://' + path.join(__dirname, 'slimes.html'));
  await page.waitForFunction('window.__done === true');
  const ms = [];
  let last = null;
  for (let i = from; i < to; i++) {
    const file = path.join(dir, 'f' + String(i).padStart(4, '0') + '.png');
    if (i % step && last) { fs.copyFileSync(last, file); continue; }
    const r = await page.evaluate((t) => {
      const c = document.getElementById('c');
      const t0 = performance.now();
      window.renderAt(t);
      c.getContext('2d').getImageData(0, 0, 1, 1);          // make sure the drawing has really happened
      return { ms: performance.now() - t0, png: c.toDataURL('image/png') };
    }, i / fps);
    fs.writeFileSync(file, Buffer.from(r.png.split(',')[1], 'base64'));
    ms.push(r.ms); last = file;
  }
  await browser.close();
  ms.sort((a, b) => a - b);
  console.log(`drew ${ms.length} frames; ms per frame: median ${ms[ms.length >> 1].toFixed(0)}, min ${ms[0].toFixed(0)}, max ${ms[ms.length - 1].toFixed(0)}`);
  if (from === 0 && to === n) {
    execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.png'),
      '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out]);
    console.log('wrote ' + out);
  }
})();
