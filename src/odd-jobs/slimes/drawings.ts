// Small things that go on a sheet: what gets caught inside slimes, and what they work with.
// They are all made in Blender. Here is only how their parts move; anything that keeps still is just thing(q, 'name').
import { clamp, mix } from './math'
import { DARK } from './body'
import { PLACE, thing } from './blender'
import { oval } from './lines'
import { put } from './pen'
import type { ThingName, Warp } from './blender'
import type { Slime } from './slime'
import type { Pen, Sheet } from './pen'
import type { Pt } from './types'

// ---- what gets stuck inside a slime --------------------------------------------------------------
export const DRAW = {
  fish: (q: Sheet, t: number) => {
    const w = Math.sin(t * 11) * 5
    thing(q, 'fish', { warp: { tail: (x, y) => [x, y + w * clamp((-17 - x) / 15, 0, 1)] } })
  },
  coin: (q: Sheet) => thing(q, 'coin'),
  /** t is how big it is right now. */
  star: (q: Sheet, t: number) => thing(q, 'star', { all: (x, y) => [x * t, y * t] }),
  bee: (q: Sheet, t: number) => {
    const f = Math.sin(t * 50) * 5,
      wing =
        (s: number): Warp =>
        (x, y) => [x, y + s * f * clamp((-12 - y) / 9, 0, 1)]
    thing(q, 'bee', { warp: { wing_a: wing(1), wing_b: wing(-1) } })
  },
  baby: (q: Sheet, t: number, col: string, bare: boolean) => {
    const s = 1 + 0.1 * Math.sin(t * 5)
    thing(q, 'baby', {
      col: { C0: col },
      skip: bare ? ['face'] : [],
      warp: { body: (x, y) => [x / s, y > 5 ? y : 5 + (y - 5) * s] },
    })
  },
  skull: (q: Sheet, S: Slime) => {
    const j = 3 * Math.max(S.wow, S.trd * (0.5 + 0.5 * Math.sin(S.t * 24)))
    thing(q, 'skull', { warp: { jaw: (x, y) => [x, y + j] } })
    if (S.noface) return
    const l = S.look,
      b = S.blink < 0 ? 0.15 : 1,
      r = 3.2 + S.wow * 1.5
    for (const s of [-1, 1])
      q.poly(oval(s * 11.5 + l[0] * 4, -4 - l[1] * 3, r, r * b), { fill: S.col[2], cut: 0, lw: 0 })
  },
}
/** Any thing that can float inside, moving if it has something to move. */
export const drawLoose = (q: Sheet, n: ThingName, t: number) => {
  if (n === 'fish' || n === 'star' || n === 'bee') DRAW[n](q, t)
  else thing(q, n)
}

// ---- what the slimes work with --------------------------------------------------------------------
export const THING = {
  carrot: (q: Sheet) => thing(q, 'carrot'),
  mush: (q: Sheet) => thing(q, 'mush'),
  spud: (q: Sheet) => thing(q, 'spud'),
  brick: (q: Sheet) => thing(q, 'brick'),
  roof: (q: Sheet) => thing(q, 'roof'),
  crud: (q: Sheet) => thing(q, 'crud'),
  bowl: (q: Sheet, t = 0) =>
    thing(q, 'bowl', {
      warp: { steam: (x, y) => [x + 3 * Math.sin(t * 2 + x * 0.1 + y * 0.32) * clamp((-16 - y) / 6, 0, 1), y] },
    }),
  bolt: (q: Sheet, C0: string = PLACE.bolt_on) => thing(q, 'bolt', { col: { C0 } }),
}

export const FOOD = ['carrot', 'mush', 'spud'] as const

/** The six pieces of a pot, and the middle of each one when the pot is whole. */
const BITS = ['pot_bit_1', 'pot_bit_2', 'pot_bit_3', 'pot_bit_4', 'pot_bit_5', 'pot_bit_6'] as const
export const MID: Pt[] = (
  [
    [-15, -30, -2, -31, -5, -14, -19, -10, -13, -22],
    [-2, -31, 15, -30, 13, -22, 17, -13, -5, -14],
    [-19, -10, -5, -14, 2, 4, -23, 6],
    [-5, -14, 17, -13, 23, 2, 2, 4],
    [-23, 6, 2, 4, -2, 24, -13, 24],
    [2, 4, 23, 2, 20, 14, 13, 24, -2, 24],
  ] as number[][]
).map((L) => {
  const n = L.length / 2
  return L.reduce((m, v, i) => ((m[i % 2] += v / n), m), [0, 0])
})

/** One piece of a broken pot. */
export const piece = (pen: Pen, i: number, x: number, y: number, r: number, col: string, k = 1) =>
  thing(put(pen, x, y, r, k), BITS[i], { col: { C0: col } })

/** The whole pot. gold shows where it was mended. */
export const pot = (pen: Pen, x: number, y: number, col: string, gold: boolean, k = 1, r = 0) =>
  thing(put(pen, x, y, r, k), 'pot', { col: { C0: col, Cdark: mix(col, DARK, 0.55) }, skip: gold ? [] : ['gold'] })
