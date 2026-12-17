// What sits on top of a slime. All but the wick is made in Blender.
import { TAU, bell, clamp, lerp } from './math'
import { DARK, NL } from './body'
import { CARAMEL, GEM, PARTS, thing } from './blender'
import { curve } from './lines'
import { put } from './pen'
import { COLS } from './looks'
import type { Slime } from './slime'
import type { Pen } from './pen'
import type { Pt, TopName, Top } from './types'

/** The very top: x, y, and which way it points. */
export const crown0 = (S: Slime): Pt => {
  const a = S.at(1, 0, 0),
    b = S.at(0.78, 0, 0)
  return [a[0], a[1], Math.atan2(a[0] - b[0], b[1] - a[1])]
}

const gem = (S: Slime, pen: Pen, [h, a, rf, L, w, lean]: number[], side: number) => {
  const p = S.at(h, a, rf)
  if ((p[2] >= 0 ? 1 : -1) !== side) return
  const g = 1 + 0.55 * bell(S.tr),
    d = Math.atan2(Math.sin(a + S.yaw) * lean, 1) + S.tilt,
    [G0, G1, G2] = S.sp.body === 'shard' ? GEM : COLS[S.sp.gem || 'amethyst'],
    sx = w / 10,
    sy = (L * g * S.R) / 60 / 50
  thing(put(pen, p[0], p[1] + 4, d, S.R / 60), 'gem', {
    col: { G0, G1, G2 },
    all: (x, y) => [x * sx, y > 0 ? y : y * sy],
  })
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

/** How far down the caramel runs, all the way round. */
const capEdge = (a: number) => {
  const E = CARAMEL.edge,
    n = E.length
  a = ((a % TAU) + TAU) % TAU
  const i = E.findIndex((e) => e[0] > a),
    q = i < 0 ? E[0] : E[i],
    p = E[((i < 0 ? n : i) - 1 + n) % n],
    d = (q[0] - p[0] + TAU) % TAU || 1
  return lerp(p[1], q[1], ((a - p[0] + TAU) % TAU) / d)
}

export const TOPS: Record<TopName, Top> = {
  none: { label: 'Nothing', draw() {} },
  caramel: {
    label: 'Caramel',
    draw() {},
    skin(S, pen) {
      const P: Pt[] = [],
        [CAR, CAR2] = CARAMEL.col
      for (let i = 0; i <= 70; i++) {
        const a = -1.75 + (3.5 * i) / 70 - S.yaw
        P.push(S.at(capEdge(a) - 0.02 * Math.sin(S.t * 1.3 + a * 12), a, 1.01).slice(0, 2))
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
        j = Math.sin(Math.PI * (S.act ? S.tr : 0)),
        breath = 1 + 0.05 * Math.sin(S.t * 3)
      thing(put(pen, x, y + 6, r, 1), 'lily_pad')
      thing(put(pen, x + 25, y + 1, r, 0.8), 'lily')
      thing(put(pen, x - 8, y - 2 - j * 70, r, 1 + 0.1 * j), 'frog', {
        skip: j > 0.1 ? [] : ['leap'],
        warp: {
          body: (x, y) => [x, y < -6 && y > -19 ? y * breath : y],
          pupil: (x, y) => [x + S.look[0], y],
        },
      })
    },
  },
  crystals: {
    label: 'Crystals',
    draw(S, pen, side) {
      PARTS.crystal
        .map((g): [number[], number] => [g, S.at(g[0], g[1])[2]])
        .sort((a, b) => a[1] - b[1])
        .forEach(([g]) => gem(S, pen, g, side))
    },
  },
  crown: {
    label: 'A crown',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S)
      thing(put(pen, x, y + 8, r - 0.12, S.R / 74), 'crown')
    },
  },
  sprout: {
    label: 'A sprout',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S),
        w = S.o[NL].x * 0.25 + 3 * Math.sin(S.t * 1.8)
      thing(put(pen, x, y + 3, r, S.R / 60), 'sprout', { all: (x, y) => [x + w * clamp(-y / 24, 0, 1) ** 1.7, y] })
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
        thing(put(pen, p[0], p[1] + 3, Math.sin(a + S.yaw) * 0.5 + S.o[NL].x * 0.006, (k * S.R) / 60), 'toadstool')
      }
    },
  },
  cherry: {
    label: 'A cherry',
    draw(S, pen, side) {
      if (side < 0) return
      const [x, y, r] = crown0(S)
      thing(put(pen, x, y - 4, r, 1), 'cherry')
    },
  },
  sword: {
    label: 'A sword',
    draw(S, pen, side) {
      if (side < 0) return
      const p = S.at(0.9, 0.7, 0.3)
      thing(put(pen, p[0], p[1], 0.32 + S.o[NL].x * 0.006, S.R / 64), 'sword')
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
