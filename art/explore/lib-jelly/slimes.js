// The four slime kinds as Toon Lab data (no imports): for each, a blob body
// plan (the outline only: the jelly pass paints it), the things caught inside
// it, its core, and the colours the jelly pass uses. Model space as in the
// library: origin at the ground contact, up is -y.

const E = (w, h, at, rot = 0) => ({ type: 'ellipse', params: { w, h }, at, rot });
const soft = { highlight: false, line: 'self' };
const bare = { outline: false, highlight: false, shade: false };
const hex = (r, at, rot = 0) => ({ type: 'poly', params: { points: [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 3 + rot) * r, Math.sin(i * Math.PI / 3 + rot) * r * 0.82]), corners: 3 }, at });

export const LIGHT = [-0.55, -0.83];   // toward the window, up and to the left

export const SLIMES = {
  // soapy and clear: the most see-through, a tall soft dome, foam on the crown, bubbles rising
  scrub: {
    at: [336, 646],
    body: { name: 'scrub', palette: { body: '#bfe0f5' }, body: { plan: 'blob', w: 392, h: 236, top: 0.56, skirt: 'flat', wobble: 0.5, fill: 'body' }, parts: [{ body: true }] },
    pose: { body: { sag: 0.35, lean: 3, curl: 0.15 } },
    core: { name: 'soap', palette: { soap: '#f6f2ff', mark: '#d5cdf2' }, parts: [
      { id: 'soap', fill: 'soap', ...soft, shape: { type: 'rrect', params: { w: 50, h: 34, r: 15 }, at: [-84, -124], rot: -16 } },
      { id: 'mark', fill: 'mark', ...bare, shape: E(22, 8, [-84, -124], -16) }] },
    jelly: { tint: '#d6edfb', milk: '#d9efff', milkA: 0.36, deep: '#5c9fd6', glow: '#f4fcff', caustic: '#f4fbff', shadow: '#a3b4c8',
      lens: 1.12, formA: 0.3, rimA: 0.36, exitA: 0.6, sheenA: 0.5, lineW: 2.4, shadowA: 0.4, window: [0.3, 0.3, 0.1, 0.55],
      shine: [[0.12, 0.5, 0.026, 0.9], [0.58, 0.63, 0.03, 0.9]] },
  },

  // sap: tall, slow, sticky. A strand that never quite lets go, drips over the edge, a leaf caught in it
  tack: {
    at: [1424, 750],
    body: { name: 'tack', palette: { body: '#f4c268' }, body: { plan: 'blob', w: 214, h: 262, top: 0.82, skirt: 'drips', drips: 4, wobble: 1.1, fill: 'body' },
      parts: [{ body: true },
        { id: 'strand', on: { point: 'top' }, fill: 'body', merge: { op: 'union', radius: 8 }, shape: { type: 'noodle', params: { len: 74, bend: 0.8, r: 11, r1: 4 }, at: [14, -14], rot: -62 } },
        // going over the counter's edge: two long drips with a bead at the end
        { id: 'dripA', fill: 'body', merge: { op: 'union', radius: 16 }, shape: { type: 'capsule', params: { w: 96, h: 20 }, at: [-58, 44], rot: 90 } },
        { id: 'beadA', fill: 'body', merge: { op: 'union', radius: 6 }, shape: E(30, 38, [-58, 92]) },
        { id: 'dripB', fill: 'body', merge: { op: 'union', radius: 16 }, shape: { type: 'capsule', params: { w: 58, h: 16 }, at: [42, 26], rot: 90 } },
        { id: 'beadB', fill: 'body', merge: { op: 'union', radius: 6 }, shape: E(22, 28, [42, 56]) }] },
    pose: { body: { lean: -4, sag: 0.35 } },
    inside: { name: 'caught', palette: { leaf: '#9fb86a', rib: '#6f8f48' }, parts: [
      { id: 'leaf', fill: 'leaf', ...soft, shape: { type: 'leaf', params: { w: 40, h: 78, point: 0.7, base: 0.4 }, at: [-8, -92], rot: -36 } },
      { id: 'rib', fill: 'rib', ...bare, shape: { type: 'capsule', params: { w: 60, h: 3 }, at: [-8, -92], rot: 54 } }] },
    core: { name: 'seed', palette: { seed: '#8b5a2e', stripe: '#d1a468' }, parts: [
      { id: 'seed', fill: 'seed', ...soft, shape: { type: 'teardrop', params: { w: 34, h: 50, point: 0.6 }, at: [26, -150], rot: 18 } },
      { id: 'stripe', fill: 'stripe', ...bare, shape: E(7, 22, [22, -146], 18) }] },
    jelly: { tint: '#ffdd98', milk: '#ffe9b8', milkA: 0.16, deep: '#c9872f', glow: '#fff1b8', caustic: '#ffe9a8', shadow: '#b9864a',
      lens: 1.16, formA: 0.5, rimA: 0.5, exitA: 0.85, sheenA: 0.3, lineW: 2.4, litThr: 0.6, shineIn: 0.09,
      shine: [[0.3, 0.95, 0.03, 0.8], [0.14, 0.2, 0.034, 0.8]] },
  },

  // quicksilver: low, heavy, hardly see-through at all. It mirrors the room and sheds beads
  tin: {
    at: [1072, 632],
    body: { name: 'tin', palette: { body: '#d3d9e2' }, body: { plan: 'blob', w: 318, h: 150, top: 0.42, skirt: 'round', wobble: 0.2, fill: 'body' }, parts: [{ body: true }] },
    pose: { body: { sag: 0.45 } },
    core: { name: 'nut', palette: { brass: '#dcc27a', hole: '#8f8468', steel: '#b7bfca' }, parts: [
      { id: 'bolt', fill: 'steel', ...soft, alpha: 0.8, shape: { type: 'rrect', params: { w: 11, h: 44, r: 3 }, at: [76, -44], rot: 62 } },
      { id: 'head', fill: 'steel', ...soft, alpha: 0.8, shape: { type: 'rrect', params: { w: 24, h: 11, r: 3 }, at: [56, -54], rot: 62 } },
      { id: 'nut', fill: 'brass', ...soft, shape: hex(23, [-20, -58], 0.3) },
      { id: 'hole', fill: 'hole', ...bare, shape: E(18, 14, [-20, -58]) }] },
    jelly: { tint: '#eceff5', reflectA: 0.42, milk: '#eef1f6', milkA: 0.1, deep: '#66718a', glow: '#ffffff', caustic: '#ffffff', shadow: '#5d6474',
      lens: 1.05, mirror: 0.95, formA: 0.3, rimA: 0.3, exitA: 0.3, sheenA: 0.5, lineW: 2.6, shadowA: 0.75, causticA: 0.2, filmA: 0, shineIn: 0.1, window: [0.36, 0.3, 0.13, 0.9],
      bands: [[0, '#f3e2c4'], [0.3, '#e8d3b0'], [0.4, '#d9c09a'], [0.435, '#5f6980'], [0.475, '#7f8aa2'], [0.535, '#cfd6e2'], [0.68, '#f4f6fa'], [1, '#ffffff']],
      shine: [[0.05, 0.8, 0.034, 0.95], [0.86, 0.9, 0.04, 0.95]] },
  },

  // warm coral: round and plump, lit from inside by the ember it keeps
  kiln: {
    at: [768, 596],
    body: { name: 'kiln', palette: { body: '#ffc9b8' }, body: { plan: 'blob', w: 300, h: 222, top: 0.52, skirt: 'flat', wobble: 0.5, fill: 'body' }, parts: [{ body: true }] },
    pose: { body: { lean: 12, curl: 0.4, sag: 0.2 } },
    ember: [26, -96],
    core: { name: 'ember', palette: { coal: '#d5634a', hot: '#ffcf70', white: '#fff6cf' }, parts: [
      { id: 'coal', fill: 'coal', emit: true, highlight: false, shade: false, line: '#b24a38', shape: { type: 'poly', params: { points: [[-27, -2], [-15, -21], [3, -14], [14, -27], [29, -7], [19, 7], [25, 21], [2, 16], [-12, 25], [-19, 8]], corners: 3 }, at: [26, -96] } },
      { id: 'hot', fill: 'hot', emit: true, ...bare, shape: { type: 'poly', params: { points: [[-13, -1], [-6, -10], [3, -6], [8, -13], [15, -3], [9, 4], [12, 10], [1, 8], [-6, 12], [-9, 4]], corners: 2 }, at: [27, -96] } },
      { id: 'white', fill: 'white', emit: true, ...bare, shape: E(11, 8, [28, -97], -10) }] },
    jelly: { tint: '#ffc9ba', milk: '#ffbcaa', milkA: 0.3, deep: '#d2604f', glow: '#ffe3b0', caustic: '#ffe0c0', shadow: '#b9705f',
      lens: 1.12, formA: 0.38, rimA: 0.42, exitA: 0.6, sheenA: 0.4, lineW: 2.3,
      shine: [[0.25, 0.62, 0.03, 0.85], [0.72, 0.77, 0.034, 0.85]] },
  },
};

// ---- the shop things (models, drawn with the library's soft paint and coloured line)

export const CUP = { name: 'cup', palette: { china: '#fbf7ef', band: '#8fb7d6', tea: '#c98f5a', shade: '#e3dccf' }, parts: [
  { id: 'saucer', fill: 'china', ...soft, shape: E(176, 44, [0, -16]) },
  { id: 'well', fill: 'shade', ...bare, shape: E(110, 22, [0, -17]) },
  { id: 'handle', fill: 'china', ...soft, shape: { op: 'subtract', of: [E(50, 54, [52, -62]), E(26, 30, [54, -62])] } },
  { id: 'bowl', fill: 'china', ...soft, shape: { op: 'intersect', of: [E(104, 112, [0, -74]), { type: 'rect', params: { w: 130, h: 70 }, at: [0, -54] }] } },
  { id: 'band', fill: 'band', ...bare, shape: { op: 'intersect', of: [E(104, 112, [0, -74]), { type: 'rect', params: { w: 130, h: 11 }, at: [0, -64] }] } },
  { id: 'rim', fill: 'china', ...soft, shape: E(100, 26, [0, -89]) },
  { id: 'tea', fill: 'tea', ...bare, shape: E(82, 17, [0, -88]) },
] };

export const PLATES = { name: 'plates', palette: { china: '#fbf7ef', band: '#8fb7d6', shade: '#e3dccf' }, parts: [0, 1, 2, 3].flatMap((i) => [
  { id: `p${i}`, fill: 'china', ...soft, shape: E(190 - i * 3, 50, [i % 2 ? 3 : -2, -14 - i * 13]) },
  ...(i === 3 ? [{ id: 'ring', fill: 'band', ...bare, shape: { op: 'subtract', of: [E(160, 39, [3, -54]), E(146, 34, [3, -54])] } },
    { id: 'well', fill: 'shade', ...bare, shape: E(104, 22, [3, -53]) }] : []),
]) };

export const JARS = { name: 'jars', palette: { glass: '#cfe0dc', lid: '#c9a57a', jam: '#d9a2a0', clay: '#d9c3a6', leaf: '#b5c79b' }, parts: [
  { id: 'j1', fill: 'jam', ...soft, shape: { type: 'rrect', params: { w: 52, h: 60, r: 12 }, at: [0, -30] } },
  { id: 'l1', fill: 'lid', ...soft, shape: { type: 'rrect', params: { w: 44, h: 12, r: 4 }, at: [0, -64] } },
  { id: 'j2', fill: 'glass', ...soft, shape: { type: 'rrect', params: { w: 40, h: 78, r: 14 }, at: [66, -39] } },
  { id: 'l2', fill: 'lid', ...soft, shape: { type: 'rrect', params: { w: 22, h: 14, r: 4 }, at: [66, -84] } },
  { id: 'bowl', fill: 'clay', ...soft, shape: { op: 'intersect', of: [E(96, 84, [158, -42]), { type: 'rect', params: { w: 110, h: 42 }, at: [158, -21] }] } },
  { id: 'j3', fill: 'leaf', ...soft, shape: { type: 'rrect', params: { w: 46, h: 50, r: 10 }, at: [262, -25] } },
  { id: 'l3', fill: 'lid', ...soft, shape: { type: 'rrect', params: { w: 50, h: 10, r: 4 }, at: [262, -54] } },
] };

// a loose nut on the counter, by Tin
export const NUT = { name: 'loose', palette: { brass: '#d9bd78', hole: '#9a8a66' }, parts: [
  { id: 'nut', fill: 'brass', ...soft, shape: hex(17, [0, -9], 0.2) },
  { id: 'hole', fill: 'hole', ...bare, shape: E(13, 9, [0, -10]) }] };
