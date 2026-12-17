// The page: paints the game, and turns pointer and buttons into game actions.
import { DRAW, Pen, Slime, bell, clamp, drawBram, idlePose, oval, put } from './slimes.js'
import type { PenLike } from './slimes.js'
import { FEEDS, FEED_IDS, ITEMS, KINDS, KIND_IDS, NEEDS } from './kinds'
import type { FeedId, KindId } from './kinds'
import { BRAM, H, SLOTS, SOURCES, STATIONS, W, depth, paintBrazier, paintCounter, paintNote, paintPlace, penOn } from './scene'
import { Game } from './game'
import type { Actor, Visitor } from './game'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const cv = $<HTMLCanvasElement>('stage'), g = cv.getContext('2d')!, game = new Game()
let K = 1, OX = 0, OY = 0, DPR = 1, back: HTMLCanvasElement | null = null, dusk = 0
let ptr: { x: number; y: number } | null = null
let drag: { a?: Actor; feed?: FeedId; v?: Visitor; x: number; y: number; moved: boolean } | null = null

// ---- fit the place in the window; the painted ground carries on past the edges
function size() { DPR = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth, h = cv.clientHeight; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); K = Math.min(cv.width / W, cv.height / H); OX = (cv.width - W * K) / 2; OY = (cv.height - H * K) / 2; back = null }
const base = (c = g) => c.setTransform(K, 0, 0, K, OX, OY)
function backdrop() { back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; const c = back.getContext('2d')!; base(c); paintPlace(c) }

// ---- painting
const look = { inner: .62, detail: .45 }
function body(a: { S: Slime; x: number; y: number; k: number }, shadow = true) {
  g.save(); g.translate(a.x, a.y); g.scale(a.k, a.k); const p = penOn(g, 0, 2.3 / a.k * .98); if (shadow) a.S.shadow(p); g.translate(0, -a.S.y); a.S.draw(p, look); g.restore()
}
const tag = (p: PenLike, x: number, y: number, need: keyof typeof NEEDS, k = 1) => { p.shape(oval(x, y, 19 * k), { fill: NEEDS[need].col, cut: 0, lw: .9 }); NEEDS[need].draw(put(p, x, y, 0, k)) }
function paint() {
  if (!back) backdrop(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(back!, 0, 0); base(); const p = penOn(g), t = game.clock
  if (game.embers) paintBrazier(p, t)
  for (const f of FEED_IDS) { const n = Math.min(4, game.stock[f]); for (let i = 0; i < n; i++) { const [x, y] = SOURCES[f].at[i]; FEEDS[f].draw(put(p, x, y, (i - 1.5) * .12, near(f) ? 1.12 : 1), t + i) } }
  game.pins.forEach((o, i) => paintNote(p, i, o.item, o.c, t, false))
  // the shopkeeper, behind his counter
  g.save(); g.translate(BRAM.x, BRAM.y); g.scale(.92, .92); drawBram(new Pen(g, { w: 2.3, wob: 0, boil: 0 }), idlePose(t), 12); g.restore(); paintCounter(p)
  for (const v of game.visitors) if (v.thing === 'counter') { const s = SLOTS[v.slot]; ITEMS[v.order.item].draw(p, s.x, s.y, 0, 1.06, v.fixed, v.order.c, t); if (v.fixed < 1) tag(p, s.x + 36, s.y - 40, ITEMS[v.order.item].need, .95) }
  // where a carried slime would land
  if (drag?.a?.S.held && ptr) { const to = game.landing(ptr.x, ptr.y), r = drag.a.S.R * depth(to.y) * 1.15; g.save(); g.globalAlpha = .3; g.fillStyle = '#5a3c5c'; g.beginPath(); p.path(oval(to.x, to.y, r, r * .32)); g.fill(); if (to.s >= 0) { g.globalAlpha = 1; p.ink(oval(to.x, to.y + 5, 105, 29), true, { lw: 1.6, ink: '#fff6d8' }) } g.restore() }
  const L: (Actor | Visitor)[] = [...game.slimes.filter(a => !a.S.held), ...game.visitors].sort((a, b) => a.y - b.y)
  for (const a of L) { body(a); if ('order' in a && a.thing === 'carried') { const q = game.at(a, 1); ITEMS[a.order.item].draw(p, q[0], q[1] - 22, .08 * Math.sin(t * 5), .95, a.fixed, a.order.c, t) } }
  for (const f of game.flights) { const u = f.t / f.d, b = f.b(); f.draw(p, f.a[0] + (b[0] - f.a[0]) * u, f.a[1] + (b[1] - f.a[1]) * u - Math.sin(Math.PI * u) * f.h, u, t) }
  for (const s of game.sparks) if (s.t > 0) DRAW.star(put(p, s.x, s.y, 0, s.r * 1.5 * bell(s.t / s.d)), 1 as never)
  if (dusk > .01) night()
  if (drag?.a?.S.held) body(drag.a, false); if (drag?.feed && ptr) FEEDS[drag.feed].draw(put(p, ptr.x, ptr.y, .1 * Math.sin(t * 6), 1.25), t)
}
/** Evening: everything cools down, and Wicks are the only lamps. */
function night() {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = dusk; g.fillStyle = '#8d84bd'; g.fillRect(0, 0, cv.width, cv.height); g.restore()
  const p = penOn(g); g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = '#ffd873'; for (const a of game.slimes) if (a.kind === 'wick') for (const [r, al] of [[380, .3], [190, .5]]) { g.globalAlpha = al * dusk; g.beginPath(); p.path(oval(a.x, a.y - 60, r * (1 + .02 * Math.sin(game.clock * 6)), r * .82)); g.fill() } g.restore()
}

// ---- finding what is under the pointer
const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * DPR - OX) / K, y: ((e.clientY - r.top) * DPR - OY) / K } }
const on = (a: { S: Slime; x: number; y: number; k: number }, q: { x: number; y: number }) => { const S = a.S, x = (q.x - a.x) / a.k, y = (q.y - a.y) / a.k + S.y, h = S.H * S.s + S.riders.reduce((n, r) => n + r.H, 0); return Math.abs(x) < S.R * S.wide(.2, 0) * 1.1 + 6 && y < 26 && y > -h - 22 }
const slimeAt = (q: { x: number; y: number }) => [...game.slimes].sort((a, b) => b.y - a.y).find(a => on(a, q))
const feedAt = (q: { x: number; y: number }) => FEED_IDS.find(f => game.stock[f] > 0 && SOURCES[f].at.slice(0, Math.min(4, game.stock[f])).some(([x, y]) => Math.hypot(q.x - x, q.y - y) < 34))
const near = (f: FeedId) => !drag && !!ptr && feedAt(ptr) === f

cv.addEventListener('pointerdown', e => {
  if (e.button) return; const q = ptr = pos(e), a = slimeAt(q), feed = a ? undefined : feedAt(q), v = a || feed ? undefined : game.visitors.find(v => on(v, q)); if (!a && !feed && !v) return
  drag = { a, feed, v, x: q.x, y: q.y, moved: false }; cv.setPointerCapture(e.pointerId); if (feed) { game.stock[feed]--; game.changed = true }
})
cv.addEventListener('pointermove', e => { ptr = pos(e); if (drag && !drag.moved && Math.hypot(ptr.x - drag.x, ptr.y - drag.y) > 12) { drag.moved = true; if (drag.a && !drag.a.change) game.grab(drag.a) } cv.style.cursor = drag ? 'grabbing' : slimeAt(ptr) || feedAt(ptr) ? 'grab' : 'default' })
function let_go(e: PointerEvent, lost = false) {
  if (!drag) return; const d = drag, q = ptr || d; drag = null
  if (d.feed) { const a = lost ? undefined : slimeAt(q) ?? game.slimes.filter(a => !a.S.held).map(a => ({ a, d: Math.hypot(a.x - q.x, a.y - 50 - q.y) })).filter(o => o.d < 105).sort((m, n) => m.d - n.d)[0]?.a; if (a) game.feed(a, d.feed, [q.x, q.y]); else { const f = d.feed, to = SOURCES[f].at[Math.min(3, game.stock[f])]; game.toss({ draw: (pen, x, y, _u, t) => FEEDS[f].draw(put(pen, x, y), t), a: [q.x, q.y], b: () => to, d: .3, h: 10, then: () => { game.stock[f]++; game.changed = true } }); if (!d.moved) game.say(`This is ${FEEDS[f].name}. Drag it onto a slime.`) } }
  else if (d.a?.S.held) game.drop(d.a, q.x, q.y); else if (d.a && !d.moved) game.poke(d.a, q.x > d.a.x ? -1 : 1); else if (d.v && !d.moved) d.v.S.poke(q.x > d.v.x ? -1 : 1, .3)
  if (e.pointerType !== 'mouse') ptr = null
}
cv.addEventListener('pointerup', e => let_go(e)); cv.addEventListener('pointercancel', e => let_go(e, true)); cv.addEventListener('pointerleave', () => { if (!drag) ptr = null })

// ---- the words around the picture
function tip() {
  const el = $('tip'), q = ptr; let text = '', x = 0, y = 0; if (q && !drag) { const a = slimeAt(q), v = a ? undefined : game.visitors.find(v => on(v, q)), f = a || v ? undefined : feedAt(q), n = game.pins.findIndex((_, i) => Math.abs(q.x - (902 + i * 75)) < 36 && Math.abs(q.y - 336) < 64)
    if (a) { const k = KINDS[a.kind]; text = `<b>${k.name}</b>${k.need ? `${k.does}, eats ${FEEDS[k.eats!].name}` : 'plain, eats anything'}`; x = a.x; y = a.y - (a.S.y + a.S.H + (k.spec.top !== 'none' ? 48 : 12)) * a.k } else if (v) { text = `<b>${v.name}</b>${v.fixed ? 'is very pleased' : `brought ${ITEMS[v.order.item].name}`}`; x = v.x; y = game.at(v, 1)[1] - (v.thing === 'carried' ? 70 : 16) } else if (f) { text = `<b>${FEEDS[f].name[0].toUpperCase() + FEEDS[f].name.slice(1)}</b>`; x = SOURCES[f].at[1][0]; y = SOURCES[f].at[3][1] - 26 } else if (n >= 0) { const i = ITEMS[game.pins[n].item]; text = `<b>${i.name[0].toUpperCase() + i.name.slice(1)}</b>${NEEDS[i.need].verb}`; x = 902 + n * 75; y = 262 } }
  el.hidden = !text; if (!text) return; if (el.innerHTML !== text) el.innerHTML = text; el.style.left = clamp((x * K + OX) / DPR, 100, cv.clientWidth - 100) + 'px'; el.style.top = Math.max(70, (y * K + OY) / DPR) + 'px'
}
let lastHint = ''
function words() {
  const h = game.hint; if (h !== lastHint) { lastHint = h; const el = $('hint'); el.hidden = !h; el.textContent = h }
  if (!game.changed) return; game.changed = false; $('day').textContent = `Day ${game.day}`; $('coins').textContent = `${game.coins} ${game.coins === 1 ? 'coin' : 'coins'}`
  const m = game.phase === 'morning', go = $<HTMLButtonElement>('open'), ad = $<HTMLButtonElement>('adopt'); go.hidden = !m; go.disabled = !game.workers.length; ad.hidden = game.phase === 'evening'; ad.textContent = game.full ? 'The yard is full' : `Adopt for ${game.price} coins`; ad.disabled = game.full || game.coins < game.price
  const ev = $('evening'); if ((game.phase === 'evening') === ev.hidden) { ev.hidden = game.phase !== 'evening'; if (!ev.hidden) { const d = game.today, things = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`; $('evTitle').textContent = `Day ${game.day} is done`; const L = [d.done ? `You fixed ${things(d.done, 'thing', 'things')} and earned ${things(d.earned, 'coin', 'coins')}.` : 'Nothing got fixed today.']; if (d.lost) L.push(`${things(d.lost, 'customer', 'customers')} got tired of waiting.`); if (game.pins.length) L.push(`${things(game.pins.length, 'order is', 'orders are')} on the board, waiting for a slime you do not have yet.`); if (d.firstLight) L.push('The first lantern in town is lit. That is all of level 1 so far, and you can keep playing.'); $('evText').replaceChildren(...L.map(s => Object.assign(document.createElement('p'), { textContent: s }))); $('sleep').focus() } }
}
$('open').onclick = () => game.open(); $('adopt').onclick = () => game.adopt(); $('sleep').onclick = () => game.night()

// ---- the notebook
const book = $<HTMLDialogElement>('book')
function portrait(c: HTMLCanvasElement, kind: KindId, known: boolean) { const k = KINDS[kind], S = new Slime(k.spec, 4), q = c.getContext('2d')!; S.noface = true; S.push = { s: 0, x: 0, c: 0 }; S.belly = (s, pen) => k.inside(s, pen, null); S.yaw = .3; for (let i = 0; i < 200; i++) S.step(1 / 120, null); const s = 1.05; q.setTransform(s, 0, 0, s, 108, 190); if (known) S.shadow(penOn(q, 0, 2)); S.draw(penOn(q, 0, 2), look); if (!known) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#b9a58c'; q.fillRect(0, 0, 240, 220) } }
$('notes').onclick = () => {
  $('pages').replaceChildren(...KIND_IDS.map(id => { const k = KINDS[id], known = id === 'dew' || game.has(id), el = document.createElement('article'), c = Object.assign(document.createElement('canvas'), { width: 240, height: 220 }); portrait(c, id, known); const h = Object.assign(document.createElement('h3'), { textContent: known ? k.name : 'Not found yet' }), p = Object.assign(document.createElement('p'), { textContent: known ? k.line : 'Try feeding a plain slime something new.' }); el.append(c, h, p); if (known && k.eats) el.append(Object.assign(document.createElement('p'), { className: 'fact', textContent: `${k.does[0].toUpperCase() + k.does.slice(1)}. Eats ${FEEDS[k.eats].name}.` })); return el })); book.showModal()
}
$('close').onclick = () => book.close(); $('again').onclick = () => { if (confirm('Start again from day 1? This erases your slimes and coins.')) { game.fresh(); book.close() } }

// ---- time
let last = 0
function tick(dt: number) {
  const a = drag?.a; if (a?.S.held && ptr) { a.S.held.x = (ptr.x - a.x) / a.k; a.S.held.y = (ptr.y - a.y) / a.k }
  game.step(dt, drag?.feed && ptr ? ptr : null); dusk += ((game.phase === 'evening' ? 1 : 0) - dusk) * Math.min(1, dt * 1.6)
}
function frame(now: number) { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; tick(dt); paint(); words(); tip(); requestAnimationFrame(frame) }
new ResizeObserver(size).observe(cv); size(); Promise.race([document.fonts.load('700 58px Gaegu'), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { back = null }); requestAnimationFrame(frame)
if (import.meta.env.DEV) Object.assign(window, { odd: { game, tick, paint, words, STATIONS, toScreen: (x: number, y: number) => { const r = cv.getBoundingClientRect(); return [r.left + (x * K + OX) / DPR, r.top + (y * K + OY) / DPR] } } })
