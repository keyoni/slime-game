// Four slime kinds redrawn with more going on, to try across looks
// (docs/design.md). Data only, no imports:
//   node <library>/render.mjs art/slime-styles.model.js kinds --look plain --paint gouache
//   ... kinds --args '["jelly"]' --look plain --paint gloss     colored lines for the candy look
//
// SKETCH tier. The design idea, whatever the look:
//   - a slime shows what it eats: it floats inside, seen through the body
//     (same hue, darker, no line), or it sticks out of the top
//   - each kind has its own body shape and its own temper in the face
//   - one hard thing per slime at most (a key, a chimney); the rest is soft

const INK = { white: '#ffffff', pupil: '#1a1424', brow: '#1a1424', mouth: '#5b1a2c', tongue: '#e86a7a' };
const top = { point: 'top' }, center = { point: 'center' }, base = { point: 'base' };
const E = (w, h, at) => ({ type: 'ellipse', params: { w, h }, at });
// something seen through the body: no line, a little see-through
const inside = (id, fill, shape, extra = {}) => ({ id, on: center, fill, outline: false, highlight: false, shade: false, alpha: 0.6, shape, ...extra });

const face = (extra = {}) => ({
  on: { point: 'face' }, skin: 'body', head: 'no', scale: 0.85,
  eyes: { style: 'oval', w: 22, h: 28, gap: 32 },
  pupils: { style: 'round', w: 0.52, h: 0.52, glint: 0.2 },
  brows: { style: 'none' },
  mouth: { w: 24, y: 30, smile: 0.5 },
  ...extra,
});

const SCRUB = {
  name: 'Scrub',
  palette: { ...INK, body: '#7fc4f2', deep: '#3f86c8', suds: '#f6fcff' },
  body: { plan: 'blob', w: 156, h: 112, top: 0.4, skirt: 'flat', wobble: 0.9, fill: 'body' },
  face: face({ eyes: { style: 'oval', w: 24, h: 30, gap: 34 }, mouth: { w: 30, y: 30, smile: 0.8, open: 0.35 }, blush: { rest: 0.8, w: 20, h: 10, x: 6, y: 6 } }),
  parts: [
    { body: true },
    inside('in1', 'suds', E(18, 18, [44, 14])),
    inside('in2', 'suds', E(11, 11, [56, -6])),
    inside('in3', 'suds', E(8, 8, [-52, 20])),
    // a heap of suds for hair
    { id: 'suds', on: top, fill: 'suds', shape: { op: 'union', of: [E(46, 40, [-22, 4]), E(52, 46, [8, -8]), E(34, 30, [36, 6]), E(30, 26, [-44, 14]), E(26, 22, [-6, -30])] } },
    { id: 'bubA', on: top, fill: 'suds', alpha: 0.85, shape: E(18, 18, [58, -34]) },
    { id: 'bubB', on: top, fill: 'suds', alpha: 0.85, shape: E(10, 10, [74, -56]) },
  ],
};

const TACK = {
  name: 'Tack',
  palette: { ...INK, body: '#f2a530', deep: '#a85f14' },
  body: { plan: 'blob', w: 118, h: 158, top: 0.85, skirt: 'drips', drips: 4, wobble: 1.2, fill: 'body' },
  face: face({ lids: { rest: 0.45 }, mouth: { w: 18, y: 28, smile: 0.35 }, eyes: { style: 'oval', w: 22, h: 24, gap: 30 } }),
  parts: [
    { body: true },
    // a strand it never quite pulls back in
    { id: 'strand', on: top, fill: 'body', merge: { op: 'union', radius: 5 }, shape: { type: 'noodle', params: { len: 58, bend: 0.75, r: 9, r1: 4 }, at: [16, -16], rot: -58 } },
    // caught in the amber
    inside('leaf', 'deep', { type: 'leaf', params: { w: 24, h: 46, point: 0.7, base: 0.4 }, at: [-20, 34], rot: -38 }),
    inside('seedA', 'deep', E(9, 13, [14, 44])),
    inside('seedB', 'deep', E(7, 10, [24, 26])),
  ],
};

// a wind-up key: a stem and two loops (the holes are painted on)
const key = { op: 'union', of: [{ type: 'rrect', params: { w: 10, h: 44, r: 3 }, at: [0, 24] }, E(28, 26, [-11, 0]), E(28, 26, [11, 0])] };
const TIN = {
  name: 'Tin',
  palette: { ...INK, body: '#aab7c6', plate: '#8b99ab', rivet: '#5d6875', brass: '#e0b04a' },
  body: { plan: 'blob', w: 172, h: 100, top: 0.02, skirt: 'flat', wobble: 0.3, fill: 'body' },
  face: face({ lids: { rest: 0.3 }, brows: { style: 'stroke', w: 20, thick: 5, lift: 6, arch: 0, angle: 0 }, mouth: { w: 16, y: 28, smile: 0 } }),
  parts: [
    { id: 'key', on: top, fill: 'brass', shape: key },
    { id: 'keyA', on: top, fill: 'rivet', outline: false, shape: E(11, 10, [-12, 0]) },
    { id: 'keyB', on: top, fill: 'rivet', outline: false, shape: E(11, 10, [12, 0]) },
    { body: true },
    // a patch somebody riveted on
    { id: 'plate', on: center, fill: 'plate', shape: { type: 'rrect', params: { w: 40, h: 30, r: 6 }, at: [52, 8], rot: -8 } },
    { id: 'rvA', on: center, fill: 'rivet', outline: false, shape: E(6, 6, [40, 0]) },
    { id: 'rvB', on: center, fill: 'rivet', outline: false, shape: E(6, 6, [64, -2]) },
    { id: 'rvC', on: center, fill: 'rivet', outline: false, shape: E(6, 6, [42, 18]) },
    { id: 'rvD', on: center, fill: 'rivet', outline: false, shape: E(6, 6, [66, 16]) },
  ],
};

const KILN = {
  name: 'Kiln',
  palette: { ...INK, body: '#d9603a', glow: '#ffb02e', hot: '#fff0a0', coal: '#4a2a2a', smoke: '#f4ece4' },
  body: { plan: 'blob', w: 150, h: 122, top: 0.7, skirt: 'flat', wobble: 0.6, fill: 'body' },
  face: face({ mouth: { style: 'none' }, eyes: { style: 'oval', w: 20, h: 24, gap: 34 }, brows: { style: 'stroke', w: 22, thick: 6, lift: 5, arch: 0, angle: 0.55 } }),
  parts: [
    { id: 'flame', on: top, fill: 'glow', emit: true, shape: { type: 'teardrop', params: { w: 26, h: 44, point: 0.8 }, at: [0, -40] } },
    { id: 'flameIn', on: top, fill: 'hot', emit: true, outline: false, shape: { type: 'teardrop', params: { w: 12, h: 22, point: 0.8 }, at: [0, -34] } },
    { body: true },
    // a chimney, part of the body
    { id: 'chimney', on: top, fill: 'body', merge: { op: 'union', radius: 6 }, shape: { type: 'trapezoid', params: { w: 40, h: 34, top: 0.8, corner: 4 }, at: [0, -6] } },
    // its mouth is the furnace door
    { id: 'door', on: base, fill: 'glow', emit: true, shape: { op: 'union', of: [{ type: 'rrect', params: { w: 46, h: 20, r: 3 }, at: [0, -20] }, E(46, 34, [0, -30])] } },
    { id: 'hot', on: base, fill: 'hot', emit: true, outline: false, shape: E(26, 16, [0, -30]) },
    { id: 'coalA', on: base, fill: 'coal', outline: false, shape: { type: 'shard', params: { w: 16, h: 11, sides: 5, jag: 0.3, seed: 3 }, at: [-11, -15] } },
    { id: 'coalB', on: base, fill: 'coal', outline: false, shape: { type: 'shard', params: { w: 14, h: 10, sides: 5, jag: 0.3, seed: 7 }, at: [9, -14] } },
  ],
};

const ALL = [SCRUB, TACK, TIN, KILN];

// variant 'jelly': every line takes a darker shade of its own fill (the candy look)
export const kinds = (variant = 'plain') => ALL.map((m) => variant !== 'jelly' ? m : {
  ...m,
  body: { ...m.body, parts: { blob: { line: 'self' } } },
  parts: m.parts.map((p) => (p.body || p.outline === false ? p : { ...p, line: 'self' })),
});
