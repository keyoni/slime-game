// What the game is made of: the slimes, what they eat, and the broken things people bring in.
// Everything here is data plus a small drawing. To add a worker: a feed, a kind, and at least one item with its need.
import { COLS, DRAW, MID, POT, THING, TOPS, crown0, curve, lerp, mix, oval, piece, pot, put, rnd, slosh, sm } from './slimes.js'
import type { PenLike, Sheet, Slime, SlimeSpec } from './slimes.js'

export type Need = 'wash' | 'mend' | 'tend' | 'light'
export type FeedId = 'grime' | 'sap' | 'herb' | 'ember'
export type KindId = 'dew' | 'mop' | 'patch' | 'sprig' | 'wick'
export type ItemId = 'shirt' | 'kettle' | 'pot' | 'boot' | 'plant' | 'lantern'

const DARK = '#2c2034'

// ---- feed --------------------------------------------------------------------------------------
export const FEEDS: Record<FeedId, { name: string; makes: KindId; draw(q: Sheet, t: number): void }> = {
  grime: { name: 'grime', makes: 'mop', draw: q => { q.shape([[-15, 2], [-9, -11], [3, -9], [13, -12], [16, 3], [7, 12], [-7, 10]], { fill: '#8b7350', cut: 4 }); q.line([[-7, -2], [-3, -3]]); q.line([[4, 3], [8, 2]]) } },
  sap: { name: 'sap', makes: 'patch', draw: q => { q.shape([[0, -19, 1], [10, -2], [9, 10], [0, 15], [-9, 10], [-10, -2]], { fill: '#f0a53a', cut: 5 }); q.poly(oval(-3.5, 3, 2.4, 4.2), { fill: '#fff0c4', cut: 0, lw: 0 }) } },
  herb: { name: 'herbs', makes: 'sprig', draw: q => { q.line([[0, 16], [1, 2], [0, -10]], { lw: 3, ink: '#4f7a3a' }); for (const [x, y, s] of [[0, 4, -1], [0, 0, 1], [0, -9, -1], [0, -11, 1]]) q.shape([[x, y, 1], [x + s * 8, y - 9], [x + s * 18, y - 8, 1], [x + s * 9, y + 1]], { fill: s > 0 ? '#9cc65a' : '#7da345', cut: 3 }) } },
  ember: { name: 'embers', makes: 'wick', draw: (q, t) => { const f = Math.sin(t * 9) * 2; q.shape([[-9, 2], [-8, -9], [f, -24, 1], [8, -9], [9, 2]], { fill: '#ffd45e', cut: 0 }); q.shape([[-14, 4], [-9, -5], [3, -6], [13, -3], [14, 8], [3, 13], [-10, 11]], { fill: '#4b3f52', cut: 4 }); q.line([[-6, 3], [0, 1], [4, 5], [9, 3]], { ink: '#ff9a3c', lw: 3 }) } },
}
export const FEED_IDS = Object.keys(FEEDS) as FeedId[]

// ---- what people bring in -----------------------------------------------------------------------
// f is how fixed it is, 0 to 1, so a worker can show it getting better. c picks a color.
const CLOTH = ['#5aa8ba', '#e0866a', '#a98bdb', '#efc35a']
const GLAZE = ['#5aa8ba', '#f0a04a', '#a98bdb', '#86cfa6']
const mud = (q: Sheet, f: number, spots: number[][]) => { const k = 1 - f; if (k < .06) return; for (const [x, y, r] of spots) q.shape(curve(oval(x, y, r * k * 1.2, r * k, 0, 7).map((p, i) => [p[0] + (i % 2) * 2.4 * k, p[1] + (i % 3) * 1.6 * k]), true, 3), { fill: '#7d6340', cut: 2, lw: .8 }) }

export const ITEMS: Record<ItemId, { name: string; need: Need; pay: number; draw(pen: PenLike, x: number, y: number, r: number, k: number, f: number, c: number, t: number): void }> = {
  shirt: { name: 'a muddy shirt', need: 'wash', pay: 6, draw(pen, x, y, r, k, f, c) {
    const q = put(pen, x, y, r, k), col = mix(CLOTH[c % 4], '#9a8560', .45 * (1 - f))
    q.shape([[-12, -25, 1], [0, -19], [12, -25, 1], [33, -13, 1], [26, 3, 1], [17, -3, 1], [18, 25, 1], [-18, 25, 1], [-17, -3, 1], [-26, 3, 1], [-33, -13, 1]], { fill: col, cut: 6 })
    q.line([[-12, -25], [0, -15], [12, -25]], { lw: 1.8 }); for (const by of [-6, 4, 14]) q.poly(oval(0, by, 1.8, 1.8), { fill: '#fffaf0', cut: 0, lw: .6 })
    mud(q, f, [[-10, 8, 9], [9, -8, 7], [22, -8, 5], [10, 17, 7]])
  } },
  kettle: { name: 'a sooty kettle', need: 'wash', pay: 8, draw(pen, x, y, r, k, f, c) {
    const q = put(pen, x, y, r, k), col = mix(GLAZE[(c + 1) % 4], '#4a4350', .82 * (1 - f))
    q.poly(curve([[-17, -12], [-15, -33], [0, -38], [15, -33], [17, -12]], false, 3).concat(curve([[12, -12], [11, -28], [0, -32], [-11, -28], [-12, -12]], false, 3)), { fill: '#6a4a3c', cut: 2 })
    q.shape([[20, -3, 1], [33, -10], [38, -21, 1], [44, -17, 1], [37, 0], [22, 12, 1]], { fill: col, cut: 3 }); q.shape([[-16, -14, 1], [16, -14, 1], [26, 4], [22, 22, 1], [-22, 22, 1], [-26, 4]], { fill: col, cut: 8 }); q.poly(oval(0, -14, 16, 4), { fill: mix(col, DARK, .25), cut: 0 }); q.poly(oval(0, -19, 4, 4), { fill: '#6a4a3c', cut: 1 })
    if (f > .7) q.shape([[-18, 4], [-15, -5], [-11, -8], [-13, 1], [-15, 9]], { fill: '#fffaf0', cut: 0, lw: 0 }); mud(q, f, [[-8, 8, 7], [10, 0, 6], [4, 16, 5]])
  } },
  pot: { name: 'a smashed pot', need: 'mend', pay: 8, draw(pen, x, y, r, k, f, c, t) {
    const col = GLAZE[c % 4], u = sm(.15, .85, f); if (u >= 1) return pot(pen, x, y, col, 1, k, r)
    for (let i = 0; i < POT.length; i++) { const a = i * 1.05 + t * 1.4 * (f > 0 ? 1 : 0), far = f > 0 ? 26 : 0, sx = f > 0 ? Math.cos(a) * far : (i - 2.5) * 11, sy = f > 0 ? Math.sin(a) * far * .8 : 16 - (i % 2) * 11; piece(pen, i, x + lerp(sx, MID[i][0], u) * k, y + lerp(sy, MID[i][1], u) * k, (1 - u) * (rnd(i, 5) - .5) * 4, col, k) }
  } },
  boot: { name: 'a split boot', need: 'mend', pay: 6, draw(pen, x, y, r, k, f, c) {
    const q = put(pen, x, y + 4 * k, r, k * 1.15), col = ['#9a6040', '#6f7f8a', '#b0664a', '#7d6a9a'][c % 4], gap = 11 * (1 - f)
    q.shape([[-11, 12, 1], [26, 12 + gap * .9, 1], [25, 18 + gap, 1], [-11, 18, 1]], { fill: '#4b3540', cut: 0 }); if (gap > 2) q.shape([[4, 11, 1], [23, 12, 1], [23, 13 + gap * .8, 1]], { fill: '#e8c9a0', cut: 0, lw: .7 })
    q.shape([[-10, -22, 1], [8, -22, 1], [8, -3], [22, 4], [25, 13, 1], [-10, 13, 1]], { fill: col, cut: 6 }); q.poly([[-12, -27], [10, -27], [10, -19], [-12, -19]], { fill: '#e2c792', cut: 2 }); q.line([[-1, -11], [7, -12]]); q.line([[0, -4], [8, -6]])
    if (f > .6) { q.line([[-8, 11], [2, 10], [14, 11], [24, 12]], { ink: '#f5c64e', lw: 3.4 }) } else q.line([[10, -1], [14, 5], [12, 9]], { lw: 2 })
  } },
  plant: { name: 'a wilted plant', need: 'tend', pay: 7, draw(pen, x, y, r, k, f, c) {
    const q = put(pen, x, y, r, k), g = mix('#a98f55', '#7da345', f), g2 = mix('#bfa469', '#9cc65a', f), up = sm(0, .9, f), hx = lerp(27, 2, up), hy = lerp(2, -42, up)
    q.line([[0, -2], [lerp(4, 1, up), lerp(-20, -22, up)], [lerp(18, 2, up), lerp(-19, -33, up)], [hx, hy]], { lw: 4.4, ink: mix('#8a7442', '#4f7a3a', f) })
    for (const s of [-1, 1]) { const dy = lerp(13, -13, up); q.shape([[1, -9, 1], [s * 11, -9 + dy * .5], [s * 23, -8 + dy, 1], [s * 10, -3 + dy * .4]], { fill: s > 0 ? g2 : g, cut: 3 }) }
    if (up > .5) { const o = sm(.5, 1, up), col = ['#e0668f', '#f5c64e', '#e4644a', '#a98bdb'][c % 4]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; q.poly(oval(hx + Math.cos(a) * 8 * o, hy + Math.sin(a) * 8 * o, 6.4 * o, 5 * o, a), { fill: col, cut: 2, lw: .8 }) } q.poly(oval(hx, hy, 5 * o, 5 * o), { fill: '#ffe9a3', cut: 1, lw: .8 }) } else q.shape([[hx - 6, hy - 2], [hx, hy - 6], [hx + 6, hy], [hx + 3, hy + 10], [hx - 4, hy + 8]], { fill: '#a0726a', cut: 3 })
    q.shape([[-17, 1, 1], [17, 1, 1], [13, 25, 1], [-13, 25, 1]], { fill: '#d0694a', cut: 6 }); q.poly([[-20, -5], [20, -5], [20, 4], [-20, 4]], { fill: '#de7f5c', cut: 3 })
  } },
  lantern: { name: 'a dead lantern', need: 'light', pay: 14, draw(pen, x, y, r, k, f, _c, t) {
    const q = put(pen, x, y, r, k), on = sm(.4, .9, f), c = pen.ctx
    if (on > 0) { c.save(); c.globalAlpha *= .3 * on; c.fillStyle = '#ffe88a'; c.beginPath(); pen.path(oval(x, y, 46 * k * (1 + .04 * Math.sin(t * 8)))); c.fill(); c.restore() }
    q.line([[-11, -24], [-9, -36], [0, -41], [9, -36], [11, -24]], { lw: 3 }); q.shape([[-16, -14, 1], [16, -14, 1], [18, 16, 1], [-18, 16, 1]], { fill: mix('#b9b0a6', '#ffe27a', on), cut: 5 })
    if (on > .1) q.shape([[-6, 12], [-6 * on, 0], [Math.sin(t * 9) * 2, -12 * on, 1], [6 * on, 0], [6, 12]], { fill: '#f08a3c', cut: 0 }); else q.line([[0, 14], [1, 6]], { lw: 2 })
    q.line([[-8, -14], [-9, 16]], { lw: 1.6 }); q.line([[8, -14], [9, 16]], { lw: 1.6 }); q.shape([[-20, -13, 1], [-8, -26, 1], [8, -26, 1], [20, -13, 1]], { fill: '#554657', cut: 3 }); q.poly([[-21, 15], [21, 15], [19, 25], [-19, 25]], { fill: '#554657', cut: 3 })
  } },
}

// ---- the slimes --------------------------------------------------------------------------------
TOPS.wick = { label: 'A wick', draw(S, pen, side) {
  if (side < 0) return; const [x, y, r] = crown0(S), q = put(pen, x, y, r, 1), f = Math.sin(S.t * 8) * 2 + (S.sl?.x || 0) * -.2, h = 1 + .12 * Math.sin(S.t * 11)
  q.line([[0, 8], [1, -2], [-1, -12]], { lw: 3.4 }); q.shape([[-9, -13], [-8, -25 * h], [f, -46 * h, 1], [8, -25 * h], [9, -13], [0, -7]], { fill: '#f08a3c', cut: 0 }); q.shape([[-4.5, -13], [-4, -20], [f * .6, -31 * h, 1], [4, -20], [4.5, -13]], { fill: '#ffe27a', cut: 0, lw: 0 })
} }

export interface Work { item: ItemId; c: number; f: number }
export interface Kind {
  name: string; does: string; line: string; need: Need | null; eats: FeedId | null; spec: SlimeSpec
  /** What floats inside. w is the thing it is working on, if any. */
  inside(S: Slime, pen: PenLike, w: Work | null): void
}
const base = { inside: 'none', top: 'none', eyes: 'none', mouth: 'none', trick: 'melt' }
const at = (S: Slime, h: number, a: number, r: number, f = .8) => slosh(S, S.at(h, a, r), f)
const carried = (S: Slime, pen: PenLike, w: Work, k: number, h = .46) => { const p = at(S, h, 0, 0, .7); ITEMS[w.item].draw(pen, p[0], p[1], .16 * Math.sin(S.t * 2.1), k, w.f, w.c, S.t); return p }
const ring = (S: Slime, pen: PenLike, n: number, max: number, speed: number) => { for (let i = 0; i < n; i++) { const u = (S.t * speed * (.6 + rnd(i, 1)) + rnd(i, 2)) % 1, p = at(S, .08 + .78 * u, i * 2.4, .62 * rnd(i, 3) + .15); pen.ink(oval(p[0], p[1], max * (.5 + .5 * rnd(i, 5))), true, { lw: pen.inn, ink: S.col[1] }) } }

export const KINDS: Record<KindId, Kind> = {
  dew: { name: 'Dew', does: 'is not anything yet', line: 'A plain slime. It turns into whatever it eats three of.', need: null, eats: null, spec: { ...base, shape: 'gumdrop', H: 80, R: 54, mat: 'clear', col: 'pearl', move: 'hop' },
    inside(S, pen) { ring(S, pen, 3, 4, .12) } },
  mop: { name: 'Mop', does: 'washes things', line: 'Clouds over with the dirt it takes in, then clears again.', need: 'wash', eats: 'grime', spec: { ...base, shape: 'mound', H: 92, R: 74, mat: 'clear', col: 'soda', move: 'glide' },
    inside(S, pen, w) {
      ring(S, pen, w ? 9 : 3, w ? 7 : 5, w ? .5 : .12); if (w) carried(S, pen, w, .98)
      const d = w ? Math.min(1, w.f * 1.6) * (1 - sm(.75, 1, w.f)) : 0, n = w ? 7 : 2; for (let i = 0; i < n; i++) { const k = w ? d : .8, p = at(S, .1 + .55 * rnd(i, 7), i * 2.2 + S.t * (w ? 1.3 : .2), .66, .9); if (k > .05) pen.shape(curve([[p[0] - 7 * k, p[1]], [p[0] - 2 * k, p[1] - 5 * k], [p[0] + 7 * k, p[1] - 2 * k], [p[0] + 3 * k, p[1] + 5 * k]], true, 3), { fill: ['#7d6340', '#6d7a3c', '#94603f'][i % 3], cut: 1, lw: pen.inn }) }
    } },
  patch: { name: 'Patch', does: 'mends things', line: 'Sticky all the way through. Leaves gold in the cracks.', need: 'mend', eats: 'sap', spec: { ...base, shape: 'mound', H: 106, R: 72, mat: 'jelly', col: 'berry', move: 'hop' },
    inside(S, pen, w) {
      if (w) { carried(S, pen, w, .95, .44); for (const s of [0, 1]) { const P: number[][] = []; for (let i = 0; i <= 14; i++) { const a = S.t * 2.6 + s * 3.1 + i * .13; P.push(at(S, .4 + .16 * Math.sin(a * 1.3 + s), a, .6, .8)) } pen.stroke(P, { lw: pen.inn * 2.6, ink: '#ffd45e' }) } return }
      const p = at(S, .4, .5 * Math.sin(S.t * .5), .2), q = put(pen, p[0], p[1], .3 * Math.sin(S.t * .9), 1); q.poly([[-9, -11], [9, -11], [9, 11], [-9, 11]], { fill: '#f5c64e', cut: 3 }); for (const y of [-6, -1, 4]) q.line([[-9, y + 1], [9, y - 1]], { ink: '#b9822c', lw: 1.6 }); q.poly([[-13, -15], [13, -15], [12, -10], [-12, -10]], { fill: '#b98250', cut: 1 }); q.poly([[-12, 10], [12, 10], [13, 15], [-13, 15]], { fill: '#b98250', cut: 1 })
    } },
  sprig: { name: 'Sprig', does: 'looks after plants', line: 'Holds wilted things in its middle until they feel better.', need: 'tend', eats: 'herb', spec: { ...base, shape: 'gumdrop', H: 104, R: 62, mat: 'jelly', col: 'mint', top: 'sprout', move: 'hop' },
    inside(S, pen, w) {
      if (w) carried(S, pen, w, .98, .4); const n = w ? 7 : 1
      for (let i = 0; i < n; i++) { const a = S.t * (w ? 1.5 : .4) + i * .9, p = at(S, w ? .2 + .5 * rnd(i, 4) : .34, a, w ? .66 : .2); w ? pen.shape(oval(p[0], p[1], 3.2, 4.6), { fill: '#cdeffa', cut: 0, lw: pen.inn }) : put(pen, p[0], p[1], .5 * Math.sin(S.t * .7), 1).shape([[0, -13, 1], [10, 0], [7, 11], [-7, 11], [-10, 0]], { fill: '#a8764a', cut: 4 }) }
    } },
  wick: { name: 'Wick', does: 'lights lanterns', line: 'Melts a little every evening. Never seems to get smaller.', need: 'light', eats: 'ember', spec: { ...base, shape: 'tall', H: 128, R: 52, mat: 'jelly', col: 'cream', top: 'wick', move: 'ooze' },
    inside(S, pen, w) {
      const p = at(S, .42, 0, 0, .5), c = pen.ctx, b = 1 + .07 * Math.sin(S.t * 7); c.save(); for (const [r, a] of [[34, .35], [22, .45]]) { c.globalAlpha = a; c.fillStyle = '#ffd45e'; c.beginPath(); pen.path(oval(p[0], p[1], r * b, r * 1.35 * b)); c.fill() } c.restore()
      if (w) carried(S, pen, w, .85, .4); else put(pen, p[0], p[1] + 8, 0, .8 * b).shape([[-9, 8], [-9, -4], [Math.sin(S.t * 8) * 3, -24, 1], [9, -4], [9, 8], [0, 13]], { fill: '#f08a3c', cut: 0 })
    } },
}
COLS.cream = ['#f7e3bb', '#d9a67c', '#fff6d8']
COLS.pearl = ['#e4dfec', '#aba0c6', '#ffffff']
export const KIND_IDS = Object.keys(KINDS) as KindId[]
export const workerFor = (n: Need) => KIND_IDS.find(k => KINDS[k].need === n)!

/** The small round tag that says what a thing needs, in the color of the worker who can do it. */
export const NEEDS: Record<Need, { verb: string; col: string; draw(q: Sheet): void }> = {
  wash: { verb: 'needs a wash', col: '#97d8d8', draw: q => { for (const [x, y, r] of [[-4, 3, 6], [5, -1, 4.6], [-2, -7, 3.4]]) q.poly(oval(x, y, r), { fill: '#f4fffb', cut: 0, lw: .9 }) } },
  mend: { verb: 'needs mending', col: '#f08fae', draw: q => { q.line([[-8, 8], [7, -7]], { lw: 3.4 }); q.line([[7, -7], [10, -3], [3, 1], [8, 7], [2, 10]], { lw: 1.8, ink: '#b0492c' }) } },
  tend: { verb: 'needs tending', col: '#b7e3a0', draw: q => { q.shape([[0, 10, 1], [-10, 2], [-7, -8], [8, -11, 1], [9, 2]], { fill: '#6f9c45', cut: 0 }); q.line([[0, 10], [2, 0], [6, -8]], { lw: 1.4 }) } },
  light: { verb: 'needs a light', col: '#ffe27a', draw: q => q.shape([[-7, 4], [-5, -4], [0, -12, 1], [6, -3], [7, 4], [0, 10]], { fill: '#f08a3c', cut: 0 }) },
}
export { DRAW, THING }
