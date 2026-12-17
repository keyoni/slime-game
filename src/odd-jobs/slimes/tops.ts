// What sits on top of a slime.
import { bell, rnd } from './math'
import { DARK, NL } from './body'
import { curve, oval, tube } from './lines'
import { put } from './pen'
import { COLS } from './looks'
import type { Slime } from './slime'
import type { Pen } from './pen'
import type { Pt, TopName, Top } from './types'

const CAR = '#a9552c'

const CAR2 = '#7c3826'

/** The very top: x, y, and which way it points. */
export const crown0 = (S: Slime): Pt => {
  const a = S.at(1, 0, 0),
    b = S.at(0.78, 0, 0)
  return [a[0], a[1], Math.atan2(a[0] - b[0], b[1] - a[1])]
}

const gem = (S: Slime, pen: Pen, [h, a, L, w, lean]: number[], side: number) => {
  const p = S.at(h, a, 0.86)
  if ((p[2] >= 0 ? 1 : -1) !== side) return
  const g = 1 + 0.55 * bell(S.tr),
    l = (L * g * S.R) / 60,
    x = Math.sin(a + S.yaw),
    d = Math.atan2(x * lean, 1) + S.tilt,
    q = put(pen, p[0], p[1] + 4, d, S.R / 60, S.R / 60),
    [c0, c1, c2] = COLS[S.sp.gem || 'amethyst']
  if (l)
    q.poly(
      [
        [-w * 0.8, 8],
        [-w, -l * 0.72],
        [-w * 0.15, -l],
        [w, -l * 0.66],
        [w * 0.8, 8],
      ],
      {
        fill: c0,
        cut: 0,
        lw: 1.5,
        deco: (k) => {
          const f = (P: Pt[], col: string) => {
            k.ctx.fillStyle = col
            k.ctx.beginPath()
            k.path(P.map(q.T))
            k.ctx.fill()
          }
          f(
            [
              [w * 0.25, 10],
              [w * 0.2, -l * 0.62],
              [-w * 0.15, -l],
              [w * 1.2, -l * 0.66],
              [w, 10],
            ],
            c1,
          )
          f(
            [
              [-w * 1.2, -l * 0.72],
              [-w * 0.15, -l],
              [w * 0.2, -l * 0.62],
              [-w * 0.35, -l * 0.6],
            ],
            c2,
          )
          q.line([
            [w * 0.25, 8],
            [w * 0.2, -l * 0.62, 1],
            [-w * 0.15, -l],
          ])
          q.line([
            [w * 0.2, -l * 0.62],
            [w, -l * 0.66],
          ])
        },
      },
    )
  if (side > 0 && h > 0.25) {
    const b = put(pen, p[0], p[1] + 6, d * 0.5, S.R / 60),
      W = w * 1.35
    b.shape(
      [
        [-W, 9],
        [-W * 0.9, 0],
        [-W * 0.3, -4],
        [W * 0.35, -3],
        [W * 0.9, 1],
        [W, 9],
      ],
      { fill: S.col[0], cut: 0, lw: 0 },
    )
    pen.stroke(
      curve(
        [
          [-W, 5],
          [-W * 0.8, -1],
          [-W * 0.3, -4],
          [W * 0.35, -3],
          [W * 0.85, 0],
          [W, 5],
        ].map(b.T),
        false,
        3,
      ),
      { lw: pen.inn, ink: DARK },
    )
  }
}

// height, angle, length, width, lean
const GEMS = [
  [0.5, 2.6, 62, 13, 0.5],
  [0.62, 3.5, 78, 15, 0.1],
  [0.42, 1.75, 50, 11, 0.95],
  [0.42, -1.75, 46, 11, 0.95],
  [0.7, -2.4, 56, 11, 0.5],
  [0.78, 1.3, 34, 9, 0.6],
  [0.2, 1.2, 30, 9, 1.2],
  [0.16, -1.15, 26, 8, 1.2],
  [0.76, -1.1, 24, 7, 0.7],
]

export const TOPS: Record<TopName, Top> = {
  none: { label: 'Nothing', draw() {} },
  caramel: {
    label: 'Caramel',
    draw() {},
    skin(S, pen) {
      const P: Pt[] = []
      for (let i = 0; i <= 70; i++) {
        const a = -1.75 + (3.5 * i) / 70,
          q = (i / 70) * 7.5 + 0.3 + 0.3 * Math.sin(i * 0.12),
          d = (0.07 + 0.25 * rnd(Math.floor(q), 4)) * Math.sqrt(Math.abs(Math.sin(q * Math.PI))) - 0.02
        P.push(S.at(0.72 - d - 0.02 * Math.sin(S.t * 1.3 + i * 0.6), a - S.yaw, 1.01).slice(0, 2))
      }
      const c = pen.ctx,
        l = P[0],
        r = P[70],
        Q = [...P, [r[0] + 60, r[1] - 10], [r[0] + 60, -900], [l[0] - 60, -900], [l[0] - 60, l[1] - 10]]
      c.fillStyle = CAR
      c.beginPath()
      pen.path(Q)
      c.fill()
      c.save()
      c.beginPath()
      pen.path(Q)
      c.clip()
      c.fillStyle = CAR2
      c.beginPath()
      c.rect(-900, -900, 1800, 1800)
      const k = S.R * 0.26
      for (const O of S.out) pen.path(O, pen.light[0] * k, pen.light[1] * k)
      c.fill('evenodd')
      c.restore()
      pen.stroke(P, { lw: 0.75, ink: DARK })
    },
  },
  frog: {
    label: 'Frog and lily',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S),
        q = put(pen, x, y + 6, r, 1)
      q.shape(
        [
          [-40, 0],
          [-26, -9],
          [0, -11],
          [28, -9],
          [41, 1],
          [24, 10],
          [4, 4, 1],
          [-4, 12],
          [-28, 10],
        ],
        { fill: '#6f9c45', cut: 5 },
      )
      q.line([
        [0, 3],
        [-22, 2],
      ])
      q.line([
        [0, 3],
        [18, -3],
      ])
      q.line([
        [0, 3],
        [-12, -6],
      ])
      const fl = put(pen, x + 25, y + 1, r, 0.8)
      fl.shape(
        [
          [-11, 0],
          [-13, -11],
          [-5, -7],
          [0, -17],
          [5, -7],
          [13, -11],
          [11, 0],
        ],
        { fill: '#f5b3b6', cut: 4 },
      )
      const u = S.act ? S.tr : 0,
        j = Math.sin(Math.PI * u),
        f = put(pen, x - 8, y - 2 - j * 70, r, 1 + 0.1 * j)
      const sq = 1 + 0.05 * Math.sin(S.t * 3)
      if (j > 0.1)
        for (const s of [-1, 1])
          f.shape(
            [
              [s * 8, -4],
              [s * 20, 6],
              [s * 14, 20],
              [s * 24, 22],
              [s * 26, 4],
              [s * 14, -10],
            ],
            { fill: '#7fb552', cut: 3 },
          )
      f.shape(
        [
          [-17, 0],
          [-18, -12 * sq],
          [-13, -20],
          [-8, -26],
          [-3, -20],
          [4, -20],
          [9, -26],
          [14, -20],
          [18, -11 * sq],
          [17, 0],
          [0, 3],
        ],
        { fill: '#8ec65c', cut: 6 },
      )
      for (const s of [-8, 9]) {
        f.poly(oval(s, -20, 3.6, 3.8), { fill: '#fffaf0', cut: 0 })
        f.poly(oval(s + S.look[0], -20, 1.8, 2.4), { fill: DARK, cut: 0, lw: 0 })
      }
      f.line(
        [
          [-9, -9],
          [0, -6],
          [10, -9],
        ],
        { lw: 1.4 },
      )
      for (const s of [-1, 1])
        f.shape(
          [
            [s * 6, 1],
            [s * 11, -5],
            [s * 19, -3],
            [s * 20, 3],
            [s * 11, 4],
          ],
          { fill: '#7fb552', cut: 2 },
        )
    },
  },
  crystals: {
    label: 'Crystals',
    draw(S, pen, side) {
      GEMS.map((g): [number[], number] => [g, S.at(g[0], g[1])[2]])
        .sort((a, b) => a[1] - b[1])
        .forEach(([g]) => gem(S, pen, g, side))
    },
  },
  crown: {
    label: 'A crown',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S),
        q = put(pen, x, y + 8, r - 0.12, S.R / 74)
      q.shape(
        [
          [-28, 0, 1],
          [-34, -34, 1],
          [-17, -17, 1],
          [-2, -40, 1],
          [14, -17, 1],
          [32, -32, 1],
          [27, 0, 1],
          [0, 8],
        ],
        { fill: '#f5c64e', cut: 9 },
      )
      q.line(
        [
          [-28, -7],
          [0, 1],
          [27, -7],
        ],
        { lw: 1.3 },
      )
      for (const [u, v, c] of [
        [-34, -36, '#e0604a'],
        [-2, -42, '#5aa8ba'],
        [32, -34, '#e0604a'],
      ] as const)
        q.poly(oval(u, v, 4.5, 4.5), { fill: c, cut: 2 })
    },
  },
  sprout: {
    label: 'A sprout',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S),
        w = S.o[NL].x * 0.25 + 3 * Math.sin(S.t * 1.8),
        q = put(pen, x, y + 3, r, S.R / 60)
      q.poly(
        tube(
          [
            [0, 2],
            [w * 0.3, -12],
            [w, -24],
          ],
          [2.6, 2.2, 1.8],
        ),
        { fill: '#6f9c45', cut: 0 },
      )
      for (const s of [-1, 1])
        q.shape(
          [
            [w, -23, 1],
            [w + s * 10, -35],
            [w + s * 26, -33 + w * s * 0.3],
            [w + s * 14, -23],
          ],
          { fill: s > 0 ? '#8fb84e' : '#a9cc62', cut: 4 },
        )
    },
  },
  mushrooms: {
    label: 'Mushrooms',
    draw(S, pen, side) {
      for (const [h, a, k] of [
        [0.86, -0.9, 1],
        [0.72, 1.1, 0.8],
        [0.93, 2.6, 1.25],
        [0.5, -1.6, 0.7],
      ]) {
        const p = S.at(h, a, 0.92)
        if ((p[2] >= 0 ? 1 : -1) !== side) continue
        const r = Math.sin(a + S.yaw) * 0.5 + S.o[NL].x * 0.006,
          q = put(pen, p[0], p[1] + 3, r, (k * S.R) / 60)
        q.shape(
          [
            [-5, 3, 1],
            [-4, -18, 1],
            [4, -18, 1],
            [5, 3, 1],
          ],
          { fill: '#f7dfae', cut: 3 },
        )
        q.shape(
          [
            [-20, -14, 1],
            [-14, -29],
            [0, -35],
            [14, -29],
            [20, -14, 1],
            [0, -10],
          ],
          {
            fill: '#dd5a4c',
            cut: 6,
            deco: (n) => {
              n.ctx.fillStyle = '#ffeab5'
              for (const [u, v, g] of [
                [-7, -24, 4],
                [6, -28, 3.2],
                [10, -18, 2.6],
              ]) {
                n.ctx.beginPath()
                n.path(oval(u, v, g, g * 0.85).map(q.T))
                n.ctx.fill()
              }
            },
          },
        )
      }
    },
  },
  cherry: {
    label: 'A cherry',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S),
        q = put(pen, x, y - 4, r, 1)
      q.poly(oval(0, -5, 12, 11.5), { fill: '#d63f45', cut: 7 })
      q.poly(oval(-4, -9, 2.6, 2), { fill: '#fffaf0', cut: 0, lw: 0 })
      q.line(
        [
          [0, -14],
          [3, -27],
          [13, -36],
        ],
        { lw: 2.4 },
      )
    },
  },
  sword: {
    label: 'A sword',
    draw(S, pen, side) {
      if (side < 0) return
      const p = S.at(0.9, 0.7, 0.3),
        q = put(pen, p[0], p[1], 0.32 + S.o[NL].x * 0.006, S.R / 64)
      q.poly(
        [
          [-5, 14],
          [-5, -22],
          [5, -22],
          [5, 14],
        ],
        { fill: '#dfe6ea', cut: 4 },
      )
      q.line([
        [0, 12],
        [0, -20],
      ])
      q.shape(
        [
          [-19, -24, 1],
          [0, -21],
          [19, -24, 1],
          [18, -31, 1],
          [-18, -31, 1],
        ],
        { fill: '#f0bb45', cut: 3 },
      )
      q.poly(
        [
          [-4, -30],
          [4, -30],
          [4, -50],
          [-4, -50],
        ],
        { fill: '#8a4f38', cut: 3 },
      )
      q.poly(oval(0, -54, 6.5, 6.5), { fill: '#f0bb45', cut: 4 })
    },
  },
  wick: {
    label: 'A wick',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S),
        q = put(pen, x, y, r, 1),
        f = Math.sin(S.t * 8) * 2 + S.sl.x * -0.2,
        h = 1 + 0.12 * Math.sin(S.t * 11)
      q.line(
        [
          [0, 8],
          [1, -2],
          [-1, -12],
        ],
        { lw: 3.4 },
      )
      q.shape(
        [
          [-9, -13],
          [-8, -25 * h],
          [f, -46 * h, 1],
          [8, -25 * h],
          [9, -13],
          [0, -7],
        ],
        { fill: '#f08a3c', cut: 0 },
      )
      q.shape(
        [
          [-4.5, -13],
          [-4, -20],
          [f * 0.6, -31 * h, 1],
          [4, -20],
          [4.5, -13],
        ],
        { fill: '#ffe27a', cut: 0, lw: 0 },
      )
    },
  },
}
