// What floats in the middle of a slime.
import { lerp, rnd } from './math'
import { CY, DARK, NL } from './body'
import { curve, oval } from './lines'
import { put } from './pen'
import { COLS } from './looks'
import { DRAW } from './drawings'
import type { Slime } from './slime'
import type { Pt, InsideName, Inside } from './types'

/** Where a loose thing at p ends up while the insides slosh about. */
export const slosh = (S: Slime, p: Pt, f = 1): Pt => [p[0] + S.sl.x * f, p[1] + S.sl.y * f, p[2]]

const byDepth = <T extends { p: Pt }>(L: T[]) => L.sort((a, b) => a.p[2] - b.p[2])

const toss = (S: Slime, u: number): Pt => {
  const h = Math.sin(Math.PI * u)
  return [S.o[NL].x * 0.5 + Math.sin(u * 3) * 26, -S.H * S.s * CY - h * 95]
}

export const INSIDE: Record<InsideName, Inside> = {
  none: { label: 'Nothing' },
  bubbles: {
    label: 'Bubbles',
    draw(S, pen) {
      for (let i = 0; i < 9; i++) {
        const u = (S.t * 0.13 * (0.6 + rnd(i, 1)) + rnd(i, 2)) % 1,
          p = slosh(S, S.at(0.06 + 0.8 * u, i * 2.4, 0.7 * rnd(i, 3)), 0.5),
          r = (2.5 + 5 * rnd(i, 4)) * (0.6 + u * 0.6)
        pen.ctx.fillStyle = S.col[2]
        pen.ctx.beginPath()
        const P = oval(p[0] + 2 * Math.sin(S.t * 2 + i), p[1], r, r)
        pen.path(P)
        pen.ctx.fill()
        pen.ink(P, true, { lw: pen.det, ink: S.col[1] })
      }
    },
  },
  fruit: {
    label: 'Fruit',
    draw(S, pen) {
      byDepth(
        (
          [
            ['slice', 0.34, 2.05, 0.6],
            ['strawberry', 0.55, -2.2, 0.45],
            ['berry', 0.16, -1.75, 0.7],
            ['berry', 0.72, 2, 0.3],
            ['slice', 0.62, 2.9, 0.5],
            ['berry', 0.2, 2.2, 0.6],
          ] as const
        ).map(([n, h, a, r], i) => ({ n, i, p: slosh(S, S.at(h, a, r), 0.7 + 0.3 * rnd(i)) })),
      ).forEach(({ n, i, p }) =>
        DRAW[n](
          put(
            pen,
            p[0],
            p[1],
            S.sl.x * 0.02 + i + 0.15 * Math.sin(S.t + i),
            S.R / 62,
            (S.R / 62) * (n === 'slice' ? 0.82 : 1),
          ),
        ),
      )
    },
  },
  fish: {
    label: 'A fish',
    draw(S, pen) {
      const t = S.t * (0.7 + 1.5 * S.wow),
        a = t,
        p = slosh(S, S.at(0.44 + 0.13 * Math.sin(t * 1.7), a - S.yaw, 0.52), 0.8)
      for (const [x, l] of [
        [-0.5, 1],
        [-0.1, 0.7],
        [0.45, 1.1],
      ]) {
        const q = S.at(0.04, x - S.yaw + Math.PI, 0.6)
        pen.stroke(
          curve(
            [
              [q[0], q[1]],
              [q[0] + 5 * Math.sin(S.t * 1.5 + x * 4), q[1] - 20 * l],
              [q[0] + 7 * Math.sin(S.t * 1.5 + x * 4 - 0.8), q[1] - 40 * l],
            ],
            false,
            3,
          ),
          { lw: pen.inn * 2.6, ink: '#5c9a6a' },
        )
      }
      if (S.act) return
      const d = Math.cos(a),
        k = (S.R / 62) * (1 + 0.12 * Math.sin(a + 1.57))
      DRAW.fish(
        put(
          pen,
          p[0],
          p[1],
          Math.sin(t * 1.7 + 1) * 0.15 * Math.sign(d),
          k,
          k * (Math.abs(d) < 0.25 ? 0.25 * (Math.sign(d) || 1) : d),
        ),
        S.t,
      )
      for (let i = 0; i < 4; i++) {
        const u = (S.t * 0.3 + i / 4) % 1
        pen.ink(
          oval(
            S.R * 0.34 + 4 * Math.sin(S.t * 2 + i) + S.sl.x * 0.4,
            -S.H * S.s * (0.1 + 0.75 * u),
            2 + u * 2.4,
            2 + u * 2.4,
          ),
          true,
          { lw: pen.det, ink: S.col[1] },
        )
      }
    },
    out(S, pen) {
      if (!S.act) return
      const p = toss(S, S.tr)
      DRAW.fish(put(pen, p[0], p[1], lerp(-1.1, 1.2, S.tr), S.R / 62), S.t * 1.6)
    },
  },
  bones: {
    label: 'A skeleton',
    draw(S, pen) {
      const L = (
        [
          ['bone', 0.16, 1.3, 0.6, 0.4],
          ['bone', 0.12, -1.4, 0.5, -0.5],
          ['rib', 0.24, 2.8, 0.25, 0],
          ['rib', 0.14, 2.8, 0.25, 0.1],
          ['bone', 0.62, 2.6, 0.55, 1.1],
        ] as const
      ).map(([n, h, a, r, q], i) => ({ n, q, p: slosh(S, S.at(h, a, r), 0.6 + 0.4 * rnd(i)) }))
      byDepth(L).forEach(({ n, q, p }) =>
        DRAW[n](put(pen, p[0], p[1], q + S.sl.x * 0.015 + 0.1 * Math.sin(S.t * 0.8 + q * 4), S.R / 66)),
      )
    },
    over(S, pen) {
      const p = slosh(S, S.at(0.5, 0, 0.3), 0.8)
      DRAW.skull(
        put(
          pen,
          p[0],
          p[1] + 2 * Math.sin(S.t * 1.1),
          S.sl.x * 0.012 + S.o[NL].x * 0.004,
          S.R / 66,
          (S.R / 66) * (0.55 + 0.45 * Math.abs(Math.cos(S.yaw))),
        ),
        S,
      )
    },
  },
  pockets: {
    label: 'Lost things',
    draw(S, pen) {
      byDepth(
        (
          [
            ['boot', 0.22, 1.7, 0.55, 0.3],
            ['key', 0.64, -1.9, 0.45, 0.7],
            ['coin', 0.14, -0.9, 0.7, 0],
            ['button', 0.3, 0.3, 0.6, 0],
            ['spoon', 0.55, 2.6, 0.5, -0.5],
            ['coin', 0.78, 1, 0.3, 0],
            ['coin', 0.1, 0.6, 0.75, 0.3],
          ] as const
        ).map(([n, h, a, r, q], i) => ({ n, q, i, p: slosh(S, S.at(h, a, r), 0.5 + 0.5 * rnd(i)) })),
      ).forEach(({ n, q, i, p }) => {
        if (S.act && i === 1) return
        const k = S.R / 64,
          e = n === 'coin' ? Math.cos(S.t * 0.8 + i) : 1
        DRAW[n](
          put(
            pen,
            p[0],
            p[1],
            q + S.sl.x * 0.02 + 0.12 * Math.sin(S.t * 0.7 + i),
            k,
            k * (Math.abs(e) < 0.25 ? 0.25 : e),
          ),
        )
      })
    },
    out(S, pen) {
      if (!S.act) return
      const p = toss(S, S.tr)
      DRAW.key(put(pen, p[0], p[1], S.tr * 12, S.R / 64))
    },
  },
  babies: {
    label: 'Little ones',
    draw(S, pen) {
      byDepth(
        [0, 1, 2, 3, 4, 5].map((i) => ({
          i,
          p: slosh(
            S,
            S.at(
              0.12 + 0.6 * rnd(i, 3) + 0.05 * Math.sin(S.t * 1.1 + i * 2),
              i * 1.9 + 0.3 * Math.sin(S.t * 0.5 + i),
              0.62,
            ),
            0.8,
          ),
        })),
      ).forEach(({ i, p }) => {
        if (S.act && i === 1) return
        DRAW.baby(
          put(pen, p[0], p[1], 0.2 * Math.sin(S.t * 1.3 + i), 0.95 + 0.35 * rnd(i, 1)),
          S.t + i,
          Object.values(COLS)[[0, 6, 7, 4, 8, 14][i]],
          S.noface,
        )
      })
    },
    out(S, pen) {
      if (!S.act) return
      const u = S.tr,
        x1 = S.R * 1.55,
        n = u < 0.3 ? u / 0.3 : u > 0.72 ? (1 - u) / 0.28 : 1,
        y0 = -S.H * S.s * CY,
        hop = u > 0.3 && u < 0.72 ? Math.abs(Math.sin(((u - 0.3) / 0.42) * Math.PI * 3)) * 16 : 0,
        x = lerp(S.o[NL].x * 0.5, x1, n),
        y = lerp(y0, 0, n * n) - Math.sin(Math.PI * n) * 46 * (n < 1 ? 1 : 0) - 10 - hop
      DRAW.baby(put(pen, x, y, n < 1 ? Math.sin(n * 6) * 0.4 : 0, 1.2), S.t * 2, COLS.tomato, S.noface)
    },
  },
  stars: {
    label: 'A night sky',
    draw() {},
    over(S, pen) {
      for (let i = 0; i < 15; i++) {
        const p = S.at(0.1 + 0.82 * ((i * 0.7549) % 1), i * 2.4 + S.t * 0.05, 0.84)
        if (p[2] < -0.1 || (Math.abs(p[0]) < 26 && Math.abs(p[1] + S.H * 0.45) < 20)) continue
        DRAW.star(put(pen, p[0], p[1], 0, 0.5 + 0.7 * rnd(i, 2)), 0.75 + 0.4 * Math.sin(S.t * 3 + i * 2) + S.trd * 0.9)
      }
      const m = slosh(S, S.at(0.74, 0.75, 0.6), 0.6)
      DRAW.moon(put(pen, m[0], m[1], 0.3 + 0.1 * Math.sin(S.t), 0.8))
    },
  },
  bee: {
    label: 'A stuck bee',
    draw(S, pen) {
      const p = slosh(S, S.at(0.68, 0.95, 0.62), 0.6)
      DRAW.bee(
        put(
          pen,
          p[0] + 1.5 * Math.sin(S.t * 31),
          p[1] + 1.2 * Math.sin(S.t * 27),
          -0.25 + 0.12 * Math.sin(S.t * 3),
          (0.95 * S.R) / 60,
        ),
        S.t,
      )
      for (const [h, a, r] of [
        [0.2, -1.8, 0.5],
        [0.4, 2.4, 0.5],
        [0.15, 1.6, 0.7],
      ]) {
        const q = slosh(S, S.at(h, a, r), 0.5)
        pen.shape(oval(q[0], q[1], 5, 5), { fill: S.col[2], cut: 0, lw: pen.det })
      }
    },
  },
  eggs: {
    label: 'Tadpoles',
    draw(S, pen) {
      for (let i = 0; i < 11; i++) {
        const p = slosh(S, S.at(0.1 + 0.75 * rnd(i, 5), i * 2.4 + 0.4 * Math.sin(S.t * 0.6 + i), 0.68), 0.5)
        pen.shape(oval(p[0], p[1], 9, 9), { fill: S.col[2], cut: 0, lw: pen.det })
        const a = S.t * (0.5 + rnd(i, 2)) + i,
          w = Math.sin(S.t * 9 + i) * 2
        pen.stroke(
          curve(
            [
              [p[0] + Math.cos(a) * 3, p[1] + Math.sin(a) * 3],
              [p[0] + w, p[1] + w],
              [p[0] - Math.cos(a) * 6, p[1] - Math.sin(a) * 6],
            ],
            false,
            2,
          ),
          { lw: 1.5, ink: DARK },
        )
      }
    },
  },
}
