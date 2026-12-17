// The same four kinds with NO face, in the bold cel look (docs/design.md,
// "Looks tried"). Data only, no imports:
//   node <library>/render.mjs art/slime-faceless.model.js take \
//     --each '[["bare"],["core"],["acting"]]' --sheet --cols 1
//
// SKETCH tier. Three takes on "no eyes, no mouth, more slimy":
//   bare    only the body: wet shine, drips, a puddle, what it ate inside
//   core    the same plus a core: one solid thing inside that drifts toward
//           whatever the slime is paying attention to (it does an eye's job)
//   acting  cored slimes in four moods, read from the body alone
//           (the blob plan's attitude: lean, squash, reach, curl, melt)

const top = { point: 'top' }, center = { point: 'center' }, base = { point: 'base' };
const E = (w, h, at, rot = 0) => ({ type: 'ellipse', params: { w, h }, at, rot });
const flat = { outline: false, highlight: false, shade: false };
// seen through the body: no line, a little see-through
const inside = (id, fill, shape, extra = {}) => ({ id, on: center, fill, ...flat, alpha: 0.6, shape, ...extra });
// a hard wet highlight: a streak and a dot, top left (the light's side); it rides the
// body's middle, so it stays inside when the body leans or squashes
const shine = (at, len, rot, alpha = 0.8) => [
  { id: 'shineA', on: center, fill: 'shine', ...flat, alpha, shape: { type: 'noodle', params: { len, bend: 0.35, r: 6, r1: 3 }, at, rot } },
  { id: 'shineB', on: center, fill: 'shine', ...flat, alpha, shape: E(9, 9, [at[0] + len * 0.55, at[1] - len * 0.28]) },
];
const puddle = (w, fill = 'deep') => ({ id: 'puddle', on: base, fill, highlight: false, shade: false, shape: E(w, 16, [6, -3]) });

// each kind: (opts) => model.  opts: core (bool), look ([dx, dy] the core's drift), pose, name, big (Kiln's flame)
const KINDS = {
  Scrub: (o) => ({
    palette: { body: '#7fc4f2', deep: '#3f86c8', suds: '#f6fcff', shine: '#ffffff', core: '#e9f7ff' },
    body: { plan: 'blob', w: 156, h: 112, top: 0.4, skirt: 'drips', drips: 2, wobble: 0.9, fill: 'body' },
    parts: [
      puddle(200),
      { body: true },
      inside('in1', 'suds', E(16, 16, [48, 16])),
      inside('in2', 'suds', E(10, 10, [58, -4])),
      inside('in3', 'suds', E(8, 8, [-54, 22])),
      ...(o.core ? [
        // a knot of bubbles (a ball with a dot in it read as an eyeball)
        { id: 'core', on: center, fill: 'core', highlight: false, shade: false, shape: { op: 'union', of: [
          E(26, 26, [o.look[0] - 8, o.look[1] + 4]), E(20, 20, [o.look[0] + 10, o.look[1] - 4]), E(16, 16, [o.look[0] + 6, o.look[1] + 12]), E(12, 12, [o.look[0] - 6, o.look[1] - 12])] } },
      ] : []),
      { id: 'suds', on: top, fill: 'suds', shape: { op: 'union', of: [E(46, 40, [-22, 4]), E(52, 46, [8, -8]), E(34, 30, [36, 6]), E(30, 26, [-44, 14]), E(26, 22, [-6, -30])] } },
      { id: 'bubA', on: top, fill: 'suds', alpha: 0.85, shape: E(18, 18, [58, -34]) },
      { id: 'bubB', on: top, fill: 'suds', alpha: 0.85, shape: E(10, 10, [74, -56]) },
      ...shine([-56, -14], 26, -40),
    ],
  }),

  Tack: (o) => ({
    palette: { body: '#f2a530', deep: '#a85f14', shine: '#fff3c8', core: '#7a3f0c' },
    body: { plan: 'blob', w: 118, h: 158, top: 0.85, skirt: 'drips', drips: 5, wobble: 1.2, fill: 'body' },
    parts: [
      puddle(176),
      { body: true },
      { id: 'strand', on: top, fill: 'body', merge: { op: 'union', radius: 5 }, shape: { type: 'noodle', params: { len: 58, bend: 0.75, r: 9, r1: 4 }, at: [16, -16], rot: -58 } },
      inside('leaf', 'deep', { type: 'leaf', params: { w: 24, h: 46, point: 0.7, base: 0.4 }, at: [-20, 38], rot: -38 }),
      inside('seedA', 'deep', E(7, 10, [26, 44])),
      ...(o.core ? [
        { id: 'core', on: center, fill: 'core', highlight: false, shade: false, shape: { type: 'teardrop', params: { w: 24, h: 36, point: 0.6 }, at: [o.look[0], o.look[1] - 6], rot: 16 } },
        { id: 'coreIn', on: center, fill: 'body', ...flat, alpha: 0.7, shape: E(6, 12, [o.look[0] - 4, o.look[1] - 2], 16) },
      ] : [inside('seedB', 'deep', E(9, 13, [14, 8]))]),
      ...shine([-32, -40], 40, -62),
    ],
  }),

  Tin: (o) => ({
    palette: { body: '#aab7c6', deep: '#5d6875', plate: '#8b99ab', brass: '#e0b04a', shine: '#ffffff', core: '#e0b04a' },
    body: { plan: 'blob', w: 172, h: 100, top: 0.02, skirt: 'flat', wobble: 0.3, fill: 'body' },
    parts: [
      { id: 'key', on: top, fill: 'brass', shape: { op: 'union', of: [{ type: 'rrect', params: { w: 10, h: 44, r: 3 }, at: [0, 24] }, E(28, 26, [-11, 0]), E(28, 26, [11, 0])] } },
      { id: 'keyA', on: top, fill: 'deep', ...flat, shape: E(11, 10, [-12, 0]) },
      { id: 'keyB', on: top, fill: 'deep', ...flat, shape: E(11, 10, [12, 0]) },
      { body: true },
      { id: 'plate', on: center, fill: 'plate', shape: { type: 'rrect', params: { w: 40, h: 30, r: 6 }, at: [54, 8], rot: -8 } },
      { id: 'rvA', on: center, fill: 'deep', ...flat, shape: E(6, 6, [42, 0]) },
      { id: 'rvB', on: center, fill: 'deep', ...flat, shape: E(6, 6, [66, -2]) },
      { id: 'rvC', on: center, fill: 'deep', ...flat, shape: E(6, 6, [44, 18]) },
      { id: 'rvD', on: center, fill: 'deep', ...flat, shape: E(6, 6, [68, 16]) },
      ...(o.core ? [
        // a nut it swallowed
        { id: 'core', on: center, fill: 'core', highlight: false, shade: false, shape: { type: 'polygon', params: { sides: 6, r: 17, round: 1 }, at: o.look } },
        { id: 'coreIn', on: center, fill: 'deep', ...flat, shape: E(13, 13, o.look) },
      ] : []),
      // quicksilver: one long band of light
      { id: 'shineA', on: center, fill: 'shine', ...flat, alpha: 0.85, shape: { type: 'capsule', params: { w: 70, h: 8 }, at: [-30, -22], rot: -6 } },
      { id: 'shineB', on: center, fill: 'shine', ...flat, alpha: 0.85, shape: E(10, 8, [18, -26]) },
    ],
  }),

  Kiln: (o) => ({
    palette: { body: '#d9603a', deep: '#7a2e22', crust: '#8f3a28', glow: '#ffb02e', hot: '#fff0a0', shine: '#ffd9b0', core: '#ffb02e' },
    body: { plan: 'blob', w: 150, h: 122, top: 0.7, skirt: 'flat', wobble: 0.6, fill: 'body' },
    parts: [
      { id: 'flame', on: top, fill: 'glow', emit: true, shape: { type: 'teardrop', params: { w: o.big ? 40 : 26, h: o.big ? 76 : 44, point: 0.8 }, at: [0, o.big ? -54 : -40] } },
      { id: 'flameIn', on: top, fill: 'hot', emit: true, outline: false, shape: { type: 'teardrop', params: { w: o.big ? 18 : 12, h: o.big ? 38 : 22, point: 0.8 }, at: [0, o.big ? -40 : -34] } },
      puddle(170, 'deep'),
      { body: true },
      { id: 'chimney', on: top, fill: 'body', merge: { op: 'union', radius: 6 }, shape: { type: 'trapezoid', params: { w: 40, h: 34, top: 0.8, corner: 4 }, at: [0, -6] } },
      // a crust cooling on the crown
      inside('crustA', 'crust', { type: 'shard', params: { w: 40, h: 22, sides: 6, jag: 0.25, seed: 3 }, at: [-34, -30], rot: -20 }, { alpha: 0.8 }),
      inside('crustB', 'crust', { type: 'shard', params: { w: 30, h: 18, sides: 5, jag: 0.25, seed: 8 }, at: [36, -24], rot: 18 }, { alpha: 0.8 }),
      inside('crustC', 'crust', { type: 'shard', params: { w: 22, h: 14, sides: 5, jag: 0.25, seed: 5 }, at: [52, 12], rot: 60 }, { alpha: 0.8 }),
      ...(o.core ? [
        // a live coal
        { id: 'core', on: center, fill: 'core', emit: true, shape: E(38, 32, [o.look[0], o.look[1] + 10]) },
        { id: 'coreIn', on: center, fill: 'hot', emit: true, outline: false, shape: E(20, 16, [o.look[0], o.look[1] + 10]) },
      ] : []),
      ...shine([-40, -6], 22, -36, 0.6),
    ],
  }),
};

const TAKES = {
  bare: [['Scrub', {}], ['Tack', {}], ['Tin', {}], ['Kiln', {}]],
  core: [
    ['Scrub', { core: true, look: [6, 4] }], ['Tack', { core: true, look: [4, 6] }],
    ['Tin', { core: true, look: [-14, 6] }], ['Kiln', { core: true, look: [0, 4] }],
  ],
  acting: [
    ['Scrub', { name: 'Scrub: glad', core: true, look: [0, -14], pose: { body: { squash: -0.3, sway: 1, lean: 3 } } }],
    ['Tack', { name: 'Tack: wants that', core: true, look: [22, -4], pose: { body: { lean: 14, reach: 0.9, curl: 0.3, sway: 0.4 } } }],
    ['Tin', { name: 'Tin: sulking', core: true, look: [-30, 14], pose: { body: { squash: 0.5, lean: -4, curl: -0.4, sway: 0.1 } } }],
    ['Kiln', { name: 'Kiln: startled', core: true, look: [-8, -16], big: true, pose: { body: { lean: -12, squash: -0.45, reach: -0.5 } } }],
  ],
};

export const take = (key = 'core') => TAKES[key].map(([kind, o]) => {
  const opts = { look: [0, 0], ...o };
  return { name: opts.name ?? kind, ...KINDS[kind](opts), ...(opts.pose ? { pose: opts.pose } : {}) };
});
