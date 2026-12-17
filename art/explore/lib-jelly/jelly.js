// The jelly pass: a see-through body painted over whatever is already on the
// canvas. Custom code BESIDE the Toon Lab (the library has part `alpha`, but
// no body that bends, tints and lights what is behind it). The outline comes
// from the library (the blob body plan's `pts`); this file only paints.
//
// What makes it read as jelly, in the order it is painted:
//   1 a coloured cast shadow with a bright caustic in it (light comes THROUGH)
//   2 the picture behind, redrawn magnified inside the outline (a lens), and
//     magnified more in a ring at the rim, so board lines jump at the edge
//   3 a multiply tint (the colour of the gel) and a thin milky veil
//   4 a soft form shadow on the side away from the light, and a bright band
//     inside it where the light leaves the body again
//   5 soft sheen, a crisp wet streak that follows the outline, a back rim light
//   6 a thin line in the body's own deep colour, heavier away from the light
//
// Everything is a pure function of the outline and the options (no time, no
// randomness), so a frame is repeatable.

const TAU = Math.PI * 2;
const norm = ([x, y]) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; };

export function tracePts(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

export function boxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// outward unit normals of a closed outline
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

// a copy of the part of the canvas a body looks through (not the whole frame: this runs per body, per frame)
function snapshot(canvas, x0, y0, x1, y1) {
  const x = Math.max(0, Math.floor(x0)), y = Math.max(0, Math.floor(y0));
  const w = Math.max(1, Math.min(canvas.width, Math.ceil(x1)) - x), h = Math.max(1, Math.min(canvas.height, Math.ceil(y1)) - y);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return { c, x, y };
}

// the runs of outline points whose normal faces `dir` more than `thr`, inset by d px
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

/** The cast shadow, the caustic and the wet film under a body. Paint it BEFORE anything inside the body. */
export function jellyGround(ctx, pts, o) {
  const b = boxOf(pts), s = Math.sqrt(b.w * b.h);
  const L = norm(o.light ?? [-0.55, -0.83]);
  const bx = o.baseX ?? b.cx, by = o.baseY ?? b.y1, bw = o.baseW ?? b.w;
  ctx.save();
  // wet film: the floor a little darker and glossier just round the foot
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = o.filmA ?? 0.5;
  ctx.fillStyle = o.tint;
  ctx.beginPath(); ctx.ellipse(bx, by + 1, bw * 0.56, bw * 0.075, 0, 0, TAU); ctx.fill();
  // cast shadow, in the gel's own colour, thrown away from the light
  ctx.filter = `blur(${(s * 0.045).toFixed(1)}px)`;
  ctx.globalAlpha = o.shadowA ?? 0.5;
  ctx.fillStyle = o.shadow ?? o.deep;
  ctx.beginPath(); ctx.ellipse(bx - L[0] * s * 0.2, by + 4, bw * 0.52, bw * 0.115, 0, 0, TAU); ctx.fill();
  // caustic: the light the body gathered, landing inside its own shadow
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = `blur(${(s * 0.03).toFixed(1)}px)`;
  ctx.globalAlpha = o.causticA ?? 0.6;
  ctx.fillStyle = o.caustic ?? '#fff6e0';
  ctx.beginPath(); ctx.ellipse(bx - L[0] * s * 0.34, by + 7, bw * 0.24, bw * 0.045, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

/**
 * The body. o: { tint, milk, milkA, deep, glow, light, lens, rimLens, formA, exitA,
 *   mirror (0..1, a quicksilver surface instead of a clear one), sheenA,
 *   shine: [[from, to, width, alpha], ...] (shares of the lit run of the outline),
 *   window: [u, v, size, alpha] (the window mirrored in the surface), lineW, baseY, inClip(ctx, box) (extra paint inside the body, under the highlights),
 *   core(ctx) (drawn unclipped after the tint: the solid thing inside) }
 */
export function jellyBody(ctx, pts, o) {
  const b = boxOf(pts), s = Math.sqrt(b.w * b.h);
  const L = norm(o.light ?? [-0.55, -0.83]);
  const nrm = normalsOf(pts);
  const by = o.baseY ?? b.y1;
  const cx = b.cx, cy = by - (by - b.y0) * 0.42;
  const path = () => { ctx.beginPath(); tracePts(ctx, pts); };
  const mirror = o.mirror ?? 0;
  // the mirror also needs the counter in front of the body (it is flipped up into it)
  const snap = snapshot(ctx.canvas, b.x0 - 10, b.y0 - 10, b.x1 + 10, Math.max(b.y1, by) + 10 + (mirror > 0 ? b.h * 1.9 : 0));

  ctx.save();
  path(); ctx.clip();

  // 2 the lens: what is behind, magnified about the middle of the body
  const lens = o.lens ?? 1.1;
  const through = (k, lift = 0) => {
    ctx.save();
    ctx.translate(cx, cy + lift); ctx.scale(k, k * 0.97); ctx.translate(-cx, -cy);
    ctx.drawImage(snap.c, snap.x, snap.y);
    ctx.restore();
  };
  ctx.filter = 'blur(0.7px)';
  through(lens);
  ctx.filter = 'none';
  // the rim bends harder: a ring where the picture is magnified more
  const k = o.ring ?? 0.8;
  const inner = pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
  ctx.save();
  ctx.beginPath(); tracePts(ctx, pts); tracePts(ctx, inner); ctx.clip('evenodd');
  ctx.filter = 'blur(1.2px)';
  ctx.globalAlpha = 0.85;
  through(o.rimLens ?? lens * 1.22, -s * 0.02);
  ctx.restore();
  ctx.filter = 'none';

  if (mirror > 0) {
    // quicksilver: a bright sky above, a dark horizon, the warm counter below, bent round the dome
    const yc = by + b.h * 2.2;
    const g = ctx.createRadialGradient(cx, yc, b.h * 2, cx, yc, b.h * 3.4);
    for (const [u, c] of o.bands) g.addColorStop(u, c);
    ctx.globalAlpha = mirror;
    ctx.fillStyle = g;
    ctx.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
    // the counter in front of it, mirrored up into its lower half
    ctx.save();
    ctx.globalAlpha = mirror * (o.reflectA ?? 0.45);
    ctx.translate(0, by); ctx.scale(1, -0.55); ctx.translate(0, -by);
    ctx.filter = 'blur(1.5px)';
    ctx.drawImage(snap.c, snap.x, snap.y);
    ctx.restore();
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  }

  // 3 the gel's colour, then a thin milky veil (thicker toward the rim)
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = o.tint;
  ctx.globalAlpha = o.tintA ?? 1;
  ctx.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const R = Math.max(b.w, b.h) * 0.62;
  const veil = ctx.createRadialGradient(cx, cy + s * 0.08, R * 0.15, cx, cy, R);
  const ma = o.milkA ?? 0.25;
  veil.addColorStop(0, withAlpha(o.milk, ma * 0.35));
  veil.addColorStop(0.7, withAlpha(o.milk, ma * 0.8));
  veil.addColorStop(1, withAlpha(o.milk, Math.min(1, ma * 1.9)));
  ctx.fillStyle = veil;
  ctx.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);

  // 4 the form shadow: the body minus itself nudged toward the light, soft on the inside
  const pad = 8, lw = Math.ceil(b.w + pad * 2), lh = Math.ceil(b.h + pad * 2);
  const lay = document.createElement('canvas');
  lay.width = lw; lay.height = lh;
  const lc = lay.getContext('2d');
  lc.translate(pad - b.x0, pad - b.y0);
  lc.fillStyle = o.deep;
  lc.beginPath(); tracePts(lc, pts); lc.fill();
  lc.globalCompositeOperation = 'destination-out';
  lc.filter = `blur(${(s * 0.06).toFixed(1)}px)`;
  lc.translate(L[0] * s * 0.13, L[1] * s * 0.13);
  lc.beginPath(); tracePts(lc, pts); lc.fill();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = o.formA ?? 0.55;
  ctx.drawImage(lay, b.x0 - pad, b.y0 - pad);
  // a soft dark all round the rim: you look through more gel there
  ctx.filter = `blur(${(s * 0.035).toFixed(1)}px)`;
  ctx.globalAlpha = o.rimA ?? 0.35;
  ctx.strokeStyle = o.deep;
  ctx.lineWidth = s * 0.07;
  path(); ctx.stroke();
  ctx.filter = 'none';

  // the light leaving the body again: a glowing band low on the far side
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = `blur(${(s * 0.05).toFixed(1)}px)`;
  ctx.globalAlpha = o.exitA ?? 0.6;
  ctx.fillStyle = o.glow;
  ctx.beginPath();
  ctx.ellipse(cx - L[0] * b.w * 0.2, by - (by - b.y0) * 0.2, b.w * 0.3, (by - b.y0) * 0.16, -0.25, 0, TAU);
  ctx.fill();
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  if (o.inClip) o.inClip(ctx, { ...b, cx, cy, s });
  ctx.restore();

  // the solid thing inside, on top of the gel's colour but under its shine
  if (o.core) o.core(ctx);

  ctx.save();
  path(); ctx.clip();
  // 5 sheen: one soft light patch toward the light
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = `blur(${(s * 0.06).toFixed(1)}px)`;
  ctx.globalAlpha = o.sheenA ?? 0.4;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx + L[0] * b.w * 0.2, b.y0 + (by - b.y0) * 0.3, b.w * 0.2, (by - b.y0) * 0.14, -0.5, 0, TAU);
  ctx.fill();
  ctx.filter = 'none';
  // back rim light: a thin bright line just inside the far edge
  const back = facingRun(pts, nrm, [-L[0], -L[1] * 0.4], 0.5, s * 0.022);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = o.glow;
  ctx.globalAlpha = o.backA ?? 0.7;
  ctx.lineWidth = s * 0.014;
  strokeRun(ctx, back, 0.08, 0.92);
  // the wet streak: crisp, following the outline on the lit side
  ctx.globalCompositeOperation = 'source-over';
  const lit = facingRun(pts, nrm, L, o.litThr ?? 0.72, s * (o.shineIn ?? 0.075));
  ctx.strokeStyle = '#ffffff';
  for (const [from, to, w, a] of o.shine ?? [[0.2, 0.7, 0.03, 0.85], [0.82, 0.86, 0.03, 0.85]]) {
    ctx.globalAlpha = a;
    ctx.lineWidth = s * w;
    strokeRun(ctx, lit, from, to);
  }
  // the window, seen in the wet surface: four small skewed panes
  if (o.window) {
    const [u, v, k, a] = o.window, d = s * k;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    ctx.transform(1, 0.2, -0.28, 1, b.x0 + b.w * u, b.y0 + (by - b.y0) * v);
    for (const i of [0, 1]) for (const j of [0, 1]) {
      ctx.beginPath(); ctx.roundRect((i - 1) * d * 0.56 + 1, (j - 1) * d * 0.46 + 1, d * 0.5, d * 0.4, d * 0.08); ctx.fill();
    }
  }
  ctx.restore();

  // 6 the line: the gel's deep colour, thin toward the light, heavier away from it
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = o.line ?? o.deep;
  const base = o.lineW ?? 2.2, n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[(i + 1) % n];
    const away = Math.max(0, -(nrm[i][0] * L[0] + nrm[i][1] * L[1]));
    ctx.globalAlpha = 0.45 + 0.5 * away;
    ctx.lineWidth = base * (0.6 + 1.1 * away);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
  }
  ctx.restore();
}

/** A soap bubble: a thin ring, almost no fill, a window of light. */
export function bubble(ctx, x, y, r, o = {}) {
  const A = o.a ?? 1;
  if (A < 0.02 || r < 0.5) return;
  ctx.save();
  ctx.globalAlpha = A * (o.fillA ?? 0.14);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = A * (o.ringA ?? 0.75);
  ctx.strokeStyle = o.ring ?? '#ffffff';
  ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.globalAlpha = A * 0.35;
  ctx.strokeStyle = o.shade ?? '#7fb0d8';
  ctx.lineWidth = Math.max(0.8, r * 0.09);
  ctx.beginPath(); ctx.arc(x, y, r * 0.98, 0.2, 1.5); ctx.stroke();
  ctx.globalAlpha = A * 0.95;
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  ctx.restore();
}

/**
 * Press an outline against an obstacle standing on its `side` (+1 = to the right): wherever the
 * outline would cross the obstacle's near flank, it stops `gap` short of it, so the pressed face
 * takes the obstacle's shape. Below the flank's outermost point the limit runs straight down.
 */
export function pressSide(pts, obs, { side = 1, gap = 3 } = {}) {
  // the obstacle's near flank: its extreme x at each height
  const flankAt = (y) => {
    let best = null;
    for (let i = 0; i < obs.length; i++) {
      const a = obs[i], b = obs[(i + 1) % obs.length];
      if ((a[1] > y) === (b[1] > y)) continue;
      const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
      if (best === null || (side > 0 ? x < best : x > best)) best = x;
    }
    return best;
  };
  const tip = obs.reduce((a, p) => ((side > 0 ? p[0] < a[0] : p[0] > a[0]) ? p : a));
  return pts.map(([x, y]) => {
    const f = y > tip[1] ? tip[0] : flankAt(y);
    if (f === null) return [x, y];
    const lim = f - side * gap;
    return (side > 0 ? x > lim : x < lim) ? [lim, y] : [x, y];
  });
}

function withAlpha(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a.toFixed(3)})`;
}
