// Renders the 8 s loop: every frame is drawFrame(i / fps) in a headless page, saved as PNG
// (in a scratch folder, not the repo), then ffmpeg makes the mp4 (1280x720, H.264 yuv420p).
//   node render-video.cjs --frames <scratch dir> [--out out.mp4] [--fps 24] [--twos] [--only 0,24,45]
// --twos draws every second frame and holds it; --only draws just those frame numbers (no video).
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const ROOT = path.resolve(__dirname, '../../../..');
const OUT = path.resolve(arg('out', path.join(__dirname, '../../../docs/explore/lib-behave.mp4')));
const DIR = path.resolve(arg('frames', '')), FPS = Number(arg('fps', 24)), DUR = 8, N = FPS * DUR;
const TWOS = process.argv.includes('--twos'), ONLY = arg('only', null);
if (!arg('frames', null)) { console.error('give --frames <scratch dir>'); process.exit(1); }
fs.mkdirSync(DIR, { recursive: true });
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
  await page.waitForFunction('window.__done === true', null, { timeout: 60000 });
  const list = ONLY ? String(ONLY).split(',').map(Number) : Array.from({ length: N }, (_, i) => i);
  const name = (i) => path.join(DIR, `f${String(i).padStart(4, '0')}.png`);
  let ms = 0, drawn = 0;
  for (const i of list) {
    if (TWOS && !ONLY && i % 2) { fs.copyFileSync(name(i - 1), name(i)); continue; }
    const r = await page.evaluate((t) => { const ms = window.drawFrame(t); return { ms, png: document.getElementById('c').toDataURL('image/png') }; }, i / FPS);
    fs.writeFileSync(name(i), Buffer.from(r.png.split(',')[1], 'base64'));
    ms += r.ms; drawn++;
  }
  console.log(`${drawn} drawings, ${(ms / drawn).toFixed(0)} ms each to draw`);
  await browser.close(); server.close();
  if (!ONLY) {
    execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(DIR, 'f%04d.png'), '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', OUT]);
    console.log('saved', OUT);
  }
});
