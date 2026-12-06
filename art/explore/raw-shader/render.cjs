// Renders slimes.html in headless Chromium (WebGL on SwiftShader).
//   node render.cjs [out.png] [ss] [t]          one frame, 1600x900, at time t (default 1.25 s)
//   node render.cjs --video [out.mp4] [frames]  the 8 s loop: 192 frames at 1280x720, then ffmpeg (frames = scratch folder)
//   node render.cjs --time                      milliseconds per 1280x720 frame, no supersampling
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const mode = args[0] === '--video' ? 'video' : args[0] === '--time' ? 'time' : 'still';
const docs = path.join(__dirname, '../../../docs/explore');

(async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('console', (m) => { if (!/GPU stall/.test(m.text())) console.log('[page]', m.text()); });
  const open = async (query) => {
    await page.goto('file://' + path.join(__dirname, 'slimes.html') + '?' + query);
    await page.waitForFunction('window.__done || window.__err', null, { timeout: 180000 });
    const err = await page.evaluate('window.__err');
    if (err) { console.error('shader error:\n' + err); await browser.close(); process.exit(1); }
  };
  const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));

  if (mode === 'still') {
    const out = path.resolve(args[0] || path.join(docs, 'raw-shader.png'));
    const t = Number(args[2] || 1.25);
    await open('ss=' + (args[1] || 2) + '&t=' + t);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    save(out, await page.evaluate('window.__draw(' + t + ')'));
    console.log('wrote', out);
  } else if (mode === 'time') {
    await open('w=1280&h=720&ss=1&t=0');
    const ms = await page.evaluate('window.__time(12)');
    ms.sort((a, b) => a - b);
    console.log('ms per 1280x720 frame: median', ms[6].toFixed(0), 'min', ms[0].toFixed(0), 'max', ms[11].toFixed(0));
  } else {
    const out = path.resolve(args[1] || path.join(docs, 'raw-shader.mp4'));
    const dir = path.resolve(args[2] || path.join(require('os').tmpdir(), 'raw-shader-frames'));
    const from = Number(args[3] || 0), to = Number(args[4] || 192);
    fs.mkdirSync(dir, { recursive: true });
    await open('w=1280&h=720&ss=2&t=0');
    for (let i = from; i < to; i++) {
      save(path.join(dir, 'f' + String(i).padStart(4, '0') + '.png'), await page.evaluate('window.__draw(' + (i / 24) + ')'));
      if (i % 24 === 0) console.log('frame', i);
    }
    if (to - from === 192) {
      execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '24', '-i', path.join(dir, 'f%04d.png'),
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out]);
      console.log('wrote', out);
    }
  }
  await browser.close();
})();
