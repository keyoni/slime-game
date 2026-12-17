// Feelings with no face. Only posture, rhythm, weight and shaking. Each one loops: T seconds, q = where in the loop.
// It sets: s taller(+)/flatter(-), x lean, c how much the tip curls over, tilt, b = bulge at a height (0 bottom .. 1 top).
import { TAU, clamp, rnd, sm } from './math'
import { G } from './body'
import type { Slime } from './slime'
import type { FeelName, Pose, Feel } from './types'

/** Jump this high, or just stretch if it is already in the air. */
export const leap = (S: Slime, up: number) => {
  if (S.sp.move === 'float' || S.y > 0) {
    S.vs += 3
    return
  }
  S.y = 0.01
  S.vy = Math.sqrt(2 * G * up)
  S.vx = S.vz = 0
  S.vs += 3
}

/** True for the one step that passes t seconds into the loop. */
const now = (S: Slime, t: number) => S.fq! >= t && S.fp0 < t

export const FEEL: Record<FeelName, Feel> = {
  happy: {
    label: 'Happy',
    T: 2.4,
    pace: 1.35,
    lift: 1.3,
    walk: { s: 0.08 },
    run(S, q, p) {
      p.s = 0.06
      p.x = 0.2 * Math.sin((q / 2.4) * TAU * 2)
      for (const t of [0.1, 0.7]) if (now(S, t)) leap(S, 20)
      if (q > 1.05 && q < 1.3) p.s = -0.3
      if (now(S, 1.3)) {
        leap(S, 62)
        S.spin = 1
      }
    },
  },
  sad: {
    label: 'Sad',
    T: 5,
    pace: 0.5,
    lift: 0.35,
    walk: { s: -0.2, c: 0.3 },
    run(S, q, p) {
      const inhale = sm(0.2, 1.5, q) * (1 - sm(1.7, 3.2, q))
      p.s = -0.2 + 0.24 * inhale
      p.c = 0.72 - 0.3 * inhale
      p.x = 0.06
      p.b = (h) => 0.2 * (1 - h) ** 3 - 0.2 * h
      if (now(S, 2.6)) {
        const a = S.at(0.97, 0, 0)
        S.puff(a[0] + 8 * (S.side || 1), a[1] + 10, { vy: 0, g: 420, d: 1.2, r: 4, kind: 'drop' })
      }
      for (const t of [0.6, 0.95, 1.3]) if (now(S, t)) S.vs += 1.6
    },
  },
  angry: {
    label: 'Angry',
    T: 3,
    pace: 1.5,
    lift: 0.7,
    walk: { s: -0.14, x: 0.12 },
    run(S, q, p) {
      const r = sm(0, 1.4, q) * (q < 1.5 ? 1 : 0)
      p.s = -0.12 - 0.24 * r
      p.x = 0.07 * r * Math.sin(S.t * 47) + 0.06
      p.b = (h) => 0.22 * r * Math.sin(Math.PI * Math.min(1, h * 1.3))
      if (now(S, 1.5)) {
        leap(S, 34)
        S.slam = 1
      }
      if (now(S, 2.15)) {
        leap(S, 11)
        S.slam = 1
      }
    },
  },
  scared: {
    label: 'Scared',
    T: 3.6,
    pace: 1.7,
    lift: 0.4,
    walk: { s: -0.16, x: -0.14 },
    run(S, q, p) {
      const shake = 0.035 * Math.sin(S.t * 52)
      if (q < 0.55) {
        p.s = 0.42
        p.x = -0.22 + shake
        p.b = () => -0.14
        if (now(S, 0.02)) S.vs += 4
      } else {
        const peek = sm(2.1, 2.7, q) * (1 - sm(3.2, 3.4, q))
        p.s = -0.22 + 0.2 * peek
        p.x = -0.16 + 0.1 * peek + shake * (1 - 0.4 * peek)
        p.c = -0.08
        p.b = (h) => -0.3 + 0.05 * Math.sin(S.t * 52 + h * 5)
      }
    },
  },
  curious: {
    label: 'Curious',
    T: 5,
    pace: 0.8,
    lift: 0.8,
    walk: { s: 0.14, x: 0.1 },
    run(_, q, p) {
      const a = sm(0.2, 0.7, q) * (1 - sm(2, 2.3, q)),
        b = sm(2.5, 3, q) * (1 - sm(4.3, 4.7, q)),
        more = sm(1.1, 1.35, q) * a + sm(3.4, 3.65, q) * b
      p.s = 0.08 + 0.36 * (a + b) + 0.14 * more
      p.x = 0.34 * (a - b) + 0.1 * more * Math.sign(a - b)
      p.c = 0.26 * (a - b)
      p.tilt = 0.08 * more * Math.sign(a - b)
    },
  },
  sleepy: {
    label: 'Sleepy',
    T: 6,
    pace: 0.45,
    lift: 0.4,
    walk: { s: -0.16, c: 0.14 },
    run(S, q, p) {
      const fall = sm(0.6, 4.6, q) ** 1.6 * (1 - sm(4.65, 4.8, q))
      p.s = -0.16 + 0.09 * Math.sin(S.t * 1.9) - 0.1 * fall
      p.x = 0.5 * fall
      p.c = 0.5 * fall
      if (now(S, 4.65)) S.vs += 6.5
      p.b = (h) => 0.08 * (1 - h)
    },
  },
  proud: {
    label: 'Proud',
    T: 5,
    pace: 0.75,
    lift: 1,
    walk: { s: 0.18, x: -0.08, b: 1 },
    run(S, q, p) {
      const puff = sm(0.3, 1.1, q) * (1 - sm(3.6, 4.3, q))
      p.s = 0.2 + 0.2 * puff
      p.x = -0.1 - 0.05 * puff + 0.05 * Math.sin(S.t * 1.6)
      p.b = (h) => (0.1 + 0.2 * puff) * Math.sin(Math.PI * clamp(h * 1.15 - 0.12, 0, 1)) - 0.16 * (1 - h) ** 2
      for (const t of [2, 2.6]) if (now(S, t)) S.vs += 1.8
    },
  },
  shy: {
    label: 'Shy',
    T: 5,
    pace: 0.7,
    lift: 0.4,
    walk: { s: -0.22, x: -0.12 },
    run(S, q, p) {
      const peek = sm(1.3, 2.4, q) * (1 - sm(3, 3.12, q))
      p.s = -0.16 + 0.3 * peek
      p.x = -0.1 + 0.3 * peek
      p.c = -0.6 + 0.9 * peek
      p.b = (h) => -0.12 - 0.12 * h
      p.tilt = 0.05 * Math.sin(S.t * 2.2) * (1 - peek)
      if (now(S, 3)) S.vs -= 4
    },
  },
}

/** Called every small step. Walking keeps only the posture and the pace. */
export function feel(S: Slime, dt: number) {
  const f = S.feel && FEEL[S.feel],
    p: Pose = { s: 0, x: 0, c: 0, tilt: 0, b: null }
  S.pose = p
  if (!f) return
  const d = S.side || 1
  if (S.go > 0.5) {
    Object.assign(p, f.walk, { b: f.walk.b ? (h: number) => 0.18 * Math.sin(Math.PI * h) : null })
    if (p.x) p.x *= Math.sin(S.d) > 0 ? 1 : -1
    if (p.c) p.c *= Math.sin(S.d) > 0 ? 1 : -1
    S.fq = S.fp0 = 0
    return
  }
  S.fp0 = S.fq ?? rnd(S.seed, 12) * f.T
  S.fq = S.fp0 + dt
  if (S.fq >= f.T) {
    S.fq -= f.T
    S.fp0 = -1
  }
  f.run(S, S.fq, p)
  p.x *= d
  p.c *= d
  p.tilt *= d
  if (S.spin) {
    S.yaw += dt * 9
    S.spin -= (dt * 9) / TAU
    if (S.spin < 0) S.spin = 0
  }
}
