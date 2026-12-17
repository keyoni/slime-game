// Small things that fly off a slime.
import { sm } from './math'
import { DARK } from './body'
import { PLACE } from './blender'
import { curve, oval } from './lines'
import type { Slime } from './slime'
import type { Pen } from './pen'
import type { FleckName, Fleck } from './types'

export const dust = (f: Omit<Fleck, 'kind'>, pen: Pen) => {
  const u = f.t / f.d,
    r = f.r * (0.6 + u)
  pen.stroke(oval(f.x, f.y, r * 1.3, r * 0.8, 0, 16).slice(6, 15), { lw: pen.inn * (1 - u), ink: DARK })
}

export const FX: Record<FleckName, (f: Fleck, pen: Pen, S: Slime) => void> = {
  dust,
  bubble: (f, pen, S) => {
    const u = f.t / f.d,
      r = f.r * (0.5 + sm(0, 0.3, u) * 0.6)
    if (u > 0.93) return
    const x = f.x + 5 * Math.sin(f.t * 5 + f.r)
    pen.shape(oval(x, f.y, r, r), { fill: S.col[2], cut: 0, lw: pen.inn })
    pen.ctx.fillStyle = PLACE.white
    pen.ctx.beginPath()
    pen.path(oval(x - r * 0.35, f.y - r * 0.35, r * 0.25, r * 0.2))
    pen.ctx.fill()
  },
  drop: (f, pen, S) => {
    if (f.y > 2) return
    pen.shape(oval(f.x, f.y, f.r, f.r * 1.2), { fill: S.col[0], cut: 0, lw: pen.inn })
  },
  flame: (f, pen) => {
    const u = f.t / f.d,
      r = f.r * (1 - u * 0.8)
    pen.shape(
      curve(
        [
          [f.x - r * 0.8, f.y],
          [f.x - r * 0.6, f.y - r],
          [f.x + 3 * Math.sin(f.t * 20), f.y - r * 2.1, 1],
          [f.x + r * 0.7, f.y - r],
          [f.x + r * 0.8, f.y],
          [f.x, f.y + r * 0.7],
        ],
        true,
        3,
      ),
      { fill: u < 0.4 ? PLACE.flame : PLACE.flame_end, cut: 0, lw: pen.inn },
    )
  },
  steam: (f, pen) => {
    const u = f.t / f.d,
      r = f.r * (0.6 + u * 1.3)
    pen.ctx.globalAlpha = 1 - u * u
    pen.shape(curve(oval(f.x, f.y, r * 1.2, r, 0, 7), true, 3), { fill: PLACE.steam, cut: 0, lw: pen.inn })
    pen.ctx.globalAlpha = 1
  },
  water: (f, pen) => {
    if (f.y > 4) return
    pen.shape(oval(f.x, f.y, f.r * 0.8, f.r * 1.4), { fill: PLACE.water, cut: 0, lw: pen.inn })
  },
}
