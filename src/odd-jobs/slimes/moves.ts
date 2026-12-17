// How they get about. Each one sets where the body wants to be this step, and tells roam() the ground it covers.
import { TAU, bell, sm } from './math'
import { G } from './body'
import { FEEL } from './feelings'
import type { Slime } from './slime'
import type { MoveName, Roam, Move } from './types'

/** Anything that jumps: wait, duck by dip, then go up high and far across. */
const hopper = (rest: number, up: number, far: number, dip = -0.3) =>
  Object.assign(
    (S: Slime, dt: number, roam: Roam | null) => {
      S.ht += dt
      if (S.go < 0.5) {
        S.ht = Math.min(S.ht, rest * 0.6)
        return
      }
      if (S.ht > rest) {
        S.tS = dip
        S.lx = -0.1 * Math.sin(S.d)
      }
      if (S.ht > rest + 0.24) {
        S.ht = 0
        S.y = 0.01
        S.vy = Math.sqrt(2 * G * up * ((S.feel && FEEL[S.feel].lift) || 1))
        const T = (2 * S.vy) / G
        S.vx = (Math.sin(S.d) * far) / T
        S.vz = (Math.cos(S.d) * far) / T
        S.vs += 4
        if (!roam) S.vx = S.vz = 0
      }
    },
    { up, T: rest + 0.24 + 2 * Math.sqrt((2 * up) / G) },
  )

const glide = (S: Slime, dt: number, roam: Roam | null, v: number) => {
  const x = Math.sin(S.d) * v,
    z = Math.cos(S.d) * v
  if (roam) roam(x * dt, z * dt)
}

export const MOVES: Record<MoveName, Move> = {
  hop: Object.assign(hopper(0.42, 46, 74), { label: 'Hops' }),
  bounce: Object.assign(hopper(0.03, 82, 84, -0.36), { label: 'Bounces nonstop' }),
  plop: Object.assign(hopper(0.95, 30, 92, -0.42), { label: 'Heavy plops' }),
  ooze: Object.assign(
    (S: Slime, dt: number, roam: Roam | null) => {
      S.ph += dt * 0.42 * (S.go > 0.5 ? 1 : 0)
      const u = S.ph % 1,
        L = S.R * 0.95
      if (S.go < 0.5 && S.pod < 1) {
        S.pod = 0
        S.ph = Math.floor(S.ph)
        return
      }
      if (u < 0.5) {
        S.pod = L * sm(0, 0.5, u)
        S.lx = 0.16 * Math.sin(S.d) * sm(0, 0.5, u)
        S.lz = 0.16 * Math.cos(S.d) * sm(0, 0.5, u)
        S.tS = -0.1 * sm(0, 0.5, u)
      } else {
        const w = sm(0.5, 1, u),
          d = L * (1 - w)
        if (roam) glide(S, 1, roam, Math.max(0, S.pod - d))
        S.pod = d
        S.lx = (0.16 - 0.34 * bell(w)) * Math.sin(S.d) * (1 - w * 0.9)
        S.tS = 0.12 * bell(w)
      }
    },
    { label: 'Oozes', T: 1 / 0.42 },
  ),
  glide: Object.assign(
    (S: Slime, dt: number, roam: Roam | null) => {
      const v = 62 * S.go
      S.ph += dt
      S.o[0].vb += Math.sin(S.ph * 7) * S.go * 6 * dt
      S.lx = -0.12 * Math.sin(S.d) * S.go
      S.tS += 0.07 * Math.sin(S.ph * 4.4) * S.go
      if (roam) glide(S, dt, roam, v)
    },
    { label: 'Slides', T: TAU / 4.4 },
  ),
  tick: Object.assign(
    (S: Slime, dt: number, roam: Roam | null) => {
      if (S.go < 0.5) {
        S.tT = 0
        return
      }
      S.ph += dt / 0.42
      const u = S.ph % 1,
        side = Math.floor(S.ph) % 2 ? 1 : -1
      S.tT = side * 0.15
      if (u < 0.22) glide(S, dt, roam, 170)
      if (u < dt / 0.42) {
        S.vs -= 1.6
        S.vt += side * 1.5
      }
    },
    { label: 'Rocks stiffly', T: 0.84 },
  ),
  jitter: Object.assign(
    (S: Slime, dt: number, roam: Roam | null) => {
      if (S.go < 0.5) return
      S.ph += dt
      S.lx = 0.07 * Math.sin(S.ph * 31)
      S.tS += 0.06 * Math.sin(S.ph * 26)
      glide(S, dt, roam, Math.sin(S.ph * 3.1) > -0.2 ? 135 : 0)
    },
    { label: 'Skitters', T: 0.6 },
  ),
  float: Object.assign(
    (S: Slime, dt: number, roam: Roam | null) => {
      S.ph += dt
      const y = 46 + 9 * Math.sin(S.ph * 1.6)
      S.vy += ((y - S.y) * 24 - S.vy * 5) * dt
      S.y = Math.max(0, S.y + S.vy * dt)
      const v = 44 * S.go
      S.vx += (Math.sin(S.d) * v - S.vx) * dt * 2
      S.vz += (Math.cos(S.d) * v - S.vz) * dt * 2
      S.lx = 0.06 * Math.sin(S.ph * 1.1)
      if (roam) roam(S.vx * dt, S.vz * dt)
    },
    { label: 'Floats', T: TAU / 1.6 },
  ),
}
