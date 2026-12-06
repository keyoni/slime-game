// Slimes by behaviour: four kinds on a shop counter, each doing what its
// material does, as ONE function of time: drawFrame(t), an 8 second loop
// (t = 8 draws the same as t = 0; nothing is stepped, any moment can be drawn).
//
//   Scrub  froths and floats (wraps the washing-up; quick and light; leans into Tack)
//   Tack   strings and clings (thread from the shelf, a drip that necks and falls,
//          its split-off half hops, peeling off the counter on threads)
//   Tin    beads up tight and heavy (mercury: small beads roll in and snap together)
//   Kiln   slumps slow, fold on fold (cooling glass round an ember)
//
// Library: shapes + the smooth union (kit/ops.js `blend`) make every body
// from a few domes, sausages and drops, rebuilt every frame from moving
// numbers; Toon + Ink draw the set and the things inside. Custom, beside
// it: jelly.js (the see-through body).

import { ellipse, blob, sausage, curve, closedCurve, wonky, rect } from '/exploring-2d-graphics/src/toon/shapes.js';
import { blend } from '/exploring-2d-graphics/src/toon/kit/ops.js';
import { fillRibbon } from '/exploring-2d-graphics/src/toon/brush.js';
import { mulberry32 } from '/exploring-2d-graphics/src/toon/random.js';
import { Toon } from '/exploring-2d-graphics/src/toon/toon.js';
import { Ink, RECIPES, cloneRecipe } from '/exploring-2d-graphics/src/toon/ink/index.js';
import { jelly, jellyShadow, specs as specsOn } from './jelly.js';

export const W = 1600, H = 900, T = 8;
const TAU = Math.PI * 2;
const recipe = cloneRecipe(RECIPES.bgColored);
Object.assign(recipe, { width: 2.3, wobble: 0.7, boil: { fps: 0, frames: 1 }, selfShade: 0.34 });

// one drawing kit per canvas (the frame, and two layers drawn once)
let ctx, ink;
const kits = new Map();
function use(c) {
  ctx = c;
  if (!kits.has(c)) kits.set(c, new Ink(c, { toon: new Toon(c, { width: W, height: H, style: 'clean' }), recipe }));
  ink = kits.get(c); ink.begin(0);
}
const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); };
const draw = (...parts) => ink.drawParts(parts.map((p, i) => ({ seed: i + 1, ...p })));
const SM = (shapes, r) => blend(shapes.map((pts) => ({ pts })), r, { cell: 2 }).pts;
const specs = (list, a) => specsOn(ctx, list, a);

// ---------- time ----------

const frac = (x) => x - Math.floor(x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** A sine that closes the loop: `cycles` whole turns in T seconds. */
const wave = (t, cycles, ph = 0) => Math.sin(TAU * (cycles * t / T + ph));
/** A damped ring after an event at t0 (carried round the loop). */
const ring = (t, t0, hz, damp) => { const s = (((t - t0) % T) + T) % T; return Math.exp(-damp * s) * Math.sin(TAU * hz * s); };

// Scrub's lunge into Tack: a little back, in, hold, let go, ring.
function press(t) {
  t = ((t % T) + T) % T;
  const back = ss(4.05, 4.4, t) * (1 - ss(4.4, 4.65, t));
  const hold = ss(4.5, 4.88, t) * (1 - ss(5.3, 5.48, t));
  return -0.2 * back + hold * (1 + 0.05 * Math.sin(TAU * 2.5 * (t - 4.9))) - 0.3 * ring(t, 5.42, 2.9, 3.1) * ss(5.42, 5.5, t < 5.42 ? t + T : t);
}
// Tack's half hops: crouch, spring, air, land wide, ring down.
const HOP = { crouch: 0.6, launch: 1.1, land: 1.86, H: 112 };
function hop(t) {
  const { crouch, launch, land, H: top } = HOP;
  let s = 1, h = 0;
  if (t >= crouch && t < launch) { const u = (t - crouch) / (launch - crouch); s = 1 - 0.32 * ss(0, 0.72, u) + 0.6 * ss(0.78, 1, u); }
  else if (t >= launch && t < land) { const u = (t - launch) / (land - launch); h = top * 4 * u * (1 - u); s = 1 + 0.28 * Math.pow(Math.abs(1 - 2 * u), 1.3); }
  else if (t >= land) { const tau = t - land; s = lerp(1.28, 1 - 0.47 * Math.exp(-3.3 * tau) * Math.cos(TAU * 2.2 * tau), ss(0, 0.07, tau)); }
  return { s, h, hh: h / top, dx: -22 * (ss(launch, land, t) - ss(3.4, 7.2, t)) };   // it lands nearer its other half, then creeps back out
}

// ---------- small tools ----------

// A body resting on a surface seen a little from above: a dome over an
// elliptical foot. `lean` pushes the top sideways.
function dome(cx, base, rx, h, { foot = 0.22, lean = 0, n = 72 } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    const up = s < 0 ? -s : 0;
    pts.push([cx + c * rx + lean * up * up, base + (s < 0 ? s * h : s * rx * foot)]);
  }
  return pts;
}
const squat = (cx, cy, rx, ry, p = 2.4, n = 120) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU, c = Math.cos(a), q = Math.sin(a);
  return [cx + Math.sign(c) * Math.abs(c) ** (2 / p) * rx, cy + Math.sign(q) * Math.abs(q) ** (2 / p) * ry];
});
function poly(pts, fill, alpha = 1, op = 'source-over') {
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; ctx.fillStyle = fill;
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.restore();
}
function stroke(pts, color, w = 2, alpha = 1, taper = true) {
  const n = pts.length;
  fillRibbon(ctx, pts, pts.map((_, i) => w * (taper ? 0.35 + 0.65 * Math.sin((i / (n - 1)) * Math.PI) : 1)), { color, alpha });
}
// A thread of sap: thick where it leaves a body, thin in the middle, sagging.
function strand(a, b, sag, w0, w1, color, light, bead) {
  const n = 30, pts = [], ws = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u)]);
    ws.push(w1 + (w0 - w1) * Math.pow(Math.abs(2 * u - 1), 2.4));
  }
  fillRibbon(ctx, pts, ws, { color, alpha: 0.9, caps: [true, true] });
  fillRibbon(ctx, pts.map(([x, y]) => [x - 0.5, y - 0.7]), ws.map((w) => w * 0.32), { color: light, alpha: 0.85 });
  if (bead && bead.r > 0.4) {
    const [x, y] = pts[Math.round(clamp(bead.t) * n)];
    ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y + bead.r * 0.5, bead.r * 0.8, bead.r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = light; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(x - bead.r * 0.2, y + bead.r * 0.2, bead.r * 0.3, bead.r * 0.42, 0, 0, 7); ctx.fill(); ctx.restore();
  }
}
// A thread whose sag and weight follow its length: taut and thin when pulled, slack and fat when not.
function tether(a, b, rest, sag0, w0, w1, color, light, bead, bounce = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = clamp(rest / L, 0.45, 1.5);
  strand(a, b, Math.max(0.5, sag0 + (rest - L) * 0.8) + bounce, w0 * Math.sqrt(k), w1 * k, color, light, bead);
}
function bubble(x, y, r, { fill = 0.45, col = '#ffffff', ring: rc = '#7fb6d6' } = {}) {
  if (r < 0.6) return;
  ctx.save();
  ctx.globalAlpha = fill; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = rc; ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0.1, Math.PI * 0.95); ctx.stroke();
  ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.14, -0.7, 0, 7); ctx.fill();
  ctx.restore();
}
// Suds: seeded bubbles in a patch. With `t` each one swells, lives, pops and starts again.
function foam(cx, cy, rx, ry, n, seed, rmin = 5, rmax = 15, fill = 0.9, t = null) {
  const rnd = mulberry32(seed), list = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 7, d = Math.sqrt(rnd());
    let r = rmin + (rmax - rmin) * rnd() * rnd();
    const cyc = 1 + Math.floor(rnd() * 3), ph = rnd();
    if (t != null) { const life = frac((cyc * t) / T + ph); r *= ss(0, 0.22, life) * (1 - ss(0.93, 1, life)) * (0.9 + 0.1 * Math.sin(life * 20)); }
    list.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r]);
  }
  list.sort((p, q) => p[1] - q[1]).forEach(([x, y, r]) => bubble(x, y, r, { fill }));
}
function halo(x, y, r, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = 0.4; ctx.lineWidth = 2; ctx.setLineDash([3, 6]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore();
}
const moved = (dx, dy, fn) => { ctx.save(); ctx.translate(dx, dy); fn(); ctx.restore(); };

// ---------- the shop (drawn once) ----------

const TOP = 362, EDGE = 612, LIP = 638;
const CLOTH = [[92, 500], [476, 490], [508, 598], [66, 606]];
const TILE = [[1304, 512], [1574, 504], [1602, 612], [1280, 618]];
function shop() {
  const g = ctx.createLinearGradient(0, 0, 0, TOP);
  g.addColorStop(0, '#f1eadc'); g.addColorStop(1, '#ebe0cd');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, TOP + 4);
  // window light on the wall
  poly([[60, 30], [330, 10], [420, 250], [150, 300]], '#fbf7ec', 0.75);
  poly([[190, 22], [203, 20], [292, 272], [279, 276]], '#ebe0cd', 0.8);
  poly([[100, 160], [372, 122], [376, 134], [104, 172]], '#ebe0cd', 0.8);
  // shelf, a few things on it, sitting back
  draw(
    { pts: rect(470, 150, 800, 20, { jitter: 1.5, seed: 3 }), fill: '#d3b891' },
    { pts: rect(520, 170, 14, 40, { jitter: 1, seed: 4 }), fill: '#c7aa82' },
    { pts: rect(1200, 170, 14, 40, { jitter: 1, seed: 5 }), fill: '#c7aa82' },
    { pts: rect(790, 78, 62, 72, { jitter: 2, round: 3, seed: 6 }), fill: '#dfe7df' },
    { pts: rect(798, 66, 46, 14, { jitter: 1, seed: 7 }), fill: '#c9b79d' },
    { pts: rect(880, 96, 50, 54, { jitter: 2, round: 3, seed: 8 }), fill: '#e6d9e2' },
    { pts: rect(886, 85, 38, 12, { jitter: 1, seed: 9 }), fill: '#c9b79d' },
    { pts: closedCurve([[985, 150], [978, 110], [992, 86], [992, 62], [1010, 62], [1010, 86], [1024, 110], [1017, 150]]), fill: '#d5e3e8' },
    { pts: rect(1070, 104, 96, 46, { jitter: 2, round: 2, seed: 10 }), fill: '#ead9bd' },
    { pts: rect(1066, 96, 104, 12, { jitter: 1, seed: 11 }), fill: '#dcc7a6' },
  );
  ctx.save(); ctx.filter = 'blur(8px)'; poly([[470, 172], [1270, 172], [1290, 200], [490, 200]], '#d9c9ae', 0.6, 'multiply'); ctx.restore();

  // counter top: planks running across, wider toward us
  const seams = [TOP, 404, 456, 526, EDGE], fills = ['#e2caa2', '#e9d3ad', '#dfc69c', '#e8d1a9'];
  draw(...fills.map((fill, i) => ({ pts: rect(-20, seams[i], W + 40, seams[i + 1] - seams[i] + 2, { jitter: 1.2, seed: 20 + i }), fill })));
  const rnd = mulberry32(11);
  for (let i = 0; i < 4; i++) {
    const y0 = seams[i], y1 = seams[i + 1];
    for (let k = 0; k < 3; k++) {            // board ends, staggered
      const x = ((i * 370 + k * 560 + 130) % 1640) - 20;
      stroke([[x, y0 + 1], [x + 3, y1 - 1]], '#b8946a', 2.2, 0.9, false);
    }
    for (let k = 0; k < 9; k++) {            // grain
      const x = rnd() * W, y = y0 + 6 + rnd() * (y1 - y0 - 12), l = 60 + rnd() * 160;
      stroke(curve([[x, y], [x + l * 0.5, y + (rnd() - 0.5) * 5], [x + l, y + (rnd() - 0.5) * 3]]), '#c9a77a', 1.6, 0.55);
    }
  }
  // light across the counter from the window
  ctx.save(); ctx.filter = 'blur(26px)'; poly([[-40, 420], [520, 380], [760, 640], [-40, 640]], '#fff6dc', 0.3, 'screen'); ctx.restore();
  // the lip and the front boards
  draw({ pts: rect(-20, EDGE, W + 40, LIP - EDGE, { jitter: 1, seed: 30 }), fill: '#f1ddb9' });
  const boards = [];
  for (let x = -30, i = 0; x < W; x += 138, i++) boards.push({ pts: rect(x, LIP, 140, 290, { jitter: 1.4, seed: 40 + i }), fill: i % 2 ? '#c2a179' : '#c9a982' });
  draw(...boards);
  const g2 = ctx.createLinearGradient(0, LIP, 0, LIP + 70);
  g2.addColorStop(0, 'rgba(140,105,80,0.55)'); g2.addColorStop(1, 'rgba(140,105,80,0)');
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g2; ctx.fillRect(0, LIP, W, 80); ctx.restore();
  for (let k = 0; k < 26; k++) {
    const x = rnd() * W, y = LIP + 30 + rnd() * 200;
    stroke(curve([[x, y], [x + (rnd() - 0.5) * 4, y + 40], [x + (rnd() - 0.5) * 4, y + 80 + rnd() * 60]]), '#ae8c66', 1.6, 0.5);
  }
  // Scrub's wet trail and tea towel (stripes both ways, so the bend at the rim shows)
  ctx.save(); ctx.filter = 'blur(5px)'; poly([[-10, 548], [150, 540], [180, 596], [-10, 600]], '#cbb690', 0.45, 'multiply'); ctx.restore();
  draw({ pts: wonky(CLOTH, { jitter: 2, round: 2, seed: 2 }), fill: '#f6f1e6' });
  ctx.save(); ctx.beginPath(); CLOTH.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13; poly([[92 + 384 * u - 4, 488], [92 + 384 * u + 4, 488], [66 + 442 * u + 5, 608], [66 + 442 * u - 5, 608]], '#a8c8b4', 0.75); }
  for (const v of [0.14, 0.86]) poly([[60, 500 + 106 * v - 4], [520, 492 + 106 * v - 4], [520, 492 + 106 * v + 4], [60, 500 + 106 * v + 4]], '#e3b9a8', 0.7);
  ctx.restore();
  // Kiln's slate tile (it is warm)
  draw({ pts: wonky(TILE, { jitter: 1.5, round: 1, seed: 6 }), fill: '#a9aebb' });
  ctx.save(); ctx.beginPath(); TILE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  for (let i = 1; i < 6; i++) { const u = i / 6; stroke([[1304 + 270 * u, 506], [1280 + 322 * u, 618]], '#8c91a1', 2, 0.9, false); }
  for (const v of [0.36, 0.7]) stroke([[1240, 512 + 104 * v], [1610, 506 + 106 * v]], '#8c91a1', 2, 0.9, false);
  ctx.restore();
  // names
  ctx.save(); ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = '#6a5138'; ctx.globalAlpha = 0.85; ctx.textAlign = 'center';
  [[290, 'Scrub: froths, floats, wraps the washing-up'], [730, 'Tack: clings, drapes, pulls into threads'], [1130, 'Tin: beads up tight and heavy'], [1436, 'Kiln: slumps slow, fold on fold']]
    .forEach(([x, s]) => ctx.fillText(s, x, 874));
  ctx.restore();
}
// plate, cup, spoon: the job (they stay put while Scrub moves round them)
function dishes() {
  draw(
    { pts: ellipse(292, 548, 142, 34), fill: '#fdfcf8' },
    { pts: ellipse(292, 545, 104, 22), fill: '#f3f0ea' },
    { pts: sausage(curve([[308, 474], [344, 470], [350, 502], [312, 514]]), 6.5), fill: '#f7dfa2' },
    { pts: closedCurve([[226, 452], [270, 446], [314, 452], [306, 520], [286, 540], [254, 540], [234, 520]]), fill: '#f7dfa2' },
    { pts: ellipse(270, 452, 44, 11), fill: '#fff6d8' },
    { pts: ellipse(270, 454, 36, 7.5), fill: '#c99a6b' },
    { pts: sausage(curve([[352, 556], [392, 548], [424, 536]]), 4, { r1: 3 }), fill: '#d9dde2' },
    { pts: ellipse(346, 558, 15, 8, { rot: -0.2 }), fill: '#e3e7ea' },
  );
  poly([[234, 492], [306, 492], [305, 504], [235, 504]], '#e9a48f', 0.8);
}

// ---------- Tack's flank: where Scrub meets it ----------

const tackLean = (t) => {
  const h = hop(t), pt = Math.max(0, press(t - 0.1));
  return -12 + 3 * wave(t, 2) + 15 * pt - 7 * ring(t, 5.5, 1.3, 1.5) + 5 * h.hh + 4 * ring(t, HOP.land + 0.05, 1.4, 1.8);
};
const TACK = { cx: 640, base: 592, rx: 130, h: 148 };
function tackEdge(y, lean, push) {     // x of Tack's left side at height y
  const u = clamp((TACK.base - y) / TACK.h);
  const x = y <= TACK.base ? TACK.cx - TACK.rx * Math.sqrt(1 - u * u) + lean * u * u : TACK.cx - TACK.rx * Math.sqrt(Math.max(0, 1 - ((y - TACK.base) / (TACK.rx * 0.22)) ** 2));
  return x + push;
}

// ---------- Scrub: froths, floats, wraps ----------

function scrub(t) {
  const P = press(t), Pc = Math.max(0, P), dx = 54 * P;
  const s = 1 + 0.024 * wave(t, 8) + 0.012 * wave(t, 5, 0.3) - 0.03 * Pc;      // quick, light breath
  const lean = 38 * P + 4 * wave(t, 12, 0.1);
  const u4 = frac(t / 4 + 0.15), swell = 0.84 + 0.24 * (u4 < 0.82 ? ss(0, 0.82, u4) : 1 - ss(0.82, 1, u4));   // the bubble under the skin: slow up, quick down
  const TL = tackLean(t), push = 12 * Pc;

  foam(52, 574, 46, 14, 9, 5, 3, 8, 0.8, t);
  jellyShadow(ctx, { at: [290 + dx * 0.8, 566], rx: 205, ry: 40, color: '#7fb4d2', alpha: 0.45, caustic: '#f4fcff', causticAlpha: 0.4 });
  ctx.drawImage(layerB.canvas, 0, 0);
  // the core: a soap pebble, riding high (Scrub is light); it lags the body and catches up
  const Pl = press(t - 0.22), cdx = 50 * Pl, cdy = 5 * wave(t, 4, 0.2) + 2 * wave(t, 8, 0.6);
  moved(cdx, cdy, () => {
    draw(
      { pts: wonky([[166, 414], [216, 404], [226, 438], [176, 450]], { jitter: 1, round: 3, seed: 4 }), fill: '#ffffff', line: '#4f8fb8' },
      { pts: ellipse(196, 427, 9, 5, { rot: -0.2 }), fill: '#d5ecf7', line: '#7fb6d6' },
    );
    halo(196, 427, 40, '#4f8fb8');
  });
  const bx = 360 + dx + lean * 0.8, by = 560 - 168 * s;
  let body = SM([
    dome(290 + dx, 560, 192 / Math.sqrt(s), 168 * s, { lean }),
    ellipse(bx, by, 70 * swell, 60 * swell),
    ellipse(146 + dx * 0.3, 566, 62, 26),
    ellipse(452 + dx, 560, 50, 24),
  ], 30);
  // pressed: it takes the shape of Tack's flank, and what it gives up there bulges
  if (Pc > 0.01) body = body.map(([x, y]) => {
    const xw = tackEdge(y, TL, push) - 2;
    const w = ss(xw - 170, xw - 6, x) * Pc;
    return [x > xw ? xw + (x - xw) * 0.06 : x, y < 560 ? 560 - (560 - y) * (1 + 0.2 * w) : y];
  });
  jelly(ctx, body, { tint: '#bfe3f4', deep: '#6cabd0', milk: '#f2fafd', milkAmt: 0.12, dye: 0.6, lens: 30, soft: 40, rim: 0.62, gloss: 0.75, glow: 0.55, bounce: '#f6fdff', line: '#5d9fc6' });
  // froth: the bubble under the skin, a crown of suds, suds where it scrubs, bubbles rising
  bubble(bx + 6, by - 6, 46 * swell, { fill: 0.16 });
  [[322, 420, 15, 0.1], [398, 436, 10, 0.45], [240, 398, 8, 0.8]].forEach(([x, y, r, ph]) => {
    const u = frac((2 * t) / T + ph);
    bubble(x + dx * 0.8 + 5 * Math.sin(TAU * u * 2), y + 30 - 60 * u, r * ss(0, 0.2, u) * (1 - ss(0.85, 1, u)), { fill: 0.2 });
  });
  foam(bx + 38, by - 44 * swell, 46, 20, 16, 2, 5, 17, 0.9, t);
  foam(205 + dx * 0.3, 600, 92, 12, 20, 7, 4, 12, 0.9, t);
  foam(458 + dx * 0.6, 578, 30, 9, 7, 9, 3, 8, 0.9, t);
  const rnd = mulberry32(31);
  for (let i = 0; i < 9; i++) {
    const cyc = 1 + (i % 2), ph = rnd(), x0 = rnd() * 50 - 10, r0 = 5 + rnd() * 12, sway = 6 + rnd() * 8;
    const u = frac((cyc * t) / T + ph);
    bubble(bx + 30 + x0 + 70 * u + sway * Math.sin(TAU * (2 * u + ph)), by - 50 - 190 * Math.pow(u, 0.85), r0 * (0.45 + 0.55 * u) * ss(0, 0.12, u) * (1 - ss(0.94, 1, u)), { fill: 0.22 });
  }
  specs([[176 + dx, 470, 7, 16, 0.5], [190 + dx, 444, 3.5]]);
}

// ---------- Tack: strings and clings ----------

const AMBER = { tint: '#f6c96c', deep: '#cf8734', milk: '#ffe6a8', milkAmt: 0.1, dye: 0.85, lens: 24, soft: 34, rim: 0.7, gloss: 0.7, glow: 0.6, bounce: '#fff0b8', line: '#b56a22' };
const LN = '#c47a2a', LT = '#ffe9a6';
function tack(t) {
  const hp = hop(t), TL = tackLean(t), dl = TL + 12;           // dl: how far the top is off its rest
  const pt = Math.max(0, press(t - 0.1));
  const s = 1 + 0.028 * wave(t, 3) + 0.04 * pt;                // slow breath; squeezed, it stands taller
  const tip = [664 + dl, 374 - 148 * (s - 1)];                 // the pulled-up peak
  // where it let go of the shelf: a clinging dab and a long thread, a bead sliding down it
  const dab = SM([ellipse(672, 177, 36 + 2 * wave(t, 3, 0.2), 11), sausage(curve([[672, 178], [670, 205], [668, 232 + 4 * wave(t, 2)]]), 13, { r1: 2.5 })], 10);
  jelly(ctx, dab, { ...AMBER, soft: 12, lens: 6, lineW: 1.8 });
  const ub = frac(t / T + 0.62);
  strand([668, 230 + 4 * wave(t, 2)], tip, 0, 3.2 + 0.9 * wave(t, 2, 0.25), 1.5 + 0.5 * wave(t, 2, 0.5), LN, LT, { t: 0.06 + 0.9 * ub, r: 5 * Math.sqrt(Math.sin(Math.PI * ub)) });

  // the half that split off: its hop
  const hx = 915 + hp.dx, hb = 576 - hp.h, sh = hp.s * (1 + 0.025 * wave(t, 3, 0.3)), wx = Math.pow(sh, -0.68);
  jellyShadow(ctx, { at: [640, 602], rx: 132, ry: 24, color: '#c98a3a', alpha: 0.45, caustic: '#ffe9a6', causticAlpha: 0.5 });
  jellyShadow(ctx, { at: [612, 730], rx: 34, ry: 86, color: '#9a6a3c', alpha: 0.4, shift: [16, 6], causticAlpha: 0 });
  jellyShadow(ctx, { at: [hx, 580], rx: 86 * wx * (1 - 0.3 * hp.hh), ry: 18 * (1 - 0.35 * hp.hh), color: '#c98a3a', alpha: 0.42 * (1 - 0.45 * hp.hh), caustic: '#ffe9a6', causticAlpha: 0.5 * (1 - hp.hh) });

  // caught inside: a leaf, and the core, a seed. Both trail the body.
  const lagS = tackLean(t - 0.3) + 12, lagL = tackLean(t - 0.5) + 12;
  moved(lagL * 0.55, 3 * wave(t, 3, 0.4), () => {
    draw({ pts: closedCurve([[566, 548], [590, 512], [632, 500], [622, 538], [590, 556]]), fill: '#9dbb78', line: '#6f8f52' });
    stroke(curve([[570, 546], [600, 524], [630, 502]]), '#6f8f52', 1.8, 0.9);
  });
  moved(lagS * 0.7, 4 * wave(t, 3, 0.15), () => {
    draw({ pts: closedCurve([[668, 520], [690, 532], [696, 560], [680, 574], [664, 552]]), fill: '#8a5a2e', line: '#5e3a1a' });
    stroke(curve([[676, 530], [684, 548], [682, 566]]), '#c9925a', 2.2, 0.9);
    halo(680, 547, 34, '#8a5a2e');
  });

  // the drip: grows, necks, falls, and a new one starts (twice a loop)
  const ud = frac(t / 4 + 0.3), grow = ss(0, 0.6, ud), neck = clamp((ud - 0.6) / 0.18), fall = Math.max(0, ud - 0.78) * 4;
  const dripTip = 698 + 12 * grow + 20 * ss(0.6, 0.78, ud) - 32 * ss(0.78, 0.86, ud) + (ud > 0.78 ? 6 * Math.exp(-5 * fall) * Math.sin(TAU * 3 * fall) : 0);
  const rd = 4 + 9 * grow;
  const dropY = dripTip + 14 + 44 * neck * neck + 260 * fall + 750 * fall * fall;
  // the drape: slowly longer, slowly shorter
  const ext = 10 * wave(t, 1, 0.1), g = 1 + 0.06 * wave(t, 1, 0.3);
  const arm = [786 + dl * 0.8 + 12 * hp.hh, 520 - 7 * hp.hh];        // pulled toward its other half
  const parts = [
    dome(TACK.cx, TACK.base, TACK.rx / Math.sqrt(s), TACK.h * s, { lean: TL }),
    sausage(curve([[640 + dl * 0.5, 470], [654 + dl * 0.8, 418], tip]), 32, { r1: 3 }),
    sausage(curve([[594, 596], [592, 680], [598, 772 + ext]]), 38, { r1: 13 }),
    ellipse(600, 802 + ext * 1.25, 25 * g, 33 * g),
    sausage(curve([[702, 600], [705, 660], [704, dripTip]]), 18, { r1: 6 }),
    sausage(curve([[728 + dl * 0.5, 532], [762 + dl * 0.7, 520], arm]), 28, { r1: 4 }),
  ];
  if (ud < 0.6) parts.push(ellipse(704, dripTip + 14, rd * 0.8, rd));
  let main = SM(parts, 22);
  if (pt > 0.01) main = main.map(([x, y]) => {                    // dented where Scrub leans on it
    const w = pt * ss(450, 540, y) * (1 - ss(600, 614, y)) * ss(650, 540, x);
    return [x + 12 * w, y];
  });
  jelly(ctx, main, AMBER);
  if (ud >= 0.6 && dropY < 940) {
    if (neck < 1) strand([704, dripTip - 2], [704, dropY - 10], 0, 5 * (1 - 0.6 * neck), 2.4 * (1 - 0.7 * neck), LN, LT);
    jelly(ctx, ellipse(704, dropY, 10.4, 13 * (1 + 0.35 * clamp(fall * 3))), { ...AMBER, soft: 10, lens: 4, lineW: 1.6 });
    specs([[700, dropY - 4, 2.2, 4.5, 0.2]]);
  }

  // the half: crouch, stretch, land wide, ring; sticky feet peel off the counter on threads
  const up = ss(0, 30, hp.h);
  if (hp.h > 1 && t < (HOP.launch + HOP.land) / 2 + 0.08) {
    const k = 1 - ss(30, 78, hp.h);
    if (k > 0.02) [-34, 6, 40].forEach((o, i) => strand([hx + o * 1.2, 580 + (i === 1 ? 4 : 0)], [hx + o * 0.8, hb + 10], 0, 7 * k, 2.6 * k, LN, LT));
  }
  const root = [hx - 49 * wx, hb - 28 * sh], htip = [824 + hp.dx * 0.4, 526 - hp.h * 0.5 - 30 * (sh - 1)];
  const half = SM([
    dome(hx, hb, 86 * wx, 80 * sh, { lean: 10, foot: 0.22 + 0.3 * up }),
    sausage(curve([root, [lerp(root[0], htip[0], 0.6), lerp(root[1], htip[1], 0.6) - 3], htip]), 24, { r1: 4 }),
  ], 18);
  // the split: threads between the halves, taut when it leaps, slack and bouncing when it lands
  // (drawn under the half, so their ends show through it)
  const bnc = 7 * ring(t, HOP.land, 3, 2.4);
  tether(arm, htip, 38.5, 5, 4.5, 2, LN, LT, { t: 0.5, r: 4 }, bnc * 0.4);
  tether([738 + dl * 0.6, 486], [hx - 47 * wx, hb - 56 * sh], 134, 18, 6, 1.6, LN, LT, null, bnc);
  tether([748 + dl * 0.2, 570], [hx - 65 * wx, hb + 4], 102, 26, 7, 1.8, LN, LT, { t: 0.55, r: 6 }, bnc * 1.3);
  moved(0, 0, () => {     // a seed speck riding in the half: left behind on the way up, catching up after
    const hl = hop(t - 0.09);
    bubble(900 + hl.dx, 548 - hl.h + (576 - 548) * (1 - hl.s) * 0.9, 3.5, { fill: 0.25, ring: LN });
  });
  jelly(ctx, half, AMBER);
  [[628, 560, 4], [650, 500, 3], [606, 600, 3], [596, 700, 3]].forEach(([x, y, r], i) => bubble(x + lagL * 0.4, y + 2 * wave(t, 3, i * 0.2), r, { fill: 0.25, ring: LN }));
  specs([[560 + dl * 0.2 + 10 * pt, 500, 7, 18, 0.55], [575 + dl * 0.4 + 8 * pt, 470, 3.5], [583, 690, 3.5, 12, 0.05], [590, 796 + ext * 1.25, 4, 8, 0.2],
    [hx - 47 * wx, hb - 38 * sh, 5 * wx, 11 * sh, 0.6]]);
}

// ---------- Tin: beads up tight and heavy ----------

const QUICK = { tint: '#d3d8e2', deep: '#6f7893', milk: '#eef0f5', milkAmt: 0.1, dye: 0.5, lens: 14, rim: 0.8, gloss: 0.9, glow: 0.35, bounce: '#f4e6d2', mirror: 0.8, line: '#5b6482', lineW: 2.8 };
// Small beads that roll in, snap into the body, and are let go again.
const ROLLERS = [
  { rest: [1026, 603], touch: [1052, 582], into: [1082, 562], r: [15, 12.5], tIn: 2.5, tOut: 6.3 },
  { rest: [1228, 607], touch: [1236, 583], into: [1238, 560], r: [11, 9], tIn: 3.7, tOut: 7.0 },
  { rest: [1176, 607], touch: [1160, 577], into: [1150, 562], r: [7.5, 6.5], tIn: 5.1, tOut: 0.5 },
];
function roller(R, t) {
  const a = (((t - R.tIn) % T) + T) % T, b = (((t - R.tOut) % T) + T) % T, gone = (((R.tOut - R.tIn) % T) + T) % T;
  const eat = 0.13, roll = 0.5, back = 0.75;
  if (a < eat) { const u = a / eat; return { p: lerp2(R.touch, R.into, u), k: 1 - u * u, fused: true }; }           // snap: swallowed
  if (a < gone) return null;                                                                                         // inside
  if (b < eat) { const u = b / eat; return { p: lerp2(R.into, R.touch, u), k: u * (2 - u), fused: true }; }          // let go
  if (b < eat + back) { const u = (b - eat) / back, e = 1 - (1 - u) ** 3; return { p: lerp2(R.touch, R.rest, e + 0.06 * Math.sin(Math.PI * u) * (1 - u)), k: 1 }; }
  const toIn = T - a;                                                                                                // seconds until the next snap
  if (toIn < roll) { const u = 1 - toIn / roll; return { p: lerp2(R.rest, R.touch, u * u * u), k: 1 }; }             // pulled in, faster and faster
  return { p: [R.rest[0] + 0.6 * wave(t, 16, R.tIn), R.rest[1]], k: 1 };
}
function tin(t) {
  const events = ROLLERS.flatMap((R) => [R.tIn, R.tOut]);
  const jolt = (hz, damp, lag = 0) => events.reduce((a, e) => a + ring(t, e + lag, hz, damp), 0);
  const s = 1 + 0.006 * wave(t, 16) + 0.004 * wave(t, 24, 0.2) + 0.05 * jolt(7, 6);     // tight and fast, a small swing
  const bead = (x, y, rx, ry) => {
    jellyShadow(ctx, { at: [x, y + ry * 0.86], rx: rx * 0.8, ry: Math.max(2.5, ry * 0.2), color: '#59546a', alpha: 0.6, shift: [rx * 0.1, 2], blur: Math.max(2, rx * 0.07), causticAlpha: 0 });
    jelly(ctx, ellipse(x, y, rx, ry), { ...QUICK, soft: Math.max(5, rx * 0.8), lens: rx * 0.12, lineW: rx > 14 ? 2.2 : 1.4 });
    specs([[x - rx * 0.36, y - ry * 0.42, rx * 0.2, ry * 0.11, -0.6]]);
  };
  const rx = 118 / Math.sqrt(s), ry = 77 * s, cy = 577 - ry, kx = 1238 + 2.5 * wave(t, 2) + 3 * jolt(7, 6, 0.03);
  // a tight dark contact: it does not wet the wood, it sits ON it
  jellyShadow(ctx, { at: [1114, 575], rx: 104 / Math.sqrt(s), ry: 14, color: '#59546a', alpha: 0.62, shift: [12, 3], blur: 7, causticAlpha: 0 });
  jellyShadow(ctx, { at: [kx + 2, 575], rx: 31, ry: 7, color: '#59546a', alpha: 0.5, shift: [6, 2], blur: 5, causticAlpha: 0 });
  // the core: a swallowed bolt, sunk to the bottom (Tin is heavy); it rocks a beat after each snap
  const rock = jolt(4.5, 3.5, 0.07);
  const bolt = () => {
    ctx.save(); ctx.translate(1092 + 5 * rock, 542); ctx.rotate(-0.9 + 0.16 * rock); ctx.translate(-1100, -534);
    draw(
      { pts: rect(1094, 520, 13, 50, { jitter: 0.5, round: 2, seed: 2 }), fill: '#d9b46a', line: '#8a6a2c' },
      { pts: wonky([[1082, 506], [1100, 500], [1119, 506], [1119, 520], [1100, 526], [1082, 520]], { jitter: 0.5, round: 1, seed: 3 }), fill: '#e6c57c', line: '#8a6a2c' },
    );
    for (let i = 0; i < 4; i++) stroke([[1094, 536 + i * 8], [1107, 533 + i * 8]], '#8a6a2c', 1.6, 0.9, false);
    ctx.restore();
  };
  bolt();
  const rs = ROLLERS.map((R) => ({ R, st: roller(R, t) })).filter((o) => o.st);
  const fused = rs.filter((o) => o.st.fused).map(({ R, st }) => ellipse(st.p[0], st.p[1], Math.max(2, R.r[0] * st.k), Math.max(2, R.r[1] * st.k)));
  const main = SM([squat(1108, cy, rx, ry), ellipse(kx, 549, 35, 28), ...fused], 8);   // beads kissing in: a tight neck, no thread
  jelly(ctx, main, { ...QUICK, soft: 74 });
  jelly(ctx, ellipse(kx + 2, 549, 32, 26), { ...QUICK, soft: 26, lens: 3, rim: 0.35, lineW: 0 });   // the joining bead keeps its own roundness
  // the bolt again, faint: quicksilver hides what it swallows, the core still tells
  ctx.save(); ctx.globalAlpha = 0.4; bolt(); ctx.restore();
  halo(1096, 536, 38, '#8a6a2c');
  // window squares in the skin
  ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = '#fff';
  const wy = (577 - ry * 2) - 423;
  for (const [x, y, w, h, r] of [[1034, 464 + wy, 24, 26, -0.55], [1060, 446 + wy, 22, 22, -0.4]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.transform(1, 0.25, 0, 1, 0, 0); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.restore(); }
  ctx.restore();
  specs([[kx - 12, 538, 7, 4, -0.6], [1180, 552, 3]]);
  rs.filter((o) => !o.st.fused).forEach(({ R, st }) => bead(st.p[0], st.p[1], R.r[0], R.r[1]));
  bead(1064 + 0.5 * wave(t, 16, 0.3), 616, 5, 4.5); bead(1262 + 0.5 * wave(t, 16, 0.7), 596, 5, 4.5);
}

// ---------- Kiln: slumps slow, in folds ----------

const GLASS = { tint: '#f59a84', deep: '#cc5f50', milk: '#ffbfa0', milkAmt: 0.32, dye: 0.66, lens: 16, soft: 30, rim: 0.72, gloss: 0.6, glow: 0.7, bounce: '#ffe0a8', line: '#b85a49', lineW: 2.4 };
function kiln(t) {
  const c = (ph) => wave(t, 1, ph);                    // one slow turn a loop, each fold on its own phase
  jellyShadow(ctx, { at: [1438, 596], rx: 176, ry: 30, color: '#b9614f', alpha: 0.45, caustic: '#ffdca8', causticAlpha: 0.55 });
  jellyShadow(ctx, { at: [1340, 690 + 6 * c(0.65)], rx: 26, ry: 40, color: '#9a6a4c', alpha: 0.4, shift: [14, 4], causticAlpha: 0 });
  // what is left standing, slumping over
  jelly(ctx, SM([dome(1456, 540, 84 * (1 - 0.02 * c(0.1)), 128 * (1 + 0.035 * c(0.1)), { lean: 30 + 10 * c(0) }), ellipse(1508 + 10 * c(0), 446 + 7 * c(0.2), 44, 34)], 22), GLASS);
  // the core: an ember; it drifts after the fold it sits in, and pulses
  const ex = 1436 + 7 * c(0.4 - 0.14), ey = 528 + 4 * c(0.55 - 0.14), pulse = 0.5 + 0.3 * wave(t, 8) + 0.2 * wave(t, 3, 0.2);
  ctx.save(); ctx.filter = 'blur(10px)'; ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#ffb060'; ctx.globalAlpha = 0.62 + 0.25 * pulse; ctx.beginPath(); ctx.arc(ex, ey, 40 + 8 * pulse, 0, 7); ctx.fill(); ctx.restore();
  draw(
    { pts: blob(ex, ey, 21 + 1.5 * pulse, { lumps: 0.16, seed: 4 }), fill: '#ffc56a', line: '#e07a3c' },
    { pts: blob(ex - 3, ey - 2, 9 + 4 * pulse, { lumps: 0.2, seed: 6 }), fill: '#fff2c0', line: '#ffd98a' },
  );
  // fold on fold, each a thick roll, creeping
  jelly(ctx, dome(1424 + 3 * c(0.4), 566, 128 * (1 - 0.025 * c(0.55)), 92 * (1 + 0.045 * c(0.55)), { lean: -8 + 9 * c(0.4) }), GLASS);
  jelly(ctx, dome(1448, 592, 160 * (1 + 0.022 * c(0.8)), 56 * (1 - 0.05 * c(0.8))), { ...GLASS, glow: 0.8 });
  jelly(ctx, SM([ellipse(1352, 610, 56, 24), sausage(curve([[1346, 612], [1342, 650], [1340, 676 + 12 * c(0.65)]]), 27, { r1: 24 })], 12), GLASS);   // a fat toe over the lip
  jelly(ctx, ellipse(1506 + 6 * c(0.2), 612, 62 * (1 + 0.04 * c(0.2)), 23), GLASS);
  // the glow reaches out through the glass
  const g = ctx.createRadialGradient(ex, ey + 4, 6, ex, ey + 4, 170 + 30 * pulse);
  g.addColorStop(0, `rgba(255,214,140,${0.6 + 0.25 * pulse})`); g.addColorStop(0.35, `rgba(255,170,110,${0.22 + 0.14 * pulse})`); g.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(1200, 300, 400, 440); ctx.restore();
  halo(ex, ey, 36, '#e07a3c');
  specs([[1426 + 6 * c(0), 452, 6, 14, 0.45], [1414 + 6 * c(0), 480, 3], [1330, 574, 9, 4, -0.2], [1322, 640 + 5 * c(0.65), 3.5, 9, 0.1]], 0.85);
}

// ---------- the frame ----------

const cv = document.getElementById('c');
const mainCtx = cv.getContext('2d', { willReadFrequently: true });
const layerA = layer(), layerB = layer();
use(layerA); shop();
use(layerB); dishes();

export function drawFrame(time = 0) {
  const t = ((time % T) + T) % T;
  use(mainCtx);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.drawImage(layerA.canvas, 0, 0);
  scrub(t); tack(t); tin(t); kiln(t);
}

window.drawFrame = (t) => { const a = performance.now(); drawFrame(t); return performance.now() - a; };
drawFrame(Number(new URLSearchParams(location.search).get('t') ?? 0));
window.__done = true;
