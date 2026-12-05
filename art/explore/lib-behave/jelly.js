// Jelly: a see-through soft body painted from ONE silhouette (custom, beside
// the Toon Lab library; a harvest candidate for it).
//
// The library paints opaque cels. A slime is the opposite: what is behind
// and inside it shows through, bent at the rim. So this painter reads the
// canvas UNDER the silhouette and repaints it as seen through gel:
//
//   1. a height field: the silhouette's mask, blurred (0 at the rim, 1 deep
//      inside); its slope gives a normal for every pixel
//   2. refraction: each pixel samples the picture a few px further in, more
//      at the rim, so floorboards kink where they enter the body
//   3. dye (multiply), a little milk, a deeper rim that is heavier underneath
//   4. cel-style light from the same normal: one soft crescent on the lit
//      side, one bounce crescent of gathered light on the far side
//   5. `mirror`: a quicksilver body answers with a stepped room reflection
//      (wall above, a dark horizon, the counter below) instead of clear gel
//
// jelly(ctx, pts, opts) paints in place. Everything is data: pts + numbers.

import { bounds, tracePath, normals } from '/exploring-2d-graphics/src/toon/geom.js';
import { fillRibbon } from '/exploring-2d-graphics/src/toon/brush.js';
import { parse } from '/exploring-2d-graphics/src/toon/color.js';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const band = (x, a, b, soft = 0.07) => sstep(a, a + soft, x) * (1 - sstep(b - soft, b, x));
const rgb = (hex) => parse(hex).slice(0, 3);

export const JELLY = {
  tint: '#b8e0f5',     // the dye (multiplied over what shows through)
  deep: '#5fa3c9',     // the rim and the thick places
  milk: '#eef8fc', milkAmt: 0.1,   // cloudiness
  dye: 0.6,            // how strongly the tint colors what is behind
  lens: 24,            // px the rim bends the picture
  soft: 34,            // px: how far in the rim's roundness reaches
  rim: 0.7,            // strength of the deep rim
  gloss: 0.7,          // the lit crescent
  glow: 0.5, bounce: '#ffffff',   // the gathered light on the far side
  mirror: 0,           // 0 clear gel .. 1 quicksilver
  env: { up: '#f6f2ea', mid: '#b9bfd0', dark: '#6c7591', floor: '#d6b891' },
  light: [-0.55, -0.83],   // toward the light (screen space)
  line: '#4a8fb8', lineW: 2.6, lineAlpha: 0.8,
};

export function jelly(ctx, pts, opts = {}) {
  const o = { ...JELLY, ...opts };
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const R = o.soft, pad = Math.ceil(R * 2.2) + 4;
  const b = bounds(pts);
  const x0 = Math.max(0, Math.floor(b.x - pad)), y0 = Math.max(0, Math.floor(b.y - pad));
  const x1 = Math.min(W, Math.ceil(b.x + b.w + pad)), y1 = Math.min(H, Math.ceil(b.y + b.h + pad));
  const w = x1 - x0, h = y1 - y0;
  if (w < 2 || h < 2) return;

  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const sharp = mk(), sc = sharp.getContext('2d');
  sc.translate(-x0, -y0); sc.fillStyle = '#fff'; sc.beginPath(); tracePath(sc, pts, true); sc.fill();
  const soft = mk(), bc = soft.getContext('2d');
  bc.filter = `blur(${R / 2}px)`; bc.drawImage(sharp, 0, 0);
  const A = sc.getImageData(0, 0, w, h).data, Hh = bc.getImageData(0, 0, w, h).data;
  const img = ctx.getImageData(x0, y0, w, h), S = new Uint8ClampedArray(img.data), D = img.data;

  const tint = rgb(o.tint), deep = rgb(o.deep), milk = rgb(o.milk), bounce = rgb(o.bounce);
  const eUp = rgb(o.env.up), eMid = rgb(o.env.mid), eDark = rgb(o.env.dark), eFloor = rgb(o.env.floor);
  const [lx, ly] = o.light, st = Math.max(3, Math.round(R / 5));   // a wide step: the 8-bit height field is too coarse for a fine one
  const Hat = (x, y) => Hh[((y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)) * 4 + 3];
  const c = [0, 0, 0];
  const sample = (fx, fy) => {
    fx = Math.min(w - 1.001, Math.max(0, fx)); fy = Math.min(h - 1.001, Math.max(0, fy));
    const ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, i = (iy * w + ix) * 4, j = i + w * 4;
    for (let k = 0; k < 3; k++) c[k] = (S[i + k] * (1 - u) + S[i + 4 + k] * u) * (1 - v) + (S[j + k] * (1 - u) + S[j + 4 + k] * u) * v;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = A[i + 3] / 255;
      if (a === 0) continue;
      const hh = Math.min(1, Math.max(0, (Hh[i + 3] / 255 - 0.5) * 2));   // 0 rim .. 1 deep
      let gx = Hat(x + st, y) - Hat(x - st, y), gy = Hat(x, y + st) - Hat(x, y - st);
      const gxr = gx, gyr = gy, gl = Math.hypot(gx, gy) + 1e-3; gx /= gl; gy /= gl;   // points inward
      const edge = 1 - hh;
      // 2. refraction
      const d = o.lens * edge * edge;
      sample(x + gx * d, y + gy * d);
      // 3. dye, milk, rim
      const dy = o.dye * (0.8 + 0.2 * edge);
      for (let k = 0; k < 3; k++) c[k] *= 1 + (tint[k] / 255 - 1) * dy;
      const m = o.milkAmt * (0.55 + 0.45 * hh);
      for (let k = 0; k < 3; k++) c[k] += (milk[k] - c[k]) * m;
      const under = Math.max(0, -gy);              // the underside of the body
      if (o.mirror > 0) {
        // outward slope, smooth (not normalised): 0 where the skin faces us, 1 at the rim
        const k = 1 / (2 * st * 255 / (1.25 * R));
        const ox = Math.max(-1, Math.min(1, -gxr * k)), oy = Math.max(-1, Math.min(1, -gyr * k));
        const e = [0, 0, 0];
        const up = sstep(-1, -0.25, oy), bandK = sstep(0.1, 0.17, oy) * (1 - sstep(0.3, 0.4, oy)), fl = sstep(0.3, 0.4, oy), dn = sstep(0.4, 1, oy);
        for (let q = 0; q < 3; q++) {
          let v = eMid[q] + (eUp[q] - eMid[q]) * (0.25 + 0.75 * up);
          v += (eDark[q] - v) * bandK;
          v += (eFloor[q] + (eDark[q] - eFloor[q]) * dn * 0.7 - v) * fl;
          e[q] = v;
        }
        const flank = sstep(0.35, 0.95, ox) * 0.5;     // the dark side of the room on the far flank
        for (let q = 0; q < 3; q++) { e[q] += (eDark[q] - e[q]) * flank; c[q] += (e[q] - c[q]) * o.mirror; }
      }
      const rimK = sstep(0.34, 0.0, hh) * o.rim * (0.5 + 0.5 * under);
      for (let k = 0; k < 3; k++) c[k] += (deep[k] - c[k]) * rimK;
      // 4. light: gx, gy point inward, so on the lit edge they point away from the light
      const away = gx * lx + gy * ly;               // -1 on the lit edge, +1 on the far edge
      const hl = sstep(0.5, 0.74, -away) * band(hh, 0.2, 0.56) * o.gloss;
      const bl = sstep(0.45, 0.8, away) * band(hh, 0.1, 0.46) * o.glow;
      for (let k = 0; k < 3; k++) { c[k] += (bounce[k] - c[k]) * bl; c[k] += (255 - c[k]) * hl; }
      for (let k = 0; k < 3; k++) D[i + k] = S[i + k] + (c[k] - S[i + k]) * a;
    }
  }
  ctx.putImageData(img, x0, y0);

  // the line: colored, heavier underneath, nearly gone on the lit side
  if (o.lineW > 0) {
    const N = normals(pts, true);
    const widths = pts.map((_, i) => {
      const k = N[i][0] * lx + N[i][1] * ly;     // either sign convention: |k| large on the light axis
      return o.lineW * (0.55 + 0.75 * Math.max(0, Math.abs(N[i][1]) * (pts[i][1] > b.y + b.h * 0.5 ? 1 : 0.15)) + 0.1 * Math.abs(k));
    });
    fillRibbon(ctx, pts, widths, { color: o.line, closed: true, alpha: o.lineAlpha });
  }
}

/** What a soft body leaves on the surface under it: a dyed shadow and the light it gathers. */
export function jellyShadow(ctx, { at, rx, ry, color = '#5fa3c9', alpha = 0.3, shift = [16, 8], caustic = '#ffffff', causticAlpha = 0.35, blur = 9 }) {
  ctx.save();
  ctx.filter = `blur(${blur}px)`;
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(at[0] + shift[0], at[1] + shift[1], rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = causticAlpha; ctx.fillStyle = caustic;
  ctx.beginPath(); ctx.ellipse(at[0] + shift[0] * 2.2, at[1] + shift[1] * 1.3, rx * 0.5, ry * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Small hard wet highlights: [x, y, rx, ry, rot]. */
export function specs(ctx, list, alpha = 0.92) {
  ctx.save(); ctx.fillStyle = '#fff'; ctx.globalAlpha = alpha;
  for (const [x, y, rx, ry = rx, rot = 0] of list) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
