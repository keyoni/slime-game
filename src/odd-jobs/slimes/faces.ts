// Eyes and mouths. The slimes in the game go without, except Peep.
import { mix, rnd } from './math'
import { NL } from './body'
import { MANY_EYES, PLACE, thing, topOf } from './blender'
import { oval } from './lines'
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
/** The colors an eye or mouth borrows from the slime that wears it. */
const faceCol = (S: Slime) => ({
  C0: S.col[0],
  C1: S.col[1],
  C2: S.col[2],
  Cink: S.ink,
  Clid: mix(S.col[0], S.col[1], 0.45),
  Ciris: mix(S.col[1], PLACE.iris, 0.3),
})
/** Eyes and mouths are 30 units wide in Blender; this lays one on a card, s times that big. */
const onCard = (pen: Pen, M: Card, s: number) => ({
  pen,
  T: (p: Pt): Pt => M(p[0] * s, -p[1] * s).slice(0, 2),
})
/** One eye, e big. i is which one. open is 0 in a blink. The eye itself is eye_... in Blender; here it looks about, blinks and is startled. */
function eyeAt(S: Slime, pen: Pen, type: EyeName, M: Card, e: number, i: number, open: number) {
  if (type === 'none' || type === 'many' || type === 'stalk' || type === 'skull') return
  const line = type === 'happy' || type === 'closed',
    shut = open < 0.15 && !line,
    odd = type === 'odd' && !shut,
    one = type === 'one' && !shut,
    plain = !shut && (type === 'bean' || type === 'shiny'),
    k = odd ? (i ? 0.78 : 1.28) : one ? 1.9 : 1,
    r = e * k * (line || shut ? 1 : 1 + 0.32 * S.wow),
    [lx, ly] = S.look,
    dx = plain ? 0 : lx * 12.6,
    dy = plain ? 0 : -ly * 12,
    // startled pupils get small
    g = plain || type === 'slit' || S.wow <= 0.4 ? 1 : one ? 0.79 : 0.6,
    lift = S.wow * (type === 'lidded' ? 24 : odd ? (i ? 7.2 : 18) : 0),
    side = type === 'cross' && i ? -1 : 1
  thing(onCard(pen, M, r / 30), shut ? 'eye_shut' : type === 'odd' ? (i ? 'eye_odd_2' : 'eye_odd_1') : `eye_${type}`, {
    col: faceCol(S),
    warp: {
      pupil: (x, y) => (type === 'slit' ? [x * (1 + 1.25 * S.wow) + dx, y + dy] : [x * g + dx, y * g + dy]),
      glint: (x, y) => [x * g + dx, y * g + dy],
      iris: (x, y) => [x + dx, y + dy],
      lid: (x, y) => [x * side, y - lift],
    },
  })
}

const DRIP = topOf('mouth_drool', 'drip')
/** One mouth, w wide to each side. */
function mouthAt(S: Slime, pen: Pen, type: MouthName, M: Card, w: number) {
  if (type === 'none') return
  const name = S.wow > 0.45 && type !== 'gape' ? 'surprised' : type,
    open = 0.25 * Math.sin(S.t * 1.9)
  thing(onCard(pen, M, w / 30), `mouth_${name}`, {
    col: faceCol(S),
    all: name === 'gape' ? (x, y) => [x, y < 0 ? y * (1 + open * 1.4) : y] : undefined,
    warp: { drip: (x, y) => [x, DRIP + (y - DRIP) * (1 + 0.8 * ((S.t * 0.4) % 1))] },
  })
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
    MANY_EYES.forEach(([u, v, r], i) => {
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
