// The frame: a corner of the shop counter and four slimes on it, 1600 x 900.
// The set, the cup, the plates, the cores and every outline are Toon Lab
// data drawn with its Ink; the see-through bodies are the custom jelly pass
// (jelly.js) painted over them. It moves: an 8 second loop, every frame a
// pure function of t (the rigs are at the bottom half of this file). SKETCH tier.

import { Toon, Ink, RECIPES, STYLES, cloneRecipe, modelParts, glowSpill, textParts } from '../../../../exploring-2d-graphics/src/toon/index.js';
import { mulberry32 } from '../../../../exploring-2d-graphics/src/toon/random.js';
import { SLIMES, LIGHT, CUP, PLATES, JARS, NUT } from './slimes.js';
import { jellyGround, jellyBody, bubble, pressSide, boxOf, normalsOf } from './jelly.js';

export const W = 1600, H = 900;
const BACK = 262, FRONT = 770, VP = [760, -1100];
const px = (xf, y) => VP[0] + (xf - VP[0]) * (y - VP[1]) / (FRONT - VP[1]);
const bare = { outline: false, highlight: false, shade: false };
const poly = (id, points, fill, extra = {}) => ({ id, fill, ...bare, shape: { type: 'poly', params: { points, corners: extra.corners ?? 0 } }, ...extra });
const quad = (id, x, y, w, h, fill, extra) => poly(id, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, extra);

// ------------------------------------------------------------------ the set, as parts
function setParts() {
  const rnd = mulberry32(11), parts = [];
  // wall, a row of tiles, a shelf
  parts.push(quad('wall', 0, 0, W, BACK, '#ece5d4'));
  parts.push(quad('grout', 0, 172, W, BACK - 172, '#c7d2c8'));
  for (let i = 0, x = -30; x < W; i++, x += 94) parts.push(quad(`tile${i}`, x + 2, 178, 90, BACK - 180, i % 2 ? '#dde8e1' : '#e8f0e8', { corners: 4 }));
  parts.push(quad('trim', 0, 164, W, 10, '#d6c5a6'));
  parts.push(quad('shelfShade', 846, 100, 664, 10, '#d8cfbb'));
  parts.push(quad('shelf', 840, 86, 676, 15, '#cfae84', { outline: true, line: 'self' }));
  // the counter: a seam colour, then boards running away from us
  parts.push(quad('seams', 0, BACK, W, FRONT - BACK, '#b39270'));
  const woods = ['#e2c59c', '#dcbd92', '#e6cba3', '#d8b88c', '#dfc198'];
  let x0 = -300, n = 0;
  while (x0 < 1900) {
    const x1 = x0 + 118 + rnd() * 34;
    const cuts = [BACK, ...(rnd() < 0.75 ? [BACK + 70 + rnd() * (FRONT - BACK - 140)] : []), FRONT].sort((a, b) => a - b);
    for (let j = 0; j < cuts.length - 1; j++) {
      const ya = cuts[j], yb = cuts[j + 1], g = 1.3;
      const fill = woods[Math.floor(rnd() * woods.length)];
      parts.push(poly(`b${n}_${j}`, [[px(x0, ya) + g, ya + g], [px(x1, ya) - g, ya + g], [px(x1, yb) - g, yb - g], [px(x0, yb) + g, yb - g]], fill, { corners: 2 }));
      // grain: a few long thin streaks down the board
      for (let k = 0; k < 3; k++) {
        const u = 0.15 + rnd() * 0.7, xs = x0 + (x1 - x0) * u, ga = ya + 8 + rnd() * (yb - ya) * 0.3, gb = yb - 8 - rnd() * (yb - ya) * 0.3, w = 1 + rnd() * 1.6;
        if (gb - ga < 30) continue;
        parts.push(poly(`g${n}_${j}_${k}`, [[px(xs, ga), ga], [px(xs, ga) + w, ga], [px(xs, gb) + w, gb], [px(xs, gb), gb]], '#b99468', { alpha: 0.4 }));
      }
    }
    x0 = x1; n++;
  }
  // the counter's front: a rounded nose catching the light, the apron below in shade
  parts.push(quad('apron', 0, FRONT, W, H - FRONT, '#b8946e'));
  for (let i = 0, x = 60; x < W; i++, x += 250 + (i % 2) * 40) parts.push(quad(`as${i}`, x, FRONT + 26, 3, H - FRONT, '#9a7a58', { alpha: 0.7 }));
  parts.push(quad('under', 0, FRONT + 18, W, 14, '#9f7d5a', { alpha: 0.7 }));
  parts.push(quad('nose', 0, FRONT - 2, W, 22, '#ecd3ac'));
  parts.push(quad('noseLine', 0, FRONT + 18, W, 2.5, '#a88560'));
  return parts;
}

// a folded gingham cloth lying on the counter (seen through Kiln)
function clothParts() {
  const A = [548, 428], B = [878, 414], C = [948, 566], D = [520, 584], NX = 9, NY = 5, parts = [];
  const at = (u, v) => {
    const t = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], b = [D[0] + (C[0] - D[0]) * u, D[1] + (C[1] - D[1]) * u];
    return [t[0] + (b[0] - t[0]) * v, t[1] + (b[1] - t[1]) * v];
  };
  parts.push(poly('clothShade', [at(-0.01, 0.03), at(1.02, 0.03), at(1.03, 1.06), at(0, 1.06)], '#a98866', { alpha: 0.45 }));
  parts.push(poly('cloth', [A, B, C, D], '#f8f2e9', { outline: true, line: '#d9c9b8', corners: 5 }));
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const k = (i % 2) + (j % 2);
    if (!k) continue;
    const m = 0.012;
    parts.push(poly(`c${i}_${j}`, [at(i / NX + m, j / NY + m), at((i + 1) / NX - m, j / NY + m), at((i + 1) / NX - m, (j + 1) / NY - m), at(i / NX + m, (j + 1) / NY - m)], k === 2 ? '#e9a79f' : '#f3cfc8'));
  }
  return parts;
}

// window light across the counter: four panes, thrown down and to the right
function windowLight(ctx) {
  const A = [70, BACK + 14], B = [470, BACK + 14], C = [760, FRONT - 6], D = [210, FRONT - 6];
  const at = (u, v) => {
    const t = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], b = [D[0] + (C[0] - D[0]) * u, D[1] + (C[1] - D[1]) * u];
    return [t[0] + (b[0] - t[0]) * v, t[1] + (b[1] - t[1]) * v];
  };
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = '#fff0cc';
  ctx.globalAlpha = 0.3;
  ctx.filter = 'blur(2px)';
  for (const [u0, u1] of [[0, 0.47], [0.53, 1]]) for (const [v0, v1] of [[0, 0.46], [0.52, 1]]) {
    ctx.beginPath();
    for (const p of [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]) ctx.lineTo(p[0], p[1]);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ time
// The clip is an 8 second loop and every frame is a pure function of t: each
// slime has a RIG (t -> where it is and its blob attitude), built from whole
// numbers of cycles per loop (breathing) and from events at fixed times whose
// damped ringing has died away before the loop closes (the hop, the press,
// the drips). Nothing is stepped, so any moment can be drawn on its own.
export const T = 8;
export const STILL = 1.68;   // the moment the still shows: the splitling flat on landing
const TAU = Math.PI * 2, RAD = Math.PI / 180, K = 1.22;   // K: the slimes' size on this counter
const wrap = (t) => ((t % T) + T) % T;
const frac = (x) => x - Math.floor(x);
const mix = (a, b, u) => a + (b - a) * u;
const cyc = (t, n, ph = 0) => Math.sin(TAU * n * t / T + ph);   // n whole cycles per loop
const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const ring = (tau, f, k) => (tau < 0 ? 0 : Math.exp(-k * tau) * Math.cos(TAU * f * tau));   // a spring let go at 1
const kick = (tau, f, k) => (tau < 0 ? 0 : Math.exp(-k * tau) * Math.sin(TAU * f * tau));   // a spring struck at rest

// ---- the hop: a Scrub splitling crosses the counter and comes back
const HOPS = [{ t0: 0.5, from: [640, 738], to: [842, 744] }, { t0: 4.5, from: [842, 744], to: [640, 738] }];
const CROUCH = 0.38, PUSH = 0.1, AIR = 0.58, HGT = 165, KID_REST = 0.1;
const LAND = HOPS.map((h) => h.t0 + CROUCH + PUSH + AIR);
function kidRig(t) {
  t = wrap(t);
  let x = HOPS[1].to[0], g = HOPS[1].to[1], squash = KID_REST, lean = 0, lift = 0, tau = 9;
  for (const h of HOPS) {
    const a = t - h.t0, dir = Math.sign(h.to[0] - h.from[0]);
    if (a < 0) continue;
    if (a < CROUCH) {                       // gathers itself: down and a little back
      const e = ss(0, CROUCH, a);
      [x, g] = h.from; squash = KID_REST + 0.56 * e; lean = -dir * 6 * e; lift = 0; tau = 9;
    } else if (a < CROUCH + PUSH) {         // pushes off: from flat to long while the foot is still down
      const e = (a - CROUCH) / PUSH;
      [x, g] = h.from; squash = mix(KID_REST + 0.56, -0.8, e * e); lean = dir * mix(-6, 16, e); lift = 0; tau = 9;
    } else if (a < CROUCH + PUSH + AIR) {   // in the air: long along its path, rounder at the top
      const u = (a - CROUCH - PUSH) / AIR;
      x = mix(h.from[0], h.to[0], u); g = mix(h.from[1], h.to[1], u); lift = 4 * HGT * u * (1 - u);
      squash = -0.3 - 0.5 * Math.abs(2 * u - 1) ** 1.5; lean = dir * 16 * (1 - 2 * u); tau = 9;
    } else {                                // lands: flat and wide, then rings down
      tau = a - CROUCH - PUSH - AIR;
      [x, g] = h.to; lift = 0;
      // down in two frames, held flat a moment (so the eye gets it), then a slow soft ring
      squash = mix(-0.8, KID_REST + 0.88 * ring(Math.max(0, tau - 0.13), 1.6, 2.7), ss(0, 0.06, tau));
      lean = -dir * 16 * ring(tau, 1.2, 4);
    }
  }
  const air = Math.min(1, lift / 36);
  return { x, y: g - lift, ground: g, squash: squash + (1 - air) * 0.02 * cyc(t, 7, 2), lean, sag: 0.35 * (1 - air), air, tau };
}
kidRig.rest = { x: 640, y: 738, squash: KID_REST, lean: 0 };
const thud = (t, i) => kick(wrap(t) - LAND[i], 2.6, 4);   // the counter shakes a little when it lands

// ---- the press: Kiln leans into Tin, holds, lets go; both ring, each at its own pitch
const P0 = 2.5, P1 = 3.7;
function pressAt(t) {
  t = wrap(t);
  if (t < P0) return 0;
  if (t < P1) return -0.25 * ss(P0, P0 + 0.3, t) + 1.25 * ss(P0 + 0.3, P0 + 0.75, t) + 0.05 * ss(P0 + 0.75, P1, t);
  return 1.05 * ring(t - P1, 1.25, 2.8);
}
function tinPush(t) {
  t = wrap(t);
  if (t < P1) return Math.max(0, pressAt(t - 0.04)) ** 1.2;
  return 1.06 * ring(t - P1, 3.1, 4.2);
}
// rest tempos: Kiln very slow, Tin tight and fast, Scrub light and quick, Tack slow and stretchy
const kilnRig = (t) => { const L = pressAt(t); return { x: 756 + 34 * L, y: 596, squash: 0.045 * cyc(t, 1) - 0.15 * L + 0.035 * thud(t, 0), lean: 11 + 11 * L, curl: 0.4 + 0.25 * L, sag: 0.2 }; };
kilnRig.rest = { x: 756, y: 596, squash: 0, lean: 11 };
const tinRig = (t) => { const P = tinPush(t); return { x: 1072 + 11 * P, y: 632, squash: 0.012 * cyc(t, 20) - 0.1 * P + 0.012 * thud(t, 0), lean: 3.5 * P, curl: 0.2 * P, sag: 0.45 }; };
tinRig.rest = { x: 1072, y: 632, squash: 0, lean: 0 };
const scrubRig = (t) => ({ x: 336, y: 646, squash: 0.03 * cyc(t, 7) + 0.012 * cyc(t, 13, 1.3) + 0.05 * thud(t, 1), lean: 3 + 1.2 * cyc(t, 3), curl: 0.15, sag: 0.35 });
scrubRig.rest = { x: 336, y: 646, squash: 0, lean: 3 };

// ---- Tack's drips: each grows, necks, lets a bead go, springs back and starts again
function dripAt(t, period, off, k) {
  const u = frac((wrap(t) + off) / period);
  if (u < 0.5) { const e = ss(0, 0.5, u); return { len: k * (20 + 42 * e), thick: 20 * k, bw: k * (18 + 12 * e), bh: k * (22 + 16 * e), tau: -1 }; }
  if (u < 0.72) { const e = (u - 0.5) / 0.22; return { len: k * (62 + 22 * e * e), thick: k * (20 - 15 * e), bw: k * (30 + 2 * e), bh: k * (38 + 4 * e), tau: -1 }; }
  const tau = (u - 0.72) * period;
  return { len: k * Math.max(8, 20 + 64 * ring(tau, 2.2, 9)), thick: k * (5 + 15 * ss(0, 0.15, tau)), bw: 18 * k, bh: 22 * k, tau, from: k * 84 };
}
const DRIPS = [{ x: -58, period: 4, off: 1.0, k: 1 }, { x: 42, period: 8, off: 1.56, k: 0.72 }];
const letGo = (t) => DRIPS.reduce((s, d) => { const q = dripAt(t, d.period, d.off, d.k); return s + (q.tau >= 0 ? d.k * kick(q.tau, 1.3, 2.6) : 0); }, 0);
const tackRig = (t) => ({ x: 1424, y: 750, squash: -0.02 + 0.055 * cyc(t, 2) - 0.05 * letGo(t), lean: -4 + 2.5 * cyc(t, 1, 0.6), curl: 0.1 * cyc(t, 1, -0.4), sag: 0.35 });
tackRig.rest = { x: 1424, y: 750, squash: 0, lean: -4 };

const poseOf = (r) => ({ body: { squash: r.squash, lean: r.lean, curl: r.curl ?? 0, sag: r.sag ?? 0 } });
// where the middle of a body is (its base, its lean, its height under the squash)
const anchor = (r, h) => { const hc = h * (1 - 0.6 * r.squash); return [r.x + Math.tan(r.lean * RAD) * hc, r.y - hc]; };
// a core does what its body did a moment ago: it lags behind and catches up. Returns its shift from rest.
function lag(rig, t, delay, h, max = 60) {
  const a = anchor(rig(t - delay), h), now = anchor(rig(t), h), r = anchor(rig.rest, h);
  let dx = a[0] - now[0], dy = a[1] - now[1];
  const d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }   // it never leaves the body
  return [now[0] - r[0] + dx, now[1] - r[1] + dy];
}
// a wave running round the outline, planted at the base (the jiggle after a blow)
function ripple(pts, baseY, amp, n, phase) {
  if (Math.abs(amp) < 0.05) return pts;
  const nrm = normalsOf(pts), b = boxOf(pts), N = pts.length;
  return pts.map((p, i) => {
    const w = Math.min(1, Math.max(0, (baseY - p[1]) / (b.h * 0.45))), d = amp * w * Math.sin(TAU * n * i / N + phase);
    return [p[0] + nrm[i][0] * d, p[1] + nrm[i][1] * d];
  });
}
const relax = (q) => q.map((p, i) => { const a = q[(i - 1 + q.length) % q.length], c = q[(i + 1) % q.length]; return [(a[0] + 2 * p[0] + c[0]) / 4, (a[1] + 2 * p[1] + c[1]) / 4]; });

// ------------------------------------------------------------------ the scene
/** Bakes the set once, then `draw(t)` paints any moment of the loop. */
export function makeScene(canvas) {
  const ctx = canvas.getContext('2d');
  const lightAngle = Math.atan2(LIGHT[1], LIGHT[0]);
  const kit = (c) => {
    const setToon = new Toon(c, { width: W, height: H, style: { ...STYLES.clean, wobble: 0.5 }, light: lightAngle });
    const setInk = new Ink(c, { toon: setToon, recipe: cloneRecipe(RECIPES.bgThin) });
    const propToon = new Toon(c, { width: W, height: H, style: { ...STYLES.clean, shading: 'soft', wobble: 0.5 }, light: lightAngle });
    const propInk = new Ink(c, { toon: propToon, recipe: { ...cloneRecipe(RECIPES.disney), width: 2.2 } });
    return {
      drawSet: (parts) => { setInk.begin(0); setInk.drawParts(modelParts({ parts }, { x: 0, y: 0, scale: 1 })); },
      drawProp: (model, [x, y], scale = 1) => { propInk.begin(0); propInk.drawParts(modelParts(model, { x, y, scale, pose: {} })); },
    };
  };
  const outline = (body, r, scale = 1) => {
    const ps = modelParts(body, { x: r.x, y: r.y, scale, pose: poseOf(r) });
    return (ps.find((p) => p.id === 'blob') ?? ps.reduce((a, p) => (p.pts.length > a.pts.length ? p : a))).pts;
  };
  const J = (s, baseY, extra = {}) => ({ ...s.jelly, light: LIGHT, baseY, ...extra });
  const { scrub, tack, tin, kiln } = SLIMES;
  const bead = (s, w, h, top = 0.42) => ({ ...s.body, body: { plan: 'blob', w, h, top, skirt: 'round', wobble: 0, fill: 'body' }, parts: [{ body: true }] });

  // the set never moves: paint it once (in a game this is the background layer)
  const bg = document.createElement('canvas');
  bg.width = W; bg.height = H;
  {
    const c = bg.getContext('2d'), k = kit(c);
    c.fillStyle = '#ece5d4';
    c.fillRect(0, 0, W, H);
    k.drawSet(setParts());
    k.drawProp(JARS, [930, 86]);
    k.drawSet([   // the shop's board, in chalk
      quad('board', 196, 26, 300, 118, '#7d9488', { outline: true, line: '#b89468', lineWeight: 2.4, corners: 6 }),
      ...textParts('ODD JOBS', { x: 222, y: 44, size: 34, weight: 3.2, fill: '#f2efe4' }).map((p) => ({ ...p, outline: false, shade: false, highlight: false })),
      ...[0, 1, 2].map((i) => quad(`chalk${i}`, 224, 96 + i * 13, [210, 150, 180][i], 3, '#e6ebe0', { alpha: 0.75, corners: 1 })),
    ]);
    windowLight(c);
    k.drawSet(clothParts());
    k.drawProp(PLATES, [146, 478]);
    k.drawProp(NUT, [1252, 712]);
    k.drawProp(NUT, [1196, 726], 0.85);
  }
  const { drawProp } = kit(ctx);

  // seeded once: every bubble and spark keeps its place, size and tempo for the whole loop
  const seeded = (seed, n, f) => { const rnd = mulberry32(seed); return Array.from({ length: n }, (_, i) => f(rnd, i)); };
  const RISERS = seeded(5, 22, (r) => ({ u: r(), ph: r(), n: 1 + Math.floor(r() * 3), r: 3 + r() * r() * 15, sway: 4 + r() * 8 }));
  const FOAM = seeded(6, 46, (r) => { const a = r() * TAU, d = Math.sqrt(r()); return { x: 10 + Math.cos(a) * d * 104, y: 8 + Math.sin(a) * d * 30 - (1 - d) * 24, r: 7 + r() * 19 * (1.15 - d), ph: r() * TAU, n: 3 + Math.floor(r() * 4) }; }).sort((p, q) => p.y - q.y);
  const LOOSE = seeded(7, 7, (r) => ({ x: -110 + r() * 260, ph: r(), n: 1 + Math.floor(r() * 2), r: 5 + r() * 7, sway: 10 + r() * 14 }));
  const FRINGE = seeded(8, 12, (r) => ({ u: r(), y: 2 + r() * 10, r: 3 + r() * 6, ph: r() * TAU }));
  const SPARKS = seeded(21, 10, (r) => ({ x: -50 + r() * 110, ph: r(), n: 1 + Math.floor(r() * 3), sway: r() * TAU }));
  const SPECKS = seeded(9, 8, (r) => ({ u: r(), v: r(), r: 2 + r() * 5, ph: r() * TAU }));
  const BEADS = [[1296, 656, 1], [1238, 690, 0.6], [884, 676, 0.7], [1318, 622, 0.45]];
  const SPLASH = [[-1, 150, 46, 20], [1, 140, 38, 16], [1, 215, 70, 12], [-1, 205, 62, 10]];   // side, reach, height, size

  function draw(t) {
    t = wrap(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    ctx.drawImage(bg, 0, 0);
    const rel = t - P1;   // time since Kiln let go of Tin

    // ---- Tin first (Kiln needs its shape), heavy and mirror-bright; it gives a little and rings fast
    const rt = tinRig(t);
    const tinPts = ripple(outline(tin.body, rt, K), rt.y, rel > 0 ? 2.6 * Math.exp(-4 * rel) : 0, 3, -TAU * 3.1 * rel);

    // ---- Kiln, slumped against Tin: its side takes Tin's shape, the rest bulges up
    {
      const r = kilnRig(t);
      let pts = ripple(outline(kiln.body, r, K), r.y, rel > 0 ? 6 * Math.exp(-2.4 * rel) : 0, 2, -TAU * 1.25 * rel);
      // press, relax (so the pressed face runs into the free one without a kink), press again
      pts = pressSide(pts, tinPts, { side: 1, gap: 3 });
      for (let i = 0; i < 5; i++) pts = relax(pts);
      pts = pressSide(pts, tinPts, { side: 1, gap: 2.5 });
      for (let i = 0; i < 2; i++) pts = relax(pts);   // Tin is drawn over it: a pixel of overlap is hidden
      pts = pts.map(([x, y]) => [x, Math.min(y, r.y)]);
      const sh = lag(kilnRig, t, 0.16, 96 * K), drift = [5 * cyc(t, 1, 1), 4 * cyc(t, 2)];
      const coreAt = [kilnRig.rest.x + sh[0] + drift[0], r.y + sh[1] + drift[1]];
      const ember = [coreAt[0] + kiln.ember[0] * K, coreAt[1] + kiln.ember[1] * K];
      const beat = (0.5 + 0.5 * cyc(t, 4, -1)) ** 2;   // the ember's slow pulse
      jellyGround(ctx, pts, J(kiln, r.y, { baseW: 300 * K, baseX: r.x }));
      glowSpill(ctx, { at: [r.x + 10, r.y - 6], r0: 20, r: 350 + 60 * beat, mode: 'screen', squash: [1, 0.36], stops: [[0, 0.3 + 0.2 * beat, '#ffc79a'], [0.5, 0.12 + 0.08 * beat, '#ffb088'], [1, 0, '#ff9a80']] });
      jellyBody(ctx, pts, J(kiln, r.y, {
        lens: kiln.jelly.lens + 0.1 * r.squash,
        inClip: (c) => {
          glowSpill(c, { at: ember, r0: 10, r: 150 + 50 * beat, mode: 'screen', stops: [[0, 0.6 + 0.3 * beat, '#ffe9b0'], [0.35, 0.3 + 0.2 * beat, '#ffbe84'], [1, 0, '#ff9d80']] });
          c.save();   // sparks drifting up from the ember
          c.globalCompositeOperation = 'screen';
          c.fillStyle = '#fff0b8';
          for (const s of SPARKS) {
            const u = frac(s.n * t / T + s.ph);
            c.globalAlpha = (0.9 - u * 0.5) * ss(0, 0.1, u) * (1 - ss(0.8, 1, u));
            c.beginPath(); c.arc(ember[0] + s.x + 7 * Math.sin(TAU * 2 * u + s.sway), ember[1] - 25 - u * 135, 1.5 + (1 - u) * 3.5, 0, TAU); c.fill();
          }
          c.restore();
        },
        core: () => drawProp(kiln.core, coreAt, K),
      }));
      glowSpill(ctx, { at: ember, r0: 2, r: 48 + 26 * beat, mode: 'screen', stops: [[0, 0.4 + 0.35 * beat, '#fff3c8'], [1, 0, '#ffc98a']] });
    }

    {
      const sh = lag(tinRig, t, 0.05, 58 * K), drift = [3 * cyc(t, 2, 2), 2 * cyc(t, 3)];
      jellyGround(ctx, tinPts, J(tin, rt.y, { baseW: 300 * K, baseX: rt.x }));
      jellyBody(ctx, tinPts, J(tin, rt.y, {
        inClip: (c, b) => glowSpill(c, { at: [b.x0 + 40, b.cy + 10], r0: 6, r: 170, mode: 'screen', stops: [[0, 0.75, '#ffa78e'], [0.6, 0.3, '#ffb49c'], [1, 0, '#ffb49c']] }),
        core: () => drawProp(tin.core, [tinRig.rest.x + sh[0] + drift[0], rt.y + sh[1] + drift[1]], K),
      }));
      BEADS.forEach(([x, y, k], i) => {   // the beads it shed tremble with it
        const squash = 0.03 * cyc(t, 20, i * 1.7) + 0.3 * kick(rel - 0.04 * i, 4, 5) + 0.25 * kick(t - LAND[0] - 0.03 * i, 4, 5);
        const pts = outline(bead(tin, 50 * k, 30 * k), { x, y, squash, lean: 0 });
        jellyGround(ctx, pts, J(tin, y, { baseW: 46 * k }));
        jellyBody(ctx, pts, J(tin, y, { lineW: 1.6, shine: [[0.2, 0.6, 0.07, 0.95]], shineIn: 0.16, window: null }));
      });
    }

    // ---- Scrub, flowed round a cup and saucer to wash them
    {
      const r = scrubRig(t);
      const pts = ripple(outline(scrub.body, r, K), r.y, 1.3 + 3 * Math.abs(thud(t, 1)), 3, -TAU * 5 * t / T), b = boxOf(pts);
      const sh = lag(scrubRig, t, 0.1, 110 * K), drift = [8 * cyc(t, 1), 5 * cyc(t, 2, 1)];
      jellyGround(ctx, pts, J(scrub, r.y));
      drawProp(CUP, [398, 634], 1.12);
      jellyBody(ctx, pts, J(scrub, r.y, {
        lens: scrub.jelly.lens + 0.25 * r.squash,
        inClip: (c) => {   // bubbles rising inside: each climbs, swings a little, and starts again at the bottom
          for (const q of RISERS) {
            const u = frac(q.n * t / T + q.ph);
            bubble(c, b.x0 + 46 + q.u * (b.w - 92) + q.sway * Math.sin(TAU * (2 * u + q.ph)), mix(r.y - 16, b.y0 + 30, u), q.r * (0.7 + 0.5 * u), { fillA: 0.1, a: ss(0, 0.08, u) * (1 - ss(0.86, 1, u)) });
          }
        },
        core: () => drawProp(scrub.core, [scrubRig.rest.x + sh[0] + drift[0], r.y + sh[1] + drift[1]], K),
      }));
      // foam: a heap of bubbles riding the crown, a few getting away and popping, a fringe where it wets the counter
      const crown = pts.reduce((a, p) => (p[1] < a[1] ? p : a));
      for (const f of FOAM) bubble(ctx, crown[0] + f.x + 1.2 * cyc(t, f.n, f.ph), crown[1] + f.y + 1.6 * cyc(t, f.n, f.ph + 1.5), f.r * (1 + 0.05 * cyc(t, f.n * 2, f.ph)), { fillA: 0.45, ringA: 0.9 });
      for (const q of LOOSE) {
        const u = frac(q.n * t / T + q.ph);
        bubble(ctx, crown[0] + q.x + q.sway * Math.sin(TAU * (u + q.ph)), crown[1] - 16 - 130 * u, q.r * (0.6 + 0.6 * u), { fillA: 0.2, a: ss(0, 0.12, u) * (1 - ss(0.9, 0.97, u)) });
      }
      for (const f of FRINGE) bubble(ctx, b.x0 + 20 + f.u * (b.w - 20), r.y + f.y, f.r * (1 + 0.12 * cyc(t, 5, f.ph)), { fillA: 0.4 });
    }

    // ---- the splitling: crouch, stretch, fly, land flat and wide, ring down
    {
      const r = kidRig(t);
      const flat = { ...scrub.body, body: { ...scrub.body.body, w: 150, h: 128 } };
      const round = { ...flat, body: { ...flat.body, skirt: 'round' } };
      let pts = outline(flat, r);
      if (r.air > 0) { const q = outline(round, r); pts = pts.map((p, i) => [mix(p[0], q[i][0], r.air), mix(p[1], q[i][1], r.air)]); }   // its foot rounds off in the air
      pts = ripple(pts, r.y, 2.4 * ss(0.1, 0.25, r.tau) * Math.exp(-2.4 * r.tau), 2, -TAU * 1.6 * r.tau);
      const b = boxOf(pts);
      jellyGround(ctx, pts, J(scrub, r.ground, { baseX: r.x, baseW: b.w * (1 - 0.3 * r.air), filmA: 0.5 * (1 - r.air), shadowA: 0.5 - 0.22 * r.air, causticA: 0.6 * (1 - r.air) }));
      const sh = lag(kidRig, t, 0.075, 54, 22);
      jellyBody(ctx, pts, J(scrub, r.y, {
        window: null, lineW: 2, lens: scrub.jelly.lens + 0.22 * r.squash,
        core: () => drawProp(scrub.core, [kidRig.rest.x + sh[0] + 42, kidRig.rest.y + sh[1] + 62 - 54 * (1 - 0.6 * KID_REST) + 4 * cyc(t, 3)], 0.5),
      }));
      // what each landing throws off: beads fly out, sit, then run back in
      HOPS.forEach((h, i) => {
        const tau = t - LAND[i];
        if (tau <= 0 || tau > 1.85) return;
        for (const [side, reach, peak, size] of SPLASH) {
          const u = Math.min(1, tau / 0.4), back = ss(1.0, 1.8, tau);
          const x = h.to[0] + side * mix(mix(46, reach, u), 50, back), y = h.to[1] - 5 - 4 * peak * u * (1 - u);
          const w = size * ss(0, 0.06, tau) * (1 - back);
          if (w < 3) continue;
          const q = outline(bead(scrub, w, w * 0.8, 0.6), { x, y, squash: u < 1 ? -0.35 * (1 - u) : 0.45 * ring(tau - 0.4, 3.4, 5), lean: side * 14 * (1 - u) });
          if (u >= 1) jellyGround(ctx, q, J(scrub, y, { filmA: 0 }));
          jellyBody(ctx, q, J(scrub, y, { window: null, lineW: 1.4, shine: [[0.2, 0.6, 0.08, 0.95]], shineIn: 0.18 }));
        }
      });
    }

    // ---- Tack, at the counter's edge and going over it
    {
      const r = tackRig(t);
      const drips = DRIPS.map((d) => ({ ...d, ...dripAt(t, d.period, d.off, d.k) }));
      const body = { ...tack.body, parts: [{ body: true },
        // the strand at its crown swings late, behind the lean
        { id: 'strand', on: { point: 'top' }, fill: 'body', merge: { op: 'union', radius: 8 }, shape: { type: 'noodle', params: { len: 74 + 6 * cyc(t, 2, -1), bend: 0.8 + 0.12 * cyc(t, 1, -0.5), r: 11, r1: 4 }, at: [14, -14], rot: -62 + 9 * cyc(t, 1, -0.7) } },
        ...drips.flatMap((d, i) => [
          { id: `drip${i}`, fill: 'body', merge: { op: 'union', radius: 16 }, shape: { type: 'capsule', params: { w: d.len + 8, h: Math.max(4, d.thick) }, at: [d.x, d.len / 2 - 4], rot: 90 } },
          { id: `bead${i}`, fill: 'body', merge: { op: 'union', radius: 6 }, shape: { type: 'ellipse', params: { w: d.bw, h: d.bh }, at: [d.x, d.len] } }]),
      ] };
      const pts = outline(body, r, K), b = boxOf(pts);
      const sh = lag(tackRig, t, 0.22, 130 * K), slow = lag(tackRig, t, 0.4, 96 * K), drift = [6 * cyc(t, 1, 2), 7 * cyc(t, 1, 0.4)];
      jellyGround(ctx, pts, J(tack, r.y, { baseW: 236 * K, baseX: r.x }));
      drawProp(tack.inside, [tackRig.rest.x + slow[0] - drift[0] * 0.6, r.y + slow[1] + drift[1] * 0.5], K);
      jellyBody(ctx, pts, J(tack, r.y, {
        lens: tack.jelly.lens + 0.25 * r.squash,
        inClip: (c) => {   // a few small air bubbles held in the sap: they hardly move
          for (const q of SPECKS) bubble(c, b.x0 + 50 + q.u * (b.w - 100) + 2 * cyc(t, 1, q.ph), r.y - 50 - q.v * 190 + 3 * cyc(t, 1, q.ph + 1), q.r, { fillA: 0.25, ring: '#fff3cc', shade: '#c9872f' });
        },
        core: () => drawProp(tack.core, [tackRig.rest.x + sh[0] + drift[0], r.y + sh[1] + drift[1]], K),
      }));
      // the beads that let go, on their way down
      for (const d of drips) {
        if (d.tau < 0) continue;
        const y = r.y + (d.from - 4) * K + 0.5 * 1700 * d.tau * d.tau;
        if (y > H + 60) continue;
        const q = outline(bead(tack, 30 * d.k, 40 * d.k * (1 + 1.6 * d.tau), 0.9), { x: r.x + d.x * K, y: y + 22 * d.k, squash: 0, lean: 0 });
        jellyBody(ctx, q, J(tack, y + 22 * d.k, { lineW: 1.6, shine: [[0.3, 0.7, 0.07, 0.9]], shineIn: 0.16 }));
      }
    }
  }
  return { draw };
}

/** The still: one moment of the loop. */
export async function draw(canvas, t = STILL) { makeScene(canvas).draw(t); }
