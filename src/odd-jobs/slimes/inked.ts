// The pen for people. People are 3D models in Blender, and 3d/slimes/scripts/bram.py redraws one from the shop's side as
// flat areas and lines. This paints that drawing. The same pen as 3d/point_and_click/viewer/draw.ts.
import { PLACE } from './blender'

/** A drawing, as the script writes it. */
export interface Inked {
  /** Curves: points x, y, x, y; which of them are corners; closed or not. */
  c: { p: number[]; k: number[]; o?: number }[]
  /** Areas: color number, loops of curves (number, backwards or not), all in shade or not, and the shaded parts. */
  r: { i: number; l: number[][][]; f?: number; h: { p: number[]; k: number[] }[] }[]
  /** Lines: which curves, how heavy, closed or not. */
  s: { r: number[][]; w: number; o?: number }[]
}
export interface InkedPen {
  line: number
  /** How heavy lines inside the figure are, next to its outline. */
  inner: number
  ink: string
}

type P2 = [number, number]
/** A bezier: start, two handles, end. */
type Seg = [P2, P2, P2, P2]

const SWELL = 0.55

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 ^ 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
}
const noise = (x: number, y: number, s: number) => {
  const a = Math.floor(x),
    b = Math.floor(y),
    f = x - a,
    g = y - b,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g)
  return (
    (hash(a, b, s) * (1 - u) + hash(a + 1, b, s) * u) * (1 - v) +
    (hash(a, b + 1, s) * (1 - u) + hash(a + 1, b + 1, s) * u) * v
  )
}

/** A smooth line through the points, sharp at the corners. */
function smooth(L: number[], corners: number[], loop: boolean): Seg[] {
  const P: P2[] = []
  for (let i = 0; i < L.length; i += 2) P.push([L[i], L[i + 1]])
  const n = P.length,
    corner = new Set(corners)
  if (n < 2) return []
  const d = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
    v = (a: P2, b: P2): P2 => {
      const l = d(a, b)
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    }
  const T = P.map((p, i): [P2, P2] => {
    let a: P2 | undefined = P[i - 1],
      b: P2 | undefined = P[i + 1]
    if ((i === 0 || i === n - 1) && loop && !corner.has(0) && !corner.has(n - 1)) {
      a = P[i === 0 ? n - 2 : i - 1]
      b = P[i === n - 1 ? 1 : i + 1]
    }
    if (!a || !b || corner.has(i)) {
      const q = a ? v(a, p) : v(p, b!)
      return [q, b ? v(p, b) : q]
    }
    const la = d(a, p),
      lb = d(p, b),
      u = v(a, p),
      w = v(p, b),
      m = [u[0] * lb + w[0] * la, u[1] * lb + w[1] * la],
      l = Math.hypot(m[0], m[1]) || 1,
      t: P2 = [m[0] / l, m[1] / l]
    return [t, t]
  })
  const S: Seg[] = []
  for (let i = 0; i < n - 1; i++) {
    const p = P[i],
      q = P[i + 1],
      l = d(p, q) / 3,
      a = T[i][1],
      b = T[i + 1][0]
    S.push([p, [p[0] + a[0] * l, p[1] + a[1] * l], [q[0] - b[0] * l, q[1] - b[1] * l], q])
  }
  return S
}
const flip = (S: Seg[]) => S.map(([a, b, c, d]): Seg => [d, c, b, a]).reverse()

/** The outline of one pen stroke along S, w wide. under says how much heavier it is on the side away from the light. */
function stroke(
  S: Seg[],
  w: number,
  seed: number,
  loop: boolean,
  under: (nx: number, ny: number) => number,
  over = 1.5,
): P2[] {
  const P: P2[] = []
  for (const [a, b, c, d] of S) {
    const n = Math.max(2, Math.min(40, Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / 4)))
    for (let i = P.length ? 1 : 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t,
        e = u * u * u,
        f = 3 * u * u * t,
        g = 3 * u * t * t,
        h = t * t * t
      P.push([a[0] * e + b[0] * f + c[0] * g + d[0] * h, a[1] * e + b[1] * f + c[1] * g + d[1] * h])
    }
  }
  const n = P.length,
    L = [0]
  for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  const len = L[n - 1]
  if (n < 2 || len < 2) return []
  if (!loop && over)
    for (const [i, j] of [
      [0, 1],
      [n - 1, n - 2],
    ]) {
      const l = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) || 1,
        o = Math.min(over, len * 0.08)
      P[i] = [P[i][0] + ((P[i][0] - P[j][0]) / l) * o, P[i][1] + ((P[i][1] - P[j][1]) / l) * o]
    }
  const A: P2[] = [],
    B: P2[] = []
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l,
      s = L[i],
      press = 1 + SWELL * (0.55 * noise(s / 70, seed, 7) + 0.55 * under(nx, ny)),
      tip = loop ? 1 : Math.min(1, 0.35 + (0.65 * Math.min(s, len - s)) / Math.min(16, len * 0.35)),
      q = w * 0.5 * press * tip
    A.push([P[i][0] + nx * q, P[i][1] + ny * q])
    B.push([P[i][0] - nx * q, P[i][1] - ny * q])
  }
  return [...A, ...B.reverse()]
}

/** A color in the shade. */
const shadeOf = (hex: string) => {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
    m = rgb(PLACE.shade)
  return (
    '#' +
    rgb(hex)
      .map((x, i) =>
        Math.round(255 * Math.min(1, x * m[i] + 0.02))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

const area = (L: Seg[][]) => {
  const p = new Path2D()
  for (const S of L) {
    if (!S.length) continue
    p.moveTo(...S[0][0])
    for (const s of S) p.bezierCurveTo(...s[1], ...s[2], ...s[3])
    p.closePath()
  }
  return p
}
const ribbon = (P: P2[]) => {
  const p = new Path2D()
  P.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)))
  p.closePath()
  return p
}

/** Everything a drawing is painted with, worked out once. Paint it as often as you like. */
export type Ready = { path: Path2D; col: string; line?: boolean; clip?: Path2D }[]

/** T is the drawing, colors by number, and extra are fine lines that lie on it (hair, folds), each a list x, y, x, y. */
export function ready(T: Inked, colors: Record<string, string>, pen: InkedPen, extra: number[][], detail: number) {
  const out: Ready = [],
    C = T.c.map((c) => smooth(c.p, c.k, !!c.o))
  for (const r of T.r) {
    const col = colors[r.i]
    if (!col) continue
    const path = area(r.l.map((L) => L.flatMap(([i, back]) => (back ? flip(C[i]) : C[i])))),
      dark = shadeOf(col)
    out.push({ path, col: r.f ? dark : col })
    if (!r.f && r.h.length) out.push({ path: area(r.h.map((h) => smooth(h.p, h.k, true))), col: dark, clip: path })
  }
  const under = (nx: number, ny: number) => Math.abs(nx) * 0.35 + Math.abs(ny) * 0.75 - 0.5,
    ink = (P: P2[]) => P.length && out.push({ path: ribbon(P), col: pen.ink, line: true })
  T.s.forEach((s, k) => {
    const w = s.w >= 0.95 ? s.w : s.w * pen.inner,
      all: Seg[][] = []
    let run: Seg[] = []
    const cut = () => {
      all.push(run)
      run = []
    }
    for (const [i, back] of s.r) {
      const c = T.c[i],
        n = c.p.length / 2 - 1,
        K = new Set(c.k.map((q) => (back ? n - q : q)))
      ;(back ? flip(C[i]) : C[i]).forEach((g, j) => {
        if (K.has(j) && run.length) cut()
        run.push(g)
      })
      if (K.has(n)) cut()
    }
    if (run.length) cut()
    all.forEach((r, j) => ink(stroke(r, pen.line * w, k * 7 + j + 31, !!s.o && all.length === 1, under)))
  })
  extra.forEach((m, k) => ink(stroke(smooth(m, [], false), pen.line * detail, k + 31, false, () => 0, 0)))
  return out
}

export function paint(c: CanvasRenderingContext2D, R: Ready) {
  for (const { path, col, line, clip } of R) {
    c.fillStyle = col
    if (clip) {
      c.save()
      c.clip(clip, 'evenodd')
    }
    c.fill(path, line ? 'nonzero' : 'evenodd')
    if (clip) c.restore()
  }
}
