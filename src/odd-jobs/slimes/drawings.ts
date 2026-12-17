// Small flat drawings that go on a sheet: things caught inside slimes, and things they work with.
import { TAU, mix } from './math'
import { DARK } from './body'
import { oval } from './lines'
import { put } from './pen'
import type { Slime } from './slime'
import type { Pen, Sheet } from './pen'
import type { Pt, Palette } from './types'

// ---- what gets stuck inside a slime --------------------------------------------------------------
export const DRAW = {
  fish: (q: Sheet, t: number) => {
    const w = Math.sin(t * 11) * 5
    q.shape(
      [
        [-17, 0],
        [-34, -13 + w],
        [-30, w * 0.5],
        [-34, 13 + w],
      ],
      { fill: '#d8573c' },
    )
    q.shape(
      [
        [-4, -11],
        [4, -22],
        [10, -10],
      ],
      { fill: '#d8573c' },
    )
    q.shape(
      [
        [-20, 0],
        [-8, -13],
        [10, -13],
        [23, -2],
        [12, 11],
        [-8, 11],
      ],
      { fill: '#f08a45', cut: 6 },
    )
    q.line([
      [3, -9],
      [-1, 0],
      [3, 8],
    ])
    q.shape(
      [
        [8, -5],
        [11.5, -8.5],
        [15, -5],
        [11.5, -1.5],
      ],
      { fill: '#fffaf0', cut: 0 },
    )
    q.poly(oval(12.5, -5, 1.8, 1.8), { fill: DARK, cut: 0, lw: 0 })
    q.line([
      [16, 5],
      [19, 2],
      [22, 3],
    ])
  },
  bone: (q: Sheet) =>
    q.shape(
      [
        [-17, -3],
        [-23, -8],
        [-27, -2],
        [-24, 1],
        [-27, 6],
        [-21, 8],
        [-16, 3],
        [16, 3],
        [21, 8],
        [27, 5],
        [24, 0],
        [27, -5],
        [21, -8],
        [16, -3],
      ],
      { fill: '#f7efd9' },
    ),
  rib: (q: Sheet) =>
    q.shape(
      [
        [-15, -9, 1],
        [0, -15],
        [15, -7, 1],
        [13, -1, 1],
        [0, -8],
        [-13, -3, 1],
      ],
      { fill: '#f7efd9', cut: 3 },
    ),
  key: (q: Sheet) => {
    q.poly(oval(-13, 0, 10, 10), { fill: '#f0bb45' })
    q.poly(oval(-13, 0, 4.5, 4.5), { fill: '#8a6a3a', cut: 0 })
    q.poly(
      [
        [-4, -3],
        [23, -3],
        [23, 10],
        [17, 10],
        [17, 4],
        [13, 4],
        [13, 8],
        [8, 8],
        [8, 3],
        [-4, 3],
      ],
      { fill: '#f0bb45', cut: 2 },
    )
  },
  coin: (q: Sheet) => {
    q.poly(oval(0, 0, 11, 11), { fill: '#f5c64e' })
    q.poly(oval(0, 0, 6.5, 6.5), { fill: '#e3a53a', cut: 0, lw: 0.7 })
  },
  button: (q: Sheet) => {
    q.poly(oval(0, 0, 10, 10), { fill: '#d9573f' })
    for (const [x, y] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ])
      q.poly(oval(x, y, 1.6, 1.6), { fill: DARK, cut: 0, lw: 0 })
  },
  boot: (q: Sheet) => {
    q.shape(
      [
        [-9, -22, 1],
        [8, -22, 1],
        [8, -2],
        [22, 5],
        [24, 15, 1],
        [-10, 15, 1],
      ],
      { fill: '#9a6040', cut: 6 },
    )
    q.poly(
      [
        [-11, 14],
        [25, 14],
        [25, 19],
        [-11, 19],
      ],
      { fill: '#4b3540', cut: 0 },
    )
    q.poly(
      [
        [-11, -26],
        [10, -26],
        [10, -19],
        [-11, -19],
      ],
      { fill: '#e2c792', cut: 2 },
    )
    q.line([
      [-2, -10],
      [6, -11],
    ])
    q.line([
      [-1, -3],
      [8, -5],
    ])
  },
  spoon: (q: Sheet) => {
    q.poly(
      [
        [-2, -4],
        [2, -4],
        [3, 26],
        [-3, 26],
      ],
      { fill: '#c9d0d6', cut: 2 },
    )
    q.poly(oval(0, -13, 7.5, 11), { fill: '#dfe6ea', cut: 4 })
  },
  strawberry: (q: Sheet) => {
    q.shape(
      [
        [-13, -8],
        [0, -12],
        [13, -8],
        [9, 8],
        [0, 16],
        [-9, 8],
      ],
      { fill: '#e0483f', cut: 6 },
    )
    for (const [x, y] of [
      [-6, -3],
      [4, -5],
      [0, 4],
      [7, 2],
      [-4, 9],
    ])
      q.line(
        [
          [x, y],
          [x, y + 2.5],
        ],
        { ink: '#ffe2a0', lw: 1.4 },
      )
    q.shape(
      [
        [-11, -9],
        [-4, -10],
        [0, -18],
        [4, -10],
        [11, -9],
        [0, -5],
      ],
      { fill: '#6f9c45', cut: 0 },
    )
  },
  slice: (q: Sheet) => {
    q.poly(oval(0, 0, 15, 15), { fill: '#f7a13c', cut: 0 })
    q.poly(oval(0, 0, 12, 12), { fill: '#ffe3a1', cut: 0, lw: 0 })
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU
      q.shape(
        [
          [Math.cos(a) * 2, Math.sin(a) * 2, 1],
          [Math.cos(a - 0.36) * 10, Math.sin(a - 0.36) * 10],
          [Math.cos(a + 0.36) * 10, Math.sin(a + 0.36) * 10],
        ],
        { fill: '#ffb84f', cut: 0, lw: 0 },
      )
    }
  },
  berry: (q: Sheet) => {
    q.poly(oval(0, 0, 8, 8), { fill: '#5b4f96', cut: 4 })
    q.line([
      [-3, -3],
      [0, -1],
      [3, -3],
    ])
  },
  star: (q: Sheet, t: number) => {
    const P: Pt[] = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        r = i % 2 ? 2.3 : 8 * t
      P.push([Math.sin(a) * r, -Math.cos(a) * r])
    }
    q.poly(P, { fill: '#ffe9a3', cut: 0, lw: 0 })
  },
  moon: (q: Sheet) =>
    q.shape(
      [
        [4, -17, 1],
        [-11, -11],
        [-15, 3],
        [-5, 16],
        [9, 15, 1],
        [-2, 6],
        [-4, -6],
      ],
      { fill: '#ffe08a', cut: 4 },
    ),
  bee: (q: Sheet, t: number) => {
    const f = Math.sin(t * 50) * 5
    q.shape(
      [
        [-4, -8],
        [-14, -20 + f],
        [-4, -23 + f],
        [2, -10],
      ],
      { fill: '#eaf6f2', cut: 0 },
    )
    q.shape(
      [
        [2, -8],
        [6, -23 - f],
        [15, -19 - f],
        [8, -8],
      ],
      { fill: '#eaf6f2', cut: 0 },
    )
    q.shape(
      [
        [-17, 0],
        [-8, -10],
        [8, -10],
        [16, -1],
        [8, 9],
        [-8, 9],
      ],
      {
        fill: '#ffd23f',
        cut: 0,
        deco: (k) => {
          k.ctx.fillStyle = DARK
          for (const x of [-9, 1]) {
            k.ctx.beginPath()
            k.path(
              [
                [x, -14],
                [x + 5, -14],
                [x + 5, 14],
                [x, 14],
              ].map(q.T),
            )
            k.ctx.fill()
          }
        },
      },
    )
    q.poly(oval(11, -3, 1.7, 2.2), { fill: DARK, cut: 0, lw: 0 })
    q.line([
      [10, 4],
      [12, 2.5],
      [14, 3.5],
    ])
  },
  baby: (q: Sheet, t: number, col: Palette, bare: boolean) => {
    const s = 1 + 0.1 * Math.sin(t * 5)
    q.shape(
      [
        [-13, 9],
        [-12 / s, -5 * s],
        [0, -14 * s],
        [12 / s, -5 * s],
        [13, 9],
        [0, 12],
      ],
      { fill: col[0], cut: 5 },
    )
    if (bare) return
    for (const x of [-4.5, 4.5]) q.poly(oval(x, -2, 1.9, 2.7), { fill: DARK, cut: 0, lw: 0 })
    q.line([
      [-2, 4],
      [0, 5.4],
      [2, 4],
    ])
  },
  skull: (q: Sheet, S: Slime) => {
    const j = 3 * Math.max(S.wow, S.trd * (0.5 + 0.5 * Math.sin(S.t * 24))) + 0.6
    q.shape(
      [
        [-12, 13 + j],
        [-13, 22 + j],
        [0, 27 + j],
        [13, 22 + j],
        [12, 13 + j],
      ],
      { fill: '#e9dec4', cut: 4 },
    )
    q.shape(
      [
        [-16, 14],
        [-25, 5],
        [-27, -12],
        [-15, -27],
        [0, -31],
        [15, -27],
        [27, -12],
        [25, 5],
        [16, 14],
        [8, 18],
        [-8, 18],
      ],
      { fill: '#f9f2de', cut: 9 },
    )
    for (const s of [-1, 1]) {
      q.shape(
        [
          [s * 4, -3],
          [s * 9, -12],
          [s * 18, -10],
          [s * 19, 1],
          [s * 10, 5],
        ],
        { fill: DARK, cut: 0 },
      )
      const l = S.look,
        b = S.blink < 0 ? 0.15 : 1
      if (!S.noface)
        q.poly(oval(s * 11.5 + l[0] * 4, -4 - l[1] * 3, 3.2 + S.wow * 1.5, (3.2 + S.wow * 1.5) * b), {
          fill: S.col[2],
          cut: 0,
          lw: 0,
        })
    }
    q.shape(
      [
        [0, 2, 1],
        [-3.5, 10],
        [3.5, 10],
      ],
      { fill: DARK, cut: 0, lw: 0 },
    )
    for (const x of [-7, -2.4, 2.4, 7])
      q.line([
        [x, 12],
        [x, 18],
      ])
  },
}

// Slimes with jobs. No faces. Each one has a small spot in the yard, and you see the work happen inside its body.
// J.x is where the slime stands, left to right. Things fly with J.toss(drawing, from, to, seconds, height, then).
// ---- what the slimes work with --------------------------------------------------------------------
export const THING = {
  carrot: (q: Sheet) => {
    q.shape(
      [
        [-5, -10],
        [0, -13],
        [5, -10],
        [3, 6],
        [0, 17],
        [-3, 6],
      ],
      { fill: '#f08a3c', cut: 3 },
    )
    q.line([
      [-3, -3],
      [1, -2],
    ])
    q.line([
      [0, 4],
      [3, 4],
    ])
    q.shape(
      [
        [0, -11, 1],
        [-9, -22],
        [-3, -20],
        [0, -27],
        [3, -20],
        [9, -22],
      ],
      { fill: '#8fb84e', cut: 2 },
    )
  },
  mush: (q: Sheet) => {
    q.shape(
      [
        [-4, 10, 1],
        [-4, -3, 1],
        [4, -3, 1],
        [5, 10, 1],
      ],
      { fill: '#f7dfae', cut: 2 },
    )
    q.shape(
      [
        [-14, 0, 1],
        [-9, -11],
        [0, -14],
        [9, -11],
        [14, 0, 1],
        [0, 3],
      ],
      { fill: '#dd5a4c', cut: 4 },
    )
    q.poly(oval(-4, -7, 2.6, 2), { fill: '#ffeab5', cut: 0, lw: 0 })
    q.poly(oval(5, -5, 2, 1.6), { fill: '#ffeab5', cut: 0, lw: 0 })
  },
  spud: (q: Sheet) => {
    q.shape(
      [
        [-12, 1],
        [-8, -8],
        [3, -9],
        [12, -3],
        [10, 7],
        [-3, 9],
      ],
      { fill: '#d8ab6c', cut: 4 },
    )
    q.line([
      [-4, -2],
      [-2, -1],
    ])
    q.line([
      [4, 2],
      [6, 1],
    ])
  },
  bowl: (q: Sheet, t = 0) => {
    for (const s of [-1, 0, 1])
      q.line(
        [
          [s * 8, -16],
          [s * 8 + 3 * Math.sin(t * 2 + s), -23],
          [s * 8 - 3 * Math.sin(t * 2 + s), -30],
          [s * 8, -36],
        ],
        { ink: '#a08a86', lw: 1.5 },
      )
    q.poly(oval(0, -11, 21, 6), { fill: '#e8803a', cut: 0 })
    q.poly(oval(-6, -11, 4, 1.8), { fill: '#f6c25a', cut: 0, lw: 0 })
    q.poly(oval(7, -10, 4, 1.6), { fill: '#8fb84e', cut: 0, lw: 0 })
    q.shape(
      [
        [-21, -11, 1],
        [-17, 2],
        [-9, 8, 1],
        [9, 8, 1],
        [17, 2],
        [21, -11, 1],
        [0, -5],
      ],
      { fill: '#f6f0dd', cut: 6 },
    )
  },
  brick: (q: Sheet) =>
    q.shape(
      [
        [-19, -10, 1],
        [19, -11, 1],
        [20, 10, 1],
        [-20, 10, 1],
      ],
      { fill: '#d0694a', cut: 4 },
    ),
  roof: (q: Sheet) => {
    q.shape(
      [
        [-76, 8, 1],
        [-34, -20],
        [0, -50, 1],
        [34, -20],
        [76, 8, 1],
        [0, 12],
      ],
      { fill: '#4f8f86', cut: 10 },
    )
    for (const [x, y] of [
      [-30, -8],
      [-6, -22],
      [18, -10],
      [40, 0],
      [-50, 2],
      [-8, 0],
    ])
      q.line([
        [x - 8, y],
        [x, y + 5],
        [x + 8, y],
      ])
  },
  crud: (q: Sheet) => {
    q.poly(
      [
        [-11, -11],
        [10, -12],
        [11, 10],
        [-12, 11],
      ],
      { fill: '#8b7350', cut: 5 },
    )
    q.line([
      [-6, -3],
      [-2, -4],
    ])
    q.line([
      [2, 4],
      [6, 3],
    ])
  },
  bolt: (q: Sheet, c = '#fff3a8') =>
    q.poly(
      [
        [4, -26],
        [-13, 4],
        [-2, 4],
        [-7, 26],
        [14, -7],
        [2, -7],
        [12, -26],
      ],
      { fill: c, cut: 0 },
    ),
}

export const FOOD = ['carrot', 'mush', 'spud'] as const

// a pot in six pieces; spread 0 = whole
export const POT: Pt[][] = [
  [
    [-15, -30],
    [-2, -31],
    [-5, -14],
    [-19, -10],
    [-13, -22],
  ],
  [
    [-2, -31],
    [15, -30],
    [13, -22],
    [17, -13],
    [-5, -14],
  ],
  [
    [-19, -10],
    [-5, -14],
    [2, 4],
    [-23, 6],
  ],
  [
    [-5, -14],
    [17, -13],
    [23, 2],
    [2, 4],
  ],
  [
    [-23, 6],
    [2, 4],
    [-2, 24],
    [-13, 24],
  ],
  [
    [2, 4],
    [23, 2],
    [20, 14],
    [13, 24],
    [-2, 24],
  ],
]

/** The middle of each piece. */
export const MID = POT.map((P) => P.reduce((a, p): Pt => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]))

export const piece = (pen: Pen, i: number, x: number, y: number, r: number, col: string, k = 1) =>
  put(pen, x, y, r, k).poly(
    POT[i].map((p) => [p[0] - MID[i][0], p[1] - MID[i][1]]),
    { fill: col, cut: 4 },
  )

/** The whole pot. gold shows where it was mended. */
export const pot = (pen: Pen, x: number, y: number, col: string, gold: boolean, k = 1, r = 0) => {
  const q = put(pen, x, y, r, k)
  q.shape(
    [
      [-15, -30, 1],
      [15, -30, 1],
      [13, -22],
      [22, -4],
      [22, 10],
      [13, 24, 1],
      [-13, 24, 1],
      [-22, 10],
      [-22, -4],
      [-13, -22],
    ],
    { fill: col, cut: 8 },
  )
  q.poly(oval(0, -30, 15, 4), { fill: mix(col, DARK, 0.55), cut: 0 })
  if (gold)
    for (const L of [
      [
        [-2, -28],
        [-5, -14],
        [2, 4],
        [-2, 24],
      ],
      [
        [-19, -10],
        [-5, -14],
        [17, -13],
      ],
      [
        [-22, 6],
        [2, 4],
        [22, 2],
      ],
    ])
      q.line(L, { ink: '#f5c64e', lw: 3.2 })
}
