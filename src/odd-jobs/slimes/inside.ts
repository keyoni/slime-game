// What floats in the middle of a slime. What it is and where it sits comes from Blender.
import { lerp, rnd } from './math'
import { CY, DARK, NL } from './body'
import { curve, oval } from './lines'
import { put } from './pen'
import { LOOSE, PLACE, thing } from './blender'
import { DRAW, drawLoose } from './drawings'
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
      for (const { i, h, a, r: out, k } of LOOSE.bubbles) {
        const u = (S.t * 0.13 * (0.6 + rnd(i, 1)) + (h - 0.06) / 0.8 + 1) % 1,
          p = slosh(S, S.at(0.06 + 0.8 * u, a, out), 0.5),
          r = k * (0.6 + u * 0.6)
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
      byDepth(LOOSE.fruit.map((o) => ({ ...o, p: slosh(S, S.at(o.h, o.a, o.r), 0.7 + 0.3 * rnd(o.i)) }))).forEach(
        ({ n, i, q, k, p }) => {
          const z = (k * S.R) / 62
          drawLoose(
            put(pen, p[0], p[1], S.sl.x * 0.02 + q + 0.15 * Math.sin(S.t + i), z, z * (n === 'slice' ? 0.82 : 1)),
            n,
            S.t,
          )
        },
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
          { lw: pen.inn * 2.6, ink: PLACE.weed },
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
      const L = LOOSE.bones
        .filter((o) => o.n !== 'skull')
        .map((o) => ({ ...o, p: slosh(S, S.at(o.h, o.a, o.r), 0.6 + 0.4 * rnd(o.i)) }))
      byDepth(L).forEach(({ n, q, k, p }) =>
        drawLoose(put(pen, p[0], p[1], q + S.sl.x * 0.015 + 0.1 * Math.sin(S.t * 0.8 + q * 4), (k * S.R) / 62), n, S.t),
      )
    },
    over(S, pen) {
      const o = LOOSE.bones.find((o) => o.n === 'skull')
      if (!o) return
      const p = slosh(S, S.at(o.h, o.a, o.r), 0.8)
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
      byDepth(LOOSE.pockets.map((o) => ({ ...o, p: slosh(S, S.at(o.h, o.a, o.r), 0.5 + 0.5 * rnd(o.i)) }))).forEach(
        ({ n, q, i, k: k0, p }) => {
          if (S.act && i === 1) return
          const k = (k0 * S.R) / 62,
            e = n === 'coin' ? Math.cos(S.t * 0.8 + i) : 1
          drawLoose(
            put(
              pen,
              p[0],
              p[1],
              q + S.sl.x * 0.02 + 0.12 * Math.sin(S.t * 0.7 + i),
              k,
              k * (Math.abs(e) < 0.25 ? 0.25 : e),
            ),
            n,
            S.t,
          )
        },
      )
    },
    out(S, pen) {
      if (!S.act) return
      const p = toss(S, S.tr)
      thing(put(pen, p[0], p[1], S.tr * 12, S.R / 64), 'key')
    },
  },
  babies: {
    label: 'Little ones',
    draw(S, pen) {
      byDepth(
        LOOSE.babies.map((o) => ({
          ...o,
          p: slosh(
            S,
            S.at(o.h + 0.05 * Math.sin(S.t * 1.1 + o.i * 2), o.a + 0.3 * Math.sin(S.t * 0.5 + o.i), o.r),
            0.8,
          ),
        })),
      ).forEach(({ i, k, col, p }) => {
        if (S.act && i === 1) return
        DRAW.baby(put(pen, p[0], p[1], 0.2 * Math.sin(S.t * 1.3 + i), k * 2), S.t + i, col ?? S.col[2], S.noface)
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
      DRAW.baby(
        put(pen, x, y, n < 1 ? Math.sin(n * 6) * 0.4 : 0, 1.2),
        S.t * 2,
        LOOSE.babies[1].col ?? S.col[2],
        S.noface,
      )
    },
  },
  stars: {
    label: 'A night sky',
    draw() {},
    over(S, pen) {
      for (const { i, n, h, a, r, k } of LOOSE.stars) {
        if (n !== 'star') continue
        const p = S.at(h, a + S.t * 0.05, r)
        if (p[2] < -0.1 || (Math.abs(p[0]) < 26 && Math.abs(p[1] + S.H * 0.45) < 20)) continue
        DRAW.star(put(pen, p[0], p[1], 0, (k * 54) / 62), 0.75 + 0.4 * Math.sin(S.t * 3 + i * 2) + S.trd * 0.9)
      }
      const M = LOOSE.stars.find((o) => o.n === 'moon')
      if (!M) return
      const m = slosh(S, S.at(M.h, M.a, M.r), 0.6)
      thing(put(pen, m[0], m[1], M.q + 0.1 * Math.sin(S.t), (M.k * 54) / 62), 'moon')
    },
  },
  bee: {
    label: 'A stuck bee',
    draw(S, pen) {
      const o = LOOSE.bee[0],
        p = slosh(S, S.at(o.h, o.a, o.r), 0.6)
      DRAW.bee(
        put(
          pen,
          p[0] + 1.5 * Math.sin(S.t * 31),
          p[1] + 1.2 * Math.sin(S.t * 27),
          o.q + 0.12 * Math.sin(S.t * 3),
          (o.k * S.R) / 62,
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
      for (const { i, h, a: a0, r, k } of LOOSE.eggs) {
        const p = slosh(S, S.at(h, a0 + 0.4 * Math.sin(S.t * 0.6 + i), r), 0.5)
        pen.shape(oval(p[0], p[1], k, k), { fill: S.col[2], cut: 0, lw: pen.det })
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
