// Slimes with jobs, from the 3d/slimes yard. The game has its own workers in kinds.ts and does not use these yet.
import { TAU, bell, clamp, hold, lerp, mix, rnd, sm } from './math'
import { DARK } from './body'
import { curve, oval } from './lines'
import { put } from './pen'
import { COLS } from './looks'
import { DRAW, FOOD, MID, POT, THING, piece, pot } from './drawings'
import { slosh } from './inside'
import { dust } from './fx'
import { Slime } from './slime'
import type { Pen } from './pen'
import type { Pt, TopName, SlimeSpec, Fleck } from './types'

/** Where something flies to or from. Give a function when that place moves. */
type Spot = Pt | (() => Pt)
type Food = (typeof FOOD)[number]
/** Anything that can be thrown: a drawing by name, or something that draws itself. */
type Thrown = Exclude<keyof typeof THING, 'bolt'> | ((f: { pen: Pen; x: number; y: number; u: number }) => void)
interface Flying {
  what: Thrown
  a: Pt
  to: Spot
  d: number
  h: number
  t: number
  then?: () => void
}
/** The yard they all share. Whoever runs it passes on what one slime sends to another. */
export interface Yard {
  /** Over 0 while Zip has everybody working faster. */
  energy: number
  list: Job[]
  send(from: Job, what: Food, at: Pt): void
}
export interface JobDef {
  id: string
  name: string
  does: string
  tip: string
  spec: Pick<SlimeSpec, 'shape' | 'mat' | 'col' | 'move' | 'feel' | 'H' | 'R'> & { top?: TopName }
  start(J: Job): void
  /** Poked by a finger. */
  click(J: Job): void
  work(J: Job, dt: number, Y: Yard): void
  /** Behind the slime, in its belly, and in front of it. */
  back?(J: Job, pen: Pen): void
  belly?(J: Job, pen: Pen): void
  front?(J: Job, pen: Pen): void
}

/** Where Brick puts the next one: three to a row. */
const brickAt = (i: number): Pt => [72 + (i % 3) * 40, -11 - Math.floor(i / 3) * 21.5]

export const JOBS: JobDef[] = [
  {
    id: 'mop',
    name: 'Mop',
    does: 'cleans',
    tip: 'Soaks up the mess, then squeezes it out as a neat block.',
    spec: { shape: 'mound', H: 78, R: 66, mat: 'clear', col: 'soda', move: 'glide', feel: 'curious' },
    start(J) {
      J.mess = []
      J.dirt = []
      J.stack = 0
      J.clean = []
      J.spill(3)
    },
    click(J) {
      J.spill(3)
    },
    work(J, dt) {
      const S = J.S
      S.col = COLS.soda.map((c) => mix(c, '#8f7c52', Math.min(0.62, J.dirt.length * 0.13)))
      for (const c of J.clean) c.t += dt
      J.clean = J.clean.filter((c) => c.t < 1.4)
      if (J.phase === 'squeeze') {
        S.push.s = J.t < 0.8 ? -0.5 * sm(0, 0.5, J.t) : 0.34 * (1 - sm(0.8, 1.4, J.t))
        if (J.at(0.8)) {
          J.dirt = []
          const n = J.stack++ % 4
          if (n === 0) J.blocks = 0
          J.toss('crud', S.at(1, 0), [154 + (n % 2) * 25, -11 - (n > 1 ? 23 : 0)], 0.6, 50, () => {
            J.blocks = n + 1
            J.dust(154 + (n % 2) * 25, 0)
          })
        }
        if (J.t > 1.5) J.to('roam')
        return
      }
      const m = J.mess.sort((a, b) => Math.abs(a.x - J.x) - Math.abs(b.x - J.x))[0]
      if (J.dirt.length >= 5 || (!m && J.dirt.length)) return J.to('squeeze')
      if (!m) {
        S.feel = J.t < 4 ? 'proud' : 'curious'
        if (J.t > 7) {
          J.spill(4)
          J.to('roam')
        }
        return
      }
      S.feel = null
      J.t = 0
      if (J.walk(m.x, 10)) {
        S.push.s = -0.12 + 0.05 * Math.sin(S.t * 16)
        m.a -= dt * 1.15
        if (m.a <= 0) {
          J.mess.splice(J.mess.indexOf(m), 1)
          J.dirt.push(rnd(J.n++, 3))
          J.clean.push({ x: m.x, t: 0 })
        }
      }
    },
    back(J, pen) {
      for (const m of J.mess) {
        const k = sm(0, 0.6, m.a),
          P: Pt[] = []
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU,
            r = (i % 2 ? 0.72 : 1.1) * (0.8 + 0.4 * rnd(i, m.s)) * k
          P.push([m.x + Math.cos(a) * 27 * r, 4 + Math.sin(a) * 9 * r])
        }
        pen.shape(curve(P, true, 3), { fill: m.c, cut: 1.5, lw: pen.inn })
      }
      for (const c of J.clean)
        for (const [dx, dy, r] of [
          [-18, -4, 0.9],
          [6, -16, 1.2],
          [22, 0, 0.8],
        ])
          DRAW.star(put(pen, c.x + dx, dy, 0, r * bell(c.t / 1.4) * 1.3), 1)
      for (let i = 0; i < J.blocks; i++) THING.crud(put(pen, 154 + (i % 2) * 25, -11 - (i > 1 ? 23 : 0)))
    },
    belly(J, pen) {
      J.dirt.forEach((d, i) => {
        const p = slosh(J.S, J.S.at(0.14 + 0.62 * d, i * 2.2 + J.S.t * 0.4, 0.6), 0.9)
        pen.shape(
          curve(
            [
              [p[0] - 8, p[1]],
              [p[0] - 2, p[1] - 6],
              [p[0] + 8, p[1] - 2],
              [p[0] + 4, p[1] + 6],
              [p[0] - 5, p[1] + 5],
            ],
            true,
            3,
          ),
          { fill: ['#7d6340', '#6d7a3c', '#94603f'][i % 3], cut: 2, lw: pen.inn },
        )
      })
    },
  },
  {
    id: 'stew',
    name: 'Stew',
    does: 'cooks',
    tip: 'Its belly is the pot. It heats itself up and pops out soup.',
    spec: { shape: 'gumdrop', H: 112, R: 64, mat: 'clear', col: 'honey', move: 'hop', feel: 'curious' },
    start(J) {
      J.pile = ['spud', 'carrot', 'mush', 'carrot']
      J.soup = []
      J.heat = 0
      J.bowls = 0
      J.x = 0
    },
    click(J) {
      for (let i = 0; i < 3; i++) if (J.pile.length < 7) J.pile.push(FOOD[J.n++ % 3])
      if (J.phase === 'cook') J.t += 1.2
    },
    work(J, dt) {
      const S = J.S
      J.heat += ((J.phase === 'cook' ? 1 : 0) - J.heat) * dt * (J.phase === 'cook' ? 0.9 : 1.6)
      S.col = [COLS.honey, COLS.tomato].reduce((a, b) => a.map((c, i) => mix(c, b[i], J.heat * 0.75)))
      S.feel = J.phase === 'roam' && !J.soup.length ? 'curious' : null
      if (J.phase === 'roam') {
        if (J.soup.length >= 3 && !J.fly.length) return J.to('cook')
        if (J.t > 0.65 && J.soup.length + J.fly.length < 3 && J.pile.length) {
          J.t = 0
          const f = J.pile.shift()!
          S.push.s = 0.12
          J.toss(
            f,
            [-152, -16],
            () => S.at(0.95, 0),
            0.6,
            62,
            () => {
              J.soup.push(f)
              S.vs -= 3.2
              S.sl.vy += 130
            },
          )
        }
        if (!J.pile.length && J.t > 2.5) {
          J.t = 0
          J.pile.push(FOOD[J.n++ % 3], FOOD[J.n++ % 3])
        }
      }
      if (J.phase === 'cook') {
        const w = sm(0, 2.5, J.t)
        S.push.s = -0.06 + 0.07 * w * Math.sin(S.t * 15)
        S.push.x = 0.03 * w * Math.sin(S.t * 22)
        if (J.every(0.28) && J.t > 0.9) {
          const p = S.at(1, 0)
          S.puff(p[0] + (rnd(J.n++, 4) - 0.5) * 24, p[1], { vy: -62, vx: 12, d: 1.2, r: 7, kind: 'steam' })
        }
        if (J.t > 4.2) J.to('serve')
      }
      if (J.phase === 'serve') {
        S.push.s = J.t < 0.45 ? -0.36 * sm(0, 0.4, J.t) : 0.3 * (1 - sm(0.45, 1, J.t))
        if (J.at(0.45)) {
          J.soup = []
          const n = J.bowls % 3
          if (n === 0) J.shown = 0
          J.bowls++
          J.toss('bowl', S.at(1, 0), [112 + n * 44, -10], 0.7, 70, () => {
            J.shown = n + 1
          })
        }
        if (J.t > 1.2) {
          S.feel = 'proud'
          if (J.t > 3.4) J.to('roam')
        }
      }
    },
    back(J, pen) {
      const q = put(pen, -160, 0)
      q.poly(
        [
          [-34, -22],
          [34, -22],
          [28, 8],
          [-28, 8],
        ],
        { fill: '#8a5f3e', cut: 0 },
      )
      J.pile
        .slice(0, 6)
        .forEach((f, i) => THING[f](put(pen, -180 + (i % 3) * 20, -24 - (i > 2 ? 13 : 0), ((i % 3) - 1) * 0.4)))
      q.shape(
        [
          [-36, -18, 1],
          [36, -18, 1],
          [30, 10, 1],
          [-30, 10, 1],
        ],
        { fill: '#b98250', cut: 5 },
      )
      q.line(
        [
          [-33, -5],
          [33, -6],
        ],
        { lw: 1.4 },
      )
      for (let i = 0; i < J.shown; i++) THING.bowl(put(pen, 112 + i * 44, -10 + (i % 2) * 7), J.S.t + i)
    },
    belly(J, pen) {
      const S = J.S,
        h = J.heat
      if (h > 0.05)
        for (const a of [-0.9, -0.3, 0.35, 0.95]) {
          const p = S.at(0.03, a - S.yaw, 0.55),
            l = (18 + 8 * Math.sin(S.t * 12 + a * 9)) * h
          pen.shape(
            curve(
              [
                [p[0] - 8 * h, p[1]],
                [p[0] - 7 * h, p[1] - l * 0.6],
                [p[0] + 2 * Math.sin(S.t * 9 + a), p[1] - l * 1.6, 1],
                [p[0] + 7 * h, p[1] - l * 0.6],
                [p[0] + 8 * h, p[1]],
              ],
              true,
              3,
            ),
            { fill: '#ffd45e', cut: 0, lw: pen.inn },
          )
        }
      for (let i = 0; i < 8 * h; i++) {
        const u = (S.t * 0.8 + rnd(i, 2)) % 1,
          p = S.at(0.1 + 0.75 * u, i * 2.4, 0.6 * rnd(i, 3))
        pen.ink(oval(p[0], p[1], 3 + 4 * rnd(i, 5), 3 + 4 * rnd(i, 5)), true, { lw: pen.inn, ink: S.col[1] })
      }
      J.soup.forEach((f, i) => {
        const w = S.t * (0.5 + 2.4 * h) + i * 2.1,
          p = slosh(S, S.at(0.36 + 0.16 * Math.sin(w * 0.8 + i), w - S.yaw, 0.48), 0.9)
        THING[f](put(pen, p[0], p[1], Math.sin(w) * 0.7, 1.1))
      })
    },
  },
  {
    id: 'brick',
    name: 'Brick',
    does: 'builds',
    tip: 'Eats sand, presses it into bricks and spits a house together.',
    spec: { shape: 'cube', H: 84, R: 44, mat: 'goo', col: 'rose', move: 'tick', feel: 'curious' },
    start(J) {
      J.laid = 0
      J.x = -62
      J.S.yaw = 0.35
      J.sand = false
    },
    click(J) {
      if (J.phase === 'done') J.t = 99
      else J.fast = 3
    },
    work(J, dt) {
      const S = J.S
      if (J.fast > 0) {
        J.fast -= dt
        J.t += dt
      }
      S.feel = null
      S.dir = -Math.PI / 2
      if (J.phase === 'roam') {
        const u = J.t / 0.9
        S.pod = 62 * bell(u)
        S.push.x = -0.16 * bell(u)
        if (J.at(0.45)) {
          J.sand = true
          S.sl.vx += 60
        }
        if (u >= 1) {
          S.pod = 0
          J.to('press')
        }
      } else if (J.phase === 'press') {
        S.push.s = J.t < 0.5 ? -0.48 * sm(0, 0.4, J.t) : 0.3 * (1 - sm(0.5, 0.9, J.t))
        if (J.at(0.5)) {
          J.sand = false
          const i = J.laid,
            roof = i >= 9,
            to = roof ? [112, -73] : brickAt(i)
          J.toss(roof ? 'roof' : 'brick', S.at(1, 0), to, 0.62, 62, () => {
            J.laid = i + 1
            J.dust(to[0] - (roof ? 60 : 20), to[1] + 8)
            J.dust(to[0] + (roof ? 60 : 20), to[1] + 8)
          })
        }
        if (J.t > 1.25) J.to(J.laid >= 10 ? 'done' : 'roam')
      } else if (J.phase === 'done') {
        S.feel = J.t < 5.5 ? (J.t < 2.6 ? 'happy' : 'proud') : null
        if (J.t > 6) {
          J.crash = { t: 0 }
          J.laid = 0
          S.wow = 1
          S.vs += 5
          J.to('crash')
        }
      } else {
        if (J.crash) J.crash.t += dt
        S.feel = 'sad'
        if (J.t > 2.4) {
          J.crash = null
          J.to('roam')
        }
      }
    },
    back(J, pen) {
      pen.shape(
        curve(
          [
            [-196, 6, 1],
            [-178, -22],
            [-158, -40],
            [-136, -20],
            [-118, 6, 1],
            [-156, 12],
          ],
          true,
          4,
        ),
        { fill: '#f0d597', cut: 8 },
      )
      for (const [x, y] of [
        [-160, -18],
        [-148, -6],
        [-172, -3],
      ])
        pen.stroke(
          [
            [x, y],
            [x + 3, y],
          ],
          { lw: pen.det * 2 },
        )
      const c = J.crash,
        n = c ? 10 : J.laid
      for (let i = 0; i < n; i++) {
        let [x, y] = i === 9 ? [112, -73] : brickAt(i),
          r = 0
        if (c) {
          const u = Math.min(1, c.t * 1.8),
            a = 1 - sm(1.2, 2.2, c.t)
          if (a <= 0) continue
          pen.ctx.globalAlpha = a
          x += (rnd(i, 6) - 0.5) * 120 * u
          y = lerp(y, -8 + 12 * rnd(i, 7), u * u)
          r = (rnd(i, 8) - 0.5) * 3 * u
        }
        THING[i === 9 ? 'roof' : 'brick'](put(pen, x, y, r, i === 9 && c ? 0.9 : 1))
        pen.ctx.globalAlpha = 1
      }
      if (J.laid >= 10) {
        const q = put(pen, 112, 0)
        q.shape(
          [
            [-13, 0, 1],
            [-13, -24],
            [0, -35],
            [13, -24],
            [13, 0, 1],
          ],
          { fill: '#f5cf5f', cut: 4 },
        )
        q.line(
          [
            [0, -123],
            [0, -152],
          ],
          { lw: 2.6 },
        )
        q.shape(
          [
            [0, -152, 1],
            [13, -149 + 2 * Math.sin(J.S.t * 5)],
            [26, -146 + 3 * Math.sin(J.S.t * 5 - 1), 1],
            [0, -136, 1],
          ],
          { fill: '#e0604a', cut: 0 },
        )
      }
    },
    belly(J, pen) {
      if (J.sand)
        for (let i = 0; i < 16; i++) {
          const p = slosh(J.S, J.S.at(0.1 + 0.4 * rnd(i, 2), i * 2.4, 0.7 * rnd(i, 4)), 0.8)
          pen.ctx.fillStyle = '#fbe6ae'
          pen.ctx.beginPath()
          pen.path(oval(p[0], p[1], 3.4, 3))
          pen.ctx.fill()
        }
    },
  },
  {
    id: 'zip',
    name: 'Zip',
    does: 'gives energy',
    tip: 'Shivers until it is full, then zaps the lamps and everyone works faster.',
    spec: { shape: 'gumdrop', H: 84, R: 52, mat: 'jelly', col: 'custard', move: 'jitter', feel: 'curious' },
    start(J) {
      J.q = 0.55
      J.bolts = 0
    },
    click(J) {
      J.q += 0.4
    },
    work(J, dt, Y) {
      const S = J.S
      J.bolts = Math.max(0, J.bolts - dt * 1.7)
      if (J.phase === 'roam') {
        J.q += dt * 0.085
        const q = Math.min(1, J.q)
        S.col = [
          ['#e6dcc0', '#b5a68c', '#f6efda'],
          ['#ffd93b', '#ee9d2b', '#fff6ae'],
        ].reduce((a, b) => a.map((c, i) => mix(c, b[i], q)))
        S.feel = q < 0.35 ? 'sleepy' : null
        S.push.x = 0.05 * q * q * Math.sin(S.t * 44)
        S.push.s = 0.16 * q + 0.04 * q * Math.sin(S.t * 31)
        if (q > 0.5 && J.every(0.5 - 0.3 * q)) J.spark = { a: rnd(J.n++, 4) * TAU, t: 0.16 }
        if (J.q >= 1) J.to('zap')
      } else {
        S.push.s = J.t < 0.5 ? -0.5 * sm(0, 0.4, J.t) : 0.7 * (1 - sm(0.5, 0.9, J.t))
        if (J.at(0.5)) {
          J.bolts = 1
          J.q = 0
          S.vs += 5
          Y.energy = 1
          for (const o of Y.list)
            if (o !== J) {
              o.S.vs += 4
              o.S.wow = 0
            }
        }
        if (J.t > 1.3) J.to('roam')
      }
      if (J.spark && (J.spark.t -= dt) < 0) J.spark = null
    },
    belly(J, pen) {
      const S = J.S,
        p = slosh(S, S.at(0.5, 0, 0), 0.7),
        q = Math.min(1, J.q)
      THING.bolt(put(pen, p[0], p[1], 0.1 * Math.sin(S.t * 2), 0.45 + 0.75 * q), mix('#d8cba6', '#fffbe0', q))
    },
    front(J, pen) {
      if (J.spark) {
        const a = J.spark.a,
          r = J.S.R * 1.15,
          x = Math.cos(a) * r,
          y = -J.S.H * 0.5 + Math.sin(a) * J.S.H * 0.62
        zig(pen, [x, y], [x + Math.cos(a) * 26, y + Math.sin(a) * 26], 5, J.n, 1)
      }
    },
  },
  {
    id: 'sprig',
    name: 'Sprig',
    does: 'grows food',
    tip: 'Waters the plants. Ripe carrots hop over to Stew.',
    spec: { shape: 'gumdrop', H: 88, R: 50, mat: 'jelly', col: 'mint', top: 'sprout', move: 'hop', feel: 'happy' },
    start(J) {
      J.plots = [-150, -10, 130].map((x, i) => ({ x, g: [0.55, 0.2, 0.8][i] }))
      J.x = 60
    },
    click(J) {
      for (const p of J.plots) p.g = Math.min(1.2, p.g + 0.25)
    },
    work(J, dt, Y) {
      const S = J.S
      for (const p of J.plots)
        if (p.g >= 1) {
          p.ripe = (p.ripe || 0) + dt
          if (p.ripe > 0.9) {
            p.g = 0
            p.ripe = 0
            J.dust(p.x, 0)
            Y.send(J, 'carrot', [p.x, -14])
          }
        }
      const p = J.plots.filter((p) => p.g < 1).sort((a, b) => a.g - b.g)[0]
      if (!p) {
        S.feel = 'happy'
        return
      }
      if (J.phase === 'roam') {
        S.feel = null
        J.goal ??= p
        if (J.walk(J.goal.x + 56, 14)) {
          J.to('water')
        }
      } else {
        S.feel = null
        const w = hold(J.t / 2.2)
        S.push.x = -0.3 * w
        S.push.c = -0.34 * w
        S.push.s = 0.16 * w
        if (J.t > 0.5 && J.t < 1.9 && J.every(0.12)) {
          const a = S.at(0.98, 0)
          S.puff(a[0] - 6 + (rnd(J.n, 4) - 0.5) * 10, a[1] + 8, {
            vx: -34 - 20 * rnd(J.n++, 5),
            vy: 0,
            g: 520,
            d: 0.62,
            r: 3.4,
            kind: 'water',
          })
          if (J.goal) J.goal.g = Math.min(1, J.goal.g + 0.034)
        }
        if (J.t > 2.3) {
          J.goal = null
          J.to('roam')
        }
      }
    },
    back(J, pen) {
      for (const p of J.plots) {
        pen.shape(
          curve(
            oval(p.x, 4, 34, 10, 0, 10).map((q, i) => [q[0], q[1] + (i % 2) * 2]),
            true,
            3,
          ),
          { fill: '#9a6f4c', cut: 3 },
        )
        const g = Math.min(1, p.g),
          q = put(pen, p.x, 0, 0.06 * Math.sin(J.S.t * 2 + p.x), 0.35 + 0.95 * g)
        if (g > 0.06) {
          if (g > 0.55)
            q.shape(
              [
                [-9 * g, 2, 1],
                [-8 * g, -7],
                [0, -10],
                [8 * g, -7],
                [9 * g, 2, 1],
              ],
              { fill: '#f08a3c', cut: 3 },
            )
          for (const [a, l] of [
            [-0.75, 25],
            [0.75, 24],
            [-0.28, 36],
            [0.3, 34],
          ])
            q.shape(
              [
                [0, -6, 1],
                [Math.sin(a) * l - 6, -l * 0.7],
                [Math.sin(a) * l, -l - 5, 1],
                [Math.sin(a) * l + 6, -l * 0.7],
              ],
              { fill: Math.abs(a) > 0.5 ? '#7da345' : '#9cc65a', cut: 3 },
            )
        }
      }
    },
  },
  {
    id: 'patch',
    name: 'Patch',
    does: 'mends',
    tip: 'Swallows broken things and glues them whole, with gold in the cracks.',
    spec: { shape: 'mound', H: 98, R: 70, mat: 'jelly', col: 'berry', move: 'hop', feel: 'shy' },
    start(J) {
      J.x = -70
      J.c = 0
      J.bits()
    },
    click(J) {
      if (J.phase === 'show') J.t = 99
      else if (J.phase === 'mend') J.t += 1
    },
    work(J, dt) {
      const S = J.S,
        col = ['#5aa8ba', '#f0a04a', '#a98bdb'][J.c % 3]
      J.color = col
      S.feel = null
      if (J.phase === 'roam') {
        S.feel = J.t < 1.2 ? 'curious' : null
        if (J.t > 1.2 && J.every(0.3)) {
          const i = J.out.findIndex((b) => !b.gone)
          if (i >= 0) {
            const b = J.out[i]
            b.gone = true
            J.toss(
              (f) => piece(f.pen, i, f.x, f.y, b.r + f.u * 4, col),
              [b.x, b.y],
              () => S.at(0.85, 0),
              0.5,
              58,
              () => {
                J.swallowed++
                S.vs -= 2
                S.sl.vy += 90
              },
            )
          }
        }
        if (J.swallowed >= 6) J.to('mend')
      } else if (J.phase === 'mend') {
        S.push.s = 0.05 * Math.sin(S.t * 5)
        S.push.x = 0.1 * Math.sin(S.t * 2.6)
        if (J.t > 3.4) J.to('out')
      } else if (J.phase === 'out') {
        S.push.s = J.t < 0.5 ? -0.42 * sm(0, 0.4, J.t) : 0.34 * (1 - sm(0.5, 1, J.t))
        if (J.at(0.5)) {
          J.swallowed = 0
          J.toss(
            (f) => pot(f.pen, f.x, f.y, col, true, 1.15, f.u * TAU),
            S.at(1, 0),
            [118, -42],
            0.75,
            66,
            () => {
              J.whole = true
              J.gleam = 0
            },
          )
        }
        if (J.t > 1.4) J.to('show')
      } else {
        J.gleam += dt
        S.feel = J.t < 5 ? 'proud' : 'scared'
        if (J.t > 6) {
          J.whole = false
          J.c++
          J.bits()
          S.wow = 1
          J.dust(90, 0)
          J.dust(146, 0)
          J.to('roam')
        }
      }
    },
    back(J, pen) {
      const q = put(pen, 118, 0)
      q.shape(
        [
          [-34, -14, 1],
          [34, -14, 1],
          [30, 8, 1],
          [-30, 8, 1],
        ],
        { fill: '#b98250', cut: 6 },
      )
      q.poly(oval(0, -14, 35, 7), { fill: '#e0b27a', cut: 0 })
      q.line([
        [-14, -14],
        [0, -11],
        [14, -14],
      ])
      const col = J.color
      J.out.forEach((b, i) => {
        if (!b.gone) piece(pen, i, b.x, b.y, b.r, col)
      })
      if (J.whole) {
        pot(pen, 118, -42, col, true, 1.15)
        if (J.gleam < 1.6)
          for (const [x, y, r] of [
            [96, -76, 1],
            [142, -60, 1.3],
            [134, -30, 0.8],
          ])
            DRAW.star(put(pen, x, y, 0, 1.4 * r * bell(J.gleam / 1.6)), 1)
      }
    },
    belly(J, pen) {
      if (!J.swallowed) return
      const S = J.S,
        u = J.phase === 'mend' ? sm(1, 3, J.t) : J.phase === 'out' ? 1 : 0,
        o = slosh(S, S.at(0.46, 0, 0), 0.6)
      if (u >= 1) return pot(pen, o[0], o[1], J.color, true, 0.95, 0.1 * Math.sin(S.t * 3))
      for (let i = 0; i < J.swallowed; i++) {
        const w = S.t * 1.5 + i * 1.05,
          p = slosh(S, S.at(0.42 + 0.2 * Math.sin(w * 0.7 + i), w, 0.52), 0.8)
        piece(
          pen,
          i,
          lerp(p[0], o[0] + MID[i][0], u),
          lerp(p[1], o[1] + MID[i][1], u),
          (1 - u) * Math.sin(w) * 2,
          J.color,
          0.95,
        )
      }
    },
  },
]

/** A jagged line from a to b. */
function zig(pen: Pen, a: Pt, b: Pt, n: number, seed: number, w = 1) {
  const P = [a],
    d = [b[0] - a[0], b[1] - a[1]],
    l = Math.hypot(...d) || 1,
    amp = Math.min(26, l * 0.16)
  for (let i = 1; i < n; i++) {
    const u = i / n,
      j = (rnd(i + Math.floor(seed * 30), 3) - 0.5) * 2 * amp
    P.push([a[0] + d[0] * u - (d[1] / l) * j, a[1] + d[1] * u + (d[0] / l) * j])
  }
  P.push(b)
  pen.stroke(P, { lw: 3.4 * w, ink: DARK })
  pen.stroke(P, { lw: 2 * w, ink: '#ffe45c' })
}

/** A slime at work in its own small spot. */
export class Job {
  S: Slime
  /** A running count, so nothing comes out the same twice. */
  n: number
  x = 0
  phase: string = 'roam'
  /** Seconds in this phase: now, and one step ago. */
  t = 0
  p = -1
  dt = 0
  fly: Flying[] = []
  puffs: Omit<Fleck, 'kind'>[] = []

  // ---- what each kind of work keeps track of
  // Mop: spots on the ground, dirt inside, clean spots, and blocks made
  mess: { x: number; a: number; s: number; c: string }[] = []
  dirt: number[] = []
  clean: { x: number; t: number }[] = []
  stack = 0
  blocks = 0
  // Stew: food waiting, food inside, how hot, and bowls made and standing there
  pile: Food[] = []
  soup: Food[] = []
  heat = 0
  bowls = 0
  shown = 0
  // Brick: bricks in the wall, whether it has sand inside, and the wall coming down
  laid = 0
  sand = false
  fast = 0
  crash: { t: number } | null = null
  // Zip: how full
  q = 0
  bolts = 0
  spark: { a: number; t: number } | null = null
  // Sprig: how grown each plant is, and the one it is walking to
  plots: { x: number; g: number; ripe?: number }[] = []
  goal: { x: number; g: number } | null = null
  // Patch: the pieces on the ground, how many are inside, and the pot
  out: { x: number; y: number; r: number; gone?: boolean }[] = []
  swallowed = 0
  c = 0
  color = '#5aa8ba'
  whole = false
  gleam = 0

  constructor(
    readonly def: JobDef,
    i: number,
  ) {
    this.n = i * 17 + 3
    this.S = new Slime({ inside: 'none', top: 'none', eyes: 'none', mouth: 'none', trick: 'melt', ...def.spec }, i + 2)
    this.S.noface = true
    this.S.col = [...this.S.col]
    this.S.yaw = 0.3
    def.start(this)
    this.S.belly = (_, pen) => def.belly?.(this, pen)
  }
  /** Start the next phase. */
  to(p: string) {
    this.phase = p
    this.t = 0
    this.p = -1
  }
  /** True for the one step that passes t seconds into the phase. */
  at(t: number) {
    return this.t >= t && this.p < t
  }
  every(s: number) {
    return Math.floor(this.S.t / s) !== Math.floor((this.S.t - this.dt) / s)
  }
  /** Throw something: how long it takes, how high, and what happens when it lands. */
  toss(what: Thrown, from: Spot, to: Spot, d: number, h: number, then?: () => void) {
    const a = typeof from === 'function' ? from() : from,
      own = a.length > 2 // a place on its own body, so it counts from where the slime stands
    this.fly.push({ what, a: own ? [a[0] + this.x, a[1]] : a, to, d, h, t: 0, then })
  }
  dust(x: number, y: number) {
    for (const s of [-1, 1]) this.puffs.push({ x: x + s * 10, y: y - 4, vx: s * 60, vy: -18, t: 0, d: 0.5, r: 7 })
  }
  spill(n: number) {
    for (let i = 0; i < n && this.mess.length < 7; i++)
      this.mess.push({
        x: -170 + 290 * ((this.n * 0.618) % 1),
        a: 1,
        s: this.n,
        c: ['#a8834f', '#8f9a48', '#b0664a'][this.n++ % 3],
      })
  }
  bits() {
    this.out = POT.map((_, i) => ({
      x: 62 + i * 21 + 6 * rnd(i, this.n),
      y: 14 + 7 * (i % 2),
      r: (rnd(i, this.n + 2) - 0.5) * 4,
    }))
    this.swallowed = 0
    this.n++
  }
  walk(x: number, near: number) {
    const d = x - this.x
    if (Math.abs(d) < near && !this.S.air) {
      this.S.go = 0
      return true
    }
    this.S.go = 1
    this.S.dir = (Math.sign(d) * Math.PI) / 2
    return false
  }
  step(dt: number, Y: Yard) {
    const S = this.S,
      f = Y.energy > 0 && this.def.id !== 'zip' ? 1.8 : 1
    dt *= f
    this.dt = dt
    this.p = this.t
    this.t += dt
    S.push.s = S.push.x = S.push.c = 0
    S.go = 0
    this.def.work(this, dt, Y)
    const n = Math.max(1, Math.round(dt * 120))
    for (let i = 0; i < n; i++)
      S.step(dt / n, (dx) => {
        this.x = clamp(this.x + dx, -175, 190)
      })
    for (const q of this.fly) {
      q.t += dt
      if (q.t >= q.d) q.then?.()
    }
    this.fly = this.fly.filter((q) => q.t < q.d)
    for (const p of this.puffs) {
      p.t += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    this.puffs = this.puffs.filter((p) => p.t < p.d)
  }
  draw(pen: Pen, o: { inner: number; detail: number }) {
    const S = this.S,
      c = pen.ctx
    pen.inn = o.inner
    pen.det = o.detail
    this.def.back?.(this, pen)
    c.save()
    c.translate(this.x, 0)
    S.shadow(pen)
    c.translate(0, -S.y)
    S.draw(pen, o)
    this.def.front?.(this, pen)
    c.restore()
    for (const q of this.fly) {
      const u = q.t / q.d
      let b = q.to
      if (typeof b === 'function') {
        b = b()
        b = [b[0] + this.x, b[1]]
      }
      const x = lerp(q.a[0], b[0], u),
        y = lerp(q.a[1], b[1], u) - Math.sin(Math.PI * u) * q.h
      if (typeof q.what === 'function') q.what({ pen, x, y, u })
      else
        THING[q.what](
          put(pen, x, y, q.what === 'roof' || q.what === 'bowl' ? 0 : u * TAU * (b[0] > q.a[0] ? 1 : -1)),
          S.t,
        )
    }
    for (const p of this.puffs) dust(p, pen)
  }
}
