// One trick each.
import { TAU, bell, hold, lerp, rnd, sm } from './math'
import type { TrickName, Trick } from './types'

export const TRICKS: Record<TrickName, Trick> = {
  melt: {
    label: 'Melts flat',
    d: 2.6,
    still: 1,
    mouth: 'flat',
    run: (S, u) => {
      S.tS = -0.72 * hold(u)
    },
  },
  stretch: {
    label: 'Stands up tall',
    d: 2.6,
    still: 1,
    run: (S, u) => {
      S.tS = (S.sp.shape === 'puddle' ? 3 : 0.85) * hold(u)
      S.lx = 0.12 * Math.sin(S.t * 3) * hold(u)
    },
  },
  spin: {
    label: 'Twirls',
    d: 1.1,
    start: (S) => {
      S.y0 = S.yaw
      S.vs -= 6
    },
    run: (S, u) => {
      S.yaw = S.y0 + TAU * sm(0.1, 0.95, u)
      S.tS = 0.22 * bell(u)
    },
  },
  burp: {
    label: 'Burps',
    d: 1.5,
    mouth: 'gape',
    run: (S, u, dt) => {
      S.tS = u < 0.4 ? -0.3 * sm(0, 0.4, u) : 0.25 * (1 - sm(0.4, 0.8, u))
      if (u > 0.45 && u - dt / 1.5 <= 0.45) {
        const p = S.at(0.6, 0)
        for (let i = 0; i < 3; i++)
          S.puff(p[0] + i * 9 - 9, p[1] - 10, {
            vx: 30 * Math.sin(S.yaw) + i * 12 - 12,
            vy: -60 - i * 16,
            r: 9 - i * 2,
            d: 1.8,
          })
      }
    },
  },
  toss: {
    label: 'Coughs something up',
    d: 1.5,
    mouth: 'gape',
    start: (S) => {
      S.vs -= 8
    },
    run: (S, u, dt) => {
      if (u > 0.9 && u - dt / 1.5 <= 0.9) S.vs -= 5
    },
  },
  baby: {
    label: 'One gets out',
    d: 4,
    start: (S) => {
      S.vs -= 6
    },
    run: (S, u, dt) => {
      if (u > 0.97 && u - dt / 4 <= 0.97) S.vs -= 5
    },
  },
  grow: {
    label: 'Grows its crystals',
    d: 1.8,
    start: (S) => {
      S.vs += 4
    },
    run: (S, u) => {
      S.tS = 0.1 * hold(u)
    },
  },
  bristle: {
    label: 'Bristles',
    d: 1.8,
    run: (S) => {
      S.tS = -0.12
    },
  },
  pop: {
    label: 'Pops and refoams',
    d: 2.2,
    run: (S, u) => {
      S.tS = -0.5 * hold(u)
    },
  },
  twinkle: { label: 'Twinkles', d: 2.6, run: () => {} },
  frog: {
    label: 'Frog jumps',
    d: 0.9,
    start: (S) => {
      S.vs -= 9
    },
    run: (S, u, dt) => {
      if (u > 0.9 && u - dt / 0.9 <= 0.9) S.vs -= 8
    },
  },
  flare: {
    label: 'Flares up',
    d: 1.8,
    mouth: 'gape',
    run: (S, u) => {
      S.tS = u < 0.35 ? -0.25 : 0.22 * hold(u)
      if (u > 0.35 && u < 0.75 && rnd(Math.floor(S.t * 60), 4) > 0.55) {
        const p = S.at(1, 0, 0)
        S.puff(p[0] + (rnd(Math.floor(S.t * 60)) - 0.5) * 26, p[1] + 4, {
          vy: -150 - 80 * rnd(Math.floor(S.t * 60), 6),
          vx: (rnd(Math.floor(S.t * 60), 3) - 0.5) * 70,
          r: 13,
          d: 0.75,
          kind: 'flame',
        })
      }
    },
  },
  split: {
    label: 'Splits up',
    d: 4.2,
    run: (S, u) => {
      S.gap = lerp(0.42, 1.05, hold(u))
      S.lx = 0
      S.tS = 0.1 * bell((u * 3) % 1)
    },
  },
  hide: {
    label: 'Hides',
    d: 2.4,
    still: 1,
    run: (S, u) => {
      S.tS = -0.5 * hold(u)
    },
  },
  wink: { label: 'Blinks all over', d: 1.6, run: () => {} },
  tumble: {
    label: 'Wobbles the pile',
    d: 2.2,
    run: (S, u) => {
      S.lx = 0.42 * Math.sin(S.t * 5.5) * hold(u)
    },
  },
}
