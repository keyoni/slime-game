// The four things from Looser 2D, drawn flat. Each hangs on one leaning curve (bend), and the wind just leans it more.
import { TAU, lerp } from './math'
import { bend, curve, oval, tube } from './lines'
import type { Pen } from './pen'
import type { Pt } from './types'

const C = {
  post: '#9a6a42',
  post2: '#7c5236',
  board: '#eba84c',
  board2: '#de7a46',
  stone: '#a5949a',
  iron: '#554657',
  glow: '#ffdc7a',
  wall: '#fad592',
  wallIn: '#d9a96a',
  wood: '#96633f',
  door: '#c5603f',
  roof: '#6f8f80',
  roof2: '#587666',
  pane: '#ffd875',
  cap: '#da5b4d',
  spot: '#ffecb4',
  stem: '#f7dfae',
  gill: '#dcae86',
  trunk: '#8d6258',
  leaf: '#a9b04e',
  leaf2: '#8b9540',
  grass: '#8f9a4a',
}

type Bend = (p: Pt) => Pt
/** lean is how far it hangs over, wind how hard it blows, both 0 to 1 or so. */
interface Weather {
  lean: number
  wind: number
}
/** The wind at t seconds. Things further along feel it later. */
const W1 = (t: number, lag = 0) =>
  0.62 * Math.sin(t * 1.25 - lag) + 0.28 * Math.sin(t * 2.1 - lag * 1.6 + 1) + 0.18 * Math.sin(t * 3.4 - lag * 2 + 2)

const tf = (P: Pt[], B: Bend) => P.map(B)

const cv = (P: Pt[], B: Bend, closed = true, st = 6) => curve(tf(P, B), closed, st)

function tuft(pen: Pen, x: number, y: number, k = 1, w = 0, col = C.grass) {
  for (const [dx, h, l] of [
    [-11, 22, -13],
    [9, 25, 12],
    [-1, 36, 1],
  ]) {
    const tip = [x + (dx + l + w * h * 0.35) * k, y - h * k]
    pen.shape(
      curve(
        [
          [x + (dx - 5) * k, y, 1],
          [x + (dx - 2 + l * 0.35) * k, y - h * 0.55 * k],
          [...tip, 1],
          [x + (dx + 4 + l * 0.3) * k, y - h * 0.5 * k],
          [x + (dx + 5) * k, y, 1],
        ],
        true,
        4,
      ),
      { fill: col, cut: 4 * k, lw: 0.75 },
    )
  }
}

const stoneP = (x: number, y: number, rx: number, ry: number) =>
  curve(
    [
      [x - rx, y - 2],
      [x - rx * 0.8, y - ry * 0.9],
      [x - rx * 0.1, y - ry * 1.35],
      [x + rx * 0.75, y - ry],
      [x + rx, y - 3],
      [x + rx * 0.6, y + ry * 0.35],
      [x - rx * 0.6, y + ry * 0.38],
    ],
    true,
    4,
  )

const stone = (pen: Pen, x: number, y: number, rx: number, ry: number) =>
  pen.shape(stoneP(x, y, rx, ry), { fill: C.stone, cut: 8 })

function sign(pen: Pen, t: number, o: Weather) {
  const B = bend(0.2 * o.lean + 0.045 * W1(t) * o.wind, 390),
    s1 = 0.035 * W1(t, 0.5) * o.wind,
    s2 = -0.05 * W1(t, 0.9) * o.wind
  stone(pen, 42, -2, 30, 17)
  const post = [
    [-21, 4, 1],
    [-19, -90],
    [-15, -220],
    [-14, -388, 1],
    [13, -390, 1],
    [16, -220],
    [20, -90],
    [25, 4, 1],
  ]
  pen.shape(cv(post, B), {
    fill: C.post,
    cut: 13,
    deco: (k) => {
      for (const l of [
        [
          [-6, -30],
          [-5, -90],
          [-8, -140],
        ],
        [
          [7, -110],
          [5, -170],
          [6, -200],
        ],
        [
          [-4, -330],
          [-2, -355],
        ],
      ])
        k.stroke(cv(l, B, false), { lw: 0.6, ink: C.post2 })
    },
  })
  // the hook and lantern
  pen.shape(
    tube(
      tf(
        [
          [10, -372],
          [40, -414],
          [84, -412],
          [104, -384],
        ],
        B,
      ),
      [4.5, 4, 3.6, 3.4],
    ),
    { fill: C.iron, cut: 2, lw: 0.8 },
  )
  pen.shape(
    cv(
      [
        [-19, -386],
        [-22, -404],
        [-8, -422],
        [12, -420],
        [21, -403],
        [17, -387],
      ],
      B,
    ),
    { fill: C.iron, cut: 8 },
  )
  const L = B([104, -382]),
    a = 0.3 * W1(t, 1.1) * o.wind
  const R = ([x, y, c]: Pt): Pt => [
    L[0] + x * Math.cos(a) - y * Math.sin(a),
    L[1] + x * Math.sin(a) + y * Math.cos(a),
    c,
  ]
  const glow = R([0, 26])
  pen.ctx.save()
  pen.ctx.globalAlpha = 0.28
  pen.shape(oval(glow[0], glow[1], 34), { fill: C.glow, lw: 0, cut: 0 })
  pen.ctx.restore()
  pen.shape(
    cv(
      [
        [-9, 14, 1],
        [-11, 28],
        [0, 38],
        [11, 28],
        [9, 14, 1],
      ],
      R,
      true,
      3,
    ),
    { fill: C.glow, cut: 4 },
  )
  pen.shape(
    cv(
      [
        [-15, 15, 1],
        [-5, 3],
        [5, 3],
        [15, 15, 1],
      ],
      R,
      true,
      3,
    ),
    { fill: C.iron, cut: 3 },
  )
  const board = (y: number, f: number, rot: number, fill: string, len: number) => {
    const c = B([0, y]),
      A = ([x, v, k]: Pt): Pt => {
        const bow = -0.0011 * x * x * 1,
          u = x * f
        return [
          c[0] + u * Math.cos(rot) - (v + bow) * Math.sin(rot),
          c[1] + u * Math.sin(rot) + (v + bow) * Math.cos(rot),
          k,
        ]
      }
    const P = [
      [-62, -27, 1],
      [10, -30],
      [len - 34, -29, 1],
      [len, 2, 1],
      [len - 36, 30, 1],
      [10, 27],
      [-66, 28, 1],
      [-50, 1, 1],
    ]
    pen.shape(cv(P, A), {
      fill,
      cut: 9,
      deco: (k) => {
        for (const l of [
          [
            [-36, -12],
            [0, -14],
            [30, -11],
          ],
          [
            [14, 9],
            [52, 7],
            [len - 44, 10],
          ],
          [
            [-44, 14],
            [-24, 13],
          ],
        ])
          k.stroke(cv(l, A, false), { lw: 0.55, ink: C.post2 })
        for (const x of [-6, 8]) {
          const nail = A([x, x > 0 ? 8 : -12])
          k.shape(oval(nail[0], nail[1], 2.6), { fill: C.post2, cut: 0, lw: 0 })
        }
      },
    })
  }
  board(-180, -1, 0.1 + s2, C.board2, 112)
  board(-276, 1, 0.05 + s1, C.board, 128)
  stone(pen, -32, 8, 37, 20)
  stone(pen, 16, 12, 25, 15)
  tuft(pen, -78, 12, 0.9, W1(t, 0.4) * o.wind)
}

function cottage(pen: Pen, t: number, o: Weather) {
  const br = 0.012 * Math.sin(t * 1.1) * o.wind,
    B = bend(0.17 * o.lean + 0.01 * W1(t) * o.wind, 560),
    S = ([x, y, c]: Pt) => B([x * (1 - (br * y) / -560), y * (1 + br), c]),
    X = (P: Pt[], cl = true, st?: number) => cv(P, S, cl, st)
  // smoke
  const top = S([118, -640])
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.16 + i / 4) % 1,
      r = 13 + 30 * u
    pen.ctx.save()
    pen.ctx.globalAlpha = (1 - u) * 0.9
    pen.shape(
      curve(
        [0, 1, 2, 3, 4, 5, 6].map((k) => {
          const a = (k / 7) * TAU,
            q = r * (1 + 0.16 * Math.sin(k * 2.4 + i))
          return [
            top[0] + 10 + 70 * u * (0.5 + 0.5 * o.wind) + 12 * Math.sin(u * 7 + i) + Math.cos(a) * q,
            top[1] - 12 - 125 * u + Math.sin(a) * q * 0.85,
          ]
        }),
        true,
      ),
      { fill: '#fbf3df', cut: 9, lw: 0.6 * (1 - u) },
    )
    pen.ctx.restore()
  }
  pen.shape(
    X([
      [86, -440, 1],
      [88, -540],
      [84, -612, 1],
      [146, -616, 1],
      [150, -530],
      [156, -390, 1],
    ]),
    {
      fill: C.stone,
      cut: 16,
      deco: (k) => {
        for (const l of [
          [
            [84, -580],
            [114, -584],
            [150, -578],
          ],
          [
            [86, -540],
            [120, -542],
            [152, -536],
          ],
          [
            [116, -584],
            [117, -542],
          ],
          [
            [104, -612],
            [103, -582],
          ],
        ])
          k.stroke(X(l, false), { lw: 0.6 })
      },
    },
  )
  pen.shape(
    X([
      [70, -612, 1],
      [76, -636],
      [116, -643],
      [156, -634],
      [162, -612, 1],
      [116, -606],
    ]),
    { fill: C.roof2, cut: 9 },
  )
  // the wall, with the roof's shadow falling across it
  const wall = [
    [-170, 2, 1],
    [-190, -90],
    [-190, -190],
    [-174, -280, 1],
    [-92, -408],
    [30, -545, 1],
    [138, -408],
    [178, -285, 1],
    [180, -170],
    [172, -70],
    [158, 4, 1],
    [0, 8],
  ]
  const brick = (x: number, y: number) => [
    [
      [x, y],
      [x + 34, y - 3],
    ],
    [
      [x + 2, y - 15],
      [x + 30, y - 17],
    ],
    [
      [x + 14, y - 1],
      [x + 15, y - 16],
    ],
  ]
  pen.shape(X(wall), {
    fill: C.wall,
    cut: 24,
    cast: [
      X([
        [-230, -190, 1],
        [-160, -222],
        [-80, -318],
        [26, -432],
        [100, -330],
        [182, -212],
        [240, -190, 1],
        [240, -600, 1],
        [-230, -600, 1],
      ]),
    ],
    deco: (k) => {
      k.stroke(
        X(
          [
            [-150, -262],
            [-60, -268],
            [40, -262],
            [160, -264],
          ],
          false,
        ),
        { lw: 0.7, ink: '#a5734c' },
      )
      for (const l of [...brick(60, -36), ...brick(-176, -118), ...brick(112, -232)])
        k.stroke(X(l, false), { lw: 0.6, ink: '#b9834f' })
    },
  })
  // round attic window
  pen.shape(
    X([0, 1, 2, 3, 4, 5].map((i) => [30 + 25 * Math.cos((i * TAU) / 6), -352 + 28 * Math.sin((i * TAU) / 6)])),
    { fill: C.wood, cut: 7 },
  )
  pen.shape(
    X([0, 1, 2, 3, 4, 5].map((i) => [30 + 16 * Math.cos((i * TAU) / 6), -352 + 19 * Math.sin((i * TAU) / 6)])),
    { fill: C.pane, cut: 0, lw: 0.7 },
  )
  pen.stroke(
    X(
      [
        [30, -371],
        [30, -333],
      ],
      false,
    ),
  )
  pen.stroke(
    X(
      [
        [14, -352],
        [46, -352],
      ],
      false,
    ),
  )
  // door
  pen.shape(
    X([
      [-142, 4, 1],
      [-146, -110],
      [-132, -182],
      [-78, -215],
      [-26, -182],
      [-14, -110],
      [-14, 4, 1],
    ]),
    { fill: C.wood, cut: 9 },
  )
  pen.shape(
    X([
      [-124, 4, 1],
      [-127, -105],
      [-114, -166],
      [-78, -191],
      [-42, -166],
      [-31, -105],
      [-31, 4, 1],
    ]),
    {
      fill: C.door,
      cut: 0,
      cast: [
        X([
          [-135, 6, 1],
          [-135, -200, 1],
          [-20, -200, 1],
          [-30, -160],
          [-78, -172],
          [-108, -140],
          [-114, -80],
          [-112, 6, 1],
        ]),
      ],
      deco: (k) => {
        for (const x of [-100, -77, -54])
          k.stroke(
            X(
              [
                [x, -8],
                [x - 1, -90],
                [x + (x + 77) * -0.05, -182],
              ],
              false,
            ),
            { lw: 0.65, ink: '#7c3a30' },
          )
      },
    },
  )
  const knob = S([-45, -88])
  pen.shape(oval(knob[0], knob[1], 6.5), { fill: C.glow, cut: 4, lw: 0.8 })
  // window and flower box
  pen.shape(
    X([
      [44, -84, 1],
      [42, -206, 1],
      [92, -212],
      [142, -208, 1],
      [144, -84, 1],
    ]),
    { fill: C.wood, cut: 8 },
  )
  for (const [x, y] of [
    [54, -198],
    [97, -198],
    [54, -146],
    [97, -146],
  ])
    pen.shape(
      X([
        [x, y, 1],
        [x + 35, y - 1, 1],
        [x + 36, y + 42, 1],
        [x + 1, y + 43, 1],
      ]),
      {
        fill: C.pane,
        cut: 0,
        lw: 0.75,
        deco: (k) => {
          k.shape(
            X([
              [x + 4, y + 30, 1],
              [x + 26, y + 2, 1],
              [x + 34, y + 2, 1],
              [x + 6, y + 38, 1],
            ]),
            { fill: '#ffe9a8', cut: 0, lw: 0 },
          )
        },
      },
    )
  for (let i = 0; i < 5; i++) {
    const q = S([46 + i * 24, -84]),
      w = W1(t, i * 0.4) * 5 * o.wind
    pen.shape(
      curve(
        [
          [q[0] - 14, q[1] + 4, 1],
          [q[0] - 12 + w, q[1] - 15],
          [q[0] + w, q[1] - 22 - (i % 2) * 6],
          [q[0] + 13 + w, q[1] - 13],
          [q[0] + 15, q[1] + 4, 1],
        ],
        true,
        4,
      ),
      { fill: i % 2 ? C.leaf : C.leaf2, cut: 6, lw: 0.75 },
    )
    if (i % 2 === 0) pen.shape(oval(q[0] + w, q[1] - 19, 6.5), { fill: C.cap, cut: 3, lw: 0.7 })
  }
  pen.shape(
    X([
      [34, -88, 1],
      [92, -84],
      [156, -89, 1],
      [148, -58, 1],
      [92, -55],
      [42, -58, 1],
    ]),
    { fill: C.wood, cut: 8 },
  )
  // roof: one heavy swoop
  const roof = [
    [-282, -252, 1],
    [-196, -322],
    [-96, -452],
    [-14, -560],
    [40, -590],
    [92, -560],
    [158, -440],
    [222, -330],
    [306, -262, 1],
    [274, -212, 1],
    [192, -276],
    [116, -388],
    [62, -482],
    [30, -506],
    [-4, -478],
    [-72, -384],
    [-156, -278],
    [-240, -196, 1],
  ]
  pen.shape(X(roof), {
    fill: C.roof,
    cut: 20,
    deco: (k) => {
      k.shape(
        X([
          [46, -506, 1],
          [66, -512],
          [118, -408],
          [196, -296],
          [290, -236, 1],
          [270, -205, 1],
          [180, -270],
          [100, -390],
        ]),
        { fill: C.roof2, cut: 0, lw: 0.7 },
      )
      const row = (u: number, v: number) => {
        const a = [lerp(-250, 12, u), -224 - 318 * Math.pow(u, 0.93)],
          n = [-0.76, -0.62],
          d = [0.62, -0.78]
        const c = [a[0] + n[0] * v, a[1] + n[1] * v]
        return [
          [c[0] - d[0] * 15, c[1] - d[1] * 15],
          [c[0] - n[0] * 11, c[1] - n[1] * 11],
          [c[0] + d[0] * 15, c[1] + d[1] * 15],
        ]
      }
      for (const [u, v] of [
        [0.12, 26],
        [0.2, 44],
        [0.22, 12],
        [0.42, 48],
        [0.5, 26],
        [0.53, 58],
        [0.76, 22],
        [0.84, 48],
      ])
        k.stroke(X(row(u, v), false, 3), { lw: 0.65, ink: '#41584f' })
      for (const [x, y] of [
        [112, -506],
        [150, -440],
        [196, -362],
      ])
        k.stroke(
          X(
            [
              [x, y],
              [x - 12, y + 18],
              [x - 2, y + 32],
            ],
            false,
            3,
          ),
          { lw: 0.65, ink: '#41584f' },
        )
    },
  })
  pen.shape(
    X([
      [-158, 18, 1],
      [-166, -2],
      [-120, -12],
      [-20, -10],
      [6, 0],
      [0, 22, 1],
      [-80, 27],
    ]),
    { fill: C.stone, cut: 11 },
  )
  stone(pen, 150, 10, 26, 15)
  stone(pen, 186, 14, 17, 10)
  tuft(pen, -196, 12, 1, W1(t, 0.6) * o.wind)
  tuft(pen, 88, 14, 0.8, W1(t, 1) * o.wind)
}

function mushroom(pen: Pen, t: number, o: Weather, k = 1) {
  const w = W1(t, 0.2 + k) * o.wind,
    sq = 0.03 * Math.sin(t * 2.2 + k * 5) * o.wind,
    B0 = bend(0.26 * o.lean + 0.06 * w, 240),
    B = ([x, y, c]: Pt) => B0([x * k * (1 + sq * 0.7), y * k * (1 - sq), c]),
    X = (P: Pt[], cl = true, st = 5) => cv(P, B, cl, st)
  pen.shape(
    X([
      [-40, 4, 1],
      [-46, -22],
      [-32, -60],
      [-27, -120],
      [-30, -150, 1],
      [30, -150, 1],
      [28, -110],
      [36, -55],
      [48, -20],
      [42, 5, 1],
      [0, 10],
    ]),
    {
      fill: C.stem,
      cut: 15 * k,
      cast: [
        X([
          [-60, -70, 1],
          [-20, -84],
          [30, -62],
          [60, -66, 1],
          [60, -170, 1],
          [-60, -170, 1],
        ]),
      ],
    },
  )
  pen.shape(
    X([
      [-122, -132, 1],
      [-60, -112],
      [0, -106],
      [64, -110],
      [128, -130, 1],
      [60, -158],
      [-60, -158],
    ]),
    {
      fill: C.gill,
      cut: 0,
      cast: [
        X([
          [-130, -124],
          [0, -124],
          [130, -124],
          [130, -170],
          [-130, -170],
        ]),
      ],
      deco: (q) => {
        for (let i = -5; i <= 5; i++)
          q.stroke(
            X(
              [
                [i * 9, -150],
                [i * 22, -112 - Math.abs(i) * 2],
              ],
              false,
            ),
            { lw: 0.5, ink: '#8a5c50' },
          )
      },
    },
  )
  pen.shape(
    X([
      [-34, -118, 1],
      [-46, -92, 1],
      [-33, -96],
      [-26, -80, 1],
      [-12, -92],
      [2, -76, 1],
      [15, -91],
      [30, -79, 1],
      [36, -95],
      [48, -90, 1],
      [33, -118, 1],
      [0, -112],
    ]),
    { fill: C.stem, cut: 8 * k, lw: 0.85 },
  )
  const spot = ([x, y, a, b, r]: number[]) =>
    X(
      [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const q = (i / 7) * TAU,
          u = a * Math.cos(q) * (1 + 0.1 * Math.sin(i * 3)),
          v = b * Math.sin(q)
        return [x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]
      }),
      true,
      3,
    )
  pen.shape(
    X([
      [-140, -128, 1],
      [-134, -178],
      [-92, -238],
      [-20, -268],
      [58, -252],
      [116, -198],
      [150, -126, 1],
      [96, -128],
      [0, -120],
      [-90, -124],
    ]),
    {
      fill: C.cap,
      cut: 22 * k,
      deco: (q) => {
        for (const a of [
          [-28, -226, 27, 19, -0.1],
          [-96, -176, 14, 21, 0.35],
          [44, -172, 20, 18, 0],
          [94, -200, 24, 12, 0.75],
          [-34, -154, 13, 12, 0],
          [118, -146, 12, 9, 0.5],
        ])
          q.shape(spot(a), { fill: C.spot, cut: 0, lw: 0.7 })
      },
    },
  )
}

function tree(pen: Pen, t: number, o: Weather) {
  const w = W1(t, 0.3) * o.wind,
    B = bend(0.34 * o.lean + 0.05 * w, 560),
    X = (P: Pt[], cl = true, st?: number) => cv(P, B, cl, st)
  pen.shape(
    X([
      [-92, 12, 1],
      [-58, -14],
      [-34, -70],
      [-26, -170],
      [-30, -262],
      [-74, -370, 1],
      [-42, -378, 1],
      [2, -290],
      [12, -286],
      [58, -388, 1],
      [88, -376, 1],
      [38, -262],
      [28, -170],
      [36, -74],
      [62, -18],
      [104, 10, 1],
      [52, 6],
      [34, 18, 1],
      [6, 2],
      [-30, 18, 1],
      [-44, 4],
    ]),
    {
      fill: C.trunk,
      cut: 17,
      cast: [
        X([
          [-120, -420, 1],
          [120, -420, 1],
          [100, -292],
          [10, -262],
          [-90, -300],
        ]),
      ],
      deco: (k) => {
        for (const l of [
          [
            [-14, -30],
            [-8, -90],
            [-10, -150],
          ],
          [
            [12, -50],
            [10, -110],
          ],
          [
            [-6, -180],
            [2, -226],
          ],
          [
            [-50, 2],
            [-34, -22],
          ],
        ])
          k.stroke(X(l, false), { lw: 0.6, ink: '#5d3c42' })
      },
    },
  )
  // the crown: one windswept mass whose clumps each trail a little behind
  const N = 9,
    P: Pt[] = [],
    E: Pt[] = [],
    at = (a: number) => {
      const c = Math.cos(a),
        q = Math.sin(a),
        ry = q > 0 ? 66 : 104,
        l = Math.hypot(c / 222, q / ry)
      return [20 + 222 * c, -456 - 34 * c + ry * q, c / 222 / l, q / ry / l]
    }
  let len = 0
  for (let i = 0; i <= 120; i++) {
    const q = at(-Math.PI + (i / 120) * TAU),
      b = E[i - 1]
    if (b) len += Math.hypot(q[0] - b[0], q[1] - b[1])
    q.push(len)
    E.push(q)
  }
  const along = (v: number) => E.find((q) => q[4] >= v * len) || E[120]
  for (let i = 0; i < N; i++) {
    const a = (i + 0.22 * Math.sin(i * 2.7)) / N,
      b = (i + 1 + 0.22 * Math.sin((i + 1) * 2.7)) / N,
      j = W1(t, 0.8 + i * 0.32) * 7 * o.wind,
      h = 33 + 7 * Math.sin(i * 2.3 + 1)
    for (const [u, r] of [
      [0, 0],
      [0.1, 0.62],
      [0.3, 0.98],
      [0.66, 1],
      [0.9, 0.62],
    ]) {
      const q = along(lerp(a, b % 1 || 1, u))
      P.push([q[0] + q[2] * h * r + j * r, q[1] + q[3] * h * r + j * 0.4 * r, u ? 0 : 1])
    }
  }
  const u = ([x, y, r]: number[]) => {
    const j = W1(t, 1 + x * 0.004) * 6 * o.wind
    return X(
      [
        [x - r + j, y - r * 0.12],
        [x - r * 0.62 + j, y + r * 0.34],
        [x + j, y + r * 0.46],
        [x + r * 0.62 + j, y + r * 0.28],
        [x + r + j, y - r * 0.22],
      ],
      false,
    )
  }
  pen.shape(X(P), {
    fill: C.leaf,
    cut: 34,
    cast: [
      X([
        [-110, -392],
        [-40, -424],
        [30, -398],
        [90, -432],
        [170, -408],
        [290, -470],
        [330, -300, 1],
        [-110, -300, 1],
      ]),
    ],
    deco: (k) => {
      for (const a of [
        [-110, -474, 42],
        [-10, -512, 54],
        [116, -520, 46],
        [40, -448, 40],
        [190, -464, 36],
        [-150, -436, 26],
      ])
        k.stroke(u(a), { lw: 0.7, ink: '#5d6a2c' })
    },
  })
  // a few loose leaves
  for (let i = 0; i < 4; i++) {
    const v = (t * 0.13 + i * 0.27) % 1,
      q = B([60 + i * 46, -380])
    const x = q[0] + v * 150 * o.wind + 26 * Math.sin(v * 13 + i),
      y = q[1] + v * 390,
      r = Math.sin(v * 11 + i) * 0.9
    if (o.wind > 0.05) {
      pen.ctx.save()
      pen.ctx.globalAlpha = Math.min(1, (1 - v) * 5)
      pen.shape(
        curve(
          [
            [x - 11 * Math.cos(r), y - 11 * Math.sin(r), 1],
            [x + 5 * Math.sin(r), y - 6],
            [x + 11 * Math.cos(r), y + 11 * Math.sin(r), 1],
            [x - 5 * Math.sin(r), y + 6],
          ],
          true,
          3,
        ),
        { fill: C.leaf, cut: 3, lw: 0.7 },
      )
      pen.ctx.restore()
    }
  }
  tuft(pen, -112, 14, 1, W1(t, 0.2) * o.wind)
  tuft(pen, 120, 16, 0.85, W1(t, 0.7) * o.wind)
}

export const PROPS = { sign, cottage, mushroom, tree, tuft, stone }
