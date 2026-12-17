// Everything made in Blender: bodies, colors, looks, and the things in and on the slimes.
// It comes from 3d/slimes/blend/slimes.blend. To bring in a change: npm run slimes. Do not edit blender/slimes.json by hand.
// The names below are read from that file, so if something is renamed or removed in Blender, TypeScript points at what used it.
import data from './blender/slimes.json'
import { TAU } from './math'
import type { Pen, Sheet } from './pen'
import type { Look, Palette, Pt, ShapeName } from './types'

export type BodyName = keyof typeof data.bodies
export type ThingName = keyof typeof data.things

/** A body, measured from its model. */
export interface Body {
  H: number
  R: number
  /** How much bigger than usual it was built. */
  size: number
  /** 1 when it is round, or how many directions it was measured in. */
  n: number
  /** Half width at every height, and for each direction, as a share of R. */
  r: number[]
  col: Palette
  look: Look
  /** Two in one: how far apart, how wide and tall the right half is, and its colors. */
  gap?: number
  right?: number[]
  col2?: Palette
}
/** Where the eyes and mouth were put on the model. */
interface MadeFace {
  h: number
  eyes?: string
  es?: number
  gap?: number
  mouth: string
  mw?: number
  mv?: number
}

export const BODIES: Record<BodyName, Body> = data.bodies
export const PLAIN: Record<ShapeName, Body> = data.shapes
export const MADE_FACES: Partial<Record<BodyName, MadeFace>> = data.faces
/** Colors for everything that is not a slime: ground, ink, water, flames. */
export const PLACE = data.place
/** Line weights, and where the light comes from. */
export const LINES = data.pen
/** Where the bubbles, thorns, crystals, crust, drips and puddle edge sit. Each list is as the export script wrote it. */
export const PARTS: {
  bubble: number[][]
  thorn: number[][]
  crystal: number[][]
  drip: number[][]
  edge: number[][]
} = data.parts
/** The crust of a volcano: row, angle, outline. */
export const CRUST = (data.parts.crust as [number, number, number[]][]).map(([row, a, P]) => ({ row, a, P: pairs(P) }))
export const {
  crust: CRUST_COL,
  lava: LAVA,
  gem: GEM,
  many: MANY_EYES,
  caramel: CARAMEL,
  cols: MADE_COLS,
  looks: LOOKS,
} = data
export const CUP = data.cup

/** Something floating inside: which one it is, what, height, angle, distance out, turn and size. */
export interface Loose {
  i: number
  n: ThingName
  h: number
  a: number
  r: number
  q: number
  k: number
  /** Its own color. */
  col?: string
}
const loose = (L: (string | number)[][]) =>
  L.map(([i, n, h, a, r, q, k, col]) => ({ i, n, h, a, r, q, k, col }) as Loose)
export const LOOSE = {
  eggs: loose(data.inside.eggs),
  bee: loose(data.inside.bee),
  stars: loose(data.inside.stars),
  babies: loose(data.inside.babies),
  bubbles: loose(data.inside.bubbles),
  fruit: loose(data.inside.fruit),
  pockets: loose(data.inside.pockets),
  bones: loose(data.inside.bones),
}

/** How far the skin is from the middle at a height share and an angle from the face, as a share of R. No angle gives the average, or the narrowest for a square one. */
export function skin(B: Body, h: number, a?: number, square = false) {
  const N = B.r.length / B.n,
    f = (Math.acos(1 - 2 * Math.min(1, Math.max(0, h))) / Math.PI) * (N - 1),
    i = Math.min(N - 2, Math.floor(f)),
    u = f - i
  if (B.n === 1) return B.r[i] + (B.r[i + 1] - B.r[i]) * u
  if (a === undefined) {
    let s = 0,
      m = 9
    for (let k = 0; k < B.n; k++) {
      const r = B.r[i * B.n + k] * (1 - u) + B.r[(i + 1) * B.n + k] * u
      s += r
      m = Math.min(m, r)
    }
    return square ? m : s / B.n
  }
  const g = ((((a / TAU) % 1) + 1) % 1) * B.n,
    j = Math.floor(g) % B.n,
    v = g - Math.floor(g),
    k = (j + 1) % B.n,
    at = (n: number) => B.r[n * B.n + j] * (1 - v) + B.r[n * B.n + k] * v
  return at(i) * (1 - u) + at(i + 1) * u
}

// ---- things ------------------------------------------------------------------------------------
/** One shape or line of a thing. */
interface Piece<P> {
  P: P
  /** 1 for a line. */
  l?: number
  /** A color, or a name such as C0 that whoever draws it fills in. */
  c?: string
  w: number
  cut?: number
  /** How see-through. */
  a?: number
  part?: string
  shadows?: Pt[][]
  /** Painted on it, cut off at its edge. */
  in?: Piece<P>[]
}
function pairs(L: number[]) {
  const O: Pt[] = []
  for (let i = 0; i < L.length; i += 2) O.push([L[i], L[i + 1]])
  return O
}
const read = (L: Piece<number[]>[]): Piece<Pt[]>[] => L.map((p) => ({ ...p, P: pairs(p.P), in: p.in && read(p.in) }))
const THINGS = Object.fromEntries(
  Object.entries(data.things as Record<string, { raw?: number; L: Piece<number[]>[] }>).map(([n, t]) => [
    n,
    { raw: !!t.raw, L: read(t.L) },
  ]),
) as Record<ThingName, { raw: boolean; L: Piece<Pt[]>[] }>

export type Warp = (x: number, y: number) => number[]
export interface ThingOptions {
  /** Fills in named colors: { C0: '#...' }. */
  col?: Record<string, string>
  /** Parts to leave out. */
  skip?: string[]
  /** Moves the points of a part, or of everything. */
  warp?: Record<string, Warp>
  all?: Warp
}
/** The highest point of a part. */
export const topOf = (name: ThingName, part: string) =>
  Math.min(...THINGS[name].L.find((r) => r.part === part)!.P.map((p) => p[1]))

/** Draw something made in Blender on a sheet. */
export function thing(q: Pick<Sheet, 'pen' | 'T'>, name: ThingName, o: ThingOptions = {}) {
  const { raw, L } = THINGS[name],
    inner = raw ? 1 : q.pen.inn,
    detail = raw ? 1 : q.pen.det,
    col = (c: string) => o.col?.[c] ?? c
  const go = (pen: Pen, L: Piece<Pt[]>[]) => {
    for (const r of L) {
      if (r.part && o.skip?.includes(r.part)) continue
      const w = (r.part && o.warp?.[r.part]) || o.all,
        P = (w ? r.P.map((p): Pt => w(p[0], p[1])) : r.P).map(q.T)
      if (r.l) {
        pen.stroke(P, { lw: r.w * detail, ink: r.c ? col(r.c) : raw ? PLACE.ink_place : PLACE.ink })
        continue
      }
      const c = pen.ctx,
        a = c.globalAlpha
      if (r.a) c.globalAlpha = a * r.a
      pen.shape(P, {
        fill: col(r.c!),
        cut: r.cut,
        lw: r.w * inner,
        cast: r.shadows,
        deco: r.in && ((k) => go(k, r.in!)),
      })
      if (r.a) c.globalAlpha = a
    }
  }
  go(q.pen, L)
}
