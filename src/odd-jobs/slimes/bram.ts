// Old Bram, drawn. The rings below are the same measurements the 3D Bram is built from
// (character_cast/scripts/bram.py), so a change to one can be copied to the other.
// Each ring: [height, half width, half depth, how far forward].
import { RAD, TAU, clamp, lerp, sm } from './math'
import { curve, inside, oval, soft, tube } from './lines'
import type { Pen } from './pen'
import type { Pt } from './types'

const BR: Record<string, number[][]> = {
  body: [
    [-232, 24, 22, 4],
    [-226, 40, 34, 3],
    [-218, 56, 42, 3],
    [-206, 66, 48, 4],
    [-186, 74, 54, 7],
    [-160, 80, 60, 13],
    [-140, 80, 60, 14],
    [-124, 78, 58, 12.5],
    [-106, 71, 51, 8],
    [-91, 58, 41, 5],
    [-82, 40, 28, 3],
    [-77, 16, 11, 3],
  ],
  collar: [
    [-240, 26, 25, 5],
    [-232, 34, 32, 5],
    [-223, 35, 33, 6],
    [-216, 28, 27, 6],
  ],
  head: [
    [-298, 12, 12, 8],
    [-290, 27, 28, 8],
    [-278, 34, 35, 8],
    [-262, 36, 37, 8],
    [-248, 35, 36, 9],
    [-236, 30, 32, 10],
    [-228, 20, 24, 12],
  ],
  beard: [
    [-246, 34, 32, 11],
    [-238, 39.5, 35, 14],
    [-230, 40.5, 34, 18],
    [-219, 36, 28, 27],
    [-207, 27, 20, 33],
    [-196, 15, 12, 37],
    [-186, 4, 3, 39],
  ],
  crown: [
    [-322, 5, 5, 3],
    [-316, 22, 23, 4],
    [-304, 34, 35, 5.5],
    [-291, 38.5, 39.5, 7],
    [-281, 38.5, 39.5, 7],
  ],
  brim: [
    [-297, 37, 38, 7],
    [-293, 42, 42, 7],
    [-286, 43.5, 43.5, 7],
    [-279, 43, 42.5, 7],
    [-275, 38, 38, 7],
  ],
}

const BC = {
  skin: '#e2a07a',
  nose: '#d9705a',
  cheek: '#dd8468',
  hair: '#f5efdf',
  hair2: '#b9b3b4',
  cap: '#c25a36',
  cap2: '#93402c',
  navy: '#4f6c86',
  navy2: '#3b5670',
  oil: '#d9a743',
  oil2: '#b98a31',
  boot: '#5b5048',
  sole: '#37303a',
  cuff: '#7a6d60',
  brace: '#7a5138',
  brass: '#f3d384',
  rag: '#cf4a34',
}

const SP = 0.11

/** A part of him: rings from the top down. */
type Rings = number[][]
interface Arm {
  swing: number
  flex: number
  out: number
}
interface Foot {
  z: number
  up: number
  pitch: number
}
/** How he is standing. Angles are in degrees. R and L are his own right and left. */
export interface BramPose {
  bob: number
  sq: number
  twist: number
  lean: number
  curve: number
  roll: number
  nod: number
  headYaw: number
  tilt: number
  beard: number
  rag: number
  cap: number
  armR: Arm
  armL: Arm
  legR: Foot
  legL: Foot
  knee: number
  blink: number
}
/** Where a ring ends up: turned by a, sized by s, moved by ox and od (towards you), at height y, nodding by n. */
interface Frame {
  a: number
  s: number
  ox: number
  od: number
  y: number
  n: number
}
type Zone = (y: number) => Frame
type Posed = ReturnType<typeof rings>

const REACH = 46

const DUTY = 0.62

/** How much ground one full walk cycle covers. */
export const STRIDE = (2 * REACH) / DUTY

function foot(u: number): Foot {
  u = ((u % 1) + 1) % 1
  if (u < DUTY) {
    const k = u / DUTY,
      up = sm(0.62, 1, k)
    return { z: lerp(REACH, -REACH, k), up: 13 * up, pitch: -22 * (1 - sm(0, 0.16, k)) + 38 * up }
  }
  const v = (u - DUTY) / (1 - DUTY),
    e = v * v * (3 - 2 * v)
  return {
    z: lerp(-REACH, REACH, e),
    up: 13 * (1 - v) + 17 * Math.sin(Math.PI * v),
    pitch: lerp(38, -22, sm(0, 0.8, v)),
  }
}

/** The walk: u is 0..1 round the cycle, loose is how far everything overshoots and trails. */
export function walkPose(u: number, loose = 1): BramPose {
  const c = (k: number, lag = 0) => Math.cos(TAU * k * (u - lag)),
    L = loose,
    arm = (s: number) => {
      const w = s * c(1, 0.05),
        d = s * c(1, 0.05 + 0.07 * L)
      return { swing: 34 * w, flex: 20 + 20 * d + 8 * L * (d - w), out: 0.36 }
    }
  return {
    bob: 5.5 * c(2, 0.09),
    sq: -0.034 * L * c(2, 0.1),
    twist: -11 * c(1),
    lean: 12,
    curve: 7 * L * c(2, 0.2),
    roll: 4 * c(1, 0.25),
    nod: 3 + 4.5 * L * c(2, 0.22),
    headYaw: 5 * c(1, 0.08),
    tilt: 2 * c(1, 0.3),
    beard: 7 * L * c(2, 0.3),
    rag: 12 * L * c(1, 0.18) + 5 * c(2, 0.2),
    cap: 2 * L * c(2, 0.28),
    armR: arm(-1),
    armL: arm(1),
    legR: foot(u),
    legL: foot(u + 0.5),
    knee: 1,
    blink: 0,
  }
}

/** Standing: breathing, weight shifting. t in seconds. */
export function idlePose(t: number): BramPose {
  const b = Math.sin((t * TAU) / 2.6),
    s = Math.sin((t * TAU) / 5.2),
    a = (k: number) => ({ swing: 3 + 2 * b, flex: 12 + 2 * b, out: 0.42 + 0.03 * b + 0.02 * k * s }),
    f = (z: number) => ({ z, up: 0, pitch: 0 })
  return {
    bob: 1 - 1.2 * b,
    sq: 0.012 * b,
    twist: 3 * s,
    lean: 3,
    curve: 2 * b,
    roll: 3 * s,
    nod: 2 * Math.sin((t * TAU) / 2.6 - 0.7),
    headYaw: 10 * Math.sin((t * TAU) / 5.2 - 0.5),
    tilt: 2 * s,
    beard: 1.5 * Math.sin((t * TAU) / 2.6 - 1.2),
    rag: 3 * s,
    cap: 0,
    armR: a(1),
    armL: a(-1),
    legR: f(3),
    legL: f(-3),
    knee: 1,
    blink: t % 3.4 < 0.13 ? 1 : 0,
  }
}

/** Turns a pose and a direction into places on the page. */
function rings(p: BramPose, yaw: number) {
  const a0 = yaw * RAD,
    off = (x: number, z: number) => [x * Math.cos(a0) + z * Math.sin(a0), -x * Math.sin(a0) + z * Math.cos(a0)]
  const body: Zone = (y) => {
    const k = clamp((-y - 92) / 140, -0.15, 1.15),
      [ox, od] = off(p.roll * k, p.lean * k + p.curve * k * k)
    return {
      a: a0 + lerp(-0.5, 1, clamp(k, 0, 1)) * p.twist * RAD,
      s: 1 - p.sq * 0.9,
      ox,
      od,
      y: -80 + (y + 80) * (1 + p.sq) + p.bob,
      n: 0,
    }
  }
  const head =
    (extra = 0): Zone =>
    (y) => {
      const N = body(-234),
        h = y + 234,
        n = (p.nod + extra) * RAD,
        [ox, od] = off(-h * p.tilt * RAD, -h * Math.sin(n))
      return {
        a: a0 + (p.twist * 0.4 + p.headYaw) * RAD,
        s: 1,
        ox: N.ox + ox,
        od: N.od + od,
        y: N.y + h * Math.cos(n),
        n: Math.sin(n),
      }
    }
  const proj = (F: Frame, x: number, z: number): Pt => {
    const c = Math.cos(F.a),
      s = Math.sin(F.a),
      D = (-x * s + z * c) * F.s + F.od
    return [(x * c + z * s) * F.s + F.ox, F.y + D * SP + z * F.n, D]
  }
  const ring = (S: Rings, y: number) => {
    if (y <= S[0][0]) return S[0]
    for (let i = 1; i < S.length; i++)
      if (y <= S[i][0]) {
        const u = (y - S[i - 1][0]) / (S[i][0] - S[i - 1][0])
        return S[i].map((v, k) => lerp(S[i - 1][k], v, u))
      }
    return S[S.length - 1]
  }
  // the two edges of a ring from here, as angles round him
  const edge = (r: number[], F: Frame) => Math.atan2(r[1] * Math.cos(F.a), r[2] * Math.sin(F.a))
  const on = (S: Rings, Z: Zone, y: number, phi: number, out = 0) => {
    const r = ring(S, y),
      F = Z(y),
      f = phi * RAD,
      q = proj(F, (r[1] + out) * Math.sin(f), r[3] + (r[2] + out) * Math.cos(f))
    q.v = Math.cos(f + F.a)
    return q
  }
  const outline = (S: Rings, Z: Zone, flatEnd = false) => {
    const L: Pt[] = [],
      R: Pt[] = []
    for (const r of S) {
      const F = Z(r[0]),
        e = edge(r, F) / RAD
      R.push(on(S, Z, r[0], e))
      L.push(on(S, Z, r[0], e - 180))
    }
    const arc: Pt[] = []
    if (flatEnd) {
      const r = S[S.length - 1],
        F = Z(r[0]),
        e = edge(r, F) / RAD
      for (let k = 1; k < 6; k++) arc.push(on(S, Z, r[0], e - (180 * k) / 6))
    }
    return soft(curve([...R, ...arc, ...L.reverse()], true, 4))
  }
  /** A patch lying on the rings: for each height, from angle a to angle b, cut off where it goes round the side. */
  const panel = (S: Rings, Z: Zone, rows: number[][], out = 1.5) => {
    const A: Pt[] = [],
      B: Pt[] = []
    for (const [y, a, b] of rows) {
      const r = ring(S, y),
        hi = edge(r, Z(y)) / RAD,
        lo = hi - 180
      let best: number[] | null = null
      for (const k of [-360, 0, 360]) {
        const x = Math.max(lo, a + k),
          w = Math.min(hi, b + k)
        if (w > x && (!best || w - x > best[1] - best[0])) best = [x, w]
      }
      if (best) {
        A.push(on(S, Z, y, best[0], out))
        B.push(on(S, Z, y, best[1], out))
        const mid = on(S, Z, y, (best[0] + best[1]) / 2, out)
        A[A.length - 1].m = mid
      }
    }
    if (A.length < 2) return null
    const t = A[0].m!,
      e = A[A.length - 1].m!
    return curve(
      [
        [...A[0].slice(0, 2), 1],
        t.slice(0, 2),
        [...B[0].slice(0, 2), 1],
        ...B.slice(1, -1),
        [...B[B.length - 1].slice(0, 2), 1],
        e.slice(0, 2),
        [...A[A.length - 1].slice(0, 2), 1],
        ...A.slice(1, -1).reverse(),
      ],
      true,
      4,
    )
  }
  const runs = (S: Rings, Z: Zone, pts: number[][], out = 0, min = 0.04) => {
    const R: Pt[][] = []
    let c: Pt[] = []
    for (const [y, f] of pts) {
      const q = on(S, Z, y, f, out)
      if (q.v! > min) c.push(q)
      else {
        if (c.length > 1) R.push(c)
        c = []
      }
    }
    if (c.length > 1) R.push(c)
    return R.map((r) => curve(r, false, 4))
  }
  return { p, yaw, a0, body, head, proj, on, outline, panel, runs, off }
}

const handShape = (x: number, y: number, ang: number, k: number, f: number, curl: number) => {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    T = ([u, v, q]: Pt): Pt => [x + (u * c - v * f * s) * k, y + (u * s + v * f * c) * k, q]
  return {
    palm: curve(
      [
        [-6, -11],
        [8, -17],
        [24, -18],
        [38 - curl * 4, -14],
        [45 - curl * 6, -8],
        [43 - curl * 6, -2.5, 1],
        [48 - curl * 7, 2],
        [45 - curl * 7, 7.5, 1],
        [45 - curl * 8, 12],
        [38 - curl * 7, 17],
        [22, 17],
        [6, 14],
        [-6, 10],
      ].map(T),
      true,
      3,
    ),
    thumb: tube(
      [
        [6, -9],
        [18, -19],
        [30, -19],
      ].map(T),
      [7 * k, 7.4 * k, 5.6 * k],
    ),
    cuts: [
      [
        [43 - curl * 6, -2.5],
        [31, -1],
      ],
      [
        [45 - curl * 7, 7.5],
        [32, 8],
      ],
    ].map((l) => l.map(T)),
  }
}

/** Draw him at 0,0 (his feet on the ground). way: 'bend' or 'puppet'. */
export function drawBram(pen: Pen, p: BramPose, yaw: number, { way = 'bend' }: { way?: 'bend' | 'puppet' } = {}) {
  yaw = ((((yaw + 180) % 360) + 360) % 360) - 180
  const pup = way === 'puppet',
    rest = pup
      ? {
          ...idlePose(0),
          twist: 0,
          lean: 6,
          roll: 0,
          headYaw: 0,
          tilt: 0,
          nod: 2,
          bob: 0,
          sq: 0,
          curve: 0,
          beard: 0,
          rag: 0,
          blink: p.blink,
        }
      : p,
    G = rings(rest, yaw),
    M = pup ? rings({ ...p, sq: 0, curve: 0 }, yaw) : G,
    c = pen.ctx
  const facing = Math.cos(yaw * RAD),
    side = Math.sin(yaw * RAD)
  const rot = (px: number, py: number, a: number, fn: () => void) => {
    c.save()
    c.translate(px, py)
    c.rotate(a)
    c.translate(-px, -py)
    fn()
    c.restore()
  }
  // ---- arms
  const armJ = (R: Posed, s: number, q: Arm) => {
    const F = R.body(-204),
      x = 62 * s,
      w = q.swing * RAD,
      f = (q.swing + q.flex) * RAD,
      at = ([dx, dy, dz]: number[]) => {
        const v = R.proj(F, x + dx * s, dz)
        return [v[0], v[1] + dy, v[2]]
      }
    const e = [50 * q.out, 47 * Math.cos(w), 50 * Math.sin(w)],
      g = [e[0] + 3, e[1] + 45 * Math.cos(f), e[2] + 45 * Math.sin(f)]
    return [at([0, 2, 2]), at(e), at(g), at([g[0] - 2, g[1] + 30 * Math.cos(f + 0.2), g[2] + 30 * Math.sin(f + 0.2)])]
  }
  const arm = (s: number, torso: Pt[] | null) => {
    const q = s > 0 ? p.armL : p.armR,
      J = armJ(M, s, q),
      hand = (w: Pt, d: Pt) => {
        const a = Math.atan2(d[1] - w[1], d[0] - w[0]),
          f = side === 0 ? -s : (Math.abs(side) < 0.35 ? (facing >= 0 ? -s : s) : Math.sign(side)) * 1,
          h = handShape(
            w[0] + Math.cos(a) * 9,
            w[1] + Math.sin(a) * 9,
            a,
            0.98,
            f < 0 ? 1 : -1,
            clamp(q.flex / 60, 0.2, 1),
          )
        pen.shape(h.palm, { fill: BC.skin, cut: 7 })
        for (const l of h.cuts) pen.stroke(l, { lw: 0.6 })
        pen.shape(h.thumb, { fill: BC.skin, cut: 4, hide: (z) => z.t! < 0.22 })
      }
    const cuff = (e: Pt, w: Pt) =>
      pen.shape(
        tube(
          [
            [lerp(e[0], w[0], 0.72), lerp(e[1], w[1], 0.72)],
            [lerp(e[0], w[0], 1.04), lerp(e[1], w[1], 1.04)],
          ],
          [19, 18.5],
        ),
        { fill: BC.navy2, cut: 8 },
      )
    const patch = (e: Pt) => {
      const v = -Math.cos(yaw * RAD) * 1
      if (v > 0.25) pen.shape(oval(e[0], e[1], 9, 13), { fill: BC.brace, cut: 4, lw: 0.6 })
    }
    if (pup) {
      const K = armJ(G, s, rest.armL),
        A = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], b[0] - a[0]),
        d1 = A(J[0], J[1]) - A(K[0], K[1]),
        d2 = A(J[1], J[2]) - A(K[1], K[2])
      c.save()
      c.translate(J[0][0] - K[0][0], J[0][1] - K[0][1])
      const ex = K[0][0] + (K[1][0] - K[0][0]) * Math.cos(d1) - (K[1][1] - K[0][1]) * Math.sin(d1),
        ey = K[0][1] + (K[1][0] - K[0][0]) * Math.sin(d1) + (K[1][1] - K[0][1]) * Math.cos(d1)
      c.save()
      c.translate(ex - K[1][0], ey - K[1][1])
      rot(K[1][0], K[1][1], d2, () => {
        hand(K[2], K[3])
        pen.shape(tube([K[1], K[2]], [21, 17]), { fill: BC.navy })
        cuff(K[1], K[2])
      })
      c.restore()
      rot(K[0][0], K[0][1], d1, () => pen.shape(tube([K[0], K[1]], [23, 22]), { fill: BC.navy }))
      c.restore()
      return
    }
    hand(J[2], J[3])
    pen.shape(tube([J[0], J[1], [lerp(J[1][0], J[2][0], 0.9), lerp(J[1][1], J[2][1], 0.9)]], [23, 23.5, 17.5]), {
      fill: BC.navy,
      cut: 11,
      hide: (z) => z.t! < 0.34 && !!torso && inside(z, torso),
    })
    patch(J[1])
    cuff(J[1], J[2])
  }
  // ---- legs
  const legJ = (R: Posed, s: number, f: Foot) => {
    const hx = lerp(31, 15, Math.abs(Math.sin(R.a0)) ** 3) * s,
      sp = 11 * s * RAD,
      P = (x: number, y: number, z: number) => {
        const F = { a: R.a0, s: 1, ox: 0, od: 0, y, n: 0 }
        return R.proj(F, x, z)
      },
      B = R.body(-92),
      hip = R.proj(B, hx, 3)
    hip[1] = -94 + R.p.bob
    const ay = -25 - f.up,
      kz = f.z * 0.5 + 9 + f.up * 0.75,
      kn = P(hx * 1.06, (-94 + ay) / 2 - f.up * 0.25, kz),
      an = P(hx, ay, f.z),
      r = f.pitch * RAD,
      F3 = (u: number, v: number) => {
        const y = v * Math.cos(r) + u * Math.sin(r),
          z = u * Math.cos(r) - v * Math.sin(r)
        return P(hx + z * Math.sin(sp), ay + y, f.z + z * Math.cos(sp))
      }
    return { hip, kn, an, heel: F3(-5, 7), toe: F3(24, 9), hb: F3(-19, 25), tb: F3(40, 25) }
  }
  const boot = (J: Leg) => {
    const ft = tube(
        [J.heel, [lerp(J.heel[0], J.toe[0], 0.55), lerp(J.heel[1], J.toe[1], 0.55) - 1], J.toe],
        [17.5, 17.5, 17],
      ),
      dx = J.tb[0] - J.hb[0],
      sole = (x: number) =>
        Math.abs(dx) < 26 ? Math.max(J.hb[1], J.tb[1]) : lerp(J.hb[1], J.tb[1], clamp((x - J.hb[0]) / dx, 0, 1))
    const F = ft.map((q) => [q[0], Math.min(q[1], sole(q[0]))])
    const top = [lerp(J.kn[0], J.an[0], 0.12), lerp(J.kn[1], J.an[1], 0.12)],
      bot = [J.an[0], J.an[1] + 4],
      shaft = tube([top, [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2], bot], [23, 21.5, 18.5])
    pen.fuse([
      { P: shaft, fill: BC.boot, cut: 9 },
      { P: F, fill: BC.boot, cut: 8, deco: (k) => k.band(F, 0, -5, BC.sole) },
    ])
    const d = Math.atan2(bot[1] - top[1], bot[0] - top[0]) + Math.PI / 2,
      n = 23.5
    pen.shape(
      tube(
        [
          [top[0] - Math.cos(d) * (n - 4), top[1] - Math.sin(d) * (n - 4) - 2],
          [top[0], top[1] + 1.5],
          [top[0] + Math.cos(d) * (n - 4), top[1] + Math.sin(d) * (n - 4) - 2],
        ],
        [5.5, 5.5, 5.5],
      ),
      { fill: BC.cuff, cut: 4 },
    )
  }
  type Leg = ReturnType<typeof legJ>
  const leg = (s: number) => {
    const f = s > 0 ? p.legL : p.legR,
      J = legJ(M, s, f)
    if (pup) {
      const K = legJ(G, s, { z: 0, up: 0, pitch: 0 }),
        A = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], b[0] - a[0]),
        d1 = A(J.hip, J.kn) - A(K.hip, K.kn),
        d2 = A(J.kn, J.an) - A(K.kn, K.an) + f.pitch * RAD * 0.5 * Math.sign(side || 1)
      c.save()
      c.translate(J.hip[0] - K.hip[0], J.hip[1] - K.hip[1])
      const vx = K.kn[0] - K.hip[0],
        vy = K.kn[1] - K.hip[1]
      rot(K.hip[0], K.hip[1], d1, () => pen.shape(tube([K.hip, K.kn], [29, 25]), { fill: BC.oil }))
      c.save()
      c.translate(
        K.hip[0] + vx * Math.cos(d1) - vy * Math.sin(d1) - K.kn[0],
        K.hip[1] + vx * Math.sin(d1) + vy * Math.cos(d1) - K.kn[1],
      )
      rot(K.kn[0], K.kn[1], d2, () => boot(K))
      c.restore()
      c.restore()
      return
    }
    pen.shape(tube([J.hip, [lerp(J.hip[0], J.kn[0], 0.7), lerp(J.hip[1], J.kn[1], 0.7)], J.kn], [30, 27, 23]), {
      fill: BC.oil,
      cut: 12,
    })
    boot(J)
  }
  // ---- body: one shape, with the waders, bib and braces painted inside it
  const B = BR.body,
    Z = G.body,
    torso = G.outline(B, Z)
  const rag = () => {
    const a = G.on(B, Z, -127, 213, 2)
    if (a.v! < -0.25) return
    const d = (side >= 0 ? -1 : 1) * Math.min(1, Math.abs(side) * 1.4),
      w = rest.rag * 0.55
    pen.shape(
      tube(
        [
          [a[0], a[1] - 2],
          [a[0] + d * 7 + w * 0.3, a[1] + 12],
          [a[0] + d * 8 + w, a[1] + 29],
        ],
        [6.5, 9, 5],
      ),
      {
        fill: BC.rag,
        cut: 5,
        deco: (k) => {
          for (const [x, y] of [
            [-3, 4],
            [3, 13],
            [-2, 21],
          ])
            k.shape(oval(a[0] + d * 7 + x + (w * y) / 30, a[1] + y, 1.9), { fill: BC.hair, lw: 0, cut: 0 })
        },
      },
    )
  }
  const body = () => {
    pen.shape(torso, {
      cut: 20,
      fill: BC.navy,
      deco: (k) => {
        const strap = (pts: number[][], w: number) => {
          for (const l of G.runs(B, Z, pts, 0, -0.02))
            if (l.length > 3)
              k.shape(
                tube(
                  l.filter((_, i) => i % 4 === 0 || i === l.length - 1),
                  l.filter((_, i) => i % 4 === 0 || i === l.length - 1).map(() => w),
                  5,
                ),
                { fill: BC.brace, cut: 0, lw: 0.7 },
              )
        }
        const hem: Pt[] = []
        const hi = Math.atan2(80 * Math.cos(Z(-141).a), 60 * Math.sin(Z(-141).a)) / RAD
        for (let i = 0; i <= 12; i++) hem.push(G.on(B, Z, -141, hi - (180 * i) / 12, 1))
        k.shape(
          curve(
            [
              [hem[0][0] + 12, hem[0][1], 1],
              ...hem,
              [hem[12][0] - 12, hem[12][1], 1],
              [hem[12][0] - 20, -40, 1],
              [hem[0][0] + 20, -40, 1],
            ],
            true,
          ),
          { fill: BC.oil, cut: 0, lw: 0.8 },
        )
        for (const s of [1, -1])
          strap(
            [
              [-186, 25 * s],
              [-200, 29 * s],
              [-212, 38 * s],
              [-221, 55 * s],
              [-225, 90 * s],
              [-221, 125 * s],
              [-206, 152 * s],
              [-184, 174 * s],
              [-160, 198 * s],
              [-141, 213 * s],
            ],
            5,
          )
        const bib = G.panel(B, Z, [
          [-192, -31, 31],
          [-176, -34, 34],
          [-158, -38, 38],
          [-141, -42, 42],
          [-128, -44, 44],
        ])
        if (bib) {
          const bot = G.on(B, Z, -140, 0)[1] + 3
          k.shape(bib, { fill: BC.oil, cut: 0, lw: 0.8, hide: (q) => q[1] > bot - 8 })
          const po = G.panel(
            B,
            Z,
            [
              [-177, -17, 17],
              [-166, -17, 17],
              [-156, -16, 16],
            ],
            2,
          )
          if (po) {
            k.shape(po, { fill: BC.oil2, cut: 0, lw: 0.7 })
          }
          for (const s of [1, -1]) {
            const b = G.on(B, Z, -186, 25 * s, 2)
            if (b.v! > 0.1)
              k.shape(oval(b[0], b[1], 4.2 * (0.45 + 0.55 * b.v!), 4.2), { fill: BC.brass, cut: 0, lw: 0.6 })
          }
        }
        const bp = G.panel(
          B,
          Z,
          [
            [-128, 196, 232],
            [-114, 195, 233],
            [-100, 197, 231],
          ],
          1,
        )
        if (bp) k.shape(bp, { fill: BC.oil2, cut: 0, lw: 0.7 })
        for (const l of G.runs(
          B,
          Z,
          [
            [-128, 0],
            [-112, 0],
            [-96, 0],
          ],
          0,
        ))
          k.stroke(l, { lw: 0.5 })
        for (const l of G.runs(
          B,
          Z,
          [
            [-119, -52],
            [-116, -62],
            [-110, -70],
          ],
          0,
        ))
          k.stroke(l, { lw: 0.55 })
        for (const l of G.runs(
          B,
          Z,
          [
            [-119, 52],
            [-116, 62],
            [-110, 70],
          ],
          0,
        ))
          k.stroke(l, { lw: 0.55 })
      },
    })
    pen.shape(G.outline(BR.collar, Z, true), { fill: BC.navy2, cut: 9 })
  }
  // ---- head
  const head = (o: { only?: 'beard' } = {}) => {
    const H = G.head(),
      HB = G.head(rest.beard * 0.5),
      hs = BR.head,
      hp = (y: number, f: number, o = 0) => G.on(hs, H, y, f, o),
      Hc = G.head(-rest.cap),
      hy = H(-260).a,
      front = Math.cos(hy)
    const bl = { fill: BC.hair, cut: 11 }
    const beard = () => {
      const o = G.outline(BR.beard, HB),
        cx = o.reduce((a, q) => a + q[0], 0) / o.length,
        top = HB(-232).y
      pen.shape(
        o.map((q, i) => {
          const d = sm(top - 4, top + 20, q[1]),
            w = Math.sin(i * 0.62) * 2.1 * d
          return [q[0] + Math.sign(q[0] - cx) * Math.abs(w), q[1] + (Math.abs(q[0] - cx) < 14 ? w : 0)]
        }),
        {
          ...bl,
          deco: (k) => {
            for (const f of [-44, -15, 14, 43])
              for (const l of G.runs(
                BR.beard,
                HB,
                [
                  [-222, f],
                  [-212, f * 0.86],
                  [-200, f * 0.7],
                ],
                0,
              ))
                k.stroke(l, { lw: 0.5, ink: '#8d8390' })
          },
        },
      )
    }
    if (o.only) {
      const n = hp(-253.5, 0, 8)
      pen.shape(oval(n[0], n[1], 12, 11.2, 0.1), { fill: BC.nose, cut: 6 })
      return beard()
    }
    const nose = () => {
      const n = hp(-253.5, 0, 8)
      pen.shape(oval(n[0], n[1], 12, 11.2, 0.1), { fill: BC.nose, cut: 6 })
    }
    const ear = (s: number) => {
      const e = hp(-254, 96 * s, 2)
      if (e.v! > -0.42)
        pen.shape(oval(e[0], e[1], 4.5 + 5 * Math.abs(Math.sin(hy)), 10.5, -0.12 * s), { fill: BC.skin, cut: 4 })
    }

    for (const s of [1, -1]) if (hp(-254, 96 * s).v! < 0.12) ear(s)
    pen.shape(G.outline(hs, H), {
      fill: BC.skin,
      cut: 11,
      deco: (k) => {
        for (const s of [1, -1]) {
          const q = hp(-249, 38 * s)
          if (q.v! > 0) k.shape(oval(q[0], q[1], 9 * (0.4 + 0.6 * q.v!), 5.6), { fill: BC.cheek, cut: 0, lw: 0 })
        }
      },
    })
    if (front >= -0.3) beard()
    const fr = G.panel(
      hs,
      H,
      [
        [-284, 100, 260],
        [-262, 100, 260],
        [-244, 100, 260],
        [-229, 104, 256],
      ],
      4,
    )
    if (fr)
      pen.shape(
        fr.map((q) => [q[0], q[1] + (q[1] > H(-236).y ? 2.6 * Math.sin(q[0] * 0.45) : 0)]),
        {
          fill: BC.hair,
          cut: 10,
          deco: (k) => {
            for (const f of [125, 150, 175, 200, 235])
              for (const l of G.runs(
                hs,
                H,
                [
                  [-258, f],
                  [-247, f + 2],
                  [-237, f],
                ],
                4,
              ))
                k.stroke(l, { lw: 0.5, ink: '#8d8390' })
          },
        },
      )
    for (const s of [1, -1]) {
      const L = [
        [-282, 74, 1],
        [-264, 72, 2],
        [-246, 64, 3],
        [-236, 56, 3],
      ].map(([y, f, o]) => hp(y, f * s, o))
      if (L[1].v! > 0.05)
        pen.shape(tube(L, [7, 8, 8.5, 7], 3), { fill: BC.hair, cut: 5, lw: 0.8, hide: (q) => q.t! > 0.72 })
    }
    for (const s of [1, -1]) if (hp(-254, 96 * s).v! >= 0.12) ear(s)
    for (const s of [1, -1]) {
      const e = hp(-260.5, 23 * s, 0)
      if (e.v! > 0.12) {
        if (rest.blink)
          pen.stroke(
            curve([
              [e[0] - 5, e[1]],
              [e[0], e[1] + 2],
              [e[0] + 5, e[1]],
            ]),
            { lw: 0.9 },
          )
        else pen.shape(oval(e[0], e[1], 3.7 * (0.55 + 0.45 * e.v!), 4.9), { fill: '#2c1f2a', cut: 0, lw: 0 })
      }
      const bw = [
          [-273.5, 8, 3],
          [-277, 23, 4.5],
          [-272, 39, 3],
          [-264, 50, 2],
        ].map(([y, f, o]) => hp(y, f * s, o)),
        R = [2.4, 3.6, 3, 1],
        keep = bw.map((_, i) => i).filter((i) => bw[i].v! > -0.05)
      if (keep.length > 1)
        pen.shape(
          tube(
            keep.map((i) => bw[i]),
            keep.map((i) => R[i]),
            3,
          ),
          { fill: BC.hair, cut: 3, lw: 0.75 },
        )
    }
    if (front >= -0.3) {
      for (const s of Math.sin(hy) > 0 ? [1, -1] : [-1, 1]) {
        const ms = [
            [-243, 2, 8],
            [-240, 22, 9],
            [-234, 44, 8],
            [-229, 62, 8],
          ].map(([y, f, o]) => hp(y, f * s, o)),
          R = [5.4, 7.6, 6, 1.6],
          keep = ms.map((_, i) => i).filter((i) => ms[i].v! > -0.25)
        if (keep.length > 1)
          pen.shape(
            tube(
              keep.map((i) => ms[i]),
              keep.map((i) => R[i]),
              3,
            ),
            { fill: BC.hair, cut: 5 },
          )
      }
      nose()
    }
    const ribs = (S: Rings, y0: number, y1: number, n: number, o: number) => (k: Pen) => {
      for (let i = 0; i < n; i++)
        for (const l of G.runs(
          S,
          Hc,
          [
            [y0, (i * 360) / n],
            [(y0 + y1) / 2, (i * 360) / n],
            [y1, (i * 360) / n],
          ],
          0,
        ))
          k.stroke(l, { lw: o, ink: BC.cap2 })
    }
    pen.shape(G.outline(BR.crown, Hc, true), { fill: BC.cap, cut: 12, deco: ribs(BR.crown, -316, -287, 18, 0.7) })
    pen.shape(G.outline(BR.brim, Hc, true), { fill: BC.cap, cut: 8, deco: ribs(BR.brim, -296, -276, 22, 0.7) })
  }
  // ---- back to front
  const far = side > 0 ? 1 : -1,
    armsFront = Math.abs(side) < 0.3
  if (!armsFront) arm(far, null)
  else if (facing < 0) {
    arm(1, null)
    arm(-1, null)
  }
  const lz = (s: number) => {
      const f = s > 0 ? p.legL : p.legR
      return -31 * s * side + f.z * facing
    },
    order = lz(1) < lz(-1) ? [1, -1] : [-1, 1]
  leg(order[0])
  leg(order[1])
  const up = (fn: () => void) => {
    if (!pup) return fn()
    c.save()
    c.translate(0, p.bob)
    rot(0, -90, p.roll * 0.004 + (p.lean - 6) * 0.006 * side, fn)
    c.restore()
  }
  const ragFront = G.on(B, Z, -127, 213).v! > 0.15
  if (!ragFront) up(rag)
  if (Math.cos(G.head()(-260).a) < -0.3) up(() => head({ only: 'beard' }))
  up(body)
  if (ragFront) up(rag)
  up(() => (pup ? rot(0, -230, p.nod * RAD * 0.8 * side, () => head()) : head()))
  if (!armsFront) arm(-far, torso)
  else if (facing >= 0) {
    arm(1, torso)
    arm(-1, torso)
  }
}
