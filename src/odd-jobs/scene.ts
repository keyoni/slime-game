// The place: a yard on the left, the open side of the shop on the right. Painted once, then reused every frame.
import { COLS, PROPS, curve, hash, oval, put, rnd } from './slimes.js'
import { Pen } from './slimes.js'
import type { PenLike, Pt } from './slimes.js'
import { ITEMS, NEEDS } from './kinds'
import type { FeedId, ItemId } from './kinds'

export const W = 1760, H = 990
export const STATIONS = [{ x: 912, y: 806 }, { x: 1178, y: 806 }]
export const SLOTS = [1392, 1492, 1592].map(x => ({ x, y: 634 }))
export const WAIT = [{ x: 1352, y: 902 }, { x: 1508, y: 930 }, { x: 1672, y: 902 }]
export const BRAM = { x: 1492, y: 742 }
export const YARD = { x0: 80, x1: 640, y0: 700, y1: 945 }
export const SOURCES: Record<FeedId, { x: number; y: number; at: Pt[] }> = {
  sap: { x: 118, y: 600, at: [[186, 566], [212, 560], [238, 567], [212, 543]] },
  herb: { x: 372, y: 604, at: [[322, 590], [360, 578], [398, 590], [430, 580]] },
  grime: { x: 560, y: 600, at: [[534, 552], [562, 546], [590, 553], [562, 530]] },
  ember: { x: 690, y: 640, at: [[670, 588], [693, 582], [714, 590], [692, 568]] },
}
/** Things further down the picture are nearer, so they are drawn a little bigger. */
export const depth = (y: number) => .84 + .28 * Math.max(0, Math.min(1, (y - 640) / 300))

const LINE = 2.3
export const penOn = (c: CanvasRenderingContext2D, drawing = 0, w = LINE): PenLike => { const p = new Pen(c, { w, wob: 0, boil: 0, drawing }); p.inn = .62; p.det = .45; return p }
const X0 = -900, X1 = W + 900, Y0 = -1700, Y1 = H + 1600

export function paintPlace(c: CanvasRenderingContext2D) {
  const p = penOn(c), box = (x: number, y: number, w: number, h: number, fill: string, cut = 8) => p.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { fill, cut })
  const flat = (P: Pt[], col: string) => { c.fillStyle = col; c.beginPath(); p.path(P); c.fill() }
  // ---- outside
  flat([[X0, Y0], [X1, Y0], [X1, H], [X0, H]], '#f0e3c8')
  for (const [x, y, s] of [[180, 190, 1], [560, 120, .8], [-420, 150, 1]]) flat(curve([[x - 130 * s, y, 1], [x - 70 * s, y - 34 * s], [x - 10 * s, y - 60 * s], [x + 60 * s, y - 36 * s], [x + 130 * s, y, 1]], true), '#f9f0d9')
  const hill = (y: number, a: number, f: number, s: number, col: string) => { const P: Pt[] = []; for (let x = X0; x <= 900; x += 24) P.push([x, y - a * (.5 + .5 * Math.sin(x * f + s)) - a * .3 * Math.sin(x * f * 2.3 + s * 2)]); flat([...P, [900, 640], [X0, 640]], col); p.stroke(P, { lw: .55, ink: '#5c5560' }) }
  hill(462, 105, .0042, 1, '#d5cda1'); hill(486, 52, .0062, 3, '#b9b878')
  flat([[X0, 505], [X1, 505], [X1, Y1], [X0, Y1]], '#dbb967'); p.stroke([[X0, 505], [780, 505]], { lw: .6 })
  for (const [x, y, a, b] of [[150, 900, 240, 34], [520, 560, 170, 16], [-300, 760, 260, 40]]) flat(curve(oval(x, y, a, b, 0, 9).map((q, i) => [q[0] + 24 * hash(i, 1, 2), q[1] + 6 * hash(i, 2, 2)]), true), '#cdb25d')
  flat(curve([[700, 690, 1], [560, 720], [380, 775], [200, 790], [X0, 800, 1], [X0, 910, 1], [180, 890], [420, 880], [600, 850], [690, 830, 1]], true, 8), '#ead293')
  for (let i = 0; i < 30; i++) { const x = -60 + rnd(i, 22) * 740, y = 560 + rnd(i, 21) * 420, k = .45 + .4 * rnd(i, 21); for (const [a, l] of [[-.5, 20], [-.1, 30], [.35, 23], [.7, 14]]) p.stroke([[x + a * 12 * k, y], [x + a * 22 * k, y - l * .6 * k], [x + a * 44 * k, y - l * k]], { lw: .5, ink: '#4b4234' }); if (i % 5 === 0) p.shape(oval(x + 12 * k, y - 34 * k, 4.4 * k), { fill: i % 2 ? '#e0604a' : '#fffaf0', cut: 0, lw: .4 }) }
  const shade = (x: number, y: number, rx: number, ry: number) => { c.save(); c.globalAlpha = .28; flat(oval(x, y, rx, ry), '#5a3c5c'); c.restore() }
  // the sap tree and its bucket
  const prop = (n: 'tree' | 'sign', x: number, y: number, s: number) => { c.save(); c.translate(x, y); c.scale(s, s); const q = penOn(c, 0, LINE / s * .95); PROPS[n](q, 1, { lean: .5, wind: .5 }); c.restore() }
  shade(170, 606, 110, 17); prop('tree', 110, 600, .78)
  shade(226, 606, 58, 11); p.shape(curve([[168, 560, 1], [256, 560, 1], [248, 604, 1], [176, 604, 1]], true, 4), { fill: '#b98250', cut: 8 }); p.stroke([[172, 578], [253, 577]], { lw: .8 }); p.shape(oval(212, 560, 44, 11), { fill: '#e8a13c', cut: 3 })
  // the herb bed
  shade(390, 606, 100, 14); p.shape(curve([[292, 584, 1], [456, 582, 1], [466, 606, 1], [284, 608, 1]], true, 5), { fill: '#b98250', cut: 7 }); p.shape(curve([[300, 586], [330, 576], [372, 573], [420, 575], [450, 585], [374, 591]], true, 4), { fill: '#8a5f3e', cut: 3, lw: .8 })
  // the grime bin
  shade(580, 606, 62, 11); p.shape(curve([[514, 546, 1], [610, 546, 1], [602, 604, 1], [522, 604, 1]], true, 4), { fill: '#8f9aa0', cut: 10 }); for (const x of [538, 562, 586]) p.stroke([[x, 566], [x + (562 - x) * .06, 598]], { lw: .7 }); p.shape(oval(562, 546, 49, 11), { fill: '#6b5740', cut: 3 })
  // ---- the shop: floor, back wall, roof
  const fx = 742, floor: Pt[] = [[790, 640], [X1, 640], [X1, Y1], [fx - 48 - 1600 * .28, Y1], [fx - 48, H]]
  p.shape(floor, { fill: '#cf9f68', cut: 0, lw: .9 }); c.save(); c.beginPath(); p.path(floor); c.clip()
  let y = 640, n = 0; while (y < Y1) { const h = 26 + n * 7; for (let x = X0 + (n % 2) * 150; x < X1; x += 330) if (rnd(Math.floor(x), n) > .55) flat([[x, y], [x + 330, y], [x + 330, y + h], [x, y + h]], '#c8965f'); p.stroke([[X0, y + h], [X1, y + h]], { lw: .5, ink: '#7c5236' }); for (let x = X0 + (n % 2) * 150; x < X1; x += 330) p.stroke([[x, y], [x, y + h]], { lw: .5, ink: '#7c5236' }); y += h; n++ } c.restore()
  flat([[790, 120], [X1, 120], [X1, 640], [790, 640]], '#f3dcae'); for (let x = 880; x < X1; x += 96) p.stroke([[x, 130], [x, 560]], { lw: .4, ink: '#b98a58' })
  flat([[790, 556], [X1, 556], [X1, 640], [790, 640]], '#d9a96a'); p.stroke([[790, 556], [X1, 556]], { lw: .7 }); for (let x = 850; x < X1; x += 72) p.stroke([[x, 560], [x, 636]], { lw: .5, ink: '#7c5236' }); p.stroke([[790, 640], [X1, 640]], { lw: .9 })
  c.save(); c.globalAlpha = .22; flat([[790, 130], [X1, 130], [X1, 178], [850, 178]], '#7a4c5c'); c.restore()
  // window, with a patch of its light on the floor
  p.shape([[1232, 236], [1368, 236], [1368, 420], [1232, 420]], { fill: '#96633f', cut: 5 }); p.shape([[1246, 250], [1354, 250], [1354, 406], [1246, 406]], { fill: '#fbf3df', cut: 0, lw: .7 }); flat([[1247, 350], [1290, 336], [1353, 352], [1353, 405], [1247, 405]], '#c9c88f'); p.stroke([[1300, 250], [1300, 406]], { lw: 2 }); p.stroke([[1246, 328], [1354, 328]], { lw: 2 }); p.shape([[1220, 418], [1380, 418], [1380, 434], [1220, 434]], { fill: '#b98250', cut: 4 })
  c.save(); c.globalAlpha = .28; flat([[1010, 690], [1120, 690], [1050, 770], [925, 770]], '#fff6d8'); flat([[1000, 782], [1040, 782], [960, 850], [840, 850], [905, 782]], '#fff6d8'); c.restore()
  // shelf and jars
  p.shape([[1428, 352], [1690, 350], [1690, 366], [1428, 368]], { fill: '#b98250', cut: 5 }); for (const x of [1458, 1652]) p.shape([[x, 367], [x + 12, 367], [x + 9, 396], [x + 3, 396]], { fill: '#96633f', cut: 3 })
  const jar = (x: number, w: number, h: number, col: string, lid: string) => { p.shape(curve([[x - w, 350, 1], [x - w, 350 - h * .8], [x - w * .6, 350 - h, 1], [x + w * .6, 350 - h, 1], [x + w, 350 - h * .8], [x + w, 350, 1]], true, 4), { fill: col, cut: 6 }); p.shape([[x - w * .75, 350 - h - 12], [x + w * .75, 350 - h - 12], [x + w * .75, 350 - h + 2], [x - w * .75, 350 - h + 2]], { fill: lid, cut: 2 }) }
  jar(1464, 22, 56, '#cfe6da', '#96633f'); jar(1518, 17, 38, '#f2c3b4', '#c5603f'); jar(1572, 21, 66, '#d6c8ea', '#96633f'); jar(1626, 24, 44, '#f5dc9a', '#6f8f80'); put(p, 1672, 336, 0, .62).shape([[-15, -30, 1], [15, -30, 1], [13, -22], [22, -4], [22, 10], [13, 24, 1], [-13, 24, 1], [-22, 10], [-22, -4], [-13, -22]], { fill: '#5aa8ba', cut: 8 })
  // the hint board
  box(846, 226, 336, 214, '#96633f', 7); p.shape([[860, 240], [1168, 240], [1168, 426], [860, 426]], { fill: '#dcb27c', cut: 5, lw: .8 })
  // roof, beam and posts
  p.shape([[690, 98], [X1, 98], [X1, 138], [712, 138]], { fill: '#96633f', cut: 10 }); p.shape([[628, 92], [927, Y0], [X1, Y0], [X1, 104], [640, 108]], { fill: '#6f8f80', cut: 14 }); for (let r = 0; r < 39; r++) for (let i = 0; i < 26; i++) { const x = 690 + i * 74 + (r % 2) * 37, yy = 74 - r * 46; if (x > 664 + r * 8) p.stroke(curve([[x - 30, yy], [x, yy + 15], [x + 30, yy]], false), { lw: .6, ink: '#3f5a50' }) }
  p.shape([[770, 134], [802, 134], [804, 660], [766, 660]], { fill: '#b98250', cut: 10 }); for (const l of [[[780, 200], [782, 300], [779, 380]], [[790, 420], [788, 560]]]) p.stroke(curve(l, false), { lw: .6, ink: '#7c5236' }); p.shape(curve([[752, 664, 1], [758, 644, 1], [812, 644, 1], [820, 664, 1]], true), { fill: '#a5949a', cut: 6 })
  // the hanging sign
  for (const x of [1448, 1652]) p.stroke([[x, 136], [x, 178]], { lw: 1.4 }); p.shape(curve([[1416, 176, 1], [1684, 172, 1], [1690, 250, 1], [1412, 254, 1]], true, 6), { fill: '#eba84c', cut: 9 }); c.fillStyle = '#2c2034'; c.font = '700 58px Gaegu, "Trebuchet MS", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ODD JOBS', 1551, 216)
  // rugs and work stands
  STATIONS.forEach((s, i) => { c.save(); c.globalAlpha = .28; flat(oval(s.x + 34, s.y + 34, 150, 34), '#5a3c5c'); c.restore(); p.shape(oval(s.x, s.y + 26, 114, 32), { fill: '#96633f', cut: 0 }); flat([[s.x - 114, s.y + 6], [s.x + 114, s.y + 6], [s.x + 114, s.y + 26], [s.x - 114, s.y + 26]], '#96633f'); p.stroke([[s.x - 114, s.y + 6], [s.x - 114, s.y + 27]], { lw: 1 }); p.stroke([[s.x + 114, s.y + 6], [s.x + 114, s.y + 27]], { lw: 1 }); p.shape(oval(s.x, s.y + 5, 114, 32), { fill: '#d9a96a', cut: 6 }); p.stroke(oval(s.x, s.y + 5, 86, 22), { lw: .6, ink: '#96633f' }); void i })
}

/** The counter stands in front of the shopkeeper, so it is drawn after him. */
export function paintCounter(p: PenLike) {
  const c = p.ctx; c.save(); c.globalAlpha = .26; c.fillStyle = '#5a3c5c'; c.beginPath(); p.path(oval(1505, 786, 208, 24)); c.fill(); c.restore()
  p.shape([[1326, 664], [1660, 664], [1654, 786], [1332, 786]], { fill: '#b98250', cut: 12 }); for (const x of [1390, 1450, 1510, 1570, 1622]) p.stroke([[x, 680], [x, 782]], { lw: .6, ink: '#7c5236' }); p.shape(curve([[1306, 646, 1], [1680, 644, 1], [1686, 670, 1], [1300, 672, 1]], true, 6), { fill: '#e0b27a', cut: 6 })
}
export function paintBrazier(p: PenLike, t: number) {
  p.shape(curve([[652, 586, 1], [732, 586, 1], [718, 616], [692, 624], [666, 616]], true, 4), { fill: '#554657', cut: 7 }); for (const [a, b] of [[672, 660], [692, 692], [712, 724]]) p.stroke([[a, 618], [b, 646]], { lw: 2.6 }); p.shape(oval(692, 586, 41, 9), { fill: '#e4644a', cut: 2 }); void t
}
/** A note on the board: the thing drawn small, and what it needs. */
export function paintNote(p: PenLike, i: number, item: ItemId, col: number, t: number, hot: boolean) {
  const x = 902 + (i % 4) * 75, y = 336 + (i % 2) * 8, r = (i % 2 ? 1 : -1) * .05, q = put(p, x, y, r, hot ? 1.08 : 1), need = ITEMS[item].need
  q.poly([[-33, -62], [33, -62], [33, 58], [-33, 58]], { fill: '#fffaf0', cut: 3, lw: 1 }); ITEMS[item].draw(p, q.T([0, -14])[0], q.T([0, -14])[1], r, .78, 0, col, t); const a = q.T([0, 36]); p.shape(oval(a[0], a[1], 15), { fill: NEEDS[need].col, cut: 0, lw: .6 }); NEEDS[need].draw(put(p, a[0], a[1], 0, .85)); p.shape(oval(q.T([0, -60])[0], q.T([0, -60])[1], 6), { fill: '#e0604a', cut: 2, lw: .7 })
}
void COLS
