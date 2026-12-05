// Slimes by behaviour: four kinds on a shop counter, each doing what its
// material does. Scrub froths and lifts (wraps a cup and plate), Tack strings
// and clings (drapes, drips, splits into threads), Tin beads up tight and
// heavy (mercury: no wetting, satellites, a mirror skin), Kiln slumps slow in
// thick folds (cooling glass round an ember).
//
// Library: shapes + the smooth union (kit/ops.js `blend`) make every body
// from a few domes, sausages and drops; Toon + Ink draw the set and the
// things inside. Custom, beside it: jelly.js (the see-through body).

import { ellipse, blob, sausage, curve, closedCurve, wonky, rect } from '/exploring-2d-graphics/src/toon/shapes.js';
import { blend } from '/exploring-2d-graphics/src/toon/kit/ops.js';
import { fillRibbon } from '/exploring-2d-graphics/src/toon/brush.js';
import { mulberry32 } from '/exploring-2d-graphics/src/toon/random.js';
import { Toon } from '/exploring-2d-graphics/src/toon/toon.js';
import { Ink, RECIPES, cloneRecipe } from '/exploring-2d-graphics/src/toon/ink/index.js';
import { jelly, jellyShadow, specs } from './jelly.js';

const W = 1600, H = 900;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d', { willReadFrequently: true });
const toon = new Toon(ctx, { width: W, height: H, style: 'clean' });
const recipe = cloneRecipe(RECIPES.bgColored);
Object.assign(recipe, { width: 2.3, wobble: 0.7, boil: { fps: 0, frames: 1 }, selfShade: 0.34 });
const ink = new Ink(ctx, { toon, recipe });
ink.begin(0);
const draw = (...parts) => ink.drawParts(parts.map((p, i) => ({ seed: i + 1, ...p })));
const SM = (shapes, r) => blend(shapes.map((pts) => ({ pts })), r, { cell: 2 }).pts;

// ---------- small tools ----------

// A body resting on a surface seen a little from above: a dome over an
// elliptical foot. `lean` pushes the top sideways.
function dome(cx, base, rx, h, { foot = 0.22, lean = 0, n = 72 } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const up = s < 0 ? -s : 0;
    pts.push([cx + c * rx + lean * up * up, base + (s < 0 ? s * h : s * rx * foot)]);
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
// A thread of sap: thick where it leaves a body, thin in the middle, sagging.
function strand(a, b, sag, w0, w1, color, light, bead) {
  const n = 30, pts = [], ws = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)]);
    ws.push(w1 + (w0 - w1) * Math.pow(Math.abs(2 * t - 1), 2.4));
  }
  fillRibbon(ctx, pts, ws, { color, alpha: 0.9, caps: [true, true] });
  fillRibbon(ctx, pts.map(([x, y]) => [x - 0.5, y - 0.7]), ws.map((w) => w * 0.32), { color: light, alpha: 0.85 });
  if (bead) {
    const [x, y] = pts[Math.round(bead.t * n)];
    ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y + bead.r * 0.5, bead.r * 0.8, bead.r, 0, 0, 7); ctx.fill();
    ctx.fillStyle = light; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(x - bead.r * 0.2, y + bead.r * 0.2, bead.r * 0.3, bead.r * 0.42, 0, 0, 7); ctx.fill(); ctx.restore();
  }
}
function bubble(x, y, r, { fill = 0.45, col = '#ffffff', ring = '#7fb6d6' } = {}) {
  ctx.save();
  ctx.globalAlpha = fill; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = ring; ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0.1, Math.PI * 0.95); ctx.stroke();
  ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.14, -0.7, 0, 7); ctx.fill();
  ctx.restore();
}
function foam(cx, cy, rx, ry, n, seed, rmin = 5, rmax = 15, fill = 0.9) {
  const rnd = mulberry32(seed), list = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 7, d = Math.sqrt(rnd());
    list.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rmin + (rmax - rmin) * rnd() * rnd()]);
  }
  list.sort((p, q) => p[1] - q[1]).forEach(([x, y, r]) => bubble(x, y, r, { fill }));
}
function halo(x, y, r, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = 0.4; ctx.lineWidth = 2; ctx.setLineDash([3, 6]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore();
}

// ---------- the shop ----------

const TOP = 362, EDGE = 612, LIP = 638;
{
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
}

// ---------- Scrub: froths, floats, wraps ----------
{
  // a wet soapy trail in from the left
  ctx.save(); ctx.filter = 'blur(5px)'; poly([[-10, 548], [150, 540], [180, 596], [-10, 600]], '#cbb690', 0.45, 'multiply'); ctx.restore();
  foam(52, 574, 46, 14, 9, 5, 3, 8, 0.8);
  // tea towel: stripes both ways, so the bend at the rim shows
  const cloth = [[92, 500], [476, 490], [508, 598], [66, 606]];
  draw({ pts: wonky(cloth, { jitter: 2, round: 2, seed: 2 }), fill: '#f6f1e6' });
  ctx.save(); ctx.beginPath(); cloth.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13; poly([[92 + 384 * u - 4, 488], [92 + 384 * u + 4, 488], [66 + 442 * u + 5, 608], [66 + 442 * u - 5, 608]], '#a8c8b4', 0.75); }
  for (const v of [0.14, 0.86]) poly([[60, 500 + 106 * v - 4], [520, 492 + 106 * v - 4], [520, 492 + 106 * v + 4], [60, 500 + 106 * v + 4]], '#e3b9a8', 0.7);
  ctx.restore();
  jellyShadow(ctx, { at: [290, 566], rx: 205, ry: 40, color: '#7fb4d2', alpha: 0.45, caustic: '#f4fcff', causticAlpha: 0.4 });
  // plate, cup, spoon: the job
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
  // the core: a soap pebble, riding high (Scrub is light)
  draw(
    { pts: wonky([[166, 414], [216, 404], [226, 438], [176, 450]], { jitter: 1, round: 3, seed: 4 }), fill: '#ffffff', line: '#4f8fb8' },
    { pts: ellipse(196, 427, 9, 5, { rot: -0.2 }), fill: '#d5ecf7', line: '#7fb6d6' },
  );
  halo(196, 427, 40, '#4f8fb8');
  const body = SM([dome(290, 560, 192, 168), ellipse(360, 392, 70, 60), ellipse(146, 566, 62, 26), ellipse(452, 560, 50, 24)], 30);
  jelly(ctx, body, { tint: '#bfe3f4', deep: '#6cabd0', milk: '#f2fafd', milkAmt: 0.12, dye: 0.6, lens: 30, soft: 40, rim: 0.62, gloss: 0.75, glow: 0.55, bounce: '#f6fdff', line: '#5d9fc6' });
  // froth: a bubble swelling under the skin, a crown of suds, suds where it scrubs
  bubble(366, 386, 46, { fill: 0.16 });
  bubble(322, 420, 15, { fill: 0.2 }); bubble(398, 436, 10, { fill: 0.2 }); bubble(240, 398, 8, { fill: 0.2 });
  foam(398, 348, 46, 20, 16, 2, 5, 17);
  foam(205, 600, 92, 12, 20, 7, 4, 12);
  foam(458, 578, 30, 9, 7, 9, 3, 8);
  [[452, 296, 17], [484, 240, 11], [430, 222, 7], [500, 182, 5], [404, 268, 6], [362, 300, 9]].forEach(([x, y, r]) => bubble(x, y, r, { fill: 0.22 }));
  specs(ctx, [[176, 470, 7, 16, 0.5], [190, 444, 3.5]]);
}

// ---------- Tack: strings and clings ----------
{
  const amber = { tint: '#f6c96c', deep: '#cf8734', milk: '#ffe6a8', milkAmt: 0.1, dye: 0.85, lens: 24, soft: 34, rim: 0.7, gloss: 0.7, glow: 0.6, bounce: '#fff0b8', line: '#b56a22' };
  const LN = '#c47a2a', LT = '#ffe9a6';
  // where it let go of the shelf: a clinging dab and a long thread
  const dab = SM([ellipse(672, 177, 36, 11), sausage(curve([[672, 178], [670, 205], [668, 232]]), 13, { r1: 2.5 })], 10);
  jelly(ctx, dab, { ...amber, soft: 12, lens: 6, lineW: 1.8 });
  strand([668, 230], [664, 372], 0, 3.2, 1.5, LN, LT, { t: 0.62, r: 4.5 });
  // sticky dabs it left on the way
  jellyShadow(ctx, { at: [640, 602], rx: 132, ry: 24, color: '#c98a3a', alpha: 0.45, caustic: '#ffe9a6', causticAlpha: 0.5 });
  jellyShadow(ctx, { at: [612, 730], rx: 34, ry: 86, color: '#9a6a3c', alpha: 0.4, shift: [16, 6], causticAlpha: 0 });
  jellyShadow(ctx, { at: [915, 580], rx: 86, ry: 18, color: '#c98a3a', alpha: 0.42, caustic: '#ffe9a6', causticAlpha: 0.5 });
  // caught inside: a leaf, and the core, a seed
  draw(
    { pts: closedCurve([[566, 548], [590, 512], [632, 500], [622, 538], [590, 556]]), fill: '#9dbb78', line: '#6f8f52' },
    { pts: closedCurve([[668, 520], [690, 532], [696, 560], [680, 574], [664, 552]]), fill: '#8a5a2e', line: '#5e3a1a' },
  );
  stroke(curve([[570, 546], [600, 524], [630, 502]]), '#6f8f52', 1.8, 0.9);
  stroke(curve([[676, 530], [684, 548], [682, 566]]), '#c9925a', 2.2, 0.9);
  halo(680, 547, 34, '#8a5a2e');
  const main = SM([
    dome(640, 592, 130, 148, { lean: -12 }),
    sausage(curve([[640, 470], [654, 418], [664, 374]]), 32, { r1: 3 }),       // pulled up to a peak
    sausage(curve([[594, 596], [592, 680], [598, 772]]), 38, { r1: 13 }),      // draped over the lip
    ellipse(600, 802, 25, 33),                                                  // the drop
    sausage(curve([[702, 600], [705, 660], [704, 700]]), 18, { r1: 6 }),
    ellipse(704, 716, 12, 16),
    sausage(curve([[728, 532], [762, 520], [786, 520]]), 28, { r1: 4 }),       // pulled toward its other half
  ], 22);
  jelly(ctx, main, amber);
  const half = SM([dome(915, 576, 86, 80, { lean: 10 }), sausage(curve([[866, 548], [840, 530], [824, 526]]), 24, { r1: 4 })], 18);
  jelly(ctx, half, amber);
  // the split: threads that sag between the halves
  strand([786, 520], [824, 526], 5, 4.5, 2, LN, LT, { t: 0.5, r: 4 });
  strand([738, 486], [868, 520], 18, 6, 1.6, LN, LT);
  strand([748, 570], [850, 580], 26, 7, 1.8, LN, LT, { t: 0.55, r: 6 });
  strand([704, 730], [704, 772], 0, 2.4, 1.2, LN, LT, { t: 1, r: 4 });
  [[628, 560, 4], [650, 500, 3], [606, 600, 3], [900, 548, 3.5], [596, 700, 3]].forEach(([x, y, r]) => bubble(x, y, r, { fill: 0.25, ring: '#c47a2a' }));
  specs(ctx, [[560, 500, 7, 18, 0.55], [575, 470, 3.5], [583, 690, 3.5, 12, 0.05], [590, 796, 4, 8, 0.2], [868, 538, 5, 11, 0.6]]);
}

// ---------- Tin: beads up tight and heavy ----------
{
  const quick = { tint: '#d3d8e2', deep: '#6f7893', milk: '#eef0f5', milkAmt: 0.1, dye: 0.5, lens: 14, rim: 0.8, gloss: 0.9, glow: 0.35, bounce: '#f4e6d2', mirror: 0.8, line: '#5b6482', lineW: 2.8 };
  const bead = (x, y, rx, ry) => {
    jellyShadow(ctx, { at: [x, y + ry * 0.86], rx: rx * 0.8, ry: Math.max(2.5, ry * 0.2), color: '#59546a', alpha: 0.6, shift: [rx * 0.1, 2], blur: Math.max(2, rx * 0.07), causticAlpha: 0 });
    jelly(ctx, ellipse(x, y, rx, ry), { ...quick, soft: Math.max(5, rx * 0.8), lens: rx * 0.12, lineW: rx > 14 ? 2.2 : 1.4 });
    specs(ctx, [[x - rx * 0.36, y - ry * 0.42, rx * 0.2, ry * 0.11, -0.6]]);
  };
  // a tight dark contact: it does not wet the wood, it sits ON it
  jellyShadow(ctx, { at: [1114, 575], rx: 104, ry: 14, color: '#59546a', alpha: 0.62, shift: [12, 3], blur: 7, causticAlpha: 0 });
  jellyShadow(ctx, { at: [1240, 575], rx: 31, ry: 7, color: '#59546a', alpha: 0.5, shift: [6, 2], blur: 5, causticAlpha: 0 });
  // the core: a swallowed bolt, sunk to the bottom (Tin is heavy)
  const bolt = () => {
    ctx.save(); ctx.translate(1092, 542); ctx.rotate(-0.9); ctx.translate(-1100, -534);
    draw(
      { pts: rect(1094, 520, 13, 50, { jitter: 0.5, round: 2, seed: 2 }), fill: '#d9b46a', line: '#8a6a2c' },
      { pts: wonky([[1082, 506], [1100, 500], [1119, 506], [1119, 520], [1100, 526], [1082, 520]], { jitter: 0.5, round: 1, seed: 3 }), fill: '#e6c57c', line: '#8a6a2c' },
    );
    for (let i = 0; i < 4; i++) stroke([[1094, 536 + i * 8], [1107, 533 + i * 8]], '#8a6a2c', 1.6, 0.9, false);
    ctx.restore();
  };
  bolt();
  const squat = (cx, cy, rx, ry, p = 2.4, n = 120) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
    return [cx + Math.sign(c) * Math.abs(c) ** (2 / p) * rx, cy + Math.sign(q) * Math.abs(q) ** (2 / p) * ry];
  });
  const main = SM([squat(1108, 500, 118, 77), ellipse(1238, 549, 35, 28)], 8);   // a bead kissing in: a tight neck, no thread
  jelly(ctx, main, { ...quick, soft: 74 });
  jelly(ctx, ellipse(1240, 549, 32, 26), { ...quick, soft: 26, lens: 3, rim: 0.35, lineW: 0 });   // the joining bead keeps its own roundness
  // the bolt again, faint: quicksilver hides what it swallows, the core still tells
  ctx.save(); ctx.globalAlpha = 0.4; bolt(); ctx.restore();
  halo(1096, 536, 38, '#8a6a2c');
  // window squares in the skin
  ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = '#fff';
  for (const [x, y, w, h, r] of [[1034, 464, 24, 26, -0.55], [1060, 446, 22, 22, -0.4]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.transform(1, 0.25, 0, 1, 0, 0); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.restore(); }
  ctx.restore();
  specs(ctx, [[1226, 538, 7, 4, -0.6], [1180, 552, 3]]);
  bead(1034, 598, 17, 14); bead(1236, 606, 11, 9); bead(1180, 606, 7, 6); bead(1064, 616, 5, 4.5); bead(1262, 596, 5, 4.5);
}

// ---------- Kiln: slumps slow, in folds ----------
{
  const glass = { tint: '#f59a84', deep: '#cc5f50', milk: '#ffbfa0', milkAmt: 0.32, dye: 0.66, lens: 16, soft: 30, rim: 0.72, gloss: 0.6, glow: 0.7, bounce: '#ffe0a8', line: '#b85a49', lineW: 2.4 };
  // a slate tile under it (it is warm)
  const tile = [[1304, 512], [1574, 504], [1602, 612], [1280, 618]];
  draw({ pts: wonky(tile, { jitter: 1.5, round: 1, seed: 6 }), fill: '#a9aebb' });
  ctx.save(); ctx.beginPath(); tile.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  for (let i = 1; i < 6; i++) { const u = i / 6; stroke([[1304 + 270 * u, 506], [1280 + 322 * u, 618]], '#8c91a1', 2, 0.9, false); }
  for (const v of [0.36, 0.7]) stroke([[1240, 512 + 104 * v], [1610, 506 + 106 * v]], '#8c91a1', 2, 0.9, false);
  ctx.restore();
  jellyShadow(ctx, { at: [1438, 596], rx: 176, ry: 30, color: '#b9614f', alpha: 0.45, caustic: '#ffdca8', causticAlpha: 0.55 });
  jellyShadow(ctx, { at: [1340, 690], rx: 26, ry: 40, color: '#9a6a4c', alpha: 0.4, shift: [14, 4], causticAlpha: 0 });
  // what is left standing, slumping over
  jelly(ctx, SM([dome(1456, 540, 84, 128, { lean: 30 }), ellipse(1508, 446, 44, 34)], 22), glass);
  // the core: an ember
  ctx.save(); ctx.filter = 'blur(10px)'; ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#ffb060'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(1436, 528, 44, 0, 7); ctx.fill(); ctx.restore();
  draw(
    { pts: blob(1436, 528, 21, { lumps: 0.16, seed: 4 }), fill: '#ffc56a', line: '#e07a3c' },
    { pts: blob(1433, 526, 11, { lumps: 0.2, seed: 6 }), fill: '#fff2c0', line: '#ffd98a' },
  );
  // fold on fold, each a thick roll
  jelly(ctx, dome(1424, 566, 128, 92, { lean: -8 }), glass);
  jelly(ctx, dome(1448, 592, 160, 56), { ...glass, glow: 0.8 });
  jelly(ctx, SM([ellipse(1352, 610, 56, 24), sausage(curve([[1346, 612], [1342, 650], [1340, 676]]), 27, { r1: 24 })], 12), glass);   // a fat toe over the lip
  jelly(ctx, ellipse(1506, 612, 62, 23), glass);
  // the glow reaches out through the glass
  const g = ctx.createRadialGradient(1436, 532, 6, 1436, 532, 190);
  g.addColorStop(0, 'rgba(255,214,140,0.75)'); g.addColorStop(0.35, 'rgba(255,170,110,0.3)'); g.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(1230, 330, 370, 400); ctx.restore();
  halo(1436, 528, 36, '#e07a3c');
  specs(ctx, [[1426, 452, 6, 14, 0.45], [1414, 480, 3], [1330, 574, 9, 4, -0.2], [1322, 640, 3.5, 9, 0.1]], 0.85);
}

// ---------- names ----------
ctx.save(); ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = '#6a5138'; ctx.globalAlpha = 0.85; ctx.textAlign = 'center';
[[290, 'Scrub: froths, floats, wraps the washing-up'], [730, 'Tack: clings, drapes, pulls into threads'], [1130, 'Tin: beads up tight and heavy'], [1436, 'Kiln: slumps slow, fold on fold']]
  .forEach(([x, s]) => ctx.fillText(s, x, 874));
ctx.restore();

window.__done = true;
