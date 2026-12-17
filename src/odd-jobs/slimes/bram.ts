// Old Bram, who keeps the shop. He is a 3D model, 3d/slimes/blend/people/bram.blend, redrawn in pen: a few drawings of him
// standing about. To bring in a change: npm run slimes.
import data from './blender/bram.json'
import { LINES, PLACE } from './blender'
import { paint, ready } from './inked'
import type { Inked, Ready } from './inked'

const FRAMES = data.f as unknown as { t: Inked; m: number[][] }[]
/** His drawings are this much bigger than the slimes' world. */
const SIZE = 0.53
const done: Ready[] = []

/** He stands at 0,0. t is in seconds, line is how heavy the outline is. */
export function drawBram(c: CanvasRenderingContext2D, t: number, line = LINES.line_width) {
  const n = FRAMES.length,
    i = Math.floor((t / data.d) * n) % n
  done[i] ??= ready(
    FRAMES[i].t,
    data.colors,
    { line: (line / SIZE) * 0.9, inner: LINES.line_inside, ink: PLACE.ink_place },
    FRAMES[i].m,
    LINES.line_detail,
  )
  c.save()
  c.scale(SIZE, SIZE)
  paint(c, done[i])
  c.restore()
}
