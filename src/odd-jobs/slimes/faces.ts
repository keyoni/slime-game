// Eyes and mouths. The slimes in the game go without, except Peep.
import { mix, rnd } from './math'
import { DARK, NL } from './body'
import { curve, oval } from './lines'
import { TRICKS } from './tricks'
import type { Slime } from './slime'
import type { Pen } from './pen'
import type { Pt, EyeName, MouthName, FaceSpec, SlimeSpec } from './types'

const FACE: FaceSpec = { h: 0.5, gap: 17, es: 9, mv: -17, mw: 10 }

export const stalks = (S: Slime) => {
  const f = { ...FACE, ...S.sp.face },
    O: { b: Pt; s: number; r: number; x: number; y: number }[] = []
  for (const s of [-1, 1]) {
    const b = S.at(0.7, s * 0.5, 0.36),
      t = S.t,
      up = (46 + 10 * Math.sin(t * 1.3 + s)) * (1 - 0.55 * S.wow) * (s < 0 ? 1.12 : 0.9)
    O.push({
      b,
      s,
      r: f.es * 1.35,
      x: b[0] + s * 4 * Math.cos(S.yaw) + S.o[NL].x * 0.5 + Math.sin(t * 1.7 + s * 1.2) * 5 - S.vx * 0.05,
      y: b[1] - up,
    })
  }
  return O
}

/** A flat card stuck on the body: gives the real place of a point on it, u to the right and v up. */
type Card = (u: number, v: number) => Pt
/** One eye, e big. i is which one. open is 0 in a blink. */
function eyeAt(S: Slime, pen: Pen, type: EyeName, M: Card, e: number, i: number, open: number) {
  const c = pen.ctx,
    w = 1 + 0.32 * S.wow,
    [lx, ly] = S.look,
    el = (a: number, b: number, u = 0, v = 0, n = 34) => oval(u, v, a, b, 0, n).map(([x, y]) => M(x, -y).slice(0, 2)),
    shut = () =>
      pen.stroke(
        curve(
          [
            [-e, 0],
            [0, -e * 0.38],
            [e, 0],
          ].map(([u, v]) => M(u, v)),
          false,
          2,
        ),
        { lw: 0.85, ink: S.ink },
      )
  if (type === 'happy')
    return pen.stroke(
      curve(
        [
          [-e, -e * 0.35],
          [-e * 0.62, e * 0.3],
          [0, e * 0.6],
          [e * 0.62, e * 0.3],
          [e, -e * 0.35],
        ].map(([u, v]) => M(u, v)),
        false,
        2,
      ),
      { lw: 1.15, ink: S.ink },
    )
  if (type === 'closed' || open < 0.15)
    return type === 'closed'
      ? pen.stroke(
          curve(
            [
              [-e, e * 0.3],
              [-e * 0.6, -e * 0.2],
              [0, -e * 0.42],
              [e * 0.6, -e * 0.2],
              [e, e * 0.3],
            ].map(([u, v]) => M(u, v)),
            false,
            2,
          ),
          { lw: 1.15, ink: S.ink },
        )
      : shut()
  if (type === 'bean') {
    c.fillStyle = DARK
    c.beginPath()
    pen.path(el(e * 0.58 * w, e * 0.84 * w))
    c.fill()
    c.fillStyle = '#fffaf0'
    c.beginPath()
    pen.path(el(e * 0.2, e * 0.22, -e * 0.18, -e * 0.36, 10))
    c.fill()
    return
  }
  if (type === 'shiny') {
    c.fillStyle = DARK
    c.beginPath()
    pen.path(el(e * 0.95 * w, e * 1.12 * w))
    c.fill()
    c.fillStyle = S.col[2]
    c.beginPath()
    pen.path(el(e * 0.55, e * 0.34, 0, e * 0.6, 14))
    c.fill()
    c.fillStyle = '#fffaf0'
    for (const [u, v, r] of [
      [-0.32, -0.45, 0.34],
      [0.35, 0.12, 0.16],
    ]) {
      c.beginPath()
      pen.path(el(e * r, e * r, e * u, e * v, 12))
      c.fill()
    }
    return
  }
  const k = type === 'odd' ? (i ? 0.78 : 1.28) : type === 'one' ? 1.9 : 1,
    r = e * k * w,
    white = type === 'slit' ? '#ffe17a' : '#fffaf0',
    lid =
      type === 'lidded'
        ? 0.46 - 0.4 * S.wow
        : type === 'odd'
          ? (i ? 0.12 : 0.3) * (1 - S.wow)
          : type === 'cross'
            ? 0.3
            : 0
  pen.shape(el(r, r * 1.06, 0, 0, 44), {
    fill: white,
    cut: 0,
    lw: 0.8,
    deco: () => {
      const u = lx * r * 0.42,
        v = ly * r * 0.4
      if (type === 'slit') {
        c.fillStyle = DARK
        c.beginPath()
        pen.path(el(r * (0.2 + 0.25 * S.wow), r * 0.8, u, v))
        c.fill()
      } else {
        if (type === 'one') {
          c.fillStyle = mix(S.col[1], '#2c8f8a', 0.3)
          c.beginPath()
          pen.path(el(r * 0.62, r * 0.64, u, v))
          c.fill()
        }
        const q = r * (S.wow > 0.4 ? 0.3 : type === 'one' ? 0.38 : 0.5)
        c.fillStyle = DARK
        c.beginPath()
        pen.path(el(q, q * 1.1, u, v))
        c.fill()
        c.fillStyle = '#fffaf0'
        c.beginPath()
        pen.path(el(q * 0.32, q * 0.32, u - q * 0.35, v - q * 0.4, 10))
        c.fill()
      }
      if (lid > 0) {
        const tl = type === 'cross' ? (i ? -1 : 1) * 0.5 : type === 'odd' ? (i ? 0.2 : -0.25) : 0,
          y = r * (1 - 2 * lid),
          P = [
            [-r * 1.4, r * 1.6],
            [r * 1.4, r * 1.6],
            [r * 1.4, y - tl * r],
            [-r * 1.4, y + tl * r],
          ].map(([a, b]) => M(a, b).slice(0, 2))
        pen.shape(P, { fill: mix(S.col[0], S.col[1], 0.45), cut: 0, lw: 0.7 })
      }
    },
  })
}

/** One mouth, w wide to each side. */
function mouthAt(S: Slime, pen: Pen, type: MouthName, M: Card, w: number) {
  const c = pen.ctx,
    X = (P: Pt[], cl = false) =>
      curve(
        P.map(([u, v, q]) => {
          const p = M(u * w, v * w)
          return [p[0], p[1], q]
        }),
        cl,
        2.5,
      ),
    line = (P: Pt[], lw = 0.95) => pen.stroke(X(P), { lw, ink: type === 'teeth' || type === 'tooth' ? DARK : S.ink }),
    cave = (P: Pt[], deco?: () => void) => pen.shape(X(P, true), { fill: '#6b2740', cut: 0, lw: 0.85, deco }),
    tongue = (u: number, v: number, r: number) => {
      c.fillStyle = '#e8776f'
      c.beginPath()
      pen.path(oval(u, v, r, r * 0.7).map(([a, b]) => M(a * w, b * w).slice(0, 2)))
      c.fill()
    },
    tooth = (P: Pt[]) => {
      c.fillStyle = '#fffaf0'
      c.beginPath()
      pen.path(P.map(([a, b]) => M(a * w, b * w).slice(0, 2)))
      c.fill()
    }
  if (type === 'none') return
  if (S.wow > 0.45 && type !== 'gape')
    return cave([
      [-0.42, 0],
      [0, 0.55],
      [0.42, 0],
      [0, -0.6],
    ])
  const op = 0.25 * Math.sin(S.t * 1.9)
  ;({
    smile: () =>
      line([
        [-0.8, 0.22],
        [-0.3, -0.22],
        [0.3, -0.24],
        [0.85, 0.25],
      ]),
    tiny: () =>
      line([
        [-0.36, 0.1],
        [0, -0.14],
        [0.36, 0.1],
      ]),
    flat: () =>
      line([
        [-0.9, 0],
        [-0.4, 0.12],
        [0.1, -0.1],
        [0.9, 0.06],
      ]),
    frown: () =>
      line([
        [-0.8, -0.3],
        [-0.2, 0.18],
        [0.3, 0.18],
        [0.8, -0.34],
      ]),
    cat: () => {
      for (const s of [-1, 1])
        line([
          [s * 0.9, 0.2],
          [s * 0.68, -0.2],
          [s * 0.3, -0.22],
          [0, 0.22],
        ])
    },
    smirk: () => {
      line([
        [-0.6, -0.12],
        [0.1, -0.2],
        [0.9, 0.34],
      ])
      line(
        [
          [0.78, 0.5],
          [0.98, 0.3],
          [0.9, 0.16],
        ],
        0.6,
      )
    },
    grin: () =>
      cave(
        [
          [-1, 0.3, 1],
          [0, 0.12],
          [1, 0.3, 1],
          [0.62, -0.62],
          [0, -0.92],
          [-0.62, -0.62],
        ],
        () => tongue(0, -0.85, 0.5),
      ),
    tooth: () => {
      cave(
        [
          [-0.9, 0.25, 1],
          [0, 0.1],
          [0.9, 0.25, 1],
          [0.5, -0.55],
          [-0.5, -0.55],
        ],
        () =>
          tooth([
            [0.1, 0.6],
            [0.46, 0.6],
            [0.44, -0.18],
            [0.14, -0.2],
          ]),
      )
    },
    fangs: () => {
      line([
        [-1, -0.1],
        [-0.4, 0.1],
        [0.4, 0.1],
        [1, -0.1],
      ])
      for (const s of [-1, 1])
        pen.shape(
          X(
            [
              [s * 0.62, 0.04, 1],
              [s * 0.5, 0.62, 1],
              [s * 0.3, 0.1, 1],
            ],
            true,
          ),
          { fill: '#fffaf0', cut: 0, lw: 0.65 },
        )
    },
    gape: () =>
      cave(
        [
          [-1.1, 0.5 + op],
          [0, 0.8 + op * 1.4],
          [1.1, 0.4 + op],
          [1.2, -0.6],
          [0.3, -1.2],
          [-0.9, -0.9],
        ],
        () => {
          tongue(0.1, -1, 0.8)
          tooth([
            [-0.6, 1.4 + op],
            [-0.22, 1.4 + op],
            [-0.24, 0.2 + op],
            [-0.5, 0.25 + op],
          ])
        },
      ),
    drool: () => {
      line([
        [-1, 0.1],
        [-0.3, -0.12],
        [0.4, 0.06],
        [1, -0.14],
      ])
      const p = M(0.55 * w, -0.1 * w),
        l = 8 + 7 * ((S.t * 0.4) % 1)
      pen.shape(
        curve(
          [
            [p[0] - 3, p[1]],
            [p[0] - 3.6, p[1] + l],
            [p[0], p[1] + l + 4.5],
            [p[0] + 3.6, p[1] + l],
            [p[0] + 3, p[1]],
          ],
          true,
          2,
        ),
        { fill: S.col[2], cut: 0, lw: 0.6 },
      )
    },
    teeth: () => {
      const P = [
        [-1, 0.34],
        [1, 0.3],
        [0.9, -0.4],
        [-0.9, -0.36],
      ]
      pen.shape(X(P, true), { fill: '#fffaf0', cut: 0, lw: 0.85 })
      for (const u of [-0.45, 0, 0.45])
        line(
          [
            [u, 0.3],
            [u, -0.34],
          ],
          0.5,
        )
      line(
        [
          [-0.95, 0],
          [0.95, -0.02],
        ],
        0.5,
      )
    },
  })[type]?.()
}

/** The whole face. sp is the slime itself, or one half of two in one. */
export function face(S: Slime, pen: Pen, sp: SlimeSpec) {
  const f = { ...FACE, ...sp.face },
    c = pen.ctx,
    z = S.at(f.h, f.a || 0)[2],
    k = S.sp.size ? Math.sqrt(S.sp.size) : 1
  if (sp.eyes === 'skull' || sp.eyes === 'none') return
  const t = S.blink < 0 ? 0 : 1
  if (sp.eyes === 'stalk') {
    for (const e of stalks(S)) eyeAt(S, pen, 'wide', (u, v) => [e.x + u, e.y - v], e.r * 0.86, e.s > 0 ? 1 : 0, t)
    if (z > 0.1) mouthAt(S, pen, sp.mouth, (u, v) => S.fp(u, v + f.mv, { ...f, h: 0.5 }), f.mw)
    return
  }
  const behind = z < 0.08
  if (behind && S.mat.tint > 0.7 && sp.eyes !== 'many') return
  const wob0 = pen.wob
  pen.wob *= 0.2
  c.save()
  if (behind && S.mat.tint <= 0.7) c.globalAlpha = 0.28
  const ok = (p: Pt) => (behind && S.mat.tint <= 0.7 ? p[2] < -0.1 : p[2] > 0.1),
    g = f.gap * k,
    e = f.es * k,
    put = (type: EyeName, u0: number, v0: number, r: number, i: number) => {
      if (ok(S.fp(u0, v0, f))) eyeAt(S, pen, type, S.card(u0, v0, f), r, i, t)
    }
  if (sp.eyes === 'one') put('one', 0, 0, e, 0)
  else if (sp.eyes === 'many')
    [
      [0, 4, 1.5],
      [-25, 12, 1],
      [26, 9, 1.1],
      [-13, 29, 0.8],
      [14, 31, 0.9],
      [-40, -4, 0.7],
      [43, -8, 0.8],
      [-62, 14, 0.9],
      [66, 16, 0.7],
      [-20, -18, 0.65],
      [1, 48, 0.6],
      [100, 8, 1],
      [-100, 4, 1.1],
      [140, 20, 1],
      [-135, 26, 0.8],
      [180, 0, 1.2],
    ].forEach(([u, v, r], i) => {
      const b = (S.t * 0.31 + rnd(i, 8) * 3) % 1
      if (ok(S.fp(u * k, v * k, f)))
        eyeAt(
          S,
          pen,
          'wide',
          S.card(u * k, v * k, f),
          e * r,
          i,
          b < 0.06 || (S.act && Math.sin(S.tr * 20 + i * 2) > 0.6) ? 0 : 1,
        )
    })
  else for (const i of [0, 1]) put(sp.eyes, (i ? 1 : -1) * g, 0, e, i)
  if (sp.blush)
    for (const s of [-1, 1]) {
      const p = S.fp(s * (g + e * 1.5), f.mv * 0.5 * k, f)
      if (p[2] > 0.2) {
        c.fillStyle = S.col[1]
        c.globalAlpha *= 0.55
        c.beginPath()
        pen.path(
          oval(0, 0, e * 0.62, e * 0.36).map(([u, v]) =>
            S.fp(s * (g + e * 1.5) + u, f.mv * 0.5 * k - v, f).slice(0, 2),
          ),
        )
        c.fill()
        c.globalAlpha /= 0.55
      }
    }
  if (ok(S.fp(0, f.mv * k, f)))
    mouthAt(S, pen, (S.act && TRICKS[S.sp.trick].mouth) || sp.mouth, S.card(0, f.mv * k, f), f.mw * k)
  c.restore()
  pen.wob = wob0
}
