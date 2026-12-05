// The frame: a corner of the shop counter and four slimes on it, 1600 x 900.
// The set, the cup, the plates, the cores and every outline are Toon Lab
// data drawn with its Ink; the see-through bodies are the custom jelly pass
// (jelly.js) painted over them. SKETCH tier.

import { Toon, Ink, RECIPES, STYLES, cloneRecipe, modelParts, glowSpill, textParts } from '../../../../exploring-2d-graphics/src/toon/index.js';
import { mulberry32 } from '../../../../exploring-2d-graphics/src/toon/random.js';
import { SLIMES, LIGHT, CUP, PLATES, JARS, NUT } from './slimes.js';
import { jellyGround, jellyBody, bubble, pressSide, boxOf } from './jelly.js';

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

// ------------------------------------------------------------------ the frame
export async function draw(canvas) {
  const ctx = canvas.getContext('2d');
  const lightAngle = Math.atan2(LIGHT[1], LIGHT[0]);
  const setToon = new Toon(ctx, { width: W, height: H, style: { ...STYLES.clean, wobble: 0.5 }, light: lightAngle });
  const setInk = new Ink(ctx, { toon: setToon, recipe: cloneRecipe(RECIPES.bgThin) });
  const propToon = new Toon(ctx, { width: W, height: H, style: { ...STYLES.clean, shading: 'soft', wobble: 0.5 }, light: lightAngle });
  const propInk = new Ink(ctx, { toon: propToon, recipe: { ...cloneRecipe(RECIPES.disney), width: 2.2 } });
  const drawSet = (parts) => { setInk.begin(0); setInk.drawParts(modelParts({ parts }, { x: 0, y: 0, scale: 1 })); };
  const drawProp = (model, [x, y], scale = 1) => { propInk.begin(0); const ps = modelParts(model, { x, y, scale, pose: {} }); propInk.drawParts(ps); return ps; };
  const outline = (s, at = s.at, scale = 1) => {
    const ps = modelParts(s.body, { x: at[0], y: at[1], scale, pose: s.pose ?? {} });
    return (ps.find((p) => p.id === 'blob') ?? ps.reduce((a, p) => (p.pts.length > a.pts.length ? p : a))).pts;
  };
  const J = (s, extra = {}) => ({ ...s.jelly, light: LIGHT, baseY: s.at[1], ...extra });

  ctx.fillStyle = '#ece5d4';
  ctx.fillRect(0, 0, W, H);
  drawSet(setParts());
  drawProp(JARS, [930, 86]);
  // the shop's board, in chalk
  drawSet([
    quad('board', 196, 26, 300, 118, '#7d9488', { outline: true, line: '#b89468', lineWeight: 2.4, corners: 6 }),
    ...textParts('ODD JOBS', { x: 222, y: 44, size: 34, weight: 3.2, fill: '#f2efe4' }).map((p) => ({ ...p, outline: false, shade: false, highlight: false })),
    ...[0, 1, 2].map((i) => quad(`chalk${i}`, 224, 96 + i * 13, [210, 150, 180][i], 3, '#e6ebe0', { alpha: 0.75, corners: 1 })),
  ]);
  windowLight(ctx);
  drawSet(clothParts());
  drawProp(PLATES, [146, 478]);
  drawProp(NUT, [1252, 712]);
  drawProp(NUT, [1196, 726], 0.85);

  const { scrub, tack, tin, kiln } = SLIMES;
  const K = 1.22;   // the slimes' size on this counter
  const tinPts = outline(tin, tin.at, K);

  // ---- Kiln, slumped against Tin: its side takes Tin's shape, the rest bulges
  {
    // press, relax the outline (so the pressed face runs into the free one without a kink), press again
    const relax = (q) => q.map((p, i) => { const a = q[(i - 1 + q.length) % q.length], c = q[(i + 1) % q.length]; return [(a[0] + 2 * p[0] + c[0]) / 4, (a[1] + 2 * p[1] + c[1]) / 4]; });
    let pts = pressSide(outline(kiln, kiln.at, K), tinPts, { side: 1, gap: 3 });
    for (let i = 0; i < 5; i++) pts = relax(pts);
    pts = pressSide(pts, tinPts, { side: 1, gap: 2.5 }).map(([x, y]) => [x, Math.min(y, kiln.at[1])]);
    for (let i = 0; i < 2; i++) pts = relax(pts);   // Tin is drawn over it: a pixel of overlap is hidden
    pts = pts.map(([x, y]) => [x, Math.min(y, kiln.at[1])]);
    const ember = [kiln.at[0] + kiln.ember[0] * K, kiln.at[1] + kiln.ember[1] * K];
    jellyGround(ctx, pts, J(kiln, { baseW: 300 * K, baseX: kiln.at[0] }));
    // the ember's light on the counter round it
    glowSpill(ctx, { at: [kiln.at[0] + 10, kiln.at[1] - 6], r0: 20, r: 380, mode: 'screen', squash: [1, 0.36], stops: [[0, 0.4, '#ffc79a'], [0.5, 0.16, '#ffb088'], [1, 0, '#ff9a80']] });
    const rnd = mulberry32(21);
    jellyBody(ctx, pts, J(kiln, {
      inClip: (c) => {
        glowSpill(c, { at: ember, r0: 10, r: 170, mode: 'screen', stops: [[0, 0.75, '#ffe9b0'], [0.35, 0.4, '#ffbe84'], [1, 0, '#ff9d80']] });
        // sparks drifting up from the ember
        c.save();
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < 9; i++) {
          const u = rnd(), x = ember[0] - 50 + rnd() * 110, y = ember[1] - 30 - u * 120, r = 1.5 + (1 - u) * 3.5;
          c.globalAlpha = 0.9 - u * 0.5; c.fillStyle = '#fff0b8';
          c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      },
      core: () => drawProp(kiln.core, kiln.at, K),
    }));
    glowSpill(ctx, { at: ember, r0: 2, r: 60, mode: 'screen', stops: [[0, 0.55, '#fff3c8'], [1, 0, '#ffc98a']] });
  }

  // ---- Tin, heavy and mirror-bright: it does not wet the counter, it beads
  {
    jellyGround(ctx, tinPts, J(tin, { baseW: 300 * K }));
    jellyBody(ctx, tinPts, J(tin, {
      inClip: (c, b) => glowSpill(c, { at: [b.x0 + 40, b.cy + 10], r0: 6, r: 170, mode: 'screen', stops: [[0, 0.75, '#ffa78e'], [0.6, 0.3, '#ffb49c'], [1, 0, '#ffb49c']] }),
      core: () => drawProp(tin.core, tin.at, K),
    }));
    for (const [x, y, k] of [[1296, 656, 1], [1238, 690, 0.6], [884, 676, 0.7], [1318, 622, 0.45]]) {
      const bead = { ...tin, at: [x, y], pose: {}, body: { ...tin.body, body: { ...tin.body.body, w: 50 * k, h: 30 * k } } };
      const pts = outline(bead);
      jellyGround(ctx, pts, J(bead, { baseW: 46 * k }));
      jellyBody(ctx, pts, J(bead, { lineW: 1.6, shine: [[0.2, 0.6, 0.07, 0.95]], shineIn: 0.16, window: null }));
    }
  }

  // ---- Scrub, flowed round a cup and saucer to wash them
  {
    const pts = outline(scrub, scrub.at, K), b = boxOf(pts);
    jellyGround(ctx, pts, J(scrub));
    drawProp(CUP, [scrub.at[0] + 62, scrub.at[1] - 12], 1.12);
    const rnd = mulberry32(5);
    jellyBody(ctx, pts, J(scrub, {
      inClip: (c) => {   // bubbles rising inside
        for (let i = 0; i < 20; i++) bubble(c, b.x0 + 46 + rnd() * (b.w - 92), b.y0 + 56 + rnd() * (b.h - 100), 3 + rnd() * rnd() * 16, { fillA: 0.1 });
      },
      core: () => drawProp(scrub.core, scrub.at, K),
    }));
    // foam: a heap of bubbles on the crown, a few getting away, a fringe where it wets the counter
    const crown = pts.reduce((a, p) => (p[1] < a[1] ? p : a));
    const foam = [];
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
      foam.push([crown[0] + 10 + Math.cos(a) * d * 104, crown[1] + 8 + Math.sin(a) * d * 30 - (1 - d) * 24, 7 + rnd() * 19 * (1.15 - d)]);
    }
    foam.sort((p, q) => p[1] - q[1]);
    for (const [x, y, r] of foam) bubble(ctx, x, y, r, { fillA: 0.45, ringA: 0.9 });
    for (const [dx, dy, r] of [[122, -50, 11], [150, -96, 7], [-96, -66, 8], [176, -30, 5], [60, -92, 5]]) bubble(ctx, crown[0] + dx, crown[1] + dy, r, { fillA: 0.2 });
    for (let i = 0; i < 12; i++) bubble(ctx, b.x0 + 20 + rnd() * (b.w - 20), scrub.at[1] + 2 + rnd() * 10, 3 + rnd() * 6, { fillA: 0.4 });
  }

  // ---- a Scrub splitling, squashed flat as it lands from a hop
  {
    const kid = { ...scrub, at: [662, 736], pose: { body: { squash: 0.62, lean: -5, sag: 0.4 } }, body: { ...scrub.body, body: { ...scrub.body.body, w: 150, h: 128 } } };
    const pts = outline(kid);
    jellyGround(ctx, pts, J(kid, { shadowA: 0.5 }));
    jellyBody(ctx, pts, J(kid, { window: null, lineW: 2, core: () => drawProp(scrub.core, [kid.at[0] + 44, kid.at[1] + 24], 0.5) }));
    // what the landing threw off
    for (const [dx, dy, w] of [[-128, -6, 20], [126, -2, 16], [150, -40, 12], [-150, -44, 10]]) {
      const drop = { ...scrub, at: [kid.at[0] + dx, kid.at[1] + dy], pose: {}, body: { ...scrub.body, body: { plan: 'blob', w, h: w * 0.8, top: 0.6, skirt: 'round', wobble: 0, fill: 'body' } } };
      const q = outline(drop);
      if (dy > -20) jellyGround(ctx, q, J(drop, { filmA: 0 }));
      jellyBody(ctx, q, J(drop, { window: null, lineW: 1.4, shine: [[0.2, 0.6, 0.08, 0.95]], shineIn: 0.18 }));
    }
    bubble(ctx, kid.at[0] - 30, kid.at[1] - 78, 6, { fillA: 0.3 });
    bubble(ctx, kid.at[0] + 8, kid.at[1] - 96, 4, { fillA: 0.3 });
  }

  // ---- Tack, at the counter's edge and going over it
  {
    const pts = outline(tack, tack.at, K);
    jellyGround(ctx, pts, J(tack, { baseW: 236 * K }));
    drawProp(tack.inside, tack.at, K);
    const b = boxOf(pts), rnd = mulberry32(9);
    jellyBody(ctx, pts, J(tack, {
      inClip: (c) => {   // a few small air bubbles held in the sap
        for (let i = 0; i < 8; i++) bubble(c, b.x0 + 50 + rnd() * (b.w - 100), tack.at[1] - 50 - rnd() * 190, 2 + rnd() * 5, { fillA: 0.25, ring: '#fff3cc', shade: '#c9872f' });
      },
      core: () => drawProp(tack.core, tack.at, K),
    }));
    // one drop already on its way down
    const drop = { ...tack, at: [tack.at[0] - 70, 892], pose: {}, body: { ...tack.body, body: { plan: 'blob', w: 22, h: 30, top: 0.9, skirt: 'round', wobble: 0, fill: 'body' }, parts: [{ body: true }] } };
    jellyBody(ctx, outline(drop), J(drop, { lineW: 1.6, shine: [[0.3, 0.7, 0.07, 0.9]], shineIn: 0.16 }));
  }
}
