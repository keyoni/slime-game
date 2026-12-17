// The bodies. A shape is a half width at every height (r), and whatever else makes it special.
import { TAU, bell, clamp, hash, lerp, mix, rnd, sm } from './math'
import { CY, DARK, SY } from './body'
import { curve, oval, tube } from './lines'
import { COLS } from './looks'
import { face } from './faces'
import type { Slime } from './slime'
import type { Pen } from './pen'
import type { Pt, Lump, ShapeName, Shape } from './types'

/** The usual body: a stack of rings from the ground up. */
export const rings = (S: Slime, E: Lump[]) => {
  const n = clamp(Math.ceil((S.H * S.s) / 5.5), 14, 60),
    thick = ((S.H * S.s) / n) * 1.5
  for (let i = 0; i <= n; i++) {
    const h = Math.sin(((i / n) * Math.PI) / 2),
      [qx, qz, b] = S.lv(h),
      ox = qx + (S.off ? S.off[0] : 0),
      oz = qz + (S.off ? S.off[1] : 0),
      r = Math.max(2, S.R * S.prof(h) * S.wide(h, b)),
      p = S.tip([ox, -S.up(h) * CY + oz * SY])
    E.push([p[0], p[1], r, Math.max(Math.min(thick, r), r * SY), 0])
  }
}

const dome = (h: number, p = 2.5) => Math.sqrt(Math.max(0, 1 - h ** p))

const lobes = (S: Slime, f: (side: number) => void) => {
  const g = S.gap ?? 0.42,
    a = S.yaw,
    R = S.R,
    H = S.H
  for (const s of Math.sin(a) > 0 ? [1, -1] : [-1, 1]) {
    S.off = [s * Math.cos(a) * R * g, -s * Math.sin(a) * R * g]
    S.R = R * (s < 0 ? 0.7 : 0.62)
    S.H = H * (s < 0 ? 1 : 0.84)
    f(s)
  }
  S.off = null
  S.R = R
  S.H = H
}

const cubeK = () => [0.25, 0.75, 1.25, 1.75].map((q) => q * Math.PI)

const hullOf = (P: Pt[]) => {
  P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (L: Pt[]) => {
    const H: Pt[] = []
    for (const p of L) {
      while (
        H.length > 1 &&
        (H.at(-1)![0] - H.at(-2)![0]) * (p[1] - H.at(-2)![1]) - (H.at(-1)![1] - H.at(-2)![1]) * (p[0] - H.at(-2)![0]) <=
          0
      )
        H.pop()
      H.push(p)
    }
    H.pop()
    return H
  }
  return half(P).concat(half(P.reverse()))
}

const bubs = (S: Slime) => {
  const O: { x: number; y: number; r: number; z: number; i: number }[] = []
  for (let i = 0; i < 17; i++) {
    const h = [0, 0.02, 0.04, 0, 0.06, 0.02, 0.3, 0.34, 0.38, 0.3, 0.42, 0.34, 0.62, 0.66, 0.6, 0.84, 0.12][i],
      a = i * 2.4,
      cyc = (S.t * 0.23 * (0.6 + rnd(i, 4)) + rnd(i, 5)) % 1,
      g = i > 5 ? (cyc < 0.1 ? sm(0, 0.1, cyc) * 1.1 : cyc > 0.97 ? 0 : 1 + 0.12 * Math.sin(S.t * 5 + i)) : 1,
      pop = S.act ? Math.max(0, 1 - 3 * bell(clamp(S.tr * 1.7 - h * 0.7, 0, 1)) * (i > 5 ? 1 : 0)) : 1,
      p = S.at(h, a, h > 0.8 ? 0.2 : 0.72),
      r = (((i === 16 ? 26 : 13 + 17 * rnd(i, 1)) * S.R) / 56) * g * pop
    if (r > 1.5) O.push({ x: p[0], y: p[1] - r * 0.55, r, z: p[2], i })
  }
  return O
}

const thorns = (S: Slime) => {
  const O: { a: Pt; b: Pt; z: number }[] = []
  for (let i = 0; i < 26; i++) {
    const h = 0.14 + 0.8 * ((i * 0.7549) % 1),
      a = i * 2.39996,
      z = S.at(h, a)[2]
    if (z > 0.62 && h < 0.72) continue
    const L =
        21 +
        9 * rnd(i, 2) +
        4 * Math.sin(S.t * 3 + i * 1.7) +
        (24 + 18 * rnd(i, 3)) * clamp(S.wow + S.trd * (0.7 + 0.3 * Math.sin(S.t * 14 + i)), 0, 1.15),
      p = S.at(h, a, 0.8),
      q = S.at(h, a, 1.02),
      n = [Math.sin(a + S.yaw) * Math.cos(h * 1.45), -Math.sin(h * 1.45) - 0.1]
    O.push({ a: p, b: [q[0] + n[0] * L, q[1] + n[1] * L * 1.05 + Math.max(0, z) * 3], z })
  }
  return O
}

export const runs = (S: Slime) =>
  [0, 1, 2, 3, 4, 5].map((i) => {
    const a = -1.75 + i * 0.86,
      u = (S.t * 0.075 * (0.7 + 0.6 * rnd(i, S.seed)) + rnd(i, 3)) % 1,
      h0 = 0.8 - 0.34 * rnd(i, 6),
      h1 = lerp(h0, 0.06, u * u)
    return { a, h0, h1, r: (((8 + 5 * rnd(i, 7)) * S.R) / 56) * (u > 0.9 ? (1 - u) * 10 : 1) }
  })

function drips(S: Slime, E: Lump[]) {
  for (const { a, h0, h1, r } of runs(S))
    for (let k = 0; k <= 5; k++) {
      const p = S.at(lerp(h0, h1, k / 5), a, 1.04)
      if (p[2] < -0.2) continue
      const q = r * (k === 5 ? 1.1 : 0.45 + 0.12 * k)
      E.push([p[0], p[1], q, q * 1.2, 7])
    }
}

function dripLines(S: Slime, pen: Pen) {
  for (const { a, h0, h1, r } of runs(S)) {
    const p = S.at(h1, a, 1.04),
      t = S.at(lerp(h0, h1, 0.5), a, 1.04)
    if (p[2] < 0.45 || r < 3 || (Math.abs(a) < 0.55 && h1 > 0.5)) continue
    const P = [
      [t[0] - r * 0.62, t[1]],
      [p[0] - r, p[1] - r * 0.2],
      [p[0] - r * 0.7, p[1] + r * 0.8],
      [p[0], p[1] + r * 1.15],
      [p[0] + r * 0.7, p[1] + r * 0.8],
      [p[0] + r, p[1] - r * 0.2],
      [t[0] + r * 0.62, t[1]],
    ]
    pen.stroke(curve(P, false, 3), { lw: pen.inn, ink: mix(S.col[1], DARK, 0.4) })
    pen.ctx.fillStyle = S.col[2]
    pen.ctx.beginPath()
    pen.path(oval(p[0] - r * 0.35, p[1] + r * 0.1, r * 0.22, r * 0.42, 0.3))
    pen.ctx.fill()
  }
}

function plates(S: Slime, pen: Pen) {
  const c = pen.ctx,
    n = 9,
    heat = 0.5 + 0.5 * Math.sin(S.t * 1.7) + S.trd * 1.2
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < n; i++) {
      const h0 = [0, 0.27, 0.53, 0.77][j],
        h1 = [0.25, 0.51, 0.75, 1][j],
        m = j === 3 ? 4 : n
      if (i >= m) continue
      const a0 = ((i + (j % 2) * 0.5) / m) * TAU,
        w = TAU / m
      if (S.at((h0 + h1) / 2, a0)[2] < -0.35) continue
      if (j === 1 && Math.abs(Math.atan2(Math.sin(a0), Math.cos(a0))) < 0.75) continue
      const g = 0.12 + 0.03 * heat,
        P = [
          [-0.5 + g, 0.1],
          [-0.5 + g * 0.8, 0.62],
          [-0.28, 0.96 - g * 0.4],
          [0.2, 1 - g * 0.5],
          [0.5 - g, 0.7],
          [0.5 - g * 0.7, 0.2],
          [0.22, 0.02 + g * 0.3],
          [-0.2, 0.05],
        ].map(([u, v], k) => {
          const s = i * 8 + k + j * 70
          return S.at(
            clamp(lerp(h0, h1, v) + 0.05 * hash(s, 1, 3), 0, 0.99),
            a0 + w * (u + 0.1 * hash(s, 2, 3)),
            1.01,
          ).slice(0, 2)
        })
      pen.shape(curve(P, true, 5), {
        fill: '#5b4a5c',
        cut: 0,
        lw: pen.inn * 0.8,
        deco: () => {
          c.fillStyle = '#3b2e44'
          c.beginPath()
          c.rect(-900, -900, 1800, 1800)
          pen.path(curve(P, true, 5), -3.5, -5)
          c.fill('evenodd')
        },
      })
    }
  c.fillStyle = 'rgba(40,24,52,.34)'
  const k = S.R * 0.3
  c.beginPath()
  c.rect(-3e3, -3e3, 6e3, 6e3)
  for (const P of S.out) pen.path(P, pen.light[0] * k, pen.light[1] * k)
  c.fill('evenodd')
}

const cupRim = (S: Slime) => ({ a: S.R * 1.32, h: S.H * 0.58 })

function cup(S: Slime, pen: Pen, side: number) {
  const { a, h } = cupRim(S),
    T = (p: Pt) => S.tip(p),
    el = (r: number, y: number, f: number, t: number, n = 18) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const q = f + ((t - f) * i) / n
        return T([Math.sin(q) * r, -y * CY + Math.cos(q) * r * SY])
      }),
    c = pen.ctx,
    hd = Math.sin(S.yaw + 1.35),
    hz = Math.cos(S.yaw + 1.35)
  const handle = () => {
    if (Math.abs(hd) < 0.25 && hz < 0) return
    const x = a * 0.86 * hd,
      z = a * 0.8 * hz * SY,
      k = 30 * hd,
      P = [
        [x, -h * 0.8 + z],
        [x + k * 1.1, -h * 0.86 + z],
        [x + k * 1.35, -h * 0.5 + z],
        [x + k * 0.3 - hd * 4, -h * 0.2 + z],
      ].map(T)
    pen.fuse([{ P: tube(P, [6, 6, 6, 6]), fill: '#e9efe4', cut: 5 }])
  }
  if (side < 0) {
    if (hz < 0) handle()
    pen.shape(el(a, h, 0, TAU, 40).slice(0, -1), { fill: '#b9b4b8', cut: 0, lw: 0.9 })
    return
  }
  const prof = [
      [1, 1],
      [0.985, 0.7],
      [0.9, 0.36],
      [0.7, 0.1],
      [0.6, 0],
    ],
    L = prof.map(([r, y]) => T([-a * r, -h * y * CY])),
    Rr = prof.map(([r, y]) => T([a * r, -h * y * CY])).reverse(),
    P = [
      ...el(a, h, -Math.PI / 2, Math.PI / 2),
      ...curve(Rr.reverse(), false, 6).slice(1),
      ...el(a * 0.6, 0, Math.PI / 2, -Math.PI / 2, 10).slice(1),
      ...curve(L.reverse(), false, 6),
    ]
  pen.shape(P, {
    fill: '#f6f0dd',
    cut: a * 0.3,
    deco: () => {
      const st = (y0: number, y1: number, col: string) => {
        const r = (y: number) => a * lerp(0.6, 1, Math.pow(y, 0.45))
        c.fillStyle = col
        c.beginPath()
        pen.path([
          ...el(r(y0) * 1.02, h * y0, -Math.PI / 2, Math.PI / 2),
          ...el(r(y1) * 1.02, h * y1, Math.PI / 2, -Math.PI / 2),
        ])
        c.fill()
      }
      st(0.66, 0.78, '#4f8f9c')
      st(0.5, 0.56, '#dd6b4a')
    },
  })
  if (hz >= 0) handle()
  for (const s of [-1, 1]) {
    const q = s * 0.52 + S.yaw * 0.2,
      p = T([Math.sin(q) * a, -h * CY + Math.cos(q) * a * SY])
    pen.shape(
      curve(
        [
          [p[0] - 10, p[1] - 8],
          [p[0], p[1] - 14],
          [p[0] + 10, p[1] - 8],
          [p[0] + 9, p[1] + 7],
          [p[0], p[1] + 11],
          [p[0] - 9, p[1] + 7],
        ],
        true,
        3,
      ),
      { fill: S.col[0], cut: 4, lw: 0.8 },
    )
  }
}

export const SHAPES: Record<ShapeName, Shape> = {
  gumdrop: { label: 'Gumdrop', H: 92, R: 60, r: (h) => dome(h) * (1 + 0.1 * (1 - h) ** 3) },
  flan: {
    label: 'Pudding',
    H: 78,
    R: 66,
    r: (h) =>
      h > 0.86
        ? (0.7 + 0.02) * Math.sqrt(Math.max(0, 1 - ((h - 0.86) / 0.14) ** 2.4)) * (1 - 0) + 0
        : lerp(1, 0.72, h / 0.86),
  },
  tall: {
    label: 'Tall goo',
    H: 150,
    R: 52,
    r: (h) => dome(h, 3.4) * (0.66 + 0.5 * (1 - h) ** 2.6 + 0.12 * Math.sin(h * 7 + 1)),
    more: drips,
    lines: dripLines,
  },
  egg: {
    label: 'Egg',
    H: 132,
    R: 52,
    r: (h) => Math.sqrt(Math.max(0, 1 - h ** 2.7)) * (0.86 + 0.2 * Math.sin(h * 3.4 + 0.25)),
  },
  cube: {
    label: 'Cube',
    H: 104,
    R: 56,
    sq: 1,
    r: () => 1,
    hull: (S) => {
      const K = cubeK(),
        n = 8,
        rr = S.R * 0.13,
        V: Pt[][] = []
      for (let j = 0; j <= n; j++) V.push(K.map((a) => S.at(j / n, a)))
      const side = (s: number, L: Pt[]) => L.reduce((m, q) => (s * q[0] > s * m[0] ? q : m)),
        up: Pt[] = [],
        lo: Pt[] = []
      for (const j of [0, n])
        for (const q of V[j])
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * TAU,
              p = [q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr * 0.8]
            ;(j ? up : lo).push(p)
          }
      const U = hullOf(up),
        B = hullOf(lo),
        cut = (H: Pt[], top: boolean) => {
          const l = side(-1, H),
            r = side(1, H),
            i = H.indexOf(l),
            o: Pt[] = []
          for (let k = 0; k <= H.length; k++) {
            const q = H[(i + (top ? k : -k) + H.length * 2) % H.length]
            o.push(q)
            if (q === r) break
          }
          return o
        },
        T = cut(U, true),
        D = cut(B, false).reverse()
      const a: Pt[] = []
      for (let j = n - 1; j > 0; j--) {
        const q = side(1, V[j])
        a.push([q[0] + rr, q[1]])
      }
      const b: Pt[] = []
      for (let j = 1; j < n; j++) {
        const q = side(-1, V[j])
        b.push([q[0] - rr, q[1]])
      }
      return [...T, ...a, ...D, ...b]
    },
    skin: (S, pen) => {
      const K = cubeK(),
        c = pen.ctx,
        T = K.map((a) => S.at(0.985, a, 0.97).slice(0, 2))
      c.fillStyle = S.col[2]
      c.globalAlpha = 0.6
      c.beginPath()
      pen.path(T)
      c.fill()
      c.globalAlpha = 1
      const V = K.map((a): [number, Pt] => [a, S.at(0.5, a)])
          .filter((q) => q[1][2] > 0.05)
          .sort((a, b) => b[1][2] - a[1][2]),
        ink = mix(S.col[1], DARK, 0.3)
      const E = V.map(([a]) => [0.98, 0.8, 0.6, 0.4, 0.2, 0.04].map((h) => S.at(h, a, 0.97).slice(0, 2)))
      if (E[1]) {
        const r = E[0].at(-1)![0] > E[1].at(-1)![0] ? E[0] : E[1],
          m = V[0][1][2] > 0.97 ? null : r === E[0] ? null : E[0]
        if (m) {
          c.fillStyle = S.col[1]
          c.globalAlpha = 0.45
          c.beginPath()
          pen.path([...m, [400, m.at(-1)![1] + 30], [400, m[0][1]]])
          c.fill()
          c.globalAlpha = 1
        }
      }
      for (const P of E) pen.stroke(curve(P, false, 4), { lw: pen.inn * 0.9, ink })
      const i = K.indexOf(V[0][0])
      for (const d of [-1, 1])
        pen.stroke(
          curve(
            [
              T[(i + d + 4) % 4],
              [(T[(i + d + 4) % 4][0] + T[i][0]) / 2, (T[(i + d + 4) % 4][1] + T[i][1]) / 2 + 1],
              T[i],
            ],
            false,
            4,
          ),
          { lw: pen.inn * 0.9, ink },
        )
    },
  },
  mound: { label: 'Sagging', H: 88, R: 86, r: (h) => dome(h, 1.7) * (1 + 0.16 * (1 - h) ** 4) },
  ball: {
    label: 'Ball',
    H: 104,
    R: 54,
    r: (h) => Math.sqrt(Math.max(0, 1 - (2 * h - 1) ** 2)) * 0.99 + 0.02,
    lumps: (S, E) => {
      for (let i = 0; i <= 22; i++) {
        const h = 0.5 - 0.5 * Math.cos((i / 22) * Math.PI),
          [ox, oz, b] = S.lv(h),
          r = Math.max(2, S.R * S.prof(h) * S.wide(h, b)),
          p = S.tip([ox, -h * S.H * S.s * CY + oz * SY])
        E.push([p[0], p[1], r, Math.max(1.5, r * SY), 0])
      }
      if (S.sp.move === 'float')
        for (let i = 1; i <= 6; i++) {
          const u = i / 6,
            w = Math.sin(S.t * 2.6 - u * 3.2) * 10 * u - S.vx * 0.09 * u
          E.push([w, 2 + u * 34, 19 * (1 - u * 0.86), 13 * (1 - u * 0.8), 12])
        }
    },
  },
  puddle: {
    label: 'Puddle',
    H: 24,
    R: 92,
    r: (h) => dome(h, 2) * (1 + 0.12 * (1 - h) ** 2),
    lumps: (S, E) => {
      const q = Math.min(1, Math.max(0, S.s - 1.2))
      rings(S, E)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + S.yaw,
          r = S.R * S.wide(0, S.o[0].b) * (0.88 + 0.1 * Math.sin(i * 2.4) + 0.05 * Math.sin(S.t * 2.6 + i * 2)),
          z = 24 + 8 * Math.sin(i * 3.1)
        E.push([Math.sin(a) * r, Math.cos(a) * r * SY, z * (1 - q * 0.6), z * 0.34, 10])
      }
    },
  },
  foam: {
    label: 'Foam',
    sharp: 1,
    H: 78,
    R: 56,
    r: (h) => dome(h, 2.2),
    lumps: (S, E) => {
      for (const b of bubs(S)) E.push([b.x, b.y, b.r, b.r * 0.96, 2])
    },
    lines: (S, pen) => {
      for (const b of bubs(S).sort((a, b) => a.z - b.z)) {
        if (b.z < 0.05) continue
        const r = b.r,
          a0 = 0.5 + rnd(b.i, 2) * 0.6
        pen.stroke(oval(b.x, b.y, r * 0.97, r * 0.94, a0, 26).slice(0, 15), {
          lw: pen.inn * 0.9,
          ink: mix(S.col[1], DARK, 0.35),
        })
        const c = pen.ctx
        c.fillStyle = '#fffaf0'
        c.beginPath()
        pen.path(oval(b.x - r * 0.42, b.y - r * 0.45, r * 0.2, r * 0.13, -0.7))
        c.fill()
      }
    },
  },
  spikes: {
    label: 'Spiky',
    H: 74,
    R: 54,
    sharp: 0,
    r: (h) => dome(h, 2.2),
    more: (S, E) => {
      for (const q of thorns(S))
        for (let i = 0; i < 10; i++) {
          const u = i / 9,
            r = lerp(11, 1.5, u ** 0.7)
          E.push([lerp(q.a[0], q.b[0], u), lerp(q.a[1], q.b[1], u), r, r, 6 * (1 - u)])
        }
    },
    lines: (S, pen) => {
      pen.stroke(
        curve(
          [0.86, 0.74, 0.58, 0.42].map((h) => S.at(h, -0.95 - S.yaw, 0.88)),
          false,
          4,
        ),
        { lw: 2.6, ink: '#e8e2ff' },
      )
      for (const q of thorns(S))
        if (q.z > 0.3) {
          const d = [q.b[0] - q.a[0], q.b[1] - q.a[1]],
            l = Math.hypot(...d) || 1,
            n = [-d[1] / l, d[0] / l]
          for (const s of [-1, 1])
            pen.stroke(
              curve(
                [
                  [q.a[0] + n[0] * s * 9, q.a[1] + n[1] * s * 9],
                  [q.a[0] + d[0] * 0.45 + n[0] * s * 3.6, q.a[1] + d[1] * 0.45 + n[1] * s * 3.6],
                  q.b,
                ],
                false,
                4,
              ),
              { lw: pen.inn * 0.9, ink: s * n[0] + s * n[1] < 0 ? S.col[2] : '#181222' },
            )
        }
    },
  },
  twin: {
    label: 'Two in one',
    H: 104,
    R: 78,
    r: (h) => dome(h, 2.5) * (1 + 0.1 * (1 - h) ** 3),
    lumps: (S, E) =>
      lobes(S, () => {
        const n = E.length
        rings(S, E)
        for (let i = n; i < E.length; i++) E[i][4] = 16
      }),
    skin: (S, pen) => {
      const c = pen.ctx,
        g = (S.gap ?? 0.42) * S.R * Math.cos(S.yaw),
        s = Math.sign(g) || 1,
        P: Pt[] = []
      for (let y = 60; y >= -240; y -= 10)
        P.push([S.lv(clamp(-y / S.H, 0, 1))[0] + s * 4 * Math.sin(y * 0.07 + S.t * 2), y])
      const [b, d, gl] = COLS[S.sp.col2 || 'mint']
      if (Math.abs(Math.cos(S.yaw)) < 0.25) return
      c.save()
      c.beginPath()
      pen.path([...P, [900 * s, -240], [900 * s, 60]])
      c.clip()
      c.fillStyle = b
      c.fillRect(-900, -900, 1800, 1800)
      const not = (k: number, col: string) => {
          c.fillStyle = col
          c.beginPath()
          c.rect(-3e3, -3e3, 6e3, 6e3)
          for (const Q of S.out) pen.path(Q, pen.light[0] * k, pen.light[1] * k)
          c.fill('evenodd')
        },
        k = S.R * S.mat.cut * 0.8
      not(k, d)
      not(k * 0.4, gl)
      c.restore()
      pen.stroke(P, { lw: pen.inn, ink: DARK })
    },
    front: (S, pen) =>
      lobes(S, (s) => {
        const q = s < 0 ? S.sp : { ...S.sp, ...S.sp.other }
        face(S, pen, {
          ...q,
          face: {
            ...q.face,
            a:
              (s * 0.3 * (1 - (S.gap ?? 0.42))) / 0.58 -
              (Math.cos(S.yaw) > -0.1 ? 0.6 * Math.atan2(Math.sin(S.yaw), Math.cos(S.yaw)) : 0),
          },
        })
      }),
  },
  rock: {
    label: 'Volcano',
    H: 104,
    R: 74,
    r: (h) => (h > 0.93 ? 0.42 * Math.sqrt(Math.max(0, 1 - ((h - 0.93) / 0.07) ** 2)) + 0.02 : 1.04 - 0.64 * h ** 0.8),
    skin: plates,
    lines: (S, pen) => {
      const e = (h: number, r: number) => {
        const P: Pt[] = []
        for (let i = 0; i < 22; i++) {
          const p = S.at(h, (i / 22) * TAU, r)
          P.push([p[0], p[1]])
        }
        return P
      }
      pen.shape(e(0.93, 0.86), { fill: '#b3382f', cut: 0, lw: pen.inn })
      pen.shape(e(0.9, 0.68 + 0.06 * Math.sin(S.t * 3)), { fill: '#ffd45e', cut: 0, lw: 0 })
    },
  },
  cup: {
    label: 'In a cup',
    cap: 1.16,
    H: 104,
    R: 47,
    r: (h) => dome(h, 3.6),
    behind: (S, pen) => cup(S, pen, -1),
    clip: (S, pen) => {
      const r = cupRim(S)
      const P: Pt[] = []
      for (let i = 0; i <= 20; i++) {
        const a = -Math.PI / 2 + (Math.PI * i) / 20
        P.push(S.tip([Math.sin(a) * r.a, -r.h * CY + Math.cos(a) * r.a * SY]))
      }
      pen.path([...P, [300, -r.h], [300, -700], [-300, -700], [-300, -r.h]])
    },
    after: (S, pen) => cup(S, pen, 1),
  },
}
