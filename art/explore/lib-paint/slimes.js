// Slimes as wet watercolour (explorer: lib-paint). A sketch.
//
// The idea: transparency is what watercolour does anyway. Every slime is a
// wash that MULTIPLIES over the floor already painted under it (the Toon
// Lab's wash.js `washShape`: paper left bare on the lit side, pigment pooled
// toward the shade, a hard dried rim, blooms), so the boards, the cloth and
// the teacup stay visible through the body. Around that library wash sits
// custom canvas code the library does not have (see README "worth
// harvesting"): the lens (the floor redrawn a little bigger inside the
// body), the milk veil, the pooled rim and belly, the light leaving on the
// far side, the tinted shadow with its caustic, the press of one soft body
// against another, drips.
//
// A slime is data: { name, ring (its outline), by (floor line), color, deep,
// tint, glow, shadow, caustic, line, milk, lens, wash (WASH_PART), lights,
// inside(ctx), over(ctx) }.

import { washShape, WASH_LOOKS } from '../../../../exploring-2d-graphics/src/toon/wash.js';
import { penMark, PENS } from '../../../../exploring-2d-graphics/src/toon/ink/pen.js';
import { chaikin, resample } from '../../../../exploring-2d-graphics/src/toon/geom.js';
import { mulberry32, noise1 } from '../../../../exploring-2d-graphics/src/toon/random.js';
import { rgba, mixOklab } from '../../../../exploring-2d-graphics/src/toon/color.js';
import { makePaper, makeGrain, makeCanvas, overlay } from '../../../../exploring-2d-graphics/src/toon/paper.js';

export const W = 1600, H = 900;
const TAU = Math.PI * 2;
const PAPER = '#fbf6ea';
const LIGHT = [-0.6, -0.8];               // toward the light (upper left)
const LOOK = { ...WASH_LOOKS.blake, wash: { alpha: 0.62, offset: 2.2, spill: 2.6, miss: 0.32, edge: 0.5, pool: 0.45, bloom: 0.3, grain: 0.3, knock: 0 } };
const SOFT_PEN = { ...PENS.blake, width: 1, blot: 0, search: 0.12, back: 0.25, gap: 0.34, stroke: [26, 90], wander: 0.7, jitter: 0.2 };

// ---------------------------------------------------------------- small tools
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function trace(ctx, pts) { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
function clipRing(ctx, ring) { ctx.beginPath(); trace(ctx, ring); ctx.clip(); }
const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
function boxOf(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
function ell(cx, cy, rx, ry, { n = 56, rot = 0, a0 = 0, a1 = TAU } = {}) {
  const c = Math.cos(rot), s = Math.sin(rot), out = [];
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (a1 - a0 >= TAU - 1e-6 ? n : n - 1)), x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return out;
}
const wash = (ctx, pts, color, part = {}, seed = 1) => washShape(ctx, pts, color, LOOK, { light: LIGHT, seed, part });
function nib(ctx, pts, { closed = false, w = 1, color = '#5a4a44', alpha = 0.7, seed = 1, pen = SOFT_PEN } = {}) {
  ctx.save(); ctx.globalAlpha = alpha;
  penMark(pen)(ctx, { pts, closed, ends: ['free', 'free'], seed }, pts.map(() => w), color);
  ctx.restore();
}
/** A soft blob of paint: `mode` is how it meets what is under it. */
function blob(ctx, pts, color, alpha, { blur = 0, mode = 'source-over', rule } = {}) {
  ctx.save(); ctx.globalCompositeOperation = mode; if (blur) ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = rgba(color, alpha); ctx.beginPath(); trace(ctx, pts); if (rule) ctx.fill(rule); else ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the counter (one-point, boards running away)
const VP = [800, -900], BACK = 300, FRONT = 770, LIP = 790;
const P = (xf, y) => [xf + (VP[0] - xf) * ((FRONT - y) / (FRONT - VP[1])), y];
const WOODS = ['#c9a077', '#d2ab80', '#bf9670', '#cfa57c', '#c59a6e', '#d6b189'];

function drawRoom(ctx) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const rnd = mulberry32(11);
  // the wall: one pale wash, a shelf, jars that sit far back
  wash(ctx, [[-20, -20], [W + 20, -20], [W + 20, BACK + 6], [-20, BACK + 6]], '#c8d2c4', { alpha: 0.75, miss: 0, pool: 0.6, edge: 0.3, bloom: 2 }, 3);
  wash(ctx, [[60, 118], [1540, 112], [1540, 132], [60, 138]], '#b89a7c', { alpha: 0.8, miss: 0.4, edge: 1 }, 5);
  const jars = [[150, 46, 70, '#b9c9d6'], [250, 54, 56, '#d9c3a8'], [352, 40, 82, '#c7b5cf'], [640, 60, 50, '#cfd6b4'], [742, 46, 68, '#d8b9b0'], [1010, 50, 64, '#b9c9d6'], [1120, 58, 52, '#d9c3a8'], [1330, 44, 74, '#cfd6b4'], [1438, 60, 50, '#c7b5cf']];
  jars.forEach(([x, wj, hj, c], i) => {
    const r = chaikin([[x - wj / 2, 116], [x - wj / 2, 116 - hj * 0.78], [x - wj * 0.26, 116 - hj * 0.9], [x - wj * 0.26, 116 - hj], [x + wj * 0.26, 116 - hj], [x + wj * 0.26, 116 - hj * 0.9], [x + wj / 2, 116 - hj * 0.78], [x + wj / 2, 116]], 2, true);
    wash(ctx, r, c, { alpha: 0.85, miss: 1.4, edge: 0.8 }, 20 + i);
    nib(ctx, r, { closed: true, w: 0.8, color: '#6b6470', alpha: 0.35, seed: 40 + i });
  });
  blob(ctx, [[0, BACK - 34], [W, BACK - 34], [W, BACK + 4], [0, BACK + 4]], '#7c7a8c', 0.22, { blur: 14, mode: 'multiply' });
  // the boards, each its own wash (they darken where two washes cross: the seams)
  const xs = [-260]; while (xs[xs.length - 1] < W + 260) xs.push(xs[xs.length - 1] + 150 + rnd() * 70);
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1];
    wash(ctx, [P(a, BACK), P(b, BACK), P(b, FRONT), P(a, FRONT)], WOODS[(i * 5 + 2) % WOODS.length], { alpha: 0.95 + 0.25 * rnd(), miss: 0, offset: 0.2, spill: 0.5, pool: 0.5, edge: 1.1, bloom: 0.6 }, 60 + i);
    // grain: a few long pen strokes down the board, one end joint
    for (let k = 0; k < 4; k++) {
      const xf = lerp(a, b, 0.14 + 0.72 * rnd()), y0 = lerp(BACK, FRONT, rnd() * 0.5), y1 = y0 + 90 + rnd() * 260;
      const pts = []; for (let j = 0; j <= 8; j++) { const y = lerp(y0, Math.min(y1, FRONT - 6), j / 8); const p = P(xf + 5 * noise1(j * 0.7 + i * 3 + k, 3), y); pts.push(p); }
      nib(ctx, pts, { w: 0.9, color: '#7a5636', alpha: 0.32, seed: i * 17 + k });
    }
    const yj = lerp(BACK + 40, FRONT - 60, rnd());
    nib(ctx, [P(a + 3, yj), P(b - 3, yj + 3)], { w: 1.2, color: '#6b4a30', alpha: 0.5, seed: 300 + i });
    nib(ctx, [P(b, BACK), P(b, lerp(BACK, FRONT, 0.5)), P(b, FRONT)], { w: 1.3, color: '#5e4230', alpha: 0.6, seed: 500 + i });
    if (rnd() < 0.5) { const k = P(lerp(a, b, 0.5), lerp(BACK + 30, FRONT - 40, rnd())); wash(ctx, ell(k[0], k[1], 9, 5), '#8a6242', { alpha: 0.9, miss: 0 }, 700 + i); }
  }
  // the counter's front: a rounded lip, then the face
  wash(ctx, [[-20, FRONT - 2], [W + 20, FRONT - 2], [W + 20, LIP], [-20, LIP]], '#d9b48c', { alpha: 0.7, miss: 2, edge: 1.2, offset: 0.1, spill: 0.3 }, 801);
  wash(ctx, [[-20, LIP - 2], [W + 20, LIP - 2], [W + 20, H + 20], [-20, H + 20]], '#a77f5c', { alpha: 1.3, miss: 0, pool: 1, edge: 1 }, 802);
  wash(ctx, [[-20, LIP - 2], [W + 20, LIP - 2], [W + 20, LIP + 18], [-20, LIP + 18]], '#6b5068', { alpha: 0.5, miss: 0, edge: 0 }, 803);
  for (let k = 0; k < 9; k++) { const y = LIP + 22 + rnd() * 80, x0 = rnd() * W; nib(ctx, [[x0, y], [x0 + 120, y + 2], [x0 + 260 + rnd() * 200, y - 1]], { w: 1, color: '#5e4230', alpha: 0.35, seed: 900 + k }); }
}

/** A tea towel: body colour first (opaque, gouache), then gingham as two sets of crossing washes. */
function drawCloth(ctx) {
  const a = 392, b = 650, y0 = 548, y1 = 694;
  const q = [P(a, y0), P(b, y0), P(b + 6, y1), P(a - 4, y1)];
  blob(ctx, shift(q, 7, 7), '#6a5a70', 0.3, { blur: 5, mode: 'multiply' });
  blob(ctx, q, '#f6f0e4', 1);
  for (let i = 0; i < 9; i += 2) { const u0 = i / 9, u1 = (i + 1) / 9; wash(ctx, [P(lerp(a, b, u0), y0), P(lerp(a, b, u1), y0), P(lerp(a, b, u1), y1), P(lerp(a, b, u0), y1)], '#9db3cc', { alpha: 0.75, miss: 0, offset: 0.2, spill: 0.4, edge: 0.4, bloom: 0 }, 1000 + i); }
  for (let j = 0; j < 7; j += 2) { const v0 = lerp(y0, y1, j / 7), v1 = lerp(y0, y1, (j + 1) / 7); wash(ctx, [P(a, v0), P(b, v0), P(b, v1), P(a, v1)], '#9db3cc', { alpha: 0.75, miss: 0, offset: 0.2, spill: 0.4, edge: 0.4, bloom: 0 }, 1100 + j); }
  nib(ctx, q, { closed: true, w: 0.9, color: '#6f7890', alpha: 0.45, seed: 1200 });
}

/** A teacup on its saucer (base at x, y), white china: mostly bare paper, a lilac shade. */
function drawCup(ctx, x, y) {
  const saucer = ell(x, y, 96, 23);
  blob(ctx, shift(saucer, 8, 6), '#6a5a70', 0.3, { blur: 5, mode: 'multiply' });
  blob(ctx, saucer, '#fdfaf3', 1);
  wash(ctx, saucer, '#cfc6dc', { alpha: 0.7, miss: 3, edge: 0.9 }, 31);
  wash(ctx, ell(x + 3, y - 1, 58, 12), '#b9aecb', { alpha: 0.6, miss: 0, edge: 0.4 }, 32);
  nib(ctx, saucer, { closed: true, w: 0.9, color: '#6b6078', alpha: 0.55, seed: 33 });
  // handle
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#fdfaf3'; ctx.lineWidth = 11; ctx.beginPath(); ctx.ellipse(x + 56, y - 46, 19, 23, 0.2, -1.5, 1.7); ctx.stroke();
  ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = rgba('#b9aecb', 0.7); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x + 59, y - 44, 19, 23, 0.2, -1.2, 1.6); ctx.stroke(); ctx.restore();
  // the cup
  const top = y - 86, body = chaikin([[x - 54, top], [x - 50, y - 44], [x - 30, y - 14], [x, y - 8], [x + 30, y - 14], [x + 50, y - 44], [x + 54, top], [x + 30, top - 13], [x - 30, top - 13]], 2, true);
  blob(ctx, body, '#fdfaf3', 1);
  wash(ctx, body, '#c9bfd9', { alpha: 0.8, miss: 3, pool: 1.4, edge: 0.9 }, 34);
  wash(ctx, chaikin([[x - 53, top + 18], [x + 53, top + 18], [x + 51, top + 30], [x, top + 36], [x - 51, top + 30]], 1, true), '#e3a6a0', { alpha: 0.8, miss: 0, edge: 0.5 }, 35);
  const mouth = ell(x, top, 53, 13);
  blob(ctx, mouth, '#fdfaf3', 1);
  wash(ctx, ell(x, top + 2, 45, 9), '#b98558', { alpha: 1, miss: 0.6, edge: 1 }, 36);
  nib(ctx, mouth, { closed: true, w: 0.9, color: '#6b6078', alpha: 0.6, seed: 37 });
  nib(ctx, body, { closed: true, w: 0.9, color: '#6b6078', alpha: 0.5, seed: 38 });
}

// ---------------------------------------------------------------- slime outlines
/**
 * A jelly body resting on a floor seen a little from above: a sessile drop. Its widest
 * ring sits `belly` of the way up, the top is full, and below the ring it rounds in and
 * under to its footprint (so nothing about it is a wall standing on a line).
 * `by` is the middle of where it touches; lumps are slow; `bumps` push the skin out.
 */
function dome({ cx, by, w, h, a = 0.8, b = 0.88, lean = 0, foot = 0.085, belly = 0.27, al = 0.8, bl = 0.7, lump = 0, seed = 1, n = 140, bumps = [], wob = null }) {
  const pts = [], wy = by - belly * h;
  for (let i = 0; i < n; i++) {
    const t = Math.PI - (i / n) * TAU, c = Math.cos(t), s = Math.sin(t);
    let x, y;
    if (s >= 0) { x = cx + (w / 2) * Math.sign(c) * Math.pow(Math.abs(c), a) + lean * h * Math.pow(s, 1.6); y = wy - (h - belly * h) * Math.pow(s, b); }
    else { x = cx + (w / 2) * Math.sign(c) * Math.pow(Math.abs(c), al); y = wy + (belly * h + foot * w) * Math.pow(-s, bl); }
    let k = lump * (0.75 * noise1(i * 0.05 + seed, 3) + 0.25 * noise1(i * 0.17 + seed, 7));
    for (const m of bumps) k += m.amp * Math.exp(-(((i / n - m.t) / m.width) ** 2));
    if (wob) k += wob.amp * Math.sin(TAU * wob.m * (i / n) + wob.ph);       // a ripple running round the skin (whole waves, so the ring stays closed)
    pts.push([x + k * c, y - k * Math.max(s, -0.2)]);
  }
  return pts;
}

/** Tack: a dome sitting on the counter's lip whose lower edge has run over it in drips. */
function tackRing({ cx, w, h, drips, lean = -0.04 }) {
  const top = dome({ cx, by: FRONT - 26, w, h, a: 0.86, b: 0.86, lean, belly: 0.3, lump: 7, seed: 5, n: 120 }).slice(0, 61); // left foot, over the top, right foot
  const y0 = LIP + 16, low = [];
  const xr = top[top.length - 1][0], xl = top[0][0];
  low.push([xr + 3, FRONT - 44], [xr - 4, FRONT + 2], [xr - 20, y0 - 2]);
  for (const d of [...drips].sort((p, q) => q.x - p.x)) {
    const yc = y0 + d.len;
    low.push([d.x + d.neck * 3.2, y0 + 2], [d.x + d.neck * 1.3, y0 + d.len * 0.3], [d.x + d.neck * 0.9, yc - d.r * 1.5]);
    for (let k = 0; k <= 10; k++) { const th = lerp(-0.7, Math.PI + 0.7, k / 10); low.push([d.x + Math.cos(th) * d.r, yc + Math.sin(th) * d.r * 1.15]); }
    low.push([d.x - d.neck * 0.9, yc - d.r * 1.5], [d.x - d.neck * 1.3, y0 + d.len * 0.3], [d.x - d.neck * 3.2, y0 + 2]);
  }
  low.push([xl + 20, y0 - 2], [xl + 4, FRONT + 2], [xl - 3, FRONT - 44]);
  return chaikin([...top, ...low], 2, true);
}

/** The right-hand edge of a ring at height y (for pressing a soft body against it). */
function edgeAt(ring, y, side = 1) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const x = lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1]));
    if (best == null || side * x > side * best) best = x;
  }
  return best;
}

/** Press `soft` against the right side of `hard`: it takes the hard one's shape where they meet and bulges over its shoulder. */
function pressAgainst(soft, hard, { gap = 3, over = 26 } = {}) {
  const hb = boxOf(hard), sb = boxOf(soft);
  const out = soft.map(([x, y]) => {
    if (x > sb.cx) return [x, y];
    const e = edgeAt(hard, clamp(y, hb.y0 + 1, hb.y1 - 1));
    if (y >= hb.y0 - 4) return [Math.max(x, e + gap), y];
    const u = (hb.y0 - y) / 60;                           // above the shoulder: a soft overhang
    return [x - over * u * Math.exp(1 - u) * clamp((sb.cx - x) / (sb.w * 0.3), 0, 1), y];
  });
  let R = out;
  for (let k = 0; k < 7; k++) R = R.map((p, i) => { const q = R[(i + R.length - 1) % R.length], r = R[(i + 1) % R.length]; return [(q[0] + 2 * p[0] + r[0]) / 4, (q[1] + 2 * p[1] + r[1]) / 4]; });
  // smoothing must not sink it back into the hard one
  return chaikin(R.map(([x, y]) => { if (x > sb.cx || y < hb.y0 + 6) return [x, y]; const e = edgeAt(hard, clamp(y, hb.y0 + 1, hb.y1 - 1)); return [Math.max(x, e + gap), y]; }), 1, true);
}

// ---------------------------------------------------------------- one slime
function castShadow(ctx, S) {
  const b = boxOf(S.ring);
  if (S.shadowOn === 'face') {            // Tack: its drips throw their shadow on the counter's face
    ctx.save(); ctx.beginPath(); ctx.rect(0, LIP, W, H - LIP); ctx.clip();
    blob(ctx, shift(S.ring, 16, 7), S.shadow, 0.42, { blur: 5, mode: 'multiply' });
    ctx.restore();
    return;
  }
  const k = S.heavy ?? 1, fy = S.floor ?? S.by, r = S.rest ?? b, up = clamp((S.lift ?? 0) / 200, 0, 1), q = 1 - 0.3 * up, sx = (S.lift ?? 0) * 0.28;
  if (S.damp !== 0) blob(ctx, chaikin(ell(r.cx - r.w * 0.02, fy + r.w * 0.045, r.w * 0.6, r.w * 0.105, { n: 14 }).map(([x, y], i) => [x + 12 * noise1(i * 1.3 + S.seed, 2), y + 5 * noise1(i * 2.1 + S.seed, 5)]), 2, true), S.dampColor ?? '#8a6a52', 0.26, { blur: 3, mode: 'multiply' });
  blob(ctx, ell(b.cx + b.w * 0.09 + sx, fy + r.w * 0.04, b.w * 0.52 * q, r.w * 0.085 * q), S.shadow, 0.42 * k * (1 - 0.4 * up), { blur: 12 / k + 10 * up, mode: 'multiply' });
  blob(ctx, ell(b.cx + b.w * 0.02 + sx, fy + r.w * 0.045, b.w * 0.47 * q, r.w * 0.05 * q), S.shadow, 0.3 * k * clamp(1 - 6 * up, 0, 1), { blur: 4, mode: 'multiply' });      // where it touches
  blob(ctx, ell(b.cx + b.w * 0.3 + sx, fy + r.w * 0.055, b.w * 0.2, r.w * 0.032), S.caustic, 0.55 * (S.causticA ?? 1) * (1 - 0.5 * up), { blur: 8, mode: 'screen' });   // light gathered through the body
}

let SCRATCH = null;
function paintSlime(ctx, canvas, S) {
  const ring = S.ring, b = boxOf(ring);
  blob(ctx, ring, S.color, S.bleed ?? 0.3, { blur: 7, mode: 'multiply' });        // the wash bled a little past its edge while wet
  // 1. the lens: what is under the body, a little bigger and softer
  const bg = (SCRATCH ??= makeCanvas(W, H)); bg.getContext('2d').drawImage(canvas, 0, 0);
  ctx.save(); clipRing(ctx, ring);
  ctx.translate(b.cx, S.by); ctx.scale(S.lens, S.lens); ctx.translate(-b.cx, -S.by);
  ctx.filter = `blur(${S.blur ?? 1.2}px)`; ctx.drawImage(bg, 0, 0); ctx.restore();
  // 2. what floats inside (painted before the wash, so the wash tints it)
  ctx.save(); clipRing(ctx, ring); S.inside?.(ctx, b); ctx.restore();
  // 3. the milk: jelly scatters a little light, so what is behind loses contrast
  ctx.save(); clipRing(ctx, ring); ctx.fillStyle = rgba(S.milkColor ?? PAPER, S.milk); ctx.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); ctx.restore();
  // 4. the body: ONE library wash (multiplies over everything under it)
  wash(ctx, ring, S.color, S.wash, S.seed);
  // 5. glazes dropped in while it is wet: pigment pooled at the rim and in the belly, a second colour
  ctx.save(); clipRing(ctx, ring); ctx.globalCompositeOperation = 'multiply';
  ctx.filter = `blur(${S.rimBlur ?? 11}px)`; ctx.strokeStyle = rgba(S.deep, S.rim ?? 0.5); ctx.lineWidth = S.rimW ?? 30; ctx.beginPath(); trace(ctx, ring); ctx.stroke();
  ctx.filter = 'blur(3px)'; ctx.strokeStyle = rgba(S.deep, (S.rim ?? 0.5) * 0.7); ctx.lineWidth = 5; ctx.beginPath(); trace(ctx, ring); ctx.stroke();
  ctx.filter = 'none';
  const g = ctx.createLinearGradient(0, b.y0 + b.h * 0.4, 0, b.y1); g.addColorStop(0, rgba(S.deep, 0)); g.addColorStop(1, rgba(S.deep, S.belly ?? 0.3));
  ctx.fillStyle = g; ctx.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40);
  ctx.restore();
  ctx.save(); clipRing(ctx, ring);
  blob(ctx, ell(b.cx + b.w * 0.2, b.y0 + b.h * 0.42, b.w * 0.2, b.h * 0.26), S.tint, S.tintA ?? 0.4, { blur: 28, mode: 'multiply' });
  for (const [u, v, r] of S.blooms ?? []) backrun(ctx, b.x0 + u * b.w, b.y0 + v * b.h, r, S.deep, S.seed + r);
  // 6. light leaving on the far side: a bright crescent low inside the shade edge
  blob(ctx, [...ring, ...shift(ring, -b.w * 0.07, -b.h * 0.13)], S.glow, S.glowA ?? 0.6, { blur: 9, mode: 'screen', rule: 'evenodd' });
  // 7. the paper left bare: a window on the lit shoulder, a wet line along the lit edge, a dot
  blob(ctx, [...ring, ...shift(ring, 7, 9)], PAPER, S.edgeLight ?? 0.34, { blur: 2.5, rule: 'evenodd' });
  for (const L of S.lights ?? []) blob(ctx, ell(b.x0 + L.u * b.w, b.y0 + L.v * b.h, L.rx, L.ry, { rot: L.rot ?? 0 }), PAPER, L.a ?? 0.8, { blur: L.blur ?? 3.5 });
  S.over?.(ctx, b);
  ctx.restore();
  // 8. a loose coloured line, thin, where a painter would find the edge again
  nib(ctx, resample(ring, 5, true), { closed: true, w: S.lineW ?? 1.1, color: S.line, alpha: S.lineA ?? 0.42, seed: S.seed * 13 });
  S.after?.(ctx, b);
}

// ---------------------------------------------------------------- small props inside and around
/** A backrun: water pushed back into a drying wash leaves a pale flower with a dark frilly edge. */
function backrun(ctx, x, y, r, color, seed) {
  const R = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * TAU, rr = r * (0.85 + 0.16 * noise1(i * 0.32 + seed, 4) + 0.04 * noise1(i * 1.3 + seed, 8)); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]; });
  blob(ctx, R, PAPER, 0.16, { blur: 6 });
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.filter = 'blur(1.6px)'; ctx.strokeStyle = rgba(color, 0.2); ctx.lineWidth = 2.2; ctx.beginPath(); trace(ctx, R); ctx.stroke(); ctx.restore();
}
function spatter(ctx, x, y, color, seed, n = 7, spread = 60) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = spread * (0.3 + rnd()), r = 1.2 + rnd() * rnd() * 5; blob(ctx, ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.35, r, r * 0.8, { n: 12 }), color, 0.8, { mode: 'multiply', blur: 0.5 }); }
}
function bubble(ctx, x, y, r, { fill = 0.8, rim = '#6f93c4' } = {}) {
  ctx.save();
  ctx.fillStyle = rgba(PAPER, fill); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'multiply';
  ctx.strokeStyle = rgba(rim, 0.55); ctx.lineWidth = Math.max(0.8, r * 0.09); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba('#a58fc9', 0.5); ctx.lineWidth = Math.max(1, r * 0.2); ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0.1, 1.5); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - r * 0.36, y - r * 0.38, Math.max(0.8, r * 0.17), 0, TAU); ctx.fill();
}
function leaf(ctx, x, y, len, rot, color) {
  const c = Math.cos(rot), s = Math.sin(rot), pts = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20, wd = Math.sin(u * Math.PI) ** 0.8 * len * 0.24; pts.push([u * len, -wd]); }
  for (let i = 20; i >= 0; i--) { const u = i / 20, wd = Math.sin(u * Math.PI) ** 0.8 * len * 0.2; pts.push([u * len, wd]); }
  const R = pts.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
  blob(ctx, R, color, 0.95);
  blob(ctx, R.slice(21), mixOklab(color, '#3a3a20', 0.35), 0.5, { mode: 'multiply' });
  nib(ctx, [[x - 14 * c, y - 14 * s], [x + len * 0.5 * c, y + len * 0.5 * s], [x + len * c, y + len * s]], { w: 1, color: '#4c4a22', alpha: 0.7, seed: 77 });
}
function bolt(ctx, x, y, len, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  blob(ctx, [[0, -7], [len, -6], [len + 5, 0], [len, 6], [0, 7]], '#727b8d', 1);
  blob(ctx, [[0, 1], [len, 1], [len + 4, 3], [len, 6], [0, 7]], '#4b5263', 0.9);
  ctx.strokeStyle = rgba('#3a4050', 0.8); ctx.lineWidth = 1.4; for (let i = 26; i < len; i += 7) { ctx.beginPath(); ctx.moveTo(i, -6); ctx.lineTo(i + 3, 6); ctx.stroke(); }
  blob(ctx, chaikin([[-22, -15], [0, -17], [4, 0], [0, 17], [-22, 15], [-26, 0]], 1, true), '#8b93a3', 1);
  blob(ctx, chaikin([[-22, 3], [0, 4], [0, 17], [-22, 15]], 1, true), '#4b5263', 0.9);
  blob(ctx, ell(-12, -8, 8, 2.5), '#eef2f7', 0.9);
  ctx.restore();
}
function hexNut(ctx, x, y, r, rot) {
  const R = Array.from({ length: 6 }, (_, i) => [x + Math.cos(rot + i * TAU / 6) * r, y + Math.sin(rot + i * TAU / 6) * r * 0.62]);
  blob(ctx, shift(R, 0, r * 0.3), '#4b5263', 1);
  blob(ctx, R, '#8b93a3', 1);
  blob(ctx, ell(x, y, r * 0.42, r * 0.26), '#353b4a', 1);
  blob(ctx, ell(x - r * 0.3, y - r * 0.22, r * 0.3, r * 0.08, { rot: -0.3 }), '#e9eef4', 0.8);
}

// ---------------------------------------------------------------- time (everything below is a pure function of t; the loop is DUR seconds)
export const DUR = 8;
const wave = (t, n, ph = 0) => Math.sin(TAU * ((n * t) / DUR) + ph);                 // n whole cycles in the loop, so it closes
const knockAt = (t, t0, k, f) => { const d = t - t0; return d < 0 ? 0 : Math.exp(-k * d) * Math.sin(TAU * f * d); };   // a knock that rings and dies
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const frac = (x) => x - Math.floor(x);
/** Squash and stretch about the lowest point (the floor keeps hold of it), then lift. */
function squash(R, cx, sx, sy, lift = 0) { let yb = -1e9; for (const p of R) yb = Math.max(yb, p[1]); return R.map(([x, y]) => [cx + (x - cx) * sx, yb + (y - yb) * sy - lift]); }

// Scrub's hop: gather, push off, fly, land, ring. sy is its height as a share of rest.
const HOP = { t0: 0.8, t1: 1.3, t2: 1.42, t3: 2.12, high: 140 };
function scrubHop(t) {
  const { t0, t1, t2, t3, high } = HOP;
  if (t < t0) return { lift: 0, sy: 1 };
  if (t < t1) return { lift: 0, sy: 1 - 0.26 * ease((t - t0) / (t1 - t0)) };
  if (t < t2) return { lift: 0, sy: lerp(0.74, 1.42, ease((t - t1) / (t2 - t1))) };
  if (t < t3) { const u = (t - t2) / (t3 - t2); return { lift: 4 * high * u * (1 - u), sy: 1.42 - 0.3 * Math.sin(Math.PI * u) }; }
  const d = t - t3, e = Math.exp(-3.3 * d), w = TAU * 2.1 * d;
  return { lift: 0, sy: 1 + e * (0.42 * Math.cos(w) - 0.5 * Math.sin(w)) };          // lands still stretched, flattens, overshoots, settles
}
function scrubRing(t) {
  const { lift, sy } = scrubHop(t), air = clamp(lift / 40, 0, 1);
  const shake = t > HOP.t3 ? Math.exp(-2.6 * (t - HOP.t3)) : 0;
  const s = sy * (1 + 0.02 * wave(t, 6)), sx = Math.pow(s, -0.55);                   // light and quick
  const R = dome({ cx: 350, by: 622, w: 440, h: 232, a: 0.84, b: 0.84, lean: 0.04 + 0.012 * wave(t, 3, 1), lump: 9, seed: 2, belly: lerp(0.27, 0.44, air), bl: lerp(0.7, 0.86, air),
    bumps: [{ t: 0.39, amp: 24 * (1 - air), width: 0.06 }, { t: 0.14, amp: 10, width: 0.06 }], wob: { amp: 2 + 11 * shake, m: 3, ph: -TAU * 12 * t / DUR } });
  return squash(R, 350, sx, s, lift);
}

// Kiln leans its weight into Tin, holds, lets go and swings back past rest.
const PRESS = { t0: 4.3, t1: 5.2, t2: 5.6 };
function press(t) {
  const { t0, t1, t2 } = PRESS;
  if (t < t0) return 0;
  if (t < t1) return ease((t - t0) / (t1 - t0));
  if (t < t2) return 1;
  const d = t - t2; return Math.exp(-3.2 * d) * Math.cos(TAU * 1.3 * d);
}
function tinRing(t) {
  const p = press(t);
  const s = 1 + 0.008 * wave(t, 12) + 0.06 * p + 0.03 * knockAt(t, HOP.t3, 5, 4) + 0.03 * knockAt(t, PRESS.t2, 5, 3.4);   // tight and fast, never much
  const cx = 1058 - 7 * p;
  return squash(dome({ cx, by: 640, w: 372, h: 150, a: 0.7, b: 0.74, belly: 0.36, foot: 0.07, al: 0.72, bl: 0.62, lump: 2.5, seed: 9 }), cx - 60, Math.pow(s, -0.5) * (1 - 0.025 * p), s);
}
function kilnRing(t) {
  const p = press(t);
  const s = 1 + 0.035 * wave(t, 1) + 0.045 * knockAt(t, HOP.t3 + 0.05, 1.7, 0.8) - 0.05 * p;                              // very slow
  const cx = 1352 - 34 * p;
  const R = squash(dome({ cx, by: 650, w: 350, h: 262, a: 0.86, b: 0.88, lean: -0.06 - 0.09 * p + 0.02 * wave(t, 1, 2), lump: 8, seed: 14 }), cx, Math.pow(s, -0.55), s);
  return pressAgainst(R, tinRing(t), { gap: 4, over: 16 + 8 * Math.max(0, p) });
}

// Tack: slow and stretchy. Its middle drip grows, necks and lets go once a loop.
const DRIP = { fall: 7.2, grow: 6.9, y0: LIP + 16 };
function tackState(t) {
  const br = wave(t, 2), knock = knockAt(t, HOP.t3 + 0.08, 2, 1.1);
  const ph = (((t - DRIP.fall) % DUR) + DUR) % DUR;                                   // seconds since the drop let go
  let len, neck, r;
  if (ph < DRIP.grow) { const u = ph / DRIP.grow; len = lerp(16, 44, Math.pow(u, 1.3)) + 14 * Math.exp(-4.5 * ph) * Math.cos(TAU * 2 * ph); neck = lerp(9, 10, u); r = lerp(8, 16, Math.sqrt(u)); }
  else { const v = (ph - DRIP.grow) / (DUR - DRIP.grow); len = 44 + 24 * v * v; neck = lerp(10, 2.6, Math.pow(v, 0.7)); r = 16; }
  const drips = [{ x: 636, len: 36 + 5 * wave(t, 1, 1) + 10 * knock, neck: 11, r: 15 }, { x: 742, len: len + 8 * knock, neck, r }, { x: 828, len: 22 + 4 * wave(t, 1, 3) + 8 * knock, neck: 12, r: 14 }];
  const drop = ph < 0.3 ? { x: 742, y: DRIP.y0 + 68 + 0.5 * 2200 * ph * ph, r: 15, stretch: 1 + 2.5 * ph } : null;
  return { drips, drop, h: 186 * (1 + 0.035 * br + 0.05 * knock), w: 330 * (1 - 0.018 * br - 0.02 * knock), lean: -0.04 + 0.025 * wave(t, 1), br, knock };
}

const RESTS = {};
const rest = (name, fn) => (RESTS[name] ??= boxOf(fn(0)));

// ---------------------------------------------------------------- the four kinds
function cast(t) {
  // SCRUB: a tall soapy dome, lumpy with bubbles, foam on its crown; it has swallowed the teacup
  const hop = scrubHop(t);
  const scrub = {
    name: 'Scrub', floor: 622, by: 622 - hop.lift, lift: hop.lift, seed: 3, ring: scrubRing(t), rest: rest('scrub', scrubRing),
    lag: boxOf(scrubRing(t - 0.1)), foam: boxOf(scrubRing(t - 0.03)),
    color: '#a9d3ee', deep: '#6f93d6', tint: '#c3b0ea', glow: '#e8fbff', shadow: '#5d7ea8', caustic: '#f2fbff', line: '#4f6ea6',
    milk: 0.5, milkColor: '#cfe6f8', blooms: [[0.66, 0.34, 40], [0.2, 0.66, 26]], lens: 1.07 + 0.12 * (1 - hop.sy), rim: 0.42, belly: 0.22, wash: { alpha: 0.6, miss: 2.6, pool: 0.8, edge: 0.9, bloom: 2, offset: 0.2, spill: 0.6 },
    lights: [{ u: 0.22, v: 0.3, rx: 40, ry: 15, rot: -0.8, a: 0.7, blur: 5 }, { u: 0.33, v: 0.17, rx: 9, ry: 5, rot: -0.4, a: 0.9, blur: 0.8 }],
    inside(ctx, b) {
      // the core: a worn nub of soap, darker than the body. It lags behind the body and catches up
      const L = this.lag, cx = L.x0 + L.w * 0.36, cy = clamp(L.y0 + L.h * 0.56, b.y0 + 40, b.y1 - 34);
      const nubR = chaikin(ell(cx, cy, 30, 20, { n: 8, rot: -0.3 + 0.25 * knockAt(t, HOP.t3, 2.5, 1.4) }), 2, true);
      blob(ctx, shift(nubR, 3, 5), '#4f5fa8', 0.9, { blur: 1 });
      blob(ctx, nubR, '#7f8fd6', 1, { blur: 0.6 });
      blob(ctx, ell(cx - 8, cy - 7, 13, 4, { rot: -0.35 }), '#e9efff', 0.9, { blur: 0.8 });
      // bubbles coming off it, rising to the foam
      const rnd = mulberry32(8);
      for (let i = 0; i < 16; i++) {
        const u = frac((t * (2 + (i % 3))) / DUR + rnd()), x = cx + 14 + rnd() * 80 + 7 * Math.sin(TAU * (u * 2 + i * 0.37)), r = 3 + rnd() * 7;
        ctx.save(); ctx.globalAlpha = Math.pow(Math.sin(Math.PI * u), 0.6); bubble(ctx, x, lerp(cy - 22, b.y0 + 34, u), r * (0.7 + 0.5 * u), { fill: 0.25 }); ctx.restore();
      }
    },
    over(ctx) {
      const b = this.foam, rnd = mulberry32(21);
      for (let i = 0; i < 22; i++) { const u = rnd(), a = Math.PI * (1.08 + 0.84 * u); bubble(ctx, b.cx + 10 + Math.cos(a) * b.w * 0.36 * (0.5 + rnd() * 0.5), b.y0 + 34 + Math.sin(a) * 26 + rnd() * 22 + 2 * wave(t, 4, i), (8 + rnd() * 17) * (1 + 0.06 * wave(t, 3, i * 1.7)), { fill: 0.82 }); }
    },
    after(ctx) {
      const b = this.foam, r0 = this.rest, rnd = mulberry32(5);
      for (let i = 0; i < 9; i++) bubble(ctx, b.cx - 40 + rnd() * 150, b.y0 - 2 - rnd() * 24 + 2 * wave(t, 4, i * 2), (7 + rnd() * 15) * (1 + 0.06 * wave(t, 3, i)), { fill: 0.86 });      // foam past the outline
      for (let i = 0; i < 5; i++) {                                                                                                // loose ones drifting up
        const u = frac(t / DUR + rnd()), x = r0.cx - 150 + rnd() * 330 + 14 * Math.sin(TAU * (u * 1.5 + i * 0.3)), r = 5 + rnd() * 11;
        ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * u); bubble(ctx, x, r0.y0 - 20 - 190 * u, r, { fill: 0.3 }); ctx.restore();
      }
      for (let i = 0; i < 9; i++) bubble(ctx, r0.x0 - 12 + rnd() * 70, r0.y1 - 4 - rnd() * 16, 4 + rnd() * 9, { fill: 0.85 });         // suds at its foot
    },
  };

  // TIN: quicksilver. Low, heavy, a tight bead; the least see-through, it mirrors the room in bands
  const tin = {
    name: 'Tin', by: 640, edgeLight: 0.6, seed: 7, heavy: 1.5, damp: 0, ring: tinRing(t), rest: rest('tin', tinRing),
    color: '#a9b4c6', deep: '#566079', tint: '#8f9bb6', glow: '#f4f8ff', shadow: '#4a4f66', caustic: '#ffffff', causticA: 0.4, line: '#3f475c',
    milk: 0.5, milkColor: '#dfe5ee', lens: 1.03, blur: 2.2, rim: 0.6, rimW: 18, rimBlur: 6, belly: 0.2, tintA: 0.2, lineW: 1.3, lineA: 0.75,
    wash: { alpha: 0.9, miss: 1, pool: 0.5, edge: 1.6, bloom: 0, offset: 0, spill: 0.15 },
    lights: [{ u: 0.2, v: 0.2, rx: 34, ry: 7, rot: -0.3, a: 0.95, blur: 0.6 }, { u: 0.32, v: 0.12, rx: 7, ry: 4, a: 1, blur: 0.4 }],
    inside(ctx, b) {
      bolt(ctx, b.x0 + b.w * 0.34 - 8 * press(t - 0.25), b.y0 + b.h * 0.76, 92, -0.2 - 0.05 * press(t - 0.25));
      const dx = -16 * press(t - 0.18) + 6 * knockAt(t, HOP.t3 + 0.06, 5, 4);                                                 // the core: a dark lodestone, a beat behind
      blob(ctx, chaikin(ell(b.x0 + b.w * 0.7 + dx, b.y0 + b.h * 0.42, 15, 10, { n: 5, rot: 0.4 }), 2, true), '#2f3546', 1, { blur: 0.8 });
    },
    over(ctx, b) {
      const R = this.ring;
      blob(ctx, [...R, ...shift(R, 0, b.h * 0.3)], '#f7f9fc', 0.7, { blur: 4, rule: 'evenodd' });                           // the sky of the room on its back
      blob(ctx, shift(R, 0, b.h * 0.4), '#8a8794', 0.4, { blur: 8, mode: 'multiply' });                                    // the room's dark, low on its sides
      blob(ctx, shift(R, 0, b.h * 0.52), '#c79a6e', 0.5, { blur: 5, mode: 'multiply' });                                    // the boards, mirrored warm
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.filter = 'blur(1px)'; ctx.strokeStyle = rgba('#5e4230', 0.4); ctx.lineWidth = 1.6;
      for (const k of [-1.5, -0.5, 0.5, 1.5]) { ctx.beginPath(); ctx.moveTo(b.cx + k * 50, b.y0 + b.h * 0.6); ctx.quadraticCurveTo(b.cx + k * 76, b.y0 + b.h * 0.8, b.cx + k * 120, b.y1); ctx.stroke(); }   // their seams, bent
      ctx.restore();
      blob(ctx, [...R, ...shift(R, 5, -7)], '#f4f7fb', 0.75, { blur: 1.2, rule: 'evenodd' });                                 // the floor's light under its chin
      blob(ctx, ell(b.x1 - 44, b.y0 + b.h * 0.56, 34 + 10 * Math.max(0, press(t)), 50), '#ff9c7c', 0.6, { blur: 14, mode: 'multiply' });   // Kiln's colour on its flank
      blob(ctx, ell(b.x0 + 60, b.y0 + b.h * 0.6, 30, 34), '#f0b955', 0.5, { blur: 14, mode: 'multiply' });                   // and Tack's on the other
    },
    after(ctx) {
      const b = this.rest, j = knockAt(t, HOP.t3, 5, 4);
      for (const [x, y, r] of [[b.cx - 20, b.y1 + 24, 10], [b.cx + 14, b.y1 + 38, 5.5], [b.cx - 62, b.y1 + 34, 4]]) {            // beads it left behind
        const ry = r * 0.72 * (1 + 0.25 * j);
        blob(ctx, ell(x + 3, y + 3, r * 1.1, r * 0.5), '#4a4f66', 0.5, { blur: 2, mode: 'multiply' });
        blob(ctx, ell(x, y + r * 0.72 - ry, r, ry), '#9aa5b8', 1); blob(ctx, ell(x, y + r * 0.2, r * 0.9, r * 0.4), '#5d6880', 0.6, { blur: 1 });
        blob(ctx, ell(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.2), '#ffffff', 0.95);
      }
    },
  };

  // KILN: a warm gumdrop, soft at every edge, lit from inside by its ember; it leans its whole weight on Tin
  const pulse = 1 + 0.14 * wave(t, 3) + 0.06 * wave(t, 7, 1) + 0.18 * Math.max(0, press(t));
  const kiln = {
    name: 'Kiln', by: 650, seed: 11, ring: kilnRing(t), rest: rest('kiln', kilnRing), lag: boxOf(kilnRing(t - 0.24)), pulse,
    color: '#f2a08c', deep: '#cf5f6e', tint: '#f6c26a', glow: '#fff1c9', shadow: '#a5606a', caustic: '#ffe2a8', causticA: 1.2, line: '#a8485a',
    milk: 0.16, lens: 1.08 + 0.03 * press(t), tintA: 0.3, blooms: [[0.78, 0.34, 38], [0.24, 0.8, 24]], wash: { alpha: 0.85, miss: 2.2, pool: 0.9, edge: 0.7, bloom: 2, offset: 0.3, spill: 1.3 },
    lights: [{ u: 0.36, v: 0.2, rx: 40, ry: 17, rot: -0.7, a: 0.75 }, { u: 0.5, v: 0.1, rx: 8, ry: 5, a: 0.9, blur: 0.6 }],
    core: [0.47, 0.58],
    over(ctx, b) {
      const L = this.lag, cx = L.x0 + L.w * this.core[0], cy = L.y0 + L.h * this.core[1];
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 175 * pulse);
      g.addColorStop(0, rgba('#fff6cf', 1)); g.addColorStop(0.35, rgba('#ffdc8c', clamp(0.75 * pulse, 0, 1))); g.addColorStop(1, rgba('#ff9a5a', 0));
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(b.x0 - 40, b.y0 - 40, b.w + 80, b.h + 80); ctx.restore();
      // the ember: a coal with lit cracks
      const at = (P) => chaikin(P.map(([x, y]) => [cx + x, cy + y]), 1, true);
      const coal = at([[-40, 6], [-26, -20], [2, -28], [34, -16], [42, 8], [22, 24], [-12, 28]]);
      blob(ctx, coal, '#ffb04a', clamp(pulse, 0, 1), { blur: 11 * pulse });
      blob(ctx, coal, '#a53e2e', 1, { blur: 0.8 });
      blob(ctx, at([[-40, 6], [-26, -20], [2, -28], [10, -8], [-10, 6], [-12, 28]]), '#c9523a', 1, { blur: 1 });           // its lit face
      const hot = clamp(0.55 + 0.45 * pulse + 0.2 * wave(t, 5, 2), 0, 1);
      for (const [P, c, bl] of [[[[-30, 2], [-18, -12], [0, -14], [6, -2], [-8, 10], [-22, 14]], '#ffb347', 2], [[[-22, 2], [-12, -7], [-1, -6], [-6, 6], [-16, 9]], '#fff3c0', 1.5],
        [[[14, 2], [26, -6], [34, 4], [22, 14]], '#ff9d3c', 2], [[[19, 3], [26, -1], [29, 5], [23, 9]], '#ffe9a0', 1.2], [[[2, 16], [12, 12], [14, 20], [4, 23]], '#ffb347', 1.5]]) blob(ctx, at(P), c, hot, { blur: bl });
      for (let i = 0; i < 5; i++) { const u = frac((t * (1 + (i % 2))) / DUR + i * 0.23); blob(ctx, ell(cx - 14 + i * 9 + 7 * Math.sin(TAU * (u + i * 0.4)), cy - 34 - 80 * u, 2.6 * (1 - 0.5 * u), 2.6 * (1 - 0.5 * u), { n: 10 }), '#fff0b0', 0.95 * Math.sin(Math.PI * u), { blur: 0.6 }); }   // sparks
    },
    after(ctx, b) {
      // heat coming off its crown: three dry rose strokes, climbing
      for (let k = 0; k < 3; k++) {
        const x = b.cx - 46 + k * 44, pts = []; for (let j = 0; j <= 12; j++) pts.push([x + 9 * Math.sin(j * 0.8 + k * 2 - TAU * 2 * t / DUR), b.y0 - 14 - j * 6 - k * 5]);
        ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.filter = 'blur(3.5px)'; ctx.strokeStyle = rgba('#d98a86', 0.2); ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); ctx.restore();
      }
    },
  };

  // TACK: amber sap. The clearest and the slowest: it has run over the counter's lip and hangs in drips
  const T = tackState(t), TL = tackState(t - 0.35);
  const tack = {
    name: 'Tack', by: FRONT - 4, seed: 17, shadowOn: 'face',
    ring: tackRing({ cx: 735, w: T.w, h: T.h, drips: T.drips, lean: T.lean }), rest: rest('tack', (u) => tackRing({ cx: 735, w: 330, h: 186, drips: [{ x: 636, len: 36, neck: 11, r: 15 }, { x: 742, len: 40, neck: 10, r: 14 }, { x: 828, len: 22, neck: 12, r: 14 }] })),
    color: '#f0b955', deep: '#c9722e', tint: '#e98f4a', glow: '#fff2b8', shadow: '#7a4a2e', caustic: '#ffe9a8', line: '#9a5a20',
    milk: 0.08, lens: 1.1 + 0.02 * T.br, blur: 0.8, blooms: [[0.74, 0.3, 30]], rim: 0.55, belly: 0.4, wash: { alpha: 0.95, miss: 2.2, pool: 1.2, edge: 1, bloom: 1, offset: 0.2, spill: 0.5 },
    lights: [{ u: 0.27, v: 0.2, rx: 9, ry: 46, rot: 0.42, a: 0.9, blur: 0.8 }, { u: 0.36, v: 0.13, rx: 5, ry: 14, rot: 0.5, a: 0.9, blur: 0.5 }],
    inside(ctx) {
      // what is caught in it rides the body a third of a second late
      const b = this.rest, dx = 190 * (TL.lean + 0.04) + 6 * TL.knock, dy = -186 * 0.5 * (0.035 * TL.br + 0.05 * TL.knock);
      leaf(ctx, b.x0 + b.w * 0.46 + dx * 1.3, b.y0 + b.h * 0.3 + dy * 1.4, 78, 0.5 + 0.06 * wave(t - 0.35, 1), '#8a9a44');
      const cx = b.x0 + b.w * 0.42 + dx, cy = b.y0 + b.h * 0.56 + dy;        // the core: a hard bead of old resin
      const bead = chaikin([[cx, cy - 24], [cx + 17, cy - 4], [cx + 13, cy + 16], [cx - 4, cy + 21], [cx - 16, cy + 4]], 2, true);
      blob(ctx, bead, '#8a3d1c', 1, { blur: 0.6 }); blob(ctx, ell(cx - 4, cy - 6, 4, 8, { rot: 0.5 }), '#ffcf8a', 0.9, { blur: 0.6 });
      for (const [x, y, r] of [[0.66, 0.5, 5], [0.7, 0.4, 3], [0.3, 0.44, 4]]) bubble(ctx, b.x0 + b.w * x + dx * 0.8, b.y0 + b.h * y + dy, r, { fill: 0.3, rim: '#b9772e' });
    },
    over(ctx) {
      for (const d of T.drips) blob(ctx, ell(d.x - d.r * 0.3, DRIP.y0 + d.len - d.r * 0.2, d.r * 0.22, d.r * 0.55, { rot: 0.2 }), PAPER, 0.9, { blur: 0.6 });
    },
    after(ctx) {
      if (!T.drop) return;                                              // the drop that let go
      const d = T.drop, R = ell(d.x, d.y, d.r / Math.sqrt(d.stretch), d.r * 1.15 * d.stretch);
      wash(ctx, R, '#f0b955', { alpha: 1.3, miss: 2, edge: 1.2, bloom: 0 }, 91); blob(ctx, ell(d.x - 4, d.y - 5, 2.5, 6), PAPER, 0.9, { blur: 0.6 });
    },
  };
  return [scrub, tin, kiln, tack];
}

// ---------------------------------------------------------------- the frame
let ROOM = null, SHEET = null, GRAIN = null;
/** Draw the frame at time t (seconds). t and t + DUR draw the same picture. */
export function draw(canvas, t = 0) {
  t = ((t % DUR) + DUR) % DUR;
  const ctx = canvas.getContext('2d');
  if (!ROOM) {                       // what never moves is painted once: the room, the sheet of paper
    ROOM = makeCanvas(W, H); const r = ROOM.getContext('2d');
    drawRoom(r);
    // where Scrub has been: a cleaner, paler streak with suds left in it
    blob(r, chaikin([[-20, 600], [130, 596], [200, 610], [200, 668], [120, 676], [-20, 672]], 2, true), PAPER, 0.4, { blur: 9 });
    for (const [x, y, l] of [[30, 618, 60], [84, 640, 40], [20, 656, 34], [120, 626, 26]]) blob(r, ell(x + l / 2, y, l / 2, 1.6, { n: 16 }), '#ffffff', 0.7, { blur: 0.8 });
    drawCloth(r);
    SHEET = makePaper(W, H, { seed: 4, grain: 0.07, blotch: 0.05 }); GRAIN = makeGrain(192, 3);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(ROOM, 0, 0);
  const slimes = cast(t);
  for (const S of slimes) castShadow(ctx, S);
  // Kiln's ember lights the boards round it
  blob(ctx, ell(1380, 700, 230, 60), '#ffc56a', clamp(0.5 * slimes[2].pulse, 0, 1), { blur: 30, mode: 'overlay' });
  drawCup(ctx, 470, 622);
  for (const S of slimes) paintSlime(ctx, canvas, S);
  for (const S of slimes) { const b = S.rest; spatter(ctx, b.cx + b.w * 0.25, S.shadowOn ? 850 : b.y1 + 18, S.color, S.seed + 40, 5, b.w * 0.45); }
  // names, small, in pencil
  ctx.save(); ctx.font = 'italic 22px Georgia, serif'; ctx.fillStyle = 'rgba(84,66,60,0.6)'; ctx.textAlign = 'center';
  for (const [n, x, y] of [['Scrub', 330, 730], ['Tack', 950, 868], ['Tin', 1040, 740], ['Kiln', 1380, 750]]) ctx.fillText(n, x, y);
  ctx.restore();
  // the sheet: paper tooth over everything, a little granulation (the same sheet every frame, so it holds still)
  overlay(ctx, SHEET, { alpha: 0.9, mode: 'multiply' });
  overlay(ctx, GRAIN, { alpha: 0.06, mode: 'soft-light', w: W, h: H });
}
