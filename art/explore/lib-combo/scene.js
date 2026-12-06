// Slimes, combined: the behaviour-led shapes and motion of "built from
// behaviour" (C), painted with the clean jelly paint of "see-through jelly"
// (A), through ONE painter (jelly.js). 1600 x 900, an 8 second loop, every
// frame a pure function of t: drawFrame(t); t = 8 draws the same as t = 0.
//
//   Scrub  soapy water. Sags wide over the washing-up; a bubble swells under its skin, bursts,
//          and the froth it wore spills down its face and re-forms. Quick, light wobble.
//          Shoves into Tack: both flatten on one shared wall, bulge, and ring when let go.
//   Tack   sap. Hangs from the shelf by a thread, drapes the counter lip, a drip that necks
//          down to nothing before it falls; its split-off half hops (crouch, stretch, land
//          wide against Tin, jiggle) on sticky threads. Slow, heavy sway.
//   Tin    quicksilver. A tight bead with a hard mirror band; a lobe swells out and snaps back,
//          satellites roll in and merge; a nut sinks in a dimple. Tight shiver, hard jolts.
//   Kiln   warm glass round an ember. It wells up at the top, folds over, and each fold creeps
//          down the heap and melts into the foot; the ember lights every fold from inside.
//
// Library: shapes + the smooth union (kit/ops.js `blendFast`) build every body from a few
// domes, sausages and drops, rebuilt each frame from moving numbers; Toon + Ink draw the set
// and the solid things. Custom, beside it: jelly.js. SKETCH tier.

import { ellipse, blob, sausage, curve, closedCurve, wonky, rect } from '../../../../exploring-2d-graphics/src/toon/shapes.js';
import { blendFast } from '../../../../exploring-2d-graphics/src/toon/kit/ops.js';
import { fillRibbon } from '../../../../exploring-2d-graphics/src/toon/brush.js';
import { mulberry32 } from '../../../../exploring-2d-graphics/src/toon/random.js';
import { Toon } from '../../../../exploring-2d-graphics/src/toon/toon.js';
import { Ink, RECIPES, cloneRecipe } from '../../../../exploring-2d-graphics/src/toon/ink/index.js';
import { JELLIES, jellyGround, jellyGel, jellyShine, jellyBody, bubble as bubbleOn, specs as specsOn, spot as spotOn, pressSide, pressPair, edgeY, flankX, tracePts } from './jelly.js';

export const W = 1600, H = 900, T = 8, STILL = 4.96;
const TAU = Math.PI * 2;
const recipe = cloneRecipe(RECIPES.bgColored);
Object.assign(recipe, { width: 2.3, wobble: 0.7, boil: { fps: 0, frames: 1 }, selfShade: 0.34 });

// where the time goes (ms, per frame): the unions, the jelly painter, the library's ink
export const stat = { blend: 0, paint: 0, ink: 0 };
const timed = (key, fn) => { const a = performance.now(), r = fn(); stat[key] += performance.now() - a; return r; };

// one drawing kit per canvas (the frame, and two layers drawn once)
let ctx, ink;
const kits = new Map();
function use(c) {
  ctx = c;
  if (!kits.has(c)) kits.set(c, new Ink(c, { toon: new Toon(c, { width: W, height: H, style: 'clean' }), recipe }));
  ink = kits.get(c); ink.begin(0);
}
const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); };
const draw = (...parts) => timed('ink', () => ink.drawParts(parts.map((p, i) => ({ seed: i + 1, ...p }))));
const SM = (shapes, r) => timed('blend', () => blendFast(shapes.filter((p) => p && p.length >= 3).map((pts) => ({ pts })), r, { cell: 2 }).pts);
const ground = (pts, mat, o) => timed('paint', () => jellyGround(ctx, pts, mat, o));
const gel = (pts, mat, o) => timed('paint', () => jellyGel(ctx, pts, mat, o));
const shine = (pts, mat, o) => timed('paint', () => jellyShine(ctx, pts, mat, o));
const body = (pts, mat, o) => timed('paint', () => jellyBody(ctx, pts, mat, o));
const specs = (list, a) => specsOn(ctx, list, a);
const bubble = (x, y, r, o) => bubbleOn(ctx, x, y, r, o);
const spot = (...a) => spotOn(ctx, ...a);
const sud = (x, y, r, a = 1) => bubbleOn(ctx, x, y, r, { fillA: 0.82, ring: '#ffffff', shade: '#6fa8d2', shadeA: 0.6, a });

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

// Scrub's shove into Tack: a little back, in, hold (it strains), let go, ring.
function press(t) {
  t = ((t % T) + T) % T;
  const back = ss(3.9, 4.25, t) * (1 - ss(4.25, 4.5, t));
  const hold = ss(4.38, 4.76, t) * (1 - ss(5.34, 5.5, t));
  const rel = t >= 5.44 ? Math.exp(-2.4 * (t - 5.44)) * Math.sin(TAU * 2.3 * (t - 5.44)) * ss(5.44, 5.52, t) * (1 - ss(7.3, 7.95, t)) : 0;
  return -0.22 * back + hold * (1 + 0.06 * Math.sin(TAU * 2.2 * (t - 4.8))) - 0.36 * rel;
}
// Tack's half hops: crouch, spring, stretch in the air, land wide, ring down.
const HOP = { crouch: 0.5, launch: 1.02, land: 1.88, H: 132 };
function hop(t) {
  const { crouch, launch, land, H: top } = HOP;
  let s = 1, h = 0, u = 0;
  if (t >= crouch && t < launch) { const v = (t - crouch) / (launch - crouch); s = 1 - 0.38 * ss(0, 0.7, v) + 0.88 * ss(0.8, 1, v); }
  else if (t >= launch && t < land) { u = (t - launch) / (land - launch); h = top * 4 * u * (1 - u); s = 1.14 + 0.36 * Math.pow(Math.abs(1 - 2 * u), 1.4); }
  else if (t >= land) { const tau = t - land; s = lerp(1.5, 1 - 0.56 * Math.exp(-2.5 * tau) * Math.cos(TAU * 2.1 * tau), ss(0, 0.07, tau)); }
  return { s, h, hh: h / top, u, air: t >= launch && t < land, dx: -22 * (ss(launch, land, t) - ss(3.6, 7.4, t)) };   // it lands nearer its other half, then creeps back out
}

// ---------- shapes ----------

// A soft body resting on a surface seen a little from above: a sagging dome over an elliptical
// foot. Never a perfect dome: `sag` flattens the top and fills the shoulders, `skew` makes one
// side wider, `tilt` drops one shoulder, `skirt` spreads the foot, `lean` pushes the top over,
// `rip: [[lobes, amount, phase]]` runs slow waves round the outline (the wobble).
function soft(cx, base, rx, h, { lean = 0, sag = 0.4, skew = 0, tilt = 0, skirt = 0, foot = 0.22, rip = [], n = 96 } = {}) {
  const p = 2 + 1.6 * sag, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), q = Math.sin(a), side = c >= 0 ? 1 : -1;
    let k = 0;
    for (const [m, amp, ph] of rip) k += amp * Math.sin(m * a + TAU * ph);
    const wx = rx * (1 + skew * side) * (1 + 0.6 * k);
    if (q < 0) {
      const xx = side * Math.abs(c) ** (2 / p), yy = (-q) ** (2 / p);
      pts.push([cx + xx * wx * (1 + skirt * (1 - yy) ** 3) + lean * yy * yy, base - yy * h * (1 - tilt * xx) * (1 + k)]);
    } else pts.push([cx + c * wx * (1 + skirt), base + q * rx * foot]);
  }
  return pts;
}
// A bead that does not wet what it sits on: round underneath too, flat on top, widest low down.
function beadOf(cx, base, rx, ry, { p = 2.5, up = 1.14, lean = 0, n = 120 } = {}) {
  const cy = base - ry * (2 - up), pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), q = Math.sin(a);
    const yy = Math.sign(q) * Math.abs(q) ** (2 / p);
    pts.push([cx + Math.sign(c) * Math.abs(c) ** (2 / p) * rx + lean * Math.max(0, -yy), cy + yy * ry * (q < 0 ? up : 2 - up)]);
  }
  return pts;
}
function poly(pts, fill, alpha = 1, op = 'source-over') {
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; ctx.fillStyle = fill;
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.restore();
}
function stroke(pts, color, w = 2, alpha = 1, taper = true) {
  const n = pts.length;
  fillRibbon(ctx, pts, pts.map((_, i) => w * (taper ? 0.35 + 0.65 * Math.sin((i / (n - 1)) * Math.PI) : 1)), { color, alpha });
}
// A thread of sap between a and b: widths w0 (at a), wm (middle), w1 (at b); sagging.
function strand(a, b, sag, w0, wm, w1, color, light, bead) {
  const n = 30, pts = [], ws = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, e = Math.pow(Math.abs(2 * u - 1), 2.2);
    pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u)]);
    ws.push(Math.max(0.01, wm + ((u < 0.5 ? w0 : w1) - wm) * e));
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
  strand(a, b, Math.max(0.5, sag0 + (rest - L) * 0.8) + bounce, w0 * Math.sqrt(k), w1 * k, w0 * Math.sqrt(k), color, light, bead);
}
// Suds: seeded bubbles in a patch; each one swells, lives, pops and starts again.
function foam(cx, cy, rx, ry, n, seed, rmin, rmax, t) {
  const rnd = mulberry32(seed), list = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 7, d = Math.sqrt(rnd());
    let r = rmin + (rmax - rmin) * rnd() * rnd();
    const cyc = 1 + Math.floor(rnd() * 3), ph = rnd();
    const life = frac((cyc * t) / T + ph);
    r *= ss(0, 0.22, life) * (1 - ss(0.93, 1, life)) * (0.9 + 0.1 * Math.sin(life * 20));
    list.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r]);
  }
  list.sort((p, q) => p[1] - q[1]).forEach(([x, y, r]) => sud(x, y, r));
}
const moved = (dx, dy, fn) => { ctx.save(); ctx.translate(dx, dy); fn(); ctx.restore(); };

// ---------- the shop (drawn once) ----------

const TOP = 362, EDGE = 612, LIP = 638;
const CLOTH = [[92, 500], [476, 490], [508, 598], [66, 606]];
const TILE = [[1270, 498], [1590, 490], [1620, 616], [1244, 622]];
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
  for (let i = 1; i < 7; i++) { const u = i / 7; stroke([[1270 + 320 * u, 492], [1244 + 376 * u, 622]], '#8c91a1', 2, 0.9, false); }
  for (const v of [0.34, 0.68]) stroke([[1230, 498 + 122 * v], [1630, 492 + 124 * v]], '#8c91a1', 2, 0.9, false);
  ctx.restore();
  // a loose nut Tin dropped
  draw(
    { pts: wonky([[1246, 446], [1260, 442], [1271, 448], [1268, 458], [1254, 462], [1243, 456]], { jitter: 0.5, round: 1, seed: 3 }), fill: '#e6c57c', line: '#8a6a2c' },
    { pts: ellipse(1257, 452, 5, 3.4), fill: '#b89a58', line: '#8a6a2c' },
  );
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

// ---------- Scrub: froths, sags, wraps ----------

const SCRUB = { cx: 290, base: 560, rx: 194, h: 156 };
function scrubShape(t) {
  const P = press(t), Pc = Math.max(0, P), dx = 88 * P;
  const u4 = frac(t / 4 + 0.05);                       // the bubble under the skin: it bursts at u4 = 0.8 (t = 3 and 7)
  const swell = u4 < 0.8 ? lerp(0.3, 1, Math.pow(ss(0, 0.8, u4), 0.8)) : u4 < 0.84 ? lerp(1, 0.1, (u4 - 0.8) / 0.04) : lerp(0.1, 0.3, ss(0.84, 1, u4));
  const tau = frac(u4 - 0.8) * 4;                      // seconds since it burst
  const flop = Math.exp(-3 * tau) * Math.sin(TAU * 2.4 * tau);
  const s = 1 + 0.065 * wave(t, 6) + 0.025 * wave(t, 11, 0.3) + 0.13 * Pc - 0.06 * flop;      // quick, light breath; squeezed, it stands taller
  const lean = 46 * P + 14 * wave(t, 6, 0.22) + 6 * wave(t, 3, 0.6) + 8 * flop;
  const rx = SCRUB.rx / Math.sqrt(s), h = SCRUB.h * s, cx = SCRUB.cx + dx;
  const bx = 366 + dx + lean * 0.8, by = SCRUB.base - h - 2 + 10 * (1 - swell);
  const pts = SM([
    soft(cx, SCRUB.base, rx, h, { lean, sag: 0.55, skew: -0.05 - 0.1 * Pc, tilt: 0.16, skirt: 0.05, rip: [[2, 0.03, 3 * t / T], [3, 0.02, -5 * t / T + 0.2]] }),
    ellipse(bx, by, 66 * swell, 58 * swell),
    ellipse(138 + dx * 0.25 - 10 * wave(t, 2, 0.1), 568, 72 + 8 * wave(t, 2, 0.1), 27),      // a slow foot creeping out along the cloth
    ellipse(442 + dx + 7 * wave(t, 3, 0.4), 563, 52, 25),
  ], 30);
  return { pts, P, Pc, dx, s, lean, swell, u4, tau, bx, by, cx, rx, h };
}
function paintScrub(sc, t) {
  const { dx, bx, by, swell, tau, u4, pts } = sc, M = JELLIES.scrub;
  const frame = { cx: sc.cx, base: SCRUB.base, w: sc.rx * 2, h: sc.h };
  foam(52, 574, 46, 14, 9, 5, 3, 8, t);                // suds left on its way in
  ground(pts, M, { frame, x: sc.cx + 6, y: 568, w: 430 });
  ctx.drawImage(layerB.canvas, 0, 0);                  // the washing-up, inside it
  gel(pts, M, { frame });
  // the core: a soap pebble, riding high (Scrub is light); it lags the body and catches up
  const Pl = press(t - 0.2), cdx = 84 * Pl + 7 * wave(t, 6, 0.42), cdy = 8 * wave(t, 6, 0.1) + 3 * wave(t, 3, 0.6);
  moved(cdx, cdy, () => draw(
    { pts: wonky([[166, 424], [216, 414], [226, 448], [176, 460]], { jitter: 1, round: 3, seed: 4 }), fill: '#ffffff', line: '#4f8fb8' },
    { pts: ellipse(196, 437, 9, 5, { rot: -0.2 }), fill: '#d5ecf7', line: '#7fb6d6' },
  ));
  // small bubbles rising inside the gel
  ctx.save(); ctx.beginPath(); tracePts(ctx, pts); ctx.clip();
  const rb = mulberry32(19);
  for (let i = 0; i < 11; i++) {
    const x0 = 150 + rb() * 300, ph = rb(), cyc = 1 + (i % 3), r0 = 3 + rb() * 6, sway = 4 + rb() * 7;
    const u = frac((cyc * t) / T + ph);
    bubble(x0 + dx * 0.9 + sway * Math.sin(TAU * (2 * u + ph)), 556 - 150 * u, r0 * ss(0, 0.15, u) * (1 - ss(0.9, 1, u)), { fillA: 0.1, ringA: 0.7 });
  }
  ctx.restore();
  shine(pts, M, { frame });

  // froth. The bubble under the skin, and the suds it wears, which spill when it bursts
  bubble(bx + 3, by - 4, 50 * swell, { fillA: 0.12, ringA: 0.85, a: ss(0.28, 0.45, swell) });
  if (tau < 0.3) {                                     // the pop: flecks thrown out
    for (let i = 0; i < 8; i++) { const a = -2.8 + i * 0.37, d = 50 + 150 * tau; sud(bx + Math.cos(a) * d, by - 6 + Math.sin(a) * d * 0.8 + 300 * tau * tau, 4.5 * (1 - tau / 0.3)); }
  }
  const rnd = mulberry32(77), list = [];
  for (let i = 0; i < 20; i++) {
    const a0 = 0.23 + 0.4 * rnd(), ang = rnd() * TAU, rr = Math.sqrt(rnd()), r0 = 6 + 14 * rnd() * rnd(), d = 0.25 * rnd(), spread = -90 + 210 * rnd(), dur = 0.65 + 0.4 * rnd();
    const sx = bx + 26 + Math.cos(ang) * 46 * rr, sy = by - 48 * swell - 4 + Math.sin(ang) * 15 * rr;   // its seat in the crown
    if (u4 >= a0 && u4 < 0.8) { list.push([sx, sy, r0 * ss(a0, a0 + 0.12, u4)]); continue; }
    if (tau > d + dur + 0.4) continue;
    const since = tau - d, v = clamp(since / dur);
    const fx = clamp(bx + spread, sc.cx - sc.rx * 0.8, sc.cx + sc.rx * 0.95), fy = (edgeY(pts, fx, 1) ?? 580) + 3;
    const after = Math.max(0, since - dur);
    list.push([lerp(sx, fx, Math.pow(v, 0.8)) + 20 * after, lerp(sy, fy, Math.pow(v, 1.7)), r0 * (1 - ss(0, 0.4, after))]);
  }
  list.sort((p, q) => p[1] - q[1]).forEach(([x, y, r]) => sud(x, y, r));
  foam(205 + dx * 0.3, 600, 96, 12, 22, 7, 4, 13, t);  // where it scrubs
  foam(452 + dx * 0.6, 580, 30, 9, 7, 9, 3, 8, t);
  if (sc.Pc > 0.05) {                                  // squeezed: froth is wrung out along the crease
    const rq = mulberry32(5);
    for (let i = 0; i < 9; i++) { const y = 455 + rq() * 110, x = flankX(pts, y, 1) ?? sc.cx + sc.rx; sud(x + (rq() - 0.5) * 16, y, (3 + 6 * rq()) * sc.Pc * (0.7 + 0.3 * wave(t, 8 + i, rq()))); }
  }
  const rr = mulberry32(31);                           // bubbles let go, drifting up toward the shelf
  for (let i = 0; i < 9; i++) {
    const cyc = 1 + (i % 2), ph = rr(), x0 = rr() * 50 - 10, r0 = 5 + rr() * 12, sway = 6 + rr() * 8;
    const u = frac((cyc * t) / T + ph);
    bubble(bx + 30 + x0 + 70 * u + sway * Math.sin(TAU * (2 * u + ph)), by - 50 - 200 * Math.pow(u, 0.85), r0 * (0.45 + 0.55 * u) * ss(0, 0.12, u) * (1 - ss(0.94, 1, u)), { fillA: 0.16, ring: '#ffffff', ringA: 0.9 });
  }
}

// ---------- Tack: strings and clings ----------

const TACK = { cx: 640, base: 592, rx: 128, h: 150 };
const LN = '#c47a2a', LT = '#ffe9a6';
const tackLean = (t) => {
  const h = hop(t), pt = Math.max(0, press(t - 0.08));
  return -12 + 12 * wave(t, 2) + 4 * wave(t, 5, 0.3) + 36 * pt - 20 * ring(t, 5.5, 1.25, 1.0) + 5 * h.hh + 5 * ring(t, HOP.land + 0.05, 1.4, 1.8);
};
function tackShape(t) {
  const hp = hop(t), TL = tackLean(t), dl = TL + 12;           // dl: how far the top is off its rest
  const pt = Math.max(0, press(t - 0.08));
  const s = 1 + 0.06 * wave(t, 2, 0.15) + 0.022 * wave(t, 5) + 0.12 * pt - 0.07 * ring(t, 5.5, 1.25, 1.0);   // slow sway; squeezed, it stands taller, then slumps past rest
  const tip = [664 + dl, 374 - 148 * (s - 1)];                 // the pulled-up peak
  // the drip: swells, sags on a neck that thins to nothing, falls; twice a loop (lets go at t = 2.48, 6.48)
  const ud = frac(t / 4 + 0.13), sagU = clamp((ud - 0.5) / 0.25), fall = Math.max(0, ud - 0.75) * 4;
  const tipY = 690 + 10 * ss(0, 0.5, ud) + 14 * ss(0.5, 0.75, ud) - 24 * ss(0.75, 0.85, ud) + (ud > 0.75 ? 7 * Math.exp(-5 * fall) * Math.sin(TAU * 3 * fall) : 0);
  const dropR = ud < 0.5 ? 12.5 * Math.sqrt(ss(0, 0.5, ud)) : 12.5;
  const dropY = tipY + dropR * 0.6 + 72 * Math.pow(sagU, 2.2) + 158 * fall + 700 * fall * fall;
  const ext = 16 * wave(t, 1, 0.1), g = 1 + 0.08 * wave(t, 1, 0.3);   // the drape: slowly longer, slowly shorter
  const arm = [786 + dl * 0.8 + 12 * hp.hh, 520 - 7 * hp.hh];         // pulled toward its other half
  const cx = TACK.cx + 12 * pt, rx = TACK.rx / Math.sqrt(s), h = TACK.h * s;
  const main = SM([
    soft(cx, TACK.base, rx, h, { lean: TL, sag: 0.3 + 0.2 * pt, skew: 0.06 + 0.16 * pt, tilt: -0.1, skirt: 0.06, rip: [[2, 0.024, 2 * t / T], [3, 0.016, -2 * t / T + 0.4]] }),
    sausage(curve([[640 + dl * 0.5, 470], [654 + dl * 0.8, 418], tip]), 32, { r1: 3 }),
    sausage(curve([[594, 596], [592 + 4 * wave(t, 2, 0.3), 680], [598, 772 + ext]]), 38, { r1: 13 }),
    ellipse(600, 802 + ext * 1.25, 25 * g, 33 * g),
    sausage(curve([[702, 600], [705, 650], [704, tipY]]), 18, { r1: 7 }),
    sausage(curve([[728 + dl * 0.5, 532], [762 + dl * 0.7, 520], arm]), 28, { r1: 4 }),
  ], 22);
  // the half: crouch, stretch, land wide, ring
  const sh = hp.s * (1 + 0.035 * wave(t, 2, 0.4)), wx = Math.pow(sh, -0.75), up = ss(0, 30, hp.h);
  const landed = t >= HOP.land ? Math.exp(-2.4 * (t - HOP.land)) : 0;
  let hx = 899 + hp.dx;
  hx -= 0.55 * Math.max(0, hx + 86 * wx * 1.06 - 990);          // what Tin does not give, it takes up on its other side
  const hb = 576 - hp.h, hl = 10 + 16 * ring(t, HOP.land, 1.9, 1.6);
  const root = [hx - 49 * wx, hb - 28 * sh], htip = [824 + hp.dx * 0.4, 526 - hp.h * 0.5 - 30 * (sh - 1)];
  const hparts = [
    soft(hx, hb, 86 * wx, 80 * sh, { lean: hl - 22 * up * (1 - 2 * hp.u), sag: 0.35 - 0.3 * up - 0.25 * landed, tilt: -0.08, skirt: 0.07 * (1 - up), foot: 0.22 + 0.5 * up,
      rip: [[3, 0.02 + 0.05 * landed, -3 * t], [2, 0.014, 2 * t / T]] }),
    sausage(curve([root, [lerp(root[0], htip[0], 0.6), lerp(root[1], htip[1], 0.6) - 3], htip]), 24, { r1: 4 }),
  ];
  const kt = hp.air ? ss(0, 0.12, hp.u) * (1 - ss(0.5, 0.82, hp.u)) : 0;
  if (kt > 0.06) hparts.push(sausage(curve([[hx, hb - 24 * sh], [hx + 6, hb + 14 * kt], [hx + 12, hb + 20 + 34 * kt]]), 44 * kt * wx, { r1: 5 * kt }));   // its foot trails under it
  const kf = hp.air && hp.u >= 0.5 ? ss(0.5, 0.7, hp.u) : 0;
  if (kf > 0.06) hparts.push(sausage([[hx + hl * 0.8, hb - 60 * sh], [hx + hl, hb - 80 * sh - 30 * kf]], 30 * kf * wx, { r1: 5 }));   // falling: its top trails
  const half = SM(hparts, 18);
  return { main, half, hp, TL, dl, pt, s, tip, ud, sagU, fall, tipY, dropR, dropY, ext, arm, cx, rx, h, hx, hb, sh, wx, htip };
}
// behind everything: where it let go of the shelf, a clinging dab and a long thread, a bead sliding down it
function paintTackBack(k, t) {
  const dab = SM([ellipse(672, 177, 36 + 3 * wave(t, 2, 0.2), 11), sausage(curve([[672, 178], [670, 205], [668, 232 + 5 * wave(t, 2)]]), 13, { r1: 2.5 })], 10);
  body(dab, JELLIES.tack, { lineW: 1.8, shine: [[0.2, 0.7, 0.05, 0.8]] });
  const ub = frac(t / T + 0.62);
  strand([668, 230 + 5 * wave(t, 2)], k.tip, 0, 3.4, 1.5 + 0.5 * wave(t, 2, 0.5), 3.4, LN, LT, { t: 0.06 + 0.9 * ub, r: 5 * Math.sqrt(Math.sin(Math.PI * ub)) });
}
function paintTack(k, t) {
  const M = JELLIES.tack, { hp, dl, pt, hx, hb, sh, wx, htip, arm } = k;
  const frame = { cx: k.cx + dl * 0.3, base: TACK.base, w: k.rx * 2, h: k.h };
  ground(k.main, M, { frame, x: 642, y: 602, w: 280 });
  spot(628, 736, 60, 110, '#9a6a3c', 0.34, { op: 'multiply', core: 0.3 });                     // the drape's shadow on the front boards
  // caught inside: a leaf (bent and dyed with the rest); it trails the body
  const lagS = tackLean(t - 0.3) + 12, lagL = tackLean(t - 0.5) + 12;
  ctx.save(); ctx.beginPath(); tracePts(ctx, k.main); ctx.clip();
  moved(lagL * 0.55 + 14 * pt, 4 * wave(t, 2, 0.4), () => {
    draw({ pts: closedCurve([[566, 548], [590, 512], [632, 500], [622, 538], [590, 556]]), fill: '#9dbb78', line: '#6f8f52' });
    stroke(curve([[570, 546], [600, 524], [630, 502]]), '#6f8f52', 1.8, 0.9);
  });
  ctx.restore();
  gel(k.main, M, { frame });
  // the core: a seed
  moved(lagS * 0.7, 5 * wave(t, 2, 0.15), () => {
    draw({ pts: closedCurve([[668, 520], [690, 532], [696, 560], [680, 574], [664, 552]]), fill: '#8a5a2e', line: '#5e3a1a' });
    stroke(curve([[676, 530], [684, 548], [682, 566]]), '#c9925a', 2.2, 0.9);
  });
  [[628, 566, 4], [650, 500, 3], [606, 600, 3], [596, 700, 3]].forEach(([x, y, r], i) => bubble(x + lagL * 0.4, y + 2 * wave(t, 3, i * 0.2), r, { fillA: 0.2, ring: '#fff3c8', shade: LN }));
  shine(k.main, M, { frame });
  specs([[583, 690, 3.5, 12, 0.05], [590, 796 + k.ext * 1.25, 4, 8, 0.2]]);

  // the drip. Never part of the body's outline: a drop on a neck, so nothing pops when it lets go.
  const { ud, sagU, fall, tipY, dropR, dropY } = k;
  if (ud > 0.02 && dropY < 960) {
    const stretch = ud < 0.75 ? 0.3 * sagU : 0.3 * Math.exp(-6 * fall);
    const ry = dropR * (1 + stretch), top = dropY - ry;
    if (ud >= 0.5 && ud < 0.75) strand([704, tipY - 3], [704, top + 4], 0, 13 * (1 - 0.45 * sagU), 9.5 * Math.pow(1 - sagU, 1.5), 12 * (1 - 0.3 * sagU), LN, LT);
    else if (ud >= 0.75 && fall < 0.16) {              // let go: both ends of the neck draw back
      const r = 1 - ss(0, 0.16, fall), len = 36 * r;
      strand([704, tipY - 3], [704, tipY + len], 0, 7 * r, 2.2 * r, 0.3, LN, LT);
      strand([704, top - len * 0.8], [704, top + 4], 0, 0.3, 2.2 * r, 8 * r, LN, LT);
    }
    body(ellipse(704, dropY, dropR * 0.84, ry), M, { lineW: 1.6, shine: [[0.25, 0.7, 0.09, 0.9]], shineIn: 0.2 });
  }

  // the half: sticky feet peel off the counter on threads; threads to the main body
  ground(k.half, M, { frame: { cx: hx, base: 580, w: 172 * wx, h: 80 }, air: hp.hh, y: 581 });
  if (hp.air && hp.u < 0.6) {
    const kk = 1 - ss(40, 118, hp.h);
    if (kk > 0.02) [-34, 6, 40].forEach((o, i) => strand([hx + o * 1.2, 580 + (i === 1 ? 4 : 0)], [hx + o * 0.7, hb + 6], 0, 7 * kk, 2.2 * kk, 6 * kk, LN, LT));
  }
  const bnc = 8 * ring(t, HOP.land, 3, 2.4);
  tether(arm, htip, 38.5, 5, 4.5, 2, LN, LT, { t: 0.5, r: 4 }, bnc * 0.4);
  tether([738 + dl * 0.6, 486], [hx - 47 * wx, hb - 56 * sh], 118, 18, 6, 1.6, LN, LT, null, bnc);
  tether([748 + dl * 0.2, 570], [hx - 65 * wx, hb + 4], 86, 26, 7, 1.8, LN, LT, { t: 0.55, r: 6 }, bnc * 1.3);
  const hf = { cx: hx, base: hb, w: 172 * wx, h: 80 * sh };
  gel(k.half, M, { frame: hf });
  const lag = hop(t - 0.09);                             // a seed speck riding in the half: left behind on the way up, catching up after
  moved(0, 0, () => draw({ pts: ellipse(886 + lag.dx + (hx - 899 - hp.dx), 552 - lag.h + 26 * (1 - lag.s) * 0.9, 7, 5, { rot: 0.4 }), fill: '#8a5a2e', line: '#5e3a1a' }));
  shine(k.half, M, { frame: hf });
}

// ---------- Tin: beads up tight and heavy ----------

const TIN = { cx: 1100, base: 577, rx: 114, ry: 59 };
const SNAP = 2.03;      // its lobe snaps back in (the half has just landed against it)
// Small beads that roll in, snap into the body, and are let go again.
const ROLLERS = [
  { rest: [1050, 609], touch: [1062, 587], into: [1076, 562], r: [14, 12], tIn: 2.9, tOut: 6.3 },
  { rest: [1226, 607], touch: [1200, 583], into: [1182, 560], r: [11, 9], tIn: 3.7, tOut: 7.0 },
  { rest: [1164, 611], touch: [1148, 586], into: [1138, 562], r: [7.5, 6.5], tIn: 5.1, tOut: 0.5 },
];
function roller(R, t) {
  const a = (((t - R.tIn) % T) + T) % T, b = (((t - R.tOut) % T) + T) % T, gone = (((R.tOut - R.tIn) % T) + T) % T;
  const eat = 0.16, roll = 0.55, back = 0.75;
  if (a < eat) { const u = a / eat; return { p: lerp2(R.touch, R.into, u), k: 1 - 0.7 * u * u, fused: true, a: 1 - u }; }            // kissed: swallowed
  if (a < gone) return null;                                                                                                // inside
  if (b < eat) { const u = b / eat; return { p: lerp2(R.into, R.touch, u), k: 0.3 + 0.7 * u * (2 - u), fused: true, a: u }; }     // let go
  if (b < eat + back) { const u = (b - eat) / back, e = 1 - (1 - u) ** 3; return { p: lerp2(R.touch, R.rest, e + 0.06 * Math.sin(Math.PI * u) * (1 - u)), k: 1 }; }
  const toIn = T - a;                                                                                                       // seconds until the next kiss
  if (toIn < roll) { const u = 1 - toIn / roll; return { p: lerp2(R.rest, R.touch, u * u * u), k: 1 }; } // pulled in, faster and faster
  return { p: [R.rest[0] + 0.6 * wave(t, 16, R.tIn), R.rest[1]], k: 1 };
}
function tinShape(t) {
  const events = ROLLERS.flatMap((R) => [R.tIn, R.tOut]).concat([SNAP, HOP.land + 0.02]);
  const jolt = (hz, damp, lag = 0) => events.reduce((a, e) => a + ring(t, e + lag, hz, damp), 0);
  const s = 1 + 0.012 * wave(t, 16) + 0.008 * wave(t, 24, 0.2) + 0.075 * jolt(6.5, 5);          // tight and fast: a shiver, then hard jolts
  const slosh = 9 * jolt(3.3, 3, 0.02), rock = jolt(4.5, 3.5, 0.07);
  const rx = TIN.rx / Math.sqrt(s), ry = TIN.ry * s;
  const pull = ss(0.6, 1.9, t) * (1 - ss(1.98, 2.08, t));                                        // a lobe swells out of its side, then snaps back
  const kx = 1184 + 38 * pull + 2 * wave(t, 4) + 4 * jolt(7, 6, 0.03), kr = 1 - 0.1 * pull;   // at rest the lobe is inside the bead
  const rs = ROLLERS.map((R) => ({ R, st: roller(R, t) })).filter((o) => o.st);
  const fused = rs.filter((o) => o.st.fused).map(({ R, st }) => ellipse(st.p[0], st.p[1], Math.max(2.5, R.r[0] * st.k), Math.max(2.5, R.r[1] * st.k)));
  const main = SM([
    beadOf(TIN.cx, TIN.base, rx, ry, { lean: slosh - 12, p: 2.7, up: 1.1 }),
    ellipse(kx, 541 + 6 * pull, 36 * kr, 29 * kr),
    sausage([[1160, 541], [kx, 541 + 6 * pull]], 27 - 5 * pull, { r1: 26 - 3 * pull }),
    ...fused,
  ], 9);
  return { main, rs, rx, ry, slosh, rock, kx, kr, jolt, frame: { cx: TIN.cx + slosh * 0.5, base: TIN.base, w: rx * 2, h: ry * 2 } };
}
function paintTin(n, t, pulse) {
  const M = JELLIES.tin, { main, frame, rx, ry, kx, rock } = n;
  // a tight dark contact: it does not wet the wood, it sits ON it
  spot(TIN.cx + 16, TIN.base - 1, rx * 1.02, 17, '#4c4f63', 0.78, { op: 'multiply', core: 0.62 });
  spot(kx + 6, TIN.base - 2, 36, 9, '#4c4f63', 0.6, { op: 'multiply', core: 0.5 });
  spot(TIN.cx + 44, TIN.base + 10, rx * 1.2, 30, '#6a6474', 0.3, { op: 'multiply' });
  // Kiln's ember, caught in its near flank
  gel(main, M, { frame, lights: [{ at: [TIN.cx + rx * 0.86, TIN.base - ry * 0.95], r: 50, squash: 1.5, color: '#ff9f7a', a: 0.4 + 0.25 * pulse }] });
  // the core: a nut, sinking in a dimple (quicksilver is too heavy to swallow it quickly)
  const nx = 1112 + n.slosh * 0.8 + 3 * rock, ny = TIN.base - ry * 2 + ry * 0.66 + 2.5 * rock, wl = ny + 8;
  const ringOf = (rx2, ry2, a0, a1, col, lw, al) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = al; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(nx, wl, rx2, ry2, 0, a0, a1); ctx.stroke(); ctx.restore(); };
  ringOf(60 + 3 * rock, 13, 0, TAU, '#8f9ab2', 1.4, 0.5);            // a ripple round it
  ctx.save(); ctx.fillStyle = '#4f5874'; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.ellipse(nx, wl, 43, 9.5, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.rect(nx - 80, ny - 80, 160, 80 + 8); ctx.ellipse(nx, wl, 41, 8, 0, 0, TAU); ctx.clip();   // what is above the metal
  ctx.translate(nx, ny); ctx.rotate(-0.2 + 0.16 * rock); ctx.scale(1.4, 1.4);
  draw(
    { pts: wonky([[-24, -7], [-12, -19], [12, -19], [24, -7], [21, 12], [-21, 12]], { jitter: 0.4, round: 1.5, seed: 3 }), fill: '#e6c57c', line: '#8a6a2c' },
    { pts: ellipse(0, -8, 11, 5.5), fill: '#a98a4e', line: '#8a6a2c' },
  );
  stroke([[-12, -18], [-14, 10]], '#8a6a2c', 1.3, 0.8, false); stroke([[12, -18], [14, 10]], '#8a6a2c', 1.3, 0.8, false);
  ctx.restore();
  ringOf(42, 8.5, 0.15, Math.PI - 0.15, '#3f4862', 2, 0.9);          // the lip of the dimple, in front of it
  ringOf(47, 11, 0.5, Math.PI - 0.5, '#ffffff', 1.6, 0.9);
  shine(main, M, { frame });
  if (kx > 1190) specs([[kx - 8, 530, 6 * ss(1190, 1210, kx), 3, -0.5]]);
  // the beads round it
  const bead = (x, y, brx, bry, alpha = 1) => {
    spot(x + brx * 0.12, y + bry * 0.9, brx * 1.05, Math.max(3, bry * 0.34), '#4c4f63', 0.72 * alpha, { op: 'multiply', core: 0.5 });
    body(ellipse(x, y, brx, bry), M, { alpha, lineW: brx > 12 ? 2 : 1.4, window: null, shine: [[0.2, 0.62, 0.1, 0.95]], shineIn: 0.2 });
  };
  n.rs.forEach(({ R, st }) => bead(st.p[0], st.p[1], R.r[0] * st.k, R.r[1] * st.k, st.fused ? st.a : 1));
  bead(1112 + 0.5 * wave(t, 16, 0.3), 622, 5, 4.5); bead(1010 + 0.5 * wave(t, 16, 0.7), 618, 4, 3.6);
}

// ---------- Kiln: wells up, folds over, creeps down ----------

const KILN = { cx: 1418, base: 584 };
// a fold's size and place by how far down the heap it has crept (q: -1 just welling up at the top ... 4 melted into the foot)
const KEYS = { w: [20, 56, 90, 124, 152, 160], h: [14, 62, 80, 78, 62, 32], lift: [130, 114, 70, 34, 5, 0], off: [0, 24, 44, 30, 10, 0] };
const key = (arr, q) => { const x = clamp(q + 1, 0, 4.9999), i = Math.floor(x); return lerp(arr[i], arr[i + 1], x - i); };
function kilnFolds(t) {
  const P = 2 * t / T, k = Math.floor(P), u = P - k, e = lerp(u, ss(0, 1, u), 0.65);    // two folds down a loop; each gives, then rests
  const folds = [];
  for (let j = 3; j >= -1; j--) {                       // bottom first
    const q = j + e, id = j - k, par = ((id % 2) + 2) % 2, side = par ? -1 : 1;
    const w = key(KEYS.w, q), h = key(KEYS.h, q), lift = key(KEYS.lift, q), off = key(KEYS.off, q);
    const ph = 0.5 * par + 0.21 * q;
    const s = 1 + 0.055 * wave(t, 1, ph) + 0.022 * wave(t, 3, ph * 1.7);
    const cx = KILN.cx + side * off + 4 * wave(t, 2, ph), base = KILN.base - lift;
    const pts = soft(cx, base, w / Math.sqrt(s), h * s, { lean: side * (6 + 3 * q) + 7 * wave(t, 1, ph + 0.2), sag: 0.5, skew: side * 0.08, tilt: side * 0.16, skirt: 0.03, foot: 0.2,
      rip: [[2, 0.022, par * 0.5 + t / T], [3, 0.012, -2 * t / T]], n: 84 });
    folds.push({ pts, q, alpha: ss(-1, -0.4, q) * (1 - ss(3.3, 4, q)), frame: { cx, base, w: 2 * w, h: h * s } });
  }
  return folds;
}
function paintKiln(t, pulse) {
  const M = JELLIES.kiln, folds = kilnFolds(t);
  const ex = KILN.cx + 5 * wave(t, 1, 0.3), ey = KILN.base - 66 + 4 * wave(t, 2, 0.1);     // the ember
  ground(folds[0].pts, M, { frame: { cx: KILN.cx, base: KILN.base, w: 320, h: 150 }, y: KILN.base + 14 });
  spot(ex, KILN.base + 20, 310 + 40 * pulse, 76, '#ffa868', 0.42 + 0.2 * pulse, { op: 'screen' });       // its glow on the tile and the wood
  const lights = [{ at: [ex, ey], r: 128 + 30 * pulse, color: '#ffc46e', a: 0.72 + 0.26 * pulse, core: 0.16 }];
  for (const f of folds) body(f.pts, M, { frame: f.frame, alpha: f.alpha, lights });
  // the core: an ember, pulsing; its light reaches out through the glass
  spot(ex, ey, 64 + 12 * pulse, 64 + 12 * pulse, '#ffb060', 0.6 + 0.25 * pulse, { op: 'screen' });
  const star = (r0, r1, turn) => closedCurve(Array.from({ length: 10 }, (_, i) => { const a = turn + i * TAU / 10, r = (i % 2 ? r1 : r0) * (1 + 0.12 * Math.sin(i * 2.3)); return [ex + Math.cos(a) * r, ey + Math.sin(a) * r]; }), { spacing: 3 });
  draw(
    { pts: star(27 + 3 * pulse, 17 + pulse, -1.4), fill: '#ff8436', line: '#d2501c' },
    { pts: star(17 + 3 * pulse, 10 + pulse, -1.0), fill: '#ffc24e', line: '#ffa238' },
    { pts: ellipse(ex - 1, ey, 5 + 3 * pulse, 4.5 + 3 * pulse), fill: '#fff3c4', line: '#ffe08a' },
  );
  spot(ex, ey + 4, 190 + 30 * pulse, 150 + 20 * pulse, '#ffc890', 0.2 + 0.14 * pulse, { op: 'screen' });
  const rnd = mulberry32(9);                             // sparks let go from the top
  for (let i = 0; i < 6; i++) {
    const ph = rnd(), x0 = (rnd() - 0.5) * 70, sway = 8 + 10 * rnd(), cyc = 1 + (i % 2);
    const u = frac((cyc * t) / T + ph), a = ss(0, 0.15, u) * (1 - ss(0.5, 1, u));
    spot(ex + x0 + sway * Math.sin(TAU * (1.5 * u + ph)), KILN.base - 170 - 150 * u, 5, 5, '#ffd38a', 0.9 * a, { op: 'screen', core: 0.3 });
  }
}

// ---------- the frame ----------

const cv = document.getElementById('c');
const mainCtx = cv.getContext('2d');
const layerA = layer(), layerB = layer();
use(layerA); shop();
use(layerB); dishes();

export function drawFrame(time = 0) {
  const t = ((time % T) + T) % T;
  stat.blend = stat.paint = stat.ink = 0;
  use(mainCtx);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.drawImage(layerA.canvas, 0, 0);                    // the set: one cached picture, which every body looks through
  // every silhouette first (pure in t), so bodies that touch can shape each other
  const sc = scrubShape(t), tk = tackShape(t), tn = tinShape(t);
  [sc.pts, tk.main] = pressPair(sc.pts, tk.main, { gap: 3, give: 0.26 });   // Scrub and Tack meet on one shared wall
  tk.half = pressSide(tk.half, tn.main, { side: 1, gap: 3 });               // the half lands against Tin, which does not give
  const pulse = 0.5 + 0.3 * wave(t, 8) + 0.2 * wave(t, 3, 0.2);
  paintTackBack(tk, t);
  paintScrub(sc, t);
  paintTin(tn, t, pulse);
  paintTack(tk, t);
  paintKiln(t, pulse);
}

/** Draw moment t; returns how long it took and where the time went (ms). */
window.STILL = STILL;
window.frame = (t) => { const a = performance.now(); drawFrame(t); return { ms: performance.now() - a, ...stat }; };
const q = new URLSearchParams(location.search);
if (q.has('play')) { const t0 = performance.now(); const tick = () => { drawFrame((performance.now() - t0) / 1000); requestAnimationFrame(tick); }; tick(); }
else drawFrame(Number(q.get('t') ?? STILL));
window.__done = true;
