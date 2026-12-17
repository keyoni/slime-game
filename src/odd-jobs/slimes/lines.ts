// Lists of points: making them, smoothing them, and finding the outline of a body.
import { TAU, clamp, lerp } from './math'
import type { Pt, Lump } from './types'

/** Smooth curve through points. A third value of 1 makes that point a corner. */
export function curve(P: Pt[], closed = false, step = 5) {
  const n = P.length,
    out: Pt[] = [],
    at = (i: number) => (closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2),
      L = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1e-6
    const dir = (p: Pt, q: Pt) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      return [((q[0] - p[0]) / l) * L, ((q[1] - p[1]) / l) * L]
    }
    const m = b[2] ? dir(b, c) : dir(a, c),
      w = c[2] ? dir(b, c) : dir(b, d),
      k = Math.max(2, Math.ceil(L / step))
    for (let j = 0; j < k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t,
        h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2]
      out.push([
        h[0] * b[0] + h[1] * m[0] + h[2] * c[0] + h[3] * w[0],
        h[0] * b[1] + h[1] * m[1] + h[2] * c[1] + h[3] * w[1],
      ])
    }
  }
  if (!closed) out.push(P[n - 1].slice(0, 2))
  return out
}

/** A bendy tube through points with a radius at each. Points carry .t, how far along they are. */
export function tube(P: Pt[], R: number[], step = 4) {
  const C: number[] = [],
    n = P.length
  for (let i = 0; i < n - 1; i++) {
    const k = Math.max(3, Math.ceil(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / step))
    for (let j = 0; j < k; j++) C.push((i + j / k) / (n - 1))
  }
  C.push(1)
  const at = (t: number) => {
    const f = t * (n - 1),
      i = Math.min(n - 2, Math.floor(f)),
      u = f - i,
      g = (k: number) => P[clamp(k, 0, n - 1)],
      a = g(i - 1),
      b = g(i),
      c = g(i + 1),
      d = g(i + 2),
      q = (k: number) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * u +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)
    return [q(0), q(1), lerp(R[i], R[i + 1], u * u * (3 - 2 * u) * 0.5 + u * 0.5)]
  }
  const S = C.map(at),
    L: Pt[] = [],
    Q: Pt[] = []
  const ang = S.map((_, i) => {
    const a = S[Math.max(0, i - 1)],
      b = S[Math.min(S.length - 1, i + 1)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  })
  const put = (A: Pt[], i: number, off: number) => {
    const p: Pt = [S[i][0] + Math.cos(ang[i] + off) * S[i][2], S[i][1] + Math.sin(ang[i] + off) * S[i][2]]
    p.t = C[i]
    A.push(p)
  }
  S.forEach((_, i) => {
    put(L, i, -Math.PI / 2)
    put(Q, i, Math.PI / 2)
  })
  const e = S.length - 1,
    m = 7
  for (let k = 1; k < m; k++) put(L, e, -Math.PI / 2 + (Math.PI * k) / m)
  const out = L.concat(Q.reverse())
  for (let k = 1; k < m; k++) put(out, 0, Math.PI / 2 + (Math.PI * k) / m)
  return out
}

/** rot turns it. n is how many points, 0 to choose by size. */
export function oval(x: number, y: number, rx: number, ry = rx, rot = 0, n = 0) {
  n = n || Math.max(12, Math.ceil((rx + ry) * 0.7))
  const c = Math.cos(rot),
    s = Math.sin(rot),
    o: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      u = Math.cos(a) * rx,
      v = Math.sin(a) * ry
    o.push([x + u * c - v * s, y + u * s + v * c])
  }
  return o
}

export const inside = (p: Pt, P: Pt[]) => {
  let r = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (
      P[i][1] > p[1] !== P[j][1] > p[1] &&
      p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
    )
      r = !r
  return r
}

/** Hang a whole thing on one leaning curve. A = how far round it bends by height H. */
export const bend =
  (A: number, H: number) =>
  ([x, y, c]: Pt): Pt => {
    const h = -y / H,
      k = A * h,
      a = Math.abs(A) < 1e-4
    return [
      (a ? 0 : (H / A) * (1 - Math.cos(k))) + x * Math.cos(k),
      (a ? y : (-H / A) * Math.sin(k)) + x * Math.sin(k),
      c,
    ]
  }

/** Rounds an outline off, k times over. */
export const soft = (P: Pt[], k = 4) => {
  const n = P.length
  for (; k--;)
    P = P.map((p, i) => {
      const a = P[(i + n - 1) % n],
        b = P[(i + 1) % n]
      return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4]
    })
  return P
}

/** Melt lumps [x, y, rx, ry, k] into closed outlines. k = how far they reach for each other. */
export function contour(E: Lump[], cell: number) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9
  for (const [x, y, a, b, k] of E) {
    x0 = Math.min(x0, x - a - k)
    x1 = Math.max(x1, x + a + k)
    y0 = Math.min(y0, y - b - k)
    y1 = Math.max(y1, y + b + k)
  }
  const pad = cell * 3
  x0 -= pad
  y0 -= pad
  const nx = Math.ceil((x1 + pad - x0) / cell) + 1,
    ny = Math.ceil((y1 + pad - y0) / cell) + 1,
    F = new Float32Array(nx * ny).fill(1e3)
  for (const [x, y, a, b, k] of E) {
    const p = k + cell * 2.5,
      i0 = Math.max(0, Math.floor((x - a - p - x0) / cell)),
      i1 = Math.min(nx - 1, Math.ceil((x + a + p - x0) / cell)),
      j0 = Math.max(0, Math.floor((y - b - p - y0) / cell)),
      j1 = Math.min(ny - 1, Math.ceil((y + b + p - y0) / cell))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const u = (x0 + i * cell - x) / a,
          v = (y0 + j * cell - y) / b,
          q = Math.hypot(u, v),
          g = Math.hypot(u / a, v / b) || 1e-6,
          d = (q * (q - 1)) / g,
          n = j * nx + i,
          f = F[n]
        if (k > 0) {
          const h = Math.max(k - Math.abs(f - d), 0) / k
          F[n] = Math.min(f, d) - h * h * k * 0.25
        } else if (d < f) F[n] = d
      }
  }
  const next = new Map<number, number>(),
    at = new Map<number, Pt>(),
    cut = (a: number, b: number) => a / (a - b)
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const n = j * nx + i,
        v = [F[n], F[n + 1], F[n + nx + 1], F[n + nx]],
        m = +(v[0] < 0) + +(v[1] < 0) * 2 + +(v[2] < 0) * 4 + +(v[3] < 0) * 8
      if (!m || m === 15) continue
      const key = [n * 2, (n + 1) * 2 + 1, (n + nx) * 2, n * 2 + 1],
        out: number[] = [],
        inn: number[] = []
      for (let e = 0; e < 4; e++) {
        const a = v[e],
          b = v[(e + 1) % 4]
        if (a < 0 === b < 0) continue
        ;(a < 0 ? out : inn).push(e)
        if (!at.has(key[e])) {
          const t = cut(a, b),
            X = x0 + i * cell,
            Y = y0 + j * cell
          at.set(
            key[e],
            e === 0
              ? [X + t * cell, Y]
              : e === 1
                ? [X + cell, Y + t * cell]
                : e === 2
                  ? [X + cell - t * cell, Y + cell]
                  : [X, Y + cell - t * cell],
          )
        }
      }
      for (const a of out) {
        let b = inn[0],
          best = 9
        for (const q of inn) {
          const d = (a - q + 4) % 4
          if (d < best) {
            best = d
            b = q
          }
        }
        next.set(key[a], key[b])
      }
    }
  const loops: Pt[][] = []
  while (next.size) {
    const s = next.keys().next().value!,
      P: Pt[] = []
    let k = s
    while (next.has(k)) {
      P.push(at.get(k)!)
      const q = next.get(k)!
      next.delete(k)
      k = q
    }
    if (P.length > 5) loops.push(P)
  }
  return loops
    .map((P) => {
      let A = 0
      for (let i = 0; i < P.length; i++) {
        const p = P[i],
          q = P[(i + 1) % P.length]
        A += p[0] * q[1] - q[0] * p[1]
      }
      return { P, A: A / 2 }
    })
    .sort((a, b) => Math.abs(b.A) - Math.abs(a.A))
    .filter((l, i, L) => i === 0 || (l.A * L[0].A > 0 && Math.abs(l.A) > 12))
}

/** Even spacing, then a gentle smooth, so the pen gets a calm line. */
export function calm(P: Pt[], step: number, n: number) {
  const O: Pt[] = []
  let acc = 0
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    while (acc < l) {
      const t = acc / l
      O.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      acc += step
    }
    acc -= l
  }
  return O.length > 8 ? soft(O, n) : O
}
