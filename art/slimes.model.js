// The slime kinds of docs/design.md as Toon Lab models (keyoni/exploring-2d-graphics).
// Data only (no imports), so the game can load it and the library's render.mjs
// can draw it:  node <library>/render.mjs art/slimes.model.js slimes --out slimes.png
//
// SKETCH tier: a first try at telling the kinds apart, not final designs.
//   look     the library's cel look (one hard shadow, black ink that holds still)
//   rule     every kind is the same blob body plan with ONE thing changed in the
//            silhouette (crown, skirt, proportions) and ONE thing mounted on top
//            that says what it eats. Color comes second: the kinds should still
//            read in silhouette.

const INK = { white: '#ffffff', pupil: '#1a1424', brow: '#1a1424', mouth: '#5b1a2c', tongue: '#e86a7a' };

const face = (skin, extra = {}) => ({
  on: { point: 'face' }, skin, head: 'no', scale: 0.8,
  eyes: { style: 'oval', w: 20, h: 26, gap: 30 },
  pupils: { style: 'round', w: 0.5, h: 0.5, glint: 0.18 },
  brows: { style: 'none' },
  mouth: { w: 24, y: 30, smile: 0.5 },
  ...extra,
});

const top = { point: 'top' };
const slime = (name, color, body, parts = [], faceExtra = {}, palette = {}) => ({
  name,
  palette: { ...INK, body: color, ...palette },
  body: { plan: 'blob', w: 150, h: 120, top: 0.55, skirt: 'flat', wobble: 0.8, fill: 'body', ...body },
  face: face('body', faceExtra),
  parts: [{ body: true }, ...parts],
});

export const slimes = [
  // the plain one everything starts as
  slime('Dew', '#9fe0c8', { w: 140, h: 112 }),

  // eats grime: a foamy crown and a cap of suds
  slime('Scrub', '#8cc8f0', { bumps: 5, top: 0.4 }, [
    { id: 'suds', on: top, fill: 'suds', shape: { type: 'puff', params: { w: 86, h: 40, bumps: 6, depth: 0.3, seed: 4 }, at: [0, 2] } },
    { id: 'bubble', on: top, fill: 'suds', shape: { type: 'ellipse', params: { w: 16, h: 16 }, at: [52, -26] } },
  ], {}, { suds: '#f4fbff' }),

  // eats sap: tall, and it never stops dripping
  slime('Tack', '#f0a83c', { w: 124, h: 150, top: 0.8, skirt: 'drips', drips: 4, wobble: 1.2 }),

  // eats herbs: two leaves sprout from the crown
  slime('Balm', '#8fd06a', { top: 0.65 }, [
    { id: 'leafL', on: top, fill: 'leaf', shape: { type: 'leaf', params: { w: 30, h: 56, point: 0.7, base: 0.4 }, at: [-14, -8], rot: -32 } },
    { id: 'leafR', on: top, fill: 'leaf', shape: { type: 'leaf', params: { w: 26, h: 46, point: 0.7, base: 0.4 }, at: [14, -4], rot: 36 } },
  ], {}, { leaf: '#3f9a4a' }),

  // eats rust: low, wide, flat on top, riveted
  slime('Tin', '#a9b6c4', { w: 170, h: 96, top: 0.05 }, [
    { id: 'rivetL', on: top, fill: 'rivet', shape: { type: 'ellipse', params: { w: 12, h: 10 }, at: [-36, 34] } },
    { id: 'rivetR', on: top, fill: 'rivet', shape: { type: 'ellipse', params: { w: 12, h: 10 }, at: [36, 34] } },
    { id: 'rivetM', on: top, fill: 'rivet', shape: { type: 'ellipse', params: { w: 12, h: 10 }, at: [0, 28] } },
  ], { mouth: { w: 18, y: 28, smile: 0.1 } }, { rivet: '#5d6875' }),

  // eats embers: a pointed crown with a coal burning on it
  slime('Kiln', '#e0683c', { h: 130, top: 0.95 }, [
    { id: 'flame', on: top, fill: 'flame', emit: true, shape: { type: 'teardrop', params: { w: 30, h: 50, point: 0.8 }, at: [0, -20] } },
    { id: 'core', on: top, fill: 'core', emit: true, shape: { type: 'teardrop', params: { w: 14, h: 24, point: 0.8 }, at: [0, -12] } },
  ], {}, { flame: '#ffb02e', core: '#fff0a0' }),

  // eats rubbish: squat, and mostly mouth
  slime('Gobble', '#9a8f4e', { w: 190, h: 100, top: 0.3, bumps: 2 }, [],
    { mouth: { w: 64, y: 30, smile: 0.7, open: 0.8 }, eyes: { style: 'oval', w: 18, h: 20, gap: 44 } }),

  // Scrub + Kiln: floats on wisps under its own cloud
  slime('Steam', '#d9d4f2', { skirt: 'wisps', top: 0.5, wobble: 1.4 }, [
    { id: 'cloud', on: top, fill: 'cloud', shape: { type: 'puff', params: { w: 110, h: 50, bumps: 7, depth: 0.28, seed: 9 }, at: [6, -34] } },
  ], {}, { cloud: '#ffffff' }),

  // Tack + Tin: bright metal that runs
  slime('Solder', '#cfd8e2', { w: 130, h: 136, top: 0.7, skirt: 'drips', drips: 3 }, [
    { id: 'bead', on: top, fill: 'bead', shape: { type: 'ellipse', params: { w: 26, h: 22 }, at: [0, -6] } },
  ], {}, { bead: '#f0a83c' }),

  // Balm + Gobble: bottle-shaped, corked
  slime('Tonic', '#58c4b8', { w: 120, h: 150, top: 0.85 }, [
    { id: 'cork', on: top, fill: 'cork', shape: { type: 'trapezoid', params: { w: 34, h: 26, top: 0.8, corner: 4 }, at: [0, -8] } },
  ], {}, { cork: '#c79a62' }),

  // eats glowcaps: it is a light, so nothing shades it
  { ...slime('Glow', '#e6f58a', { top: 0.6, bumps: 3 }, [
      { id: 'capA', on: top, fill: 'cap', shape: { type: 'ellipse', params: { w: 22, h: 14 }, at: [-26, 24] } },
      { id: 'capB', on: top, fill: 'cap', shape: { type: 'ellipse', params: { w: 16, h: 10 }, at: [22, 16] } },
    ], {}, { cap: '#fffbe0' }) },
];

// a slice of the list, for drawing the lineup in rows: render ... row --each '[[0,6],[6,11]]' --sheet --cols 1
export const row = (from, to) => slimes.slice(from, to);
// some of the kinds by name, in the order asked: render ... pick --args '["Scrub","Tack","Kiln"]'
export const pick = (...names) => names.map((n) => slimes.find((s) => s.name === n));
