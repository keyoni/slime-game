// What a slime is made of: its colors, and how its material looks and wobbles.
import { LOOKS, MADE_COLS } from './blender'
import type { MatName, ColorName, Palette, Mat } from './types'

/** The colors are the balls in the Blender file's palette, plus two that only the game has. */
export const COLS: Record<ColorName, Palette> = {
  ...MADE_COLS,
  pearl: ['#e4dfec', '#aba0c6', '#ffffff'],
  candle: ['#f7e3bb', '#d9a67c', '#fff6d8'],
}

/** The looks come from Blender; how it wobbles is set here. */
export const MATS: Record<MatName, Mat> = {
  jelly: { ...LOOKS.jelly, k: 3300, c: 3.2, soft: 1.15 },
  clear: { ...LOOKS.clear, k: 4200, c: 4.5, soft: 0.8 },
  goo: { ...LOOKS.goo, k: 1500, c: 5, soft: 1.35 },
  pudding: { ...LOOKS.pudding, k: 2300, c: 1.9, soft: 0.8 },
  dough: { ...LOOKS.dough, k: 1700, c: 8, soft: 1.1 },
  foam: { ...LOOKS.foam, k: 5200, c: 4, soft: 0.9 },
  stone: { ...LOOKS.stone, k: 7000, c: 12, soft: 0.35 },
  metal: { ...LOOKS.metal, k: 3600, c: 6, soft: 1 },
}
