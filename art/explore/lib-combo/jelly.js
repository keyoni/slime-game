// Jelly: ONE painter for a soft see-through body (custom, beside the Toon Lab;
// the candidate to move into it). Data in, drawing out:
//
//   a silhouette (a closed list of [x, y], from any library shape or union)
//   + a material (a plain object, see JELLIES: colours and a few strengths)
//   + where its mass sits (`frame`, optional) -> paint on the canvas.
//
// It is merged from two explorations. From "see-through jelly" (A): the paint.
// What is already on the canvas behind the body is redrawn magnified inside
// it (a lens, harder in a ring at the rim), tinted, then given a soft form
// shadow, the light leaving low on the far side, a crisp wet streak that
// follows the outline, and a thin line in the gel's own deep colour. From
// "built from behaviour" (C): one silhouette of any shape (unions of domes,
// sausages and drops, not just a dome), a `frame` so the paint sits on the
// mass and not on the bounding box, and the quicksilver mirror.
//
// New here: no per-pixel loop and no full-size blur. The one copy of what is
// behind a body is a region copy into a shared scratch canvas; soft things
// are radial gradients; the form shadow is made at quarter size. So a body
// costs a few fills. Also new: `lights` (a glow inside the gel, e.g. an
// ember), `alpha` (a body fading in or out), `pressPair` (two bodies meeting
// at a shared wall), and a mirror whose bands are hard stops bent round the
// frame (no ragged edge, and they stay put when a bead fuses in).
//
// Pure: the same pts + material + options always paint the same. No time, no
// randomness in here; motion is the caller's (a silhouette per moment).
// Assumes the context has no transform (canvas pixels = drawing units).

import { fillRibbon } from '../../../../exploring-2d-graphics/src/toon/brush.js';

const TAU = Math.PI * 2;
const norm = ([x, y]) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Toward the light, in screen space (the window, up and to the left). */
export const LIGHT = [-0.55, -0.83];

/**
 * The materials, one per slime kind. All plain data.
 *   tint (multiplied over what shows through), tintA; milk + milkA (cloudiness, thicker at the rim);
 *   deep (form shadow, rim, line), formA, rimA; glow + exitA (light leaving on the far side), backA;
 *   sheenA; shine [[from, to, width, alpha]] (shares of the lit run of the outline; widths in body sizes);
 *   shineIn, litThr; window [u, v, size, alpha] (the window mirrored in the wet skin);
 *   lens, rimLens, ring (how much the picture behind is magnified, and in the rim ring);
 *   line, lineW; shadow + shadowA, caustic + causticA, filmA (what it leaves on the ground);
 *   mirror { amount, horizon, bend, bands [[heights above the horizon, colour]] } (quicksilver).
 */
export const JELLIES = {
  // soapy water: the clearest, a little milky, cool
  scrub: { tint: '#cfeafa', milk: '#e2f3ff', milkA: 0.32, deep: '#5c9fd6', glow: '#f4fcff', caustic: '#f4fbff', shadow: '#9fb6cc', shadowA: 0.42,
    lens: 1.12, formA: 0.34, rimA: 0.46, exitA: 0.6, sheenA: 0.5, lineW: 2.4, window: [0.26, 0.3, 0.1, 0.55],
    shine: [[0.12, 0.5, 0.026, 0.9], [0.58, 0.63, 0.03, 0.9]] },
  // sap: deep amber, clear, the light pools in it
  tack: { tint: '#ffd98c', milk: '#ffe9b8', milkA: 0.16, deep: '#c9872f', glow: '#fff1b8', caustic: '#ffe9a8', shadow: '#b9864a', shadowA: 0.45,
    lens: 1.16, formA: 0.5, rimA: 0.5, exitA: 0.85, sheenA: 0.3, lineW: 2.4, litThr: 0.6, shineIn: 0.09,
    shine: [[0.3, 0.95, 0.03, 0.8], [0.14, 0.2, 0.034, 0.8]] },
  // quicksilver: a mirror, not a window. Sky, a hard dark horizon, the warm counter underneath
  tin: { tint: '#eef1f6', milk: '#eef1f6', milkA: 0.05, deep: '#586280', glow: '#ffffff', caustic: '#ffffff', shadow: '#4c4f63', shadowA: 0.8, causticA: 0.12, filmA: 0,
    lens: 1, formA: 0.36, rimA: 0.3, exitA: 0.16, sheenA: 0.3, backA: 0.9, lineW: 2.6, line: '#4f5874', shineIn: 0.1, window: [0.17, 0.3, 0.2, 0.95],
    mirror: { amount: 0.97, horizon: 0.4, bend: 1.15,
      bands: [[-0.7, '#a98960'], [-0.4, '#c9ab82'], [-0.25, '#dcc199'], [-0.245, '#b79a72'], [-0.225, '#b79a72'], [-0.22, '#e3caa2'], [-0.09, '#ecd8b6'],
        [-0.085, '#414a66'], [0.02, '#566080'], [0.025, '#9ea9c0'], [0.1, '#d3dae6'], [0.24, '#f1f4f8'], [0.8, '#ffffff']] },
    shine: [[0.05, 0.8, 0.034, 0.95], [0.86, 0.9, 0.04, 0.95]] },
  // warm glass: thicker and cloudier, lit from inside by its ember (pass `lights`)
  kiln: { tint: '#ffb9a6', milk: '#ffb8a2', milkA: 0.2, deep: '#c9523f', glow: '#ffe3b0', caustic: '#ffe0c0', shadow: '#b9705f', shadowA: 0.42,
    lens: 1.1, formA: 0.46, rimA: 0.46, exitA: 0.55, sheenA: 0.36, lineW: 2.3,
    shine: [[0.25, 0.62, 0.03, 0.85], [0.72, 0.77, 0.034, 0.85]] },
};

// ------------------------------------------------------------------ geometry

export function tracePts(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

export function boxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/** Outward unit normals of a closed outline. */
export function normalsOf(pts) {
  let area = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1;
  return pts.map((_, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    return norm([(b[1] - a[1]) * s, -(b[0] - a[0]) * s]);
  });
}

/** x of an outline's flank at height y: its leftmost (side -1) or rightmost (+1) crossing, or null. */
export function flankX(pts, y, side = 1) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if ((a[1] > y) === (b[1] > y)) continue;
    const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
    if (best === null || (side > 0 ? x > best : x < best)) best = x;
  }
  return best;
}

/** y of an outline at x: its top (side -1) or bottom (+1) crossing, or null. */
export function edgeY(pts, x, side = -1) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if ((a[0] > x) === (b[0] > x)) continue;
    const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    if (best === null || (side > 0 ? y > best : y < best)) best = y;
  }
  return best;
}

// Where the body's mass sits. `frame: { cx, base, w, h }` (any of them) when the silhouette is more
// than its mass (a drape, a thread, a fused bead); otherwise the bounding box.
function geo(pts, o) {
  const b = boxOf(pts), f = o.frame ?? {};
  const base = f.base ?? o.baseY ?? b.y1;
  const w = f.w ?? b.w, h = f.h ?? Math.max(4, base - b.y0), cx = f.cx ?? b.cx;
  return { b, cx, base, w, h, top: base - h, cy: base - h * 0.42, s: Math.sqrt(w * h) };
}

// ------------------------------------------------------------------ small paint tools

const scratch = new Map();
// a copy of the part of the canvas a body covers, in a scratch canvas that is reused (never the whole frame)
function grab(ctx, name, b, pad) {
  const cv = ctx.canvas;
  const x = Math.max(0, Math.floor(b.x0 - pad)), y = Math.max(0, Math.floor(b.y0 - pad));
  const w = Math.max(1, Math.min(cv.width, Math.ceil(b.x1 + pad)) - x), h = Math.max(1, Math.min(cv.height, Math.ceil(b.y1 + pad)) - y);
  let c = scratch.get(name);
  if (!c) { c = document.createElement('canvas'); c.width = 64; c.height = 64; scratch.set(name, c); }
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
  const sc = c.getContext('2d');
  sc.globalCompositeOperation = 'copy';
  sc.drawImage(cv, x, y, w, h, 0, 0, w, h);
  return { c, x, y, w, h };
}

function rgba(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${clamp(a).toFixed(3)})`;
}

/** A soft elliptical patch (a radial gradient: the cheap stand-in for a blurred ellipse). */
export function spot(ctx, x, y, rx, ry, color, a, { op = 'source-over', core = 0.2, rot = 0 } = {}) {
  if (a <= 0.004 || rx < 0.5 || ry < 0.5) return;
  ctx.save();
  ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * core, 0, 0, rx);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(0.5, rgba(color, a * 0.5)); g.addColorStop(0.8, rgba(color, a * 0.12)); g.addColorStop(1, rgba(color, 0));
  ctx.globalCompositeOperation = op; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}

// the longest run of outline points whose normal faces `dir` more than `thr`, inset by d px
function facingRun(pts, nrm, dir, thr, d) {
  const n = pts.length, on = nrm.map((m) => m[0] * dir[0] + m[1] * dir[1] > thr);
  let start = on.findIndex((v) => !v);
  if (start < 0) start = 0;
  const runs = [];
  let cur = null;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    if (on[i]) { (cur ??= []).push([pts[i][0] - nrm[i][0] * d, pts[i][1] - nrm[i][1] * d]); } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs.sort((a, b) => b.length - a.length)[0] ?? [];
}

function strokeRun(ctx, run, from, to) {
  const a = Math.floor(run.length * from), b = Math.max(a + 1, Math.ceil(run.length * to));
  const seg = run.slice(a, b + 1);
  if (seg.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(seg[0][0], seg[0][1]);
  for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i][0], seg[i][1]);
  ctx.stroke();
}

// ------------------------------------------------------------------ the painter

/**
 * What a body leaves on the surface under it: a wet film, a shadow in the gel's own colour thrown away
 * from the light, and the light it gathered landing inside that shadow. Paint it BEFORE the body.
 * o: { frame, x, y, w (the foot, if not the frame's), air: 0..1 (how far off the ground), light }
 */
export function jellyGround(ctx, pts, mat, o = {}) {
  const g = geo(pts, o), L = norm(o.light ?? LIGHT);
  const air = clamp(o.air ?? 0), k = 1 - 0.38 * air;
  const x = o.x ?? g.cx, y = o.y ?? g.base, w = (o.w ?? g.w) * k, s = g.s;
  const film = (mat.filmA ?? 0.5) * (1 - air);
  if (film > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = film; ctx.fillStyle = mat.tint;
    ctx.beginPath(); ctx.ellipse(x, y + 1, w * 0.56, w * 0.075, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  spot(ctx, x - L[0] * s * 0.2, y + 4, w * 0.68, w * 0.16, mat.shadow ?? mat.deep, (mat.shadowA ?? 0.5) * (1 - 0.5 * air), { op: 'multiply', core: 0.5 });
  spot(ctx, x - L[0] * s * 0.34, y + 7, w * 0.32, w * 0.065, mat.caustic ?? '#fff6e0', (mat.causticA ?? 0.6) * (1 - air), { op: 'screen' });
}

/**
 * The gel: everything under the highlights. o: { frame: { cx, base, w, h }, light,
 *   lights: [{ at: [x, y], r, color, a, squash }] (a glow inside the body, clipped to it) }
 * Draw solid things caught inside BEFORE this (they are bent and tinted with the rest); draw the
 * core between jellyGel and jellyShine (crisp, under the wet skin).
 */
export function jellyGel(ctx, pts, mat, o = {}) {
  if (pts.length < 3) return;
  const { b, cx, cy, base, w, h, s } = geo(pts, o);
  const L = norm(o.light ?? LIGHT);
  const path = () => { ctx.beginPath(); tracePts(ctx, pts); };
  const mir = mat.mirror;

  ctx.save();
  path(); ctx.clip();

  // the lens: what is behind, magnified about the middle of the mass; harder in a ring at the rim
  if (!(mir && mir.amount >= 0.9)) {
    const snap = grab(ctx, 'snap', b, 6);
    const lens = mat.lens ?? 1.1;
    const through = (k, lift) => {
      ctx.save();
      ctx.translate(cx, cy + lift); ctx.scale(k, k * 0.97); ctx.translate(-cx, -cy);
      ctx.drawImage(snap.c, 0, 0, snap.w, snap.h, snap.x, snap.y, snap.w, snap.h);
      ctx.restore();
    };
    through(lens, 0);
    const kr = mat.ring ?? 0.8, bx = b.cx, by = b.cy;
    ctx.save();
    ctx.beginPath(); tracePts(ctx, pts); tracePts(ctx, pts.map(([x, y]) => [bx + (x - bx) * kr, by + (y - by) * kr])); ctx.clip('evenodd');
    ctx.globalAlpha = 0.85;
    through(mat.rimLens ?? lens * 1.22, -s * 0.02);
    ctx.restore();
  }

  // quicksilver: hard bands (floor, a dark horizon, sky) bent round the frame, not round the outline,
  // so a bead fusing in does not move them
  if (mir) {
    const D = w * (mir.bend ?? 1.2), yc = base - h * (mir.horizon ?? 0.42) + D, lo = -0.7, hi = 0.8;
    const g = ctx.createRadialGradient(cx, yc, Math.max(1, D + lo * h), cx, yc, D + hi * h);
    for (const [u, c] of mir.bands) g.addColorStop(clamp((u - lo) / (hi - lo)), c);
    ctx.globalAlpha = mir.amount; ctx.fillStyle = g;
    ctx.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
    ctx.globalAlpha = 1;
  }

  // the gel's colour, then a thin milky veil (thicker toward the rim)
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = mat.tint; ctx.globalAlpha = mat.tintA ?? 1;
  ctx.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const R = Math.max(w, h) * 0.62, ma = mat.milkA ?? 0.25;
  const veil = ctx.createRadialGradient(cx, cy + s * 0.08, R * 0.15, cx, cy, R);
  veil.addColorStop(0, rgba(mat.milk, ma * 0.35)); veil.addColorStop(0.7, rgba(mat.milk, ma * 0.8)); veil.addColorStop(1, rgba(mat.milk, ma * 1.9));
  ctx.fillStyle = veil;
  ctx.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);

  // the form shadow (the body minus itself nudged toward the light) and a soft dark all round the rim,
  // made at quarter size: that is where the softness comes from, and why it is cheap
  const q = 0.25, pad = 12, lw = Math.ceil((b.w + pad * 2) * q), lh = Math.ceil((b.h + pad * 2) * q);
  let low = scratch.get('low');
  if (!low) { low = document.createElement('canvas'); low.width = 128; low.height = 128; scratch.set('low', low); }
  if (low.width < lw || low.height < lh) { low.width = Math.max(low.width, lw); low.height = Math.max(low.height, lh); }
  const lc = low.getContext('2d');
  lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.filter = 'none';
  lc.clearRect(0, 0, low.width, low.height);   // all of it: smoothing may read past the part used, and a frame must not depend on the last one
  const lowPath = (dx = 0, dy = 0) => { lc.setTransform(q, 0, 0, q, (pad - b.x0 + dx) * q, (pad - b.y0 + dy) * q); lc.beginPath(); tracePts(lc, pts); };
  lc.fillStyle = mat.deep; lc.globalAlpha = mat.formA ?? 0.5;
  lowPath(); lc.fill();
  lc.globalCompositeOperation = 'destination-out'; lc.globalAlpha = 1;
  lc.filter = `blur(${Math.max(0.6, s * 0.06 * q).toFixed(2)}px)`;
  lowPath(L[0] * s * 0.13, L[1] * s * 0.13); lc.fill();
  lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = mat.rimA ?? 0.35;
  lc.filter = `blur(${Math.max(0.5, s * 0.035 * q).toFixed(2)}px)`;
  lc.strokeStyle = mat.deep; lc.lineWidth = s * 0.07;
  lowPath(); lc.stroke();
  lc.filter = 'none';
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(low, 0, 0, lw, lh, b.x0 - pad, b.y0 - pad, lw / q, lh / q);

  // the light leaving the body again: a glowing band low on the far side
  spot(ctx, cx - L[0] * w * 0.2, base - h * 0.2, w * 0.42, h * 0.25, mat.glow, mat.exitA ?? 0.6, { op: 'screen', rot: -0.25 });
  // lights inside it
  for (const l of o.lights ?? []) spot(ctx, l.at[0], l.at[1], l.r, l.r * (l.squash ?? 1), l.color, l.a, { op: 'screen', core: l.core ?? 0.1 });
  ctx.restore();
}

/** The wet skin: sheen, back rim light, the crisp streak, the window, then the line. Same options as jellyGel. */
export function jellyShine(ctx, pts, mat, o = {}) {
  if (pts.length < 3) return;
  const { cx, base, w, h, top, s } = geo(pts, o);
  const L = norm(o.light ?? LIGHT), nrm = normalsOf(pts);
  ctx.save();
  ctx.beginPath(); tracePts(ctx, pts); ctx.clip();
  spot(ctx, cx + L[0] * w * 0.2, top + h * 0.3, w * 0.28, h * 0.2, '#ffffff', mat.sheenA ?? 0.4, { op: 'screen', rot: -0.5 });
  // back rim light: a thin bright line just inside the far edge
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = mat.glow; ctx.globalAlpha = mat.backA ?? 0.7; ctx.lineWidth = Math.max(1, s * 0.014);
  strokeRun(ctx, facingRun(pts, nrm, [-L[0], -L[1] * 0.4], 0.5, s * 0.022), 0.08, 0.92);
  // the wet streak: crisp, following the outline on the lit side
  ctx.globalCompositeOperation = 'source-over';
  const lit = facingRun(pts, nrm, L, mat.litThr ?? 0.72, s * (o.shineIn ?? mat.shineIn ?? 0.075));
  ctx.strokeStyle = '#ffffff';
  for (const [from, to, sw, a] of o.shine ?? mat.shine ?? [[0.2, 0.7, 0.03, 0.85], [0.82, 0.86, 0.03, 0.85]]) {
    ctx.globalAlpha = a; ctx.lineWidth = Math.max(1.2, s * sw);
    strokeRun(ctx, lit, from, to);
  }
  // the window, seen in the wet skin: four small skewed panes
  const win = o.window === undefined ? mat.window : o.window;
  if (win) {
    const [u, v, k, a] = win, d = s * k;
    ctx.globalAlpha = a; ctx.fillStyle = '#ffffff';
    ctx.transform(1, 0.2, -0.28, 1, cx - w / 2 + w * u, top + h * v);
    for (const i of [0, 1]) for (const j of [0, 1]) { ctx.beginPath(); ctx.roundRect((i - 1) * d * 0.56 + 1, (j - 1) * d * 0.46 + 1, d * 0.5, d * 0.4, d * 0.08); ctx.fill(); }
  }
  ctx.restore();
  // the line: the gel's own deep colour, thin toward the light, heavier away from it
  const base0 = o.lineW ?? mat.lineW ?? 2.2;
  if (base0 > 0) {
    const widths = nrm.map((m) => base0 * (0.55 + 1.15 * Math.max(0, -(m[0] * L[0] + m[1] * L[1]))));
    fillRibbon(ctx, pts, widths, { color: mat.line ?? mat.deep, closed: true, alpha: 0.82 });
  }
}

/** A whole body. o as jellyGel, plus `alpha` (0..1: a body melting in or out of the picture). */
export function jellyBody(ctx, pts, mat, o = {}) {
  const a = o.alpha ?? 1;
  if (pts.length < 3 || a <= 0.01) return;
  const keep = a < 1 ? grab(ctx, 'fade', boxOf(pts), 8) : null;
  jellyGel(ctx, pts, mat, o);
  jellyShine(ctx, pts, mat, o);
  if (keep) { ctx.save(); ctx.globalAlpha = 1 - a; ctx.drawImage(keep.c, 0, 0, keep.w, keep.h, keep.x, keep.y, keep.w, keep.h); ctx.restore(); }
}

// ------------------------------------------------------------------ bubbles, specks

/** A soap bubble: a thin ring, a window of light; `fillA` near 1 makes it a sud. */
export function bubble(ctx, x, y, r, o = {}) {
  const A = o.a ?? 1;
  if (A < 0.02 || r < 0.6) return;
  ctx.save();
  ctx.globalAlpha = A * (o.fillA ?? 0.14);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = A * (o.ringA ?? 0.75);
  ctx.strokeStyle = o.ring ?? '#ffffff';
  ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.globalAlpha = A * (o.shadeA ?? 0.45);
  ctx.strokeStyle = o.shade ?? '#7fb0d8';
  ctx.lineWidth = Math.max(0.8, r * 0.1);
  ctx.beginPath(); ctx.arc(x, y, r * 0.98, 0.2, 1.7); ctx.stroke();
  ctx.globalAlpha = A * 0.95;
  ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  ctx.restore();
}

/** Small hard wet highlights: [x, y, rx, ry, rot]. */
export function specs(ctx, list, alpha = 0.92) {
  ctx.save(); ctx.fillStyle = '#fff'; ctx.globalAlpha = alpha;
  for (const [x, y, rx, ry = rx, rot = 0] of list) { if (rx < 0.3) continue; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ------------------------------------------------------------------ contact

// Where an outline meets a wall the clamp leaves a hard corner; a soft body rounds it. Smooths only
// the points near where `hit` changes (the ends of the contact), `passes` times.
function soften(pts, hit, passes) {
  if (!passes) return pts;
  const n = pts.length, reach = 7, m = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (hit[i] === hit[(i + 1) % n]) continue;
    for (let d = -reach; d <= reach + 1; d++) { const j = (i + d + n * 4) % n; m[j] = Math.max(m[j], 1 - Math.abs(d - 0.5) / (reach + 1.5)); }
  }
  let cur = pts;
  for (let p = 0; p < passes; p++) {
    cur = cur.map((q, i) => {
      if (!m[i]) return q;
      const a = cur[(i - 1 + n) % n], b = cur[(i + 1) % n], k = 0.6 * m[i];
      return [q[0] + ((a[0] + b[0]) / 2 - q[0]) * k, q[1] + ((a[1] + b[1]) / 2 - q[1]) * k];
    });
  }
  return cur;
}

/**
 * Press an outline against an obstacle standing on its `side` (+1 = to the right): wherever the
 * outline would cross the obstacle's near flank it stops `gap` short of it, so the pressed face
 * takes the obstacle's shape (the obstacle does not give). Below the flank's outermost point the
 * limit runs straight down. `round` = how soft the corners at the ends of the contact are (passes).
 */
export function pressSide(pts, obs, { side = 1, gap = 3, round = 5 } = {}) {
  const tip = obs.reduce((a, p) => ((side > 0 ? p[0] < a[0] : p[0] > a[0]) ? p : a));
  const hit = new Array(pts.length).fill(false);
  const out = pts.map(([x, y], i) => {
    const f = y > tip[1] ? tip[0] : flankX(obs, y, -side);
    if (f === null) return [x, y];
    const lim = f - side * gap;
    if (side > 0 ? x > lim : x < lim) { hit[i] = true; return [lim, y]; }
    return [x, y];
  });
  return soften(out, hit, round);
}

/**
 * Two soft bodies pressed together, `left` standing left of `right`: where their outlines would
 * overlap, both stop at one shared wall (`give` = the share of the overlap the RIGHT body gives up;
 * 0.5 = equal softness), `gap` px apart, with corners rounded `round` passes. Returns
 * [left, right, depth] (depth = the deepest overlap, px: the caller turns what was displaced into a bulge).
 */
export function pressPair(left, right, { gap = 3, give = 0.5, round = 5 } = {}) {
  const tipL = left.reduce((a, p) => (p[0] > a[0] ? p : a)), tipR = right.reduce((a, p) => (p[0] < a[0] ? p : a));
  let depth = 0;
  const wallAt = (y) => {
    const xl = y > tipL[1] ? tipL[0] : flankX(left, y, 1), xr = y > tipR[1] ? tipR[0] : flankX(right, y, -1);
    if (xl === null || xr === null || xl <= xr) return null;
    if (xl - xr > depth) depth = xl - xr;
    return xr + (xl - xr) * give;
  };
  const hitA = new Array(left.length).fill(false), hitB = new Array(right.length).fill(false);
  const a = left.map(([x, y], i) => { const wl = wallAt(y); if (wl !== null && x > wl - gap / 2) { hitA[i] = true; return [wl - gap / 2, y]; } return [x, y]; });
  const b = right.map(([x, y], i) => { const wl = wallAt(y); if (wl !== null && x < wl + gap / 2) { hitB[i] = true; return [wl + gap / 2, y]; } return [x, y]; });
  return [soften(a, hitA, round), soften(b, hitB, round), depth];
}
