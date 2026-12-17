// One soft body for every slime. It is a stack of soft rings that push and pull on each other (that is the wobble),
// turned into one outline by melting all its lumps together, then drawn with the pen.
// What it looks like inside, on top and how it moves comes from the lists in the other files.
import { clamp, hex, lerp, mix, rnd } from './math'
import { CY, DARK, G, NL, SY } from './body'
import { calm, contour, oval } from './lines'
import { BODIES, LINES, PLACE, PLAIN, skin } from './blender'
import { COLS, MATS } from './looks'
import { SHAPES, rings } from './shapes'
import { face, stalks } from './faces'
import { INSIDE } from './inside'
import { TOPS } from './tops'
import { FX } from './fx'
import { FEEL, feel } from './feelings'
import { MOVES } from './moves'
import { TRICKS } from './tricks'
import type { Body } from './blender'
import type { Pen } from './pen'
import type { Pt, Lump, FeelName, FaceSpec, SlimeSpec, Palette, Mat, Shape, Roam, Pose, Fleck } from './types'

/** A soft ring of the body. */
interface Ring {
  x: number
  z: number
  b: number
  vx: number
  vz: number
  vb: number
}

/** One soft body. step() moves it a little in time, draw() and shadow() paint it at 0,0 with its foot on the ground. */
export class Slime {
  // ---- what it is
  sp: SlimeSpec
  seed: number
  shape: Shape
  /** Its model, measured. */
  body: Body
  mat: Mat
  col: Palette
  /** The color its face is drawn in. */
  ink: string
  /** Height, half width and springiness. */
  H: number
  R: number
  k: number
  /** Slimes that sit on top of this one. */
  riders: Slime[]

  // ---- where it is. y is up; x and z only matter to the slimes that carry their own speed around.
  t: number
  x = 0
  y = 0
  z = 0
  vx = 0
  vy = 0
  vz = 0
  /** Which way it faces: 0 is at you, positive is to the right. */
  yaw = 0
  /** Which way it goes, when that is not the way it faces. */
  dir: number | null = null
  tilt = 0
  vt = 0
  /** How tall it is right now (1 is normal), and how fast that is changing. Push on vs to make it jump or squash. */
  s = 1
  vs = 0
  /** The soft rings, from the ground up: pushed aside by x and z, bulging by b. */
  o: Ring[]
  /** How far everything inside has sloshed. */
  sl = { x: 0, y: 0, vx: 0, vy: 0 }
  /** How far the tip has sunk from curling over. */
  droop = 0

  // ---- what it is trying to do this step: height, lean, tilt
  tS = 0
  lx = 0
  lz = 0
  tT = 0
  /** 0 to 1: wants to move. */
  go = 0
  /** Where a hand is holding it. */
  held: { x: number; y: number } | null = null
  air = false
  /** Let go in the air, so it drops even if it usually floats. */
  fall = false
  /** Sitting on another slime. */
  ride = false
  /** Clocks for getting about, and how far an oozing foot has gone ahead. */
  ht: number
  ph: number
  pod = 0

  // ---- mood
  feel: FeelName | null = null
  pose: Pose = { s: 0, x: 0, c: 0, tilt: 0, b: null }
  /** Which side it leans to, 1 or -1. */
  side = 1
  /** Now and one step ago in the loop of a feeling. */
  fq?: number
  fp0 = 0
  spin = 0
  /** The next landing is a stamp. */
  slam: 0 | 1 = 0
  /** Surprised and pleased, 0 to 1. Both fade. */
  wow = 0
  joy = 0
  look = [0, 0]
  lookT = [0, 0]
  blink: number
  noface = false

  // ---- tricks: the one it is doing, how far through (tr), and how much it is in it (trd)
  act: { t: number; d: number } | null = null
  tr = 0
  trd = 0
  /** Set by the twirl and by two in one. */
  y0 = 0
  gap?: number
  get apart() {
    return this.gap ?? this.body.gap ?? 0.42
  }

  // ---- for whoever uses it
  /** Leans and squashes it from outside: taller, sideways, curl. */
  push = { s: 0, x: 0, c: 0 }
  /** Draws something in its belly. */
  belly?: (S: Slime, pen: Pen) => void
  /** Small things flying off it. */
  fx: Fleck[] = []
  /** The outline it was last drawn with. */
  out: Pt[][] = []
  /** Moves the whole body aside while one half of two in one is measured. */
  off: number[] | null = null

  constructor(spec: SlimeSpec, seed = 1) {
    this.sp = spec
    this.seed = seed
    this.t = rnd(seed, 3) * 20
    this.o = Array.from({ length: NL + 1 }, () => ({ x: 0, z: 0, b: 0, vx: 0, vz: 0, vb: 0 }))
    this.blink = 1 + rnd(seed, 9) * 3
    this.ht = rnd(seed, 5)
    this.ph = rnd(seed, 6)
    this.shape = SHAPES[spec.shape]
    const made = spec.body && BODIES[spec.body],
      z = (spec.size || 1) / (made ? made.size : 1)
    this.body = made || PLAIN[spec.shape]
    this.mat = made ? { ...MATS[spec.mat], ...made.look } : MATS[spec.mat]
    this.H = (spec.H || this.body.H) * z
    this.R = (spec.R || this.body.R) * z
    this.col = spec.col ? COLS[spec.col] : this.body.col
    this.ink = hex(this.col[0]).reduce((a, b) => a + b) < 270 ? PLACE.ink_on_dark : DARK
    this.k = this.mat.k * (spec.firm || 1)
    this.riders = (spec.riders || []).map((r, i) => new Slime(r, seed * 3 + i + 1))
  }
  /** Half width at a height share, before any wobble: in one direction, or on average. */
  prof(h: number, a?: number) {
    return skin(this.body, clamp(h, 0, 1), a, !!this.shape.sq)
  }
  /** The wobble at a height share: pushed x, z and bulge. */
  lv(h: number) {
    const f = clamp(h, 0, 1) * NL,
      i = Math.min(NL - 1, Math.floor(f)),
      u = f - i,
      a = this.o[i],
      b = this.o[i + 1]
    return [lerp(a.x, b.x, u), lerp(a.z, b.z, u), lerp(a.b, b.b, u)]
  }
  /** How much wider it is for being squashed or stretched. */
  wide(h: number, b: number) {
    const s = this.s
    const w = Math.max(0.2, (s < 1 ? Math.pow(s, -0.38 - 0.28 * (1 - h)) : Math.pow(s, -0.55)) * (1 + b))
    return this.shape.cap ? Math.min(w, this.shape.cap) : w
  }
  /** How high a ring sits. When the tip curls over, it also sinks. */
  up(h: number) {
    return this.H * (h * this.s - Math.min(0.62, this.droop) * h ** 4)
  }
  /** A point on (rf = 1) or in the body: height share, angle from the face, distance from the middle. [x, y, how much it faces you] */
  at(h: number, a: number, rf = 1, sx = 0): Pt {
    const [ox, oz, b] = this.lv(h),
      r = this.R * this.prof(h, a) * this.wide(h, b) * rf,
      A = a + this.yaw,
      f = this.off,
      x = ox + r * Math.sin(A) + sx + (f ? f[0] : 0),
      z = oz + r * Math.cos(A) + (f ? f[1] : 0),
      p: Pt = this.tip([x, -this.up(h) * CY + z * SY])
    p.push(Math.cos(A) * rf, 0)
    return p
  }
  tip([x, y]: Pt): Pt {
    const c = Math.cos(this.tilt),
      s = Math.sin(this.tilt)
    return [x * c - y * s, x * s + y * c]
  }
  /** The face plane: u right, v up, in units, wrapped round the body. */
  fp(u: number, v: number, f: FaceSpec) {
    const h = clamp(f.h + v / (this.H * this.s * CY), 0.02, 0.97),
      q = this.lv(f.h),
      r = Math.max(8, this.R * this.prof(f.h) * this.wide(f.h, q[2]))
    return this.at(h, (f.a || 0) + u / r, f.rf || 1)
  }
  /** A small flat card stuck on the body at (u, v): eyes and mouths are drawn on it, so they turn with the body but never smear. */
  card(u0: number, v0: number, f: FaceSpec) {
    const p = this.fp(u0, v0, f),
      a = this.fp(u0 - 4, v0, f),
      b = this.fp(u0 + 4, v0, f),
      d = this.fp(u0, v0 - 4, f),
      e = this.fp(u0, v0 + 4, f),
      tx = [clamp((b[0] - a[0]) / 8, 0.22, 1.05) * (b[0] < a[0] ? -1 : 1), clamp((b[1] - a[1]) / 8, -0.3, 0.3)],
      l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1,
      ty = [clamp((e[0] - d[0]) / l, -0.4, 0.4), -0.96]
    return (u: number, v: number): Pt => [p[0] + u * tx[0] + v * ty[0], p[1] + u * tx[1] + v * ty[1]]
  }
  /** A finger from one side. */
  poke(dx: number, dy = 0) {
    if (this.held) return
    this.wow = 1
    this.vs -= 5 + 5 * Math.max(0, dy)
    for (let i = 1; i <= NL; i++) this.o[i].vx += dx * 420 * (i / NL)
    this.o[3].vb -= 3
    this.o[0].vb += 2
    this.act = null
    if (this.sp.trickOnPoke) this.trick()
    this.riders.forEach((r) => r.poke(-dx * 0.5))
  }
  get d() {
    return this.dir ?? this.yaw
  }
  trick() {
    this.act = { t: 0, d: TRICKS[this.sp.trick].d }
    TRICKS[this.sp.trick].start?.(this)
  }
  puff(x: number, y: number, o: Partial<Fleck> = {}) {
    this.fx.push({ x, y, vx: 0, vy: -40, t: 0, d: 1.4, r: 6, kind: 'bubble', ...o })
  }

  /** One small step of time. go: 0..1 wants to move; roam(dx, dz) gets the ground it covers. */
  step(dt: number, roam: Roam | null) {
    this.t += dt
    const S = this,
      sp = S.sp,
      t = S.t
    let ax = -S.vx,
      az = -S.vz,
      ay = -S.vy
    S.tS = 0.025 * Math.sin(t * 2.1 + S.seed)
    S.lx = S.lz = 0
    S.tT = 0
    if (S.act) {
      S.act.t += dt
      const u = S.act.t / S.act.d
      S.tr = u
      if (u >= 1) {
        S.act = null
        S.tr = 0
      } else TRICKS[sp.trick].run?.(S, u, dt)
    }
    S.trd += ((S.act ? 1 : 0) - S.trd) * Math.min(1, dt * 6)
    if (S.held) {
      const h = S.held,
        rest = S.H * 1.28 * CY
      S.vx += ((h.x - S.x) * 90 - S.vx * 5) * dt
      S.vy += ((-h.y - rest - S.y) * 420 - S.vy * 26) * dt
      S.x += S.vx * dt
      S.y = Math.max(0, S.y + S.vy * dt)
      S.tS = 0.3 + Math.min(0.4, Math.abs(S.vy) * 0.0007)
      S.wow = Math.max(S.wow, 0.55)
      S.air = true
    } else if (sp.move === 'float' && !S.fall) {
      MOVES.float(S, dt, roam)
    } else {
      if (S.y > 0 || S.vy > 0) {
        S.vy -= G * dt
        S.y += S.vy * dt
        S.air = true
        S.tS = clamp(Math.abs(S.vy) * 0.0006, 0, 0.3)
        if (roam) roam(S.vx * dt, S.vz * dt)
        if (S.y <= 0) {
          const v = -S.vy
          S.y = 0
          S.vy = 0
          S.vx = S.vz = 0
          S.air = false
          S.fall = false
          S.land(v)
        }
      } else {
        S.air = false
        S.fall = false
        if (!S.act || !TRICKS[sp.trick].still) MOVES[sp.move](S, dt * ((S.feel && FEEL[S.feel].pace) || 1), roam)
      }
    }
    feel(S, dt)
    if (!S.act && !S.held) {
      S.tS += S.pose.s * (S.y > 0 && sp.move !== 'float' ? 0.25 : 1)
      S.lx += S.pose.x
      S.tT += S.pose.tilt
      if (S.shape.cap || S.shape.sq) S.pose.c *= 0.25
    } else {
      S.pose.c = 0
      S.pose.b = null
    }
    S.tS += S.push.s
    S.lx += S.push.x
    if (S.push.c) S.pose.c = S.push.c
    ax = clamp((ax + S.vx) / dt, -9000, 9000)
    az = clamp((az + S.vz) / dt, -9000, 9000)
    ay = clamp((ay + S.vy) / dt, -5000, 5000)
    S.shake(dt, ax, az, ay)
  }
  /** Hit the ground this fast. */
  land(v: number) {
    const m = this.mat.soft
    this.vs -= Math.min(v, 900) * 0.018 * m
    this.o[0].vb += v * 0.03 * m
    this.o[1].vb += v * 0.015 * m
    this.sl.vy += v * 0.5
    this.joy = Math.min(1, v / 600)
    if (this.slam) {
      this.slam = 0
      this.vs -= 3.5
      this.o[0].vb += 6
      for (const s of [-1, 1]) this.puff(s * this.R * 1.15, -4, { vx: s * 90, vy: -25, d: 0.55, r: 8, kind: 'dust' })
    }
    if (v > 700) {
      this.wow = 1
      for (let i = 0; i < 5; i++)
        this.puff((rnd(i, 4) - 0.5) * this.R * 2.4, -6, {
          vx: (rnd(i, 4) - 0.5) * 260,
          vy: -130 - 90 * rnd(i, 8),
          g: 620,
          d: 0.7,
          r: 3 + 3 * rnd(i, 2),
          kind: 'drop',
        })
    }
  }
  /** The wobble itself: rings pull on their neighbours while the body speeds up by ax, az, ay. */
  shake(dt: number, ax: number, az: number, ay = 0) {
    const S = this,
      K = S.k,
      c = S.mat.c,
      o = S.o
    const rest = (i: number) => {
      const h = i / NL
      return [S.lx * S.H * h ** 1.5 + S.pose.c * S.H * h ** 3.4, S.lz * S.H * h ** 1.5]
    }
    for (let i = 1; i <= NL; i++) {
      const p = o[i],
        a = o[i - 1],
        b = o[i + 1],
        r = rest(i),
        ra = rest(i - 1),
        rb = rest(i + 1),
        w = i / NL
      const hx = S.held ? (S.held.x - S.x) * w : 0
      let fx = -K * (p.x - r[0] - hx - (a.x - ra[0] - (S.held ? ((S.held.x - S.x) * (i - 1)) / NL : 0))),
        fz = -K * (p.z - r[1] - (a.z - ra[1]))
      if (b) {
        fx += K * (b.x - rb[0] - (S.held ? ((S.held.x - S.x) * (i + 1)) / NL : 0) - (p.x - r[0] - hx))
        fz += K * (b.z - rb[1] - (p.z - r[1]))
      }
      p.vx += (fx - c * p.vx - ax * (S.held ? 0.1 : 0.55)) * dt
      p.vz += (fz - c * p.vz - az * 0.55) * dt
    }
    const lim = S.H * 0.9
    for (let i = 0; i <= NL; i++) {
      const p = o[i],
        a = o[i - 1] || p,
        b = o[i + 1] || p
      if (i) {
        p.x = clamp(p.x + p.vx * dt, -lim, lim)
        p.z = clamp(p.z + p.vz * dt, -lim, lim)
      }
      p.vb +=
        (-K * 0.14 * (p.b - (S.pose.b ? S.pose.b(i / NL) : 0)) + K * 0.45 * (a.b + b.b - 2 * p.b) - c * 1.5 * p.vb) * dt
    }
    for (const p of o) {
      const q = p.b + p.vb * dt
      p.b = clamp(q, -0.3, 0.45)
      if (p.b !== q) p.vb = 0
    }
    const e = S.s - 1 - S.tS
    S.vs += (-K * 0.13 * e * (1 + (e / 0.32) ** 2) - c * 1.6 * S.vs - (S.ride ? ay * 0.012 : 0)) * dt
    S.s = clamp(S.s + S.vs * dt, 0.2, 4)
    S.droop = S.droop + (Math.max(0, Math.abs(S.pose.c) - 0.2) * 0.42 - S.droop) * Math.min(1, dt * 7)
    S.vt += (-380 * (S.tilt - S.tT) - 14 * S.vt) * dt
    S.tilt += S.vt * dt
    const l = S.sl
    l.vx += (-70 * l.x - 5 * l.vx - ax * 0.5) * dt
    l.vy += (-90 * l.y - 5 * l.vy + ay * 0.25) * dt
    l.x = clamp(l.x + l.vx * dt, -S.R * 0.35, S.R * 0.35)
    l.y = clamp(l.y + l.vy * dt, -S.H * 0.2, S.H * 0.2)
    S.wow = Math.max(0, S.wow - dt * 1.1)
    S.joy = Math.max(0, S.joy - dt * 2)
    S.blink -= dt
    if (S.blink < -0.14) S.blink = 1.2 + rnd(Math.floor(S.t * 10), S.seed) * 4
    for (let i = 0; i < 2; i++) S.look[i] += (S.lookT[i] - S.look[i]) * Math.min(1, dt * 9)
    for (const f of S.fx) {
      f.t += dt
      f.vy += (f.g || 0) * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
    }
    if (S.fx.length) S.fx = S.fx.filter((f) => f.t < f.d)
    let under: Slime = S
    for (const r of S.riders) {
      const p = under.at(1, 0, 0),
        q = [p[0] + (under === S ? 0 : under.x), p[1] + under.H * 0.1 + (under === S ? 0 : -under.y)],
        vx = (q[0] - r.x) / dt,
        vy = (-q[1] - r.y) / dt
      if (r.ride) {
        const ax2 = clamp((vx - r.vx) / dt, -6000, 6000),
          ay2 = clamp((vy - r.vy) / dt, -4000, 4000)
        r.t += dt
        r.tS = 0.03 * Math.sin(r.t * 2.4) + S.pose.s * 0.8
        r.pose = S.pose
        r.lx = S.pose.x * 0.6
        r.noface = S.noface
        r.shake(dt, ax2 + ax * 0.5, 0, ay2 + ay * 0.4)
      }
      r.x = q[0]
      r.y = -q[1]
      r.vx = vx
      r.vy = vy
      r.ride = true
      r.yaw = S.yaw + 0.5 * Math.sin(S.t * 0.7 + r.seed)
      r.wow = Math.max(r.wow, S.wow * 0.9)
      r.tilt = (under.o[NL].x / S.H) * 0.4
      r.lookT = S.lookT
      under = r
    }
  }

  /** Everything its outline is melted together from. */
  lumps() {
    const E: Lump[] = []
    if (this.shape.lumps) this.shape.lumps(this, E)
    else rings(this, E)
    this.shape.more?.(this, E)
    if (this.sp.eyes === 'stalk')
      stalks(this).forEach((e) => {
        for (let i = 0; i <= 5; i++)
          E.push([
            lerp(e.b[0], e.x, i / 5),
            lerp(e.b[1], e.y, i / 5),
            lerp(8, e.r * 0.62, i / 5),
            lerp(8, e.r * 0.62, i / 5),
            14,
          ])
        E.push([e.x, e.y, e.r * 1.1, e.r * 1.1, 4])
      })
    if (this.pod > 0.01) {
      const L = this.pod,
        f = [Math.sin(this.d), Math.cos(this.d)],
        r0 = this.R * 0.5
      for (let i = 1; i <= 5; i++) {
        const d = this.R * 0.55 + ((L + this.R * 0.25) * i) / 5,
          r = r0 * (1 - (0.45 * i) / 5)
        E.push([f[0] * d, f[1] * d * SY - r * 0.2, r, r * 0.44, 20])
      }
    }
    return E
  }

  /** inner and detail are the line weights for things inside and for small details. */
  draw(pen: Pen, o: { inner?: number; detail?: number } = {}) {
    const S = this,
      sp = S.sp,
      c = pen.ctx,
      m = S.mat,
      [base, deep, glow] = S.col,
      R = S.R,
      inn = o.inner ?? LINES.line_inside,
      det = o.detail ?? LINES.line_detail
    pen.inn = inn
    pen.det = det
    pen.seed = S.seed
    const back = TOPS[sp.top],
      ins = INSIDE[sp.inside],
      L = (
        S.shape.hull ? [{ P: S.shape.hull(S) }] : contour(S.lumps(), clamp(R / 15, 2.4, 6) * (S.shape.sharp ? 0.7 : 1))
      ).map((l: { P: Pt[] }) =>
        pen.loose(calm(l.P, clamp(R / 13, 2.6, 6) * (pen.fine || 1) * (S.shape.sharp ? 0.7 : 1), S.shape.sharp ?? 3)),
      )
    if (!L.length) return
    S.out = L
    const trace = (dx = 0, dy = 0) => {
        for (const P of L) pen.path(P, dx, dy)
      },
      not = (dx: number, dy: number, col: string, a = 1) => {
        c.globalAlpha = a
        c.fillStyle = col
        c.beginPath()
        c.rect(-3000, -3000, 6000, 6000)
        trace(dx, dy)
        c.fill('evenodd')
        c.globalAlpha = 1
      }
    S.shape.behind?.(S, pen)
    back.draw(S, pen, -1)
    c.save()
    if (S.shape.clip) {
      c.beginPath()
      S.shape.clip(S, pen)
      c.clip()
    }
    c.save()
    c.beginPath()
    trace()
    c.globalAlpha = m.body
    c.fillStyle = base
    c.fill()
    c.globalAlpha = 1
    c.clip()
    if (m.far) {
      const P: Pt[] = []
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI / 2 + (Math.PI * i) / 16
        P.push(S.at(0.03, a - S.yaw, 0.86).slice(0, 2))
      }
      pen.stroke(P, { lw: inn * 0.8, ink: mix(deep, base, 0.3) })
    }
    if (m.tint < 1) {
      ins.draw?.(S, pen)
      S.belly?.(S, pen)
    }
    c.globalAlpha = m.tint
    c.fillStyle = base
    c.fillRect(-900, -1400, 1800, 1800)
    c.globalAlpha = 1
    const cut = R * m.cut,
      [lx, ly] = pen.light
    not(lx * cut, ly * cut, deep, m.deepA)
    if (m.glow) not(lx * cut * m.glow, ly * cut * m.glow, glow, m.glowA)
    S.shape.skin?.(S, pen)
    back.skin?.(S, pen)
    ins.over?.(S, pen)
    c.restore()
    for (const P of L) pen.ink(P, true, { lw: 1 })
    S.shape.lines?.(S, pen)
    if (m.shine && S.sp.shape !== 'spikes') shine(S, pen, L[0], m.shine)
    if (!S.noface) {
      if (S.shape.front) S.shape.front(S, pen)
      else face(S, pen, sp)
    }
    c.restore()
    S.shape.after?.(S, pen)
    back.draw(S, pen, 1)
    ins.out?.(S, pen)
    for (const f of S.fx) FX[f.kind](f, pen, S)
    for (const r of S.riders) {
      c.save()
      c.translate(r.x, -r.y)
      r.draw(pen, o)
      c.restore()
    }
  }
  shadow(pen: Pen) {
    const c = pen.ctx,
      q = this.wide(0, this.o[0].b) * this.R * this.prof(0),
      f = 1 / (1 + this.y * 0.004),
      jelly = this.mat.tint < 0.75 ? this.col[2] : null
    c.save()
    c.globalAlpha = 0.3 * f
    c.fillStyle = PLACE.shadow
    c.beginPath()
    pen.path(oval(q * 0.36, 2, q * 1.3 * (0.6 + 0.4 * f), q * 0.42 * (0.6 + 0.4 * f)))
    c.fill()
    if (jelly && this.y < 60) {
      c.globalAlpha = 0.6 * f
      c.fillStyle = jelly
      c.beginPath()
      pen.path(oval(q * 0.78, 3, q * 0.52, q * 0.17))
      c.fill()
    }
    c.restore()
  }
}

/** A window of light that hugs whatever the outline is doing, and a dot after it. */
function shine(S: Slime, pen: Pen, P: Pt[], style: number) {
  const c = pen.ctx,
    n = P.length,
    [lx, ly] = pen.light
  let A = 0,
    best = 9,
    b0 = 0,
    top = 1e9,
    bot = -1e9
  for (let i = 0; i < n; i++) {
    const p = P[i],
      q = P[(i + 1) % n]
    A += p[0] * q[1] - q[0] * p[1]
    top = Math.min(top, p[1])
    bot = Math.max(bot, p[1])
  }
  const g = A > 0 ? 1 : -1
  const N = P.map((_, i) => {
      const a = P[(i + n - 2) % n],
        b = P[(i + 2) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [((b[1] - a[1]) / l) * g, (-(b[0] - a[0]) / l) * g]
    }),
    rel = N.map(([x, y], i) => {
      const r = Math.atan2(lx * y - ly * x, lx * x + ly * y)
      const e = Math.abs(r + 0.12) + (P[i][1] > (top + bot) / 2 ? 2 : 0)
      if (e < best) {
        best = e
        b0 = i
      }
      return r
    })
  const d = Math.min(S.R * 0.19, (bot - top) * 0.2),
    run = (lo: number, hi: number) => {
      const I = [b0]
      for (const s of [1, -1])
        for (let k = 1; k < n / 2; k++) {
          const i = (b0 + s * k + n) % n
          if (rel[i] < lo || rel[i] > hi) break
          if (s > 0) I.push(i)
          else I.unshift(i)
        }
      return I
    },
    I = run(-0.62, 0.4),
    w = d * (style === 2 ? 0.5 : 0.36)
  const M = I.map((i) => [P[i][0] - N[i][0] * d, P[i][1] - N[i][1] * d])
  if (M.length > 3) {
    c.fillStyle = S.mat.hl
    c.globalAlpha = 0.94
    pen.ribbon(
      M,
      I.map((i) => N[i]),
      M.map((_, k) => w * Math.sin((Math.PI * (k + 0.1)) / (M.length - 0.8)) ** 0.7),
      false,
      S.mat.hl,
    )
    const J = run(-0.62, 0.86),
      e = J.map((i) => [i, Math.abs(rel[i] - 0.72)])
        .concat(J.map((i) => [i, 9]))
        .sort((a, b) => a[1] - b[1])[0]
    if (
      e[1] < 0.16 &&
      Math.hypot(P[e[0]][0] - P[I[I.length - 1]][0], P[e[0]][1] - P[I[I.length - 1]][1]) > w * 2.6 &&
      Math.hypot(P[e[0]][0] - P[I[0]][0], P[e[0]][1] - P[I[0]][1]) > w * 2.6
    ) {
      const i = e[0]
      c.beginPath()
      pen.path(oval(P[i][0] - N[i][0] * d, P[i][1] - N[i][1] * d, w * 0.95, w * 0.8))
      c.fill()
    }
    c.globalAlpha = 1
  }
}
