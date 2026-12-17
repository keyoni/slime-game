// The pen. Every shape is a list of points; the pen loosens them, fills them flat,
// cuts one hard shadow, and inks a clear line. Nothing here is an image.
import { noise } from './math'
import { DARK } from './body'
import { LINES, PLACE } from './blender'
import { curve } from './lines'
import type { Pt } from './types'

const INK = PLACE.ink_place

const SHADE = PLACE.shade

/** How a pen draws. Leave any of it out for the usual. */
export interface PenOptions {
  /** living: thick and thin, like a hand would. */
  line?: 'living' | 'even' | 'none'
  /** How thick. */
  w?: number
  /** How uneven, and how much that changes from one drawing to the next. */
  wob?: number
  boil?: number
  /** Whether to cut the hard shadow, where the light comes from, and how deep it goes. */
  cel?: boolean
  light?: number[]
  drop?: number
  seed?: number
  /** Which drawing this is, when it boils. */
  drawing?: number
  /** Finer (under 1) or coarser (over 1) outlines. */
  fine?: number
  /** Line weight for things inside a slime, and for the smallest details. */
  inn?: number
  det?: number
}
export interface ShapeOptions {
  fill?: string
  /** Painted inside the shape, cut off at its edge. */
  deco?(pen: Pen): void
  /** Shadow depth. 0 is none. */
  cut?: number
  shade?: string
  /** Shadows that other things throw on it. */
  cast?: Pt[][]
  /** Line weight (0 is none) and color. */
  lw?: number
  ink?: string
  /** Where to leave the line out. */
  hide?(p: Pt, i: number): boolean
  lineOnly?: boolean
  fillOnly?: boolean
}
/** A pen moved to a place, turned and scaled: draw on it as if it sat at 0,0. */
export interface Sheet {
  pen: Pen
  /** Where a point on the sheet really is. */
  T(p: Pt): Pt
  /** A soft closed shape, a shape with the points just as they are, and a loose line. */
  shape(P: Pt[], o?: ShapeOptions): Pt[]
  poly(P: Pt[], o?: ShapeOptions): Pt[]
  line(P: Pt[], o?: ShapeOptions): void
}

export class Pen {
  line: 'living' | 'even' | 'none' = 'living'
  w = 3
  wob = 1
  boil = 0.5
  cel = true
  seed = 0
  drawing = 0
  light = [LINES.light_x, LINES.light_y]
  drop = 12
  fine?: number
  inn = LINES.line_inside
  det = LINES.line_detail
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    o: PenOptions = {},
  ) {
    Object.assign(this, o)
  }
  /** Loosen: a slow unevenness that stays put, plus a tiny one that changes on every drawing. */
  loose(P: Pt[]): Pt[] {
    const { wob: w, boil: b, seed: s, drawing: d } = this
    if (!w && !b) return P
    return P.map((p) => {
      const q: Pt = [
        p[0] + w * 2.1 * noise(p[0] / 34, p[1] / 34, s) + b * 0.9 * noise(p[0] / 26, p[1] / 26, 90 + d),
        p[1] + w * 2.1 * noise(p[0] / 34, p[1] / 34, s + 40) + b * 0.9 * noise(p[0] / 26, p[1] / 26, 150 + d),
      ]
      q.t = p.t
      return q
    })
  }
  path(P: Pt[], dx = 0, dy = 0, open = false) {
    const c = this.ctx
    P.forEach((p, i) => (i ? c.lineTo(p[0] + dx, p[1] + dy) : c.moveTo(p[0] + dx, p[1] + dy)))
    if (!open) c.closePath()
  }
  /** One closed shape. Gives back the outline it really drew. */
  shape(P: Pt[], o: ShapeOptions = {}) {
    P = this.loose(P)
    if (P.length < 3) return P
    const c = this.ctx
    if (!o.lineOnly) {
      c.beginPath()
      this.path(P)
      c.fillStyle = o.fill!
      c.fill()
      const cut = o.cut ?? this.drop
      if (o.deco || (cut && this.cel) || o.cast) {
        c.save()
        c.beginPath()
        this.path(P)
        c.clip()
        if (o.deco) o.deco(this)
        if (this.cel) {
          c.globalCompositeOperation = 'multiply'
          c.fillStyle = o.shade || SHADE
          if (cut) {
            c.beginPath()
            c.rect(-4000, -4000, 9000, 9000)
            this.path(P, this.light[0] * cut, this.light[1] * cut)
            c.fill('evenodd')
          }
          for (const s of o.cast || []) {
            c.beginPath()
            this.path(this.loose(s))
            c.fill()
          }
        }
        c.restore()
      }
    }
    if (o.lw !== 0 && !o.fillOnly) this.ink(P, true, o)
    return P
  }
  /** Shapes that share one outside line. */
  fuse(L: (ShapeOptions & { P: Pt[] })[]) {
    L = L.map((o) => ({ ...o, P: o.P }))
    for (const o of L) this.shape(o.P, { ...o, lineOnly: true, lw: (o.lw ?? 1) * 1.25 })
    for (const o of L) this.shape(o.P, { ...o, fillOnly: true })
  }
  /** A loose line that tapers at both ends. */
  stroke(P: Pt[], o: ShapeOptions = {}) {
    if (P.length > 1) this.ink(this.loose(P), false, { lw: 0.72, ...o })
  }
  /** The line itself, along points that are already loosened. */
  ink(P: Pt[], closed: boolean, o: ShapeOptions) {
    if (this.line === 'none') return
    const n = P.length,
      w0 = this.w * (o.lw ?? 1) * 0.5,
      living = this.line === 'living'
    let A = 0
    if (closed)
      for (let i = 0; i < n; i++) {
        const p = P[i],
          q = P[(i + 1) % n]
        A += p[0] * q[1] - q[0] * p[1]
      }
    const sg = A > 0 ? 1 : -1
    const N = P.map((_, i) => {
      const a = closed ? P[(i + n - 1) % n] : P[Math.max(0, i - 1)],
        b = closed ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [((b[1] - a[1]) / l) * sg, (-(b[0] - a[0]) / l) * sg]
    })
    const wd = P.map((p, i) =>
      !living
        ? w0
        : w0 *
          (closed ? 1 - 0.5 * (N[i][0] * this.light[0] + N[i][1] * this.light[1]) : 1) *
          (this.wob ? 1 + 0.22 * noise(p[0] / 30, p[1] / 30, this.seed + 7) : 1),
    )
    const vis = P.map((p, i) => !(o.hide && o.hide(p, i)))
    const run = (idx: number[], loop: boolean) => {
      const m = idx.length
      if (m < 2) return
      let len = 0
      const D = idx.map((k, j) => (j ? (len += Math.hypot(P[k][0] - P[idx[j - 1]][0], P[k][1] - P[idx[j - 1]][1])) : 0))
      const e = (j: number) =>
        loop ? 1 : living ? Math.min(1, 0.12 + Math.min(D[j], len - D[j]) / Math.min(22, len * 0.4 + 0.01)) : 1
      this.ribbon(
        idx.map((k) => P[k]),
        idx.map((k) => N[k]),
        idx.map((k, j) => wd[k] * e(j)),
        loop,
        o.ink || INK,
      )
    }
    if (vis.every(Boolean))
      return run(
        P.map((_, i) => i),
        closed,
      )
    const st = closed ? vis.findIndex((v, i) => !v && vis[(i + 1) % n]) + 1 : 0
    let cur: number[] = []
    for (let j = 0; j < n; j++) {
      const i = (st + j) % n
      if (vis[i]) cur.push(i)
      else {
        run(cur, false)
        cur = []
      }
    }
    run(cur, false)
  }
  ribbon(P: Pt[], N: Pt[], W: number[], loop: boolean, color: string) {
    const c = this.ctx,
      A = P.map((p, i) => [p[0] + N[i][0] * W[i], p[1] + N[i][1] * W[i]]),
      B = P.map((p, i) => [p[0] - N[i][0] * W[i], p[1] - N[i][1] * W[i]]).reverse()
    c.fillStyle = color
    c.beginPath()
    if (loop) {
      this.path(A)
      this.path(B)
    } else this.path(A.concat(B))
    c.fill()
  }
  /** The part of P left over when P slides by dx, dy: a sole, a trim. Only inside a deco. */
  band(P: Pt[], dx: number, dy: number, color: string) {
    const c = this.ctx
    c.fillStyle = color
    c.beginPath()
    c.rect(-4000, -4000, 9000, 9000)
    this.path(P, dx, dy)
    c.fill('evenodd')
  }
}

/** A pen that draws at a place, turned and scaled. */
export const put = (pen: Pen, x: number, y: number, rot = 0, k = 1, kx = k): Sheet => {
  const c = Math.cos(rot),
    s = Math.sin(rot),
    T = (p: Pt): Pt => {
      const u = p[0] * kx,
        v = p[1] * k
      return [x + u * c - v * s, y + u * s + v * c, p[2]]
    }
  return {
    pen,
    T,
    shape: (P, o = {}) => pen.shape(curve(P.map(T), true, 3), { cut: 4, ...o, lw: pen.inn * (o.lw ?? 1.15) }),
    poly: (P, o = {}) => pen.shape(P.map(T), { cut: 3, ...o, lw: pen.inn * (o.lw ?? 1.15) }),
    line: (P, o = {}) => pen.stroke(curve(P.map(T), false, 3), { ink: DARK, ...o, lw: pen.det * (o.lw ?? 1) * 1.3 }),
  }
}
