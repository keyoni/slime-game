// The rules. No drawing here: main.ts looks at this state and paints it.
import { CAST, DRAW, Slime, clamp, put, sm } from './slimes.js'
import type { PenLike, Pt } from './slimes.js'
import { FEEDS, FEED_IDS, ITEMS, KINDS, NEEDS, workerFor } from './kinds'
import type { FeedId, ItemId, KindId, Need, Work } from './kinds'
import { SLOTS, SOURCES, STATIONS, W, WAIT, YARD, depth } from './scene'

export type Phase = 'morning' | 'open' | 'evening'
export interface Order { item: ItemId; c: number }
export interface Actor {
  S: Slime; kind: KindId; x: number; y: number; k: number
  /** Which work stand it is on, or -1 for the yard. */
  station: number
  jobs: number; fed: number; ate: FeedId[]
  go: boolean; tx: number; ty: number; think: number; turn: number; mood: string | null; moodT: number
  work: (Work & { who: Visitor; t: number; d: number; phase: 'in' | 'work' | 'out' }) | null
  change: { to: KindId; t: number } | null; nudge: number
}
export interface Visitor {
  S: Slime; name: string; order: Order; x: number; y: number; k: number; slot: number; turn: number
  state: 'in' | 'wait' | 'done' | 'out'; t: number; left: number
  /** Where the thing they brought is now. */
  thing: 'carried' | 'air' | 'counter' | 'slime'; fixed: number; glad: boolean
}
export interface Flight { draw(pen: PenLike, x: number, y: number, u: number, t: number): void; a: Pt; b: () => Pt; d: number; h: number; t: number; then?: () => void }
export interface Spark { x: number; y: number; t: number; d: number; r: number }
interface Saved { v: 1; day: number; coins: number; slimes: { kind: KindId; jobs: number; fed: number; ate: FeedId[]; station: number }[]; pins: Order[]; stock: Record<FeedId, number>; embers: boolean; lit: boolean }

const KEY = 'odd-jobs-v1', PATIENCE = 42, MOST = 8
const pick = <T,>(L: T[]): T => L[Math.floor(Math.random() * L.length)]
const ITEM_IDS = Object.keys(ITEMS) as ItemId[]
// Townsfolk. No faces, except Peep, who is nothing but eyes.
const TOWN = CAST.filter(s => !['shard', 'prickle', 'spill'].includes(s.id!))

export class Game {
  phase: Phase = 'morning'; day = 1; coins = 0; slimes: Actor[] = []; visitors: Visitor[] = []; queue: Order[] = []; pins: Order[] = []
  stock: Record<FeedId, number> = { grime: 3, sap: 3, herb: 3, ember: 0 }; embers = false; lit = false
  flights: Flight[] = []; sparks: Spark[] = []; clock = 0; spawn = 0; seed = 1; news = ''; newsT = 0; changed = true
  today = { done: 0, pinned: 0, lost: 0, earned: 0, firstLight: false }

  constructor() { if (!this.load()) this.fresh() }
  fresh() { Object.assign(this, { phase: 'morning', day: 1, coins: 0, slimes: [], visitors: [], queue: [], pins: [], stock: { grime: 3, sap: 3, herb: 3, ember: 0 }, embers: false, lit: false, flights: [], news: '', newsT: 0, changed: true }); this.add('dew', 300, 800); this.add('dew', 470, 850); this.save() }

  // ---- saving: only the morning is kept, so closing the page mid-day starts that day again
  save() { if (this.phase !== 'morning') return; const s: Saved = { v: 1, day: this.day, coins: this.coins, slimes: this.slimes.map(a => ({ kind: a.change?.to ?? a.kind, jobs: a.jobs, fed: a.fed, ate: a.change ? [] : a.ate, station: a.station })), pins: this.pins, stock: this.stock, embers: this.embers, lit: this.lit }; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window: play without saving */ } }
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null') as Saved | null; if (s?.v !== 1 || !s.slimes?.length || s.slimes.some(q => !KINDS[q.kind]) || s.pins.some(o => !ITEMS[o.item])) return false
      this.day = s.day; this.coins = s.coins; this.pins = s.pins; this.stock = s.stock; this.embers = s.embers; this.lit = s.lit
      s.slimes.forEach((q, i) => { const st = STATIONS[q.station], a = this.add(q.kind, st ? st.x : 150 + (i * 137) % 430, st ? st.y : 730 + (i * 83) % 190); Object.assign(a, { jobs: q.jobs, fed: q.fed, ate: q.ate, station: st ? q.station : -1 }) }); return true
    } catch { this.slimes = []; return false }
  }

  // ---- slimes
  make(kind: KindId) { const S = new Slime(KINDS[kind].spec, this.seed++ * 7 + 2); S.noface = true; S.push = { s: 0, x: 0, c: 0 }; S.col = [...S.col]; return S }
  add(kind: KindId, x: number, y: number): Actor { const a: Actor = { S: this.make(kind), kind, x, y, k: depth(y), station: -1, jobs: 0, fed: 0, ate: [], go: false, tx: x, ty: y, think: 1 + Math.random() * 3, turn: .2, mood: null, moodT: 0, work: null, change: null, nudge: 0 }; this.dress(a); this.slimes.push(a); return a }
  dress(a: Actor) { a.S.belly = (S, pen) => { KINDS[a.kind].inside(S, pen, a.work && a.work.phase !== 'in' ? a.work : null); a.ate.forEach((f, i) => { const p = S.at(.3 + .16 * i, i * 2.3 + S.t * .5, .45); FEEDS[f].draw(sheet(pen, p[0] + S.sl.x, p[1] + S.sl.y, Math.sin(S.t + i) * .5, .95), S.t) }) } }
  has(k: KindId) { return this.slimes.some(a => a.kind === k) }
  feel(a: Actor, mood: string, t: number) { a.mood = mood; a.moodT = t }
  at(a: { S: Slime; x: number; y: number; k: number }, h = .9): Pt { const p = a.S.at(h, 0, 0); return [a.x + p[0] * a.k, a.y - a.S.y * a.k + p[1] * a.k] }

  toss(f: Omit<Flight, 't'>) { this.flights.push({ ...f, t: 0 }) }
  shine(x: number, y: number, n = 5, spread = 60) { for (let i = 0; i < n; i++) this.sparks.push({ x: x + (Math.random() - .5) * spread * 2, y: y + (Math.random() - .5) * spread, t: -Math.random() * .3, d: .7 + Math.random() * .4, r: .9 + Math.random() * .9 }) }
  say(text: string, t = 5) { this.news = text; this.newsT = t }

  /** Drop a piece of feed on a slime. It always goes in; the wrong kind comes straight back out. */
  feed(a: Actor, id: FeedId, from: Pt) {
    const kind = KINDS[a.kind], draw: Flight['draw'] = (pen, x, y, u, t) => FEEDS[id].draw(sheet(pen, x, y, u * 4, 1), t)
    this.toss({ draw, a: from, b: () => this.at(a), d: .28, h: 34, then: () => {
      a.S.vs -= 3.6; a.S.sl.vy += 140; a.S.wow = 0; this.changed = true
      if (a.kind === 'dew') {
        if (a.change) return this.giveBack(a, id); a.ate.push(id); const n = a.ate.filter(f => f === id).length
        if (n >= 3) { a.change = { to: FEEDS[id].makes, t: 0 }; a.go = false } else this.say(`${n} of 3 ${FEEDS[id].name}. ${n === 2 ? 'One more and it changes.' : 'Keep going.'}`)
      } else if (kind.eats === id) {
        a.fed++; this.feel(a, 'happy', 2.6); const ready = a.jobs >= 3
        if (ready && a.fed >= 2 && this.slimes.length < MOST) this.split(a)
        else this.say(this.slimes.length >= MOST ? `${kind.name} liked that. The yard is full, so it will not split.` : ready ? `${kind.name} liked that. One more and it splits in two.` : `${kind.name} liked that. It can split in two after ${3 - a.jobs} more ${3 - a.jobs === 1 ? 'job' : 'jobs'}.`)
      } else { this.giveBack(a, id); this.feel(a, 'shy', 2); this.say(`${kind.name} does not eat ${FEEDS[id].name}. It only eats ${FEEDS[kind.eats!].name}.`) }
      this.save()
    } })
  }
  giveBack(a: Actor, id: FeedId) { a.S.vs += 5; const to = SOURCES[id].at[Math.min(3, this.stock[id])]; this.toss({ draw: (pen, x, y, u, t) => FEEDS[id].draw(sheet(pen, x, y, -u * 7, 1), t), a: this.at(a), b: () => to, d: .7, h: 130, then: () => { this.stock[id]++; this.changed = true; this.save() } }) }
  split(a: Actor) { a.fed = 0; a.jobs = 0; a.S.vs -= 6; const b = this.add('dew', clamp(a.station < 0 ? a.x + 70 : YARD.x1, YARD.x0, YARD.x1), clamp(a.station < 0 ? a.y + 12 : 830, YARD.y0, YARD.y1)); b.S.y = 60; b.S.fall = true; this.feel(b, 'happy', 3); this.shine(b.x, b.y - 60); this.say(`${KINDS[a.kind].name} split in two. You have a new plain slime.`, 6); this.changed = true }
  get price() { return 20 + 10 * Math.max(0, this.slimes.length - 2) }
  get full() { return this.slimes.length >= MOST }
  adopt() { if (this.coins < this.price || this.full) return; this.coins -= this.price; const b = this.add('dew', 360, 800); b.S.y = 380; b.S.fall = true; this.feel(b, 'curious', 5); this.say('A plain slime has moved into the yard.'); this.changed = true; this.save() }

  // ---- picking up and putting down
  grab(a: Actor) { if (a.work) this.spit(a); if (a.station >= 0) a.station = -1; const floor = 962; a.S.y = Math.max(.02, a.S.y + (floor - a.y) / a.k); a.y = floor; a.go = false; a.S.act = null; a.S.held = { x: 0, y: -a.S.y - a.S.H * 1.28 }; this.changed = true }
  /** Where a slime let go at this point would end up. */
  landing(x: number, y: number) { const s = STATIONS.findIndex(q => Math.abs(q.x - x) < 128 && y > 470); return s >= 0 ? { s, x: STATIONS[s].x, y: STATIONS[s].y } : { s: -1, x: clamp(x, YARD.x0, W - 160), y: clamp(y + 60, YARD.y0, YARD.y1) } }
  drop(a: Actor, x: number, y: number) {
    const S = a.S, to = this.landing(x, y), foot = a.y - S.y * a.k; S.held = null; S.fall = true; S.vx = clamp(S.vx, -300, 300); S.vy = clamp(S.vy, -500, 300); if (to.s >= 0) { S.vx = 0; for (const o of this.slimes) if (o !== a && o.station === to.s) { if (o.work) this.spit(o); o.station = -1; this.home(o) } a.x = to.x }
    a.station = to.s; a.y = to.y; S.y = Math.max(1, (to.y - foot) / a.k); a.think = 1.4; this.changed = true
    if (to.s >= 0) { this.say(a.kind === 'dew' ? 'A plain slime cannot do any jobs yet. Feed it first.' : `${KINDS[a.kind].name} is at work. It ${KINDS[a.kind].does}.`) } else if (a.x > YARD.x1) this.home(a)
    this.save()
  }
  home(a: Actor) { a.go = true; a.tx = YARD.x0 + Math.random() * (YARD.x1 - YARD.x0); a.ty = YARD.y0 + 30 + Math.random() * (YARD.y1 - YARD.y0 - 60); a.think = 20 }
  poke(a: Actor, dir: number) { a.S.poke(dir, .35); if (a.work?.phase === 'work' && a.nudge <= 0) { a.work.t += .5; a.nudge = .22 } a.think = Math.max(a.think, 1) }

  // ---- the day
  get workers() { return this.slimes.filter(a => a.station >= 0 && a.kind !== 'dew' && !a.change) }
  open() {
    if (this.phase !== 'morning') return; this.save(); this.phase = 'open'; this.today = { done: 0, pinned: 0, lost: 0, earned: 0, firstLight: false }
    const needs = (['wash', 'mend', 'tend', 'light'] as Need[]).filter(n => n !== 'light' || this.has('wick')), mine = needs.filter(n => this.has(workerFor(n))), of = (n: Need): Order => ({ item: pick(ITEM_IDS.filter(i => ITEMS[i].need === n)), c: Math.floor(Math.random() * 4) })
    const back = this.pins.filter(o => this.has(workerFor(ITEMS[o.item].need))), n = Math.min(9, 4 + this.day) - back.length; const L: Order[] = []
    for (let i = 0; i < n; i++) { const o = of(i < 2 || Math.random() < .8 ? pick(mine) : pick(needs)), p = L[L.length - 1]; L.push(p && p.item === o.item ? of(pick(mine)) : o) }
    const gap = needs.find(x => !mine.includes(x)); if (this.day === 1 && gap) L[2] = of(gap) // the first day always brings one thing nobody can do, to show what the board is for
    if (this.day >= 2 && !this.has('wick') && !this.pins.some(o => o.item === 'lantern')) L.splice(1, 0, { item: 'lantern', c: 0 })
    this.queue = [...back, ...L]; this.spawn = .4; this.say('The shop is open.', 3); this.changed = true
  }
  get sleeping() { return this.phase === 'evening' }
  night() {
    this.phase = 'morning'; this.day++; for (const f of FEED_IDS) if (f !== 'ember' || this.embers) this.stock[f] = Math.max(this.stock[f], 3)
    if (!this.embers && this.pins.some(o => o.item === 'lantern')) { this.embers = true; this.stock.ember = 3; this.say('Somebody left a pot of embers in the yard overnight.', 9) } else this.newsT = 0
    this.changed = true; this.save()
  }

  // ---- visitors
  arrive() {
    const free = SLOTS.findIndex((_, i) => !this.visitors.some(v => v.slot === i && v.state !== 'out')); if (free < 0 || !this.queue.length) return false
    const order = this.queue.shift()!, pin = this.pins.indexOf(order); if (pin >= 0) { this.pins.splice(pin, 1); this.changed = true }
    const spec = pick(TOWN.filter(s => !this.visitors.some(v => v.name === s.name))), S = new Slime({ ...spec, riders: spec.riders }, this.seed++ * 5 + 1); S.noface = spec.id !== 'peep'; S.riders.forEach(r => { r.noface = true }); S.push = { s: 0, x: 0, c: 0 }
    const big = spec.id === 'ma' ? .62 : spec.id === 'bog' || spec.id === 'pockets' ? .8 : .86; const at = WAIT[free]
    this.visitors.push({ S, name: spec.name!, order, x: W + 170, y: at.y, k: depth(at.y) * big, slot: free, turn: -1.2, state: 'in', t: 0, left: PATIENCE, thing: 'carried', fixed: 0, glad: false }); return true
  }
  leave(v: Visitor, glad: boolean) { v.state = 'out'; v.t = 0; v.glad = glad }
  thing(v: Visitor): Flight['draw'] { return (pen, x, y, u, t) => ITEMS[v.order.item].draw(pen, x, y, Math.sin(u * 6.283) * .5, 1, v.fixed, v.order.c, t) }
  toCounter(v: Visitor, from: Pt, then?: () => void) { v.thing = 'air'; const s = SLOTS[v.slot]; this.toss({ draw: this.thing(v), a: from, b: () => [s.x, s.y], d: .62, h: 120, then: () => { v.thing = 'counter'; then?.() } }) }
  /** Give back a thing half done, because the slime was picked up. */
  spit(a: Actor) { const w = a.work; a.work = null; if (!w || w.who.state !== 'wait') return; a.S.vs += 4; w.who.fixed = 0; if (w.phase !== 'in') this.toCounter(w.who, this.at(a)); else w.who.thing = 'counter' }

  stepVisitor(v: Visitor, dt: number) {
    const S = v.S, need = ITEMS[v.order.item].need, at = WAIT[v.slot]; v.t += dt; S.side = -1; S.push.s = 0
    const walk = (x: number, y: number) => { const dx = (x - v.x) / v.k, dz = (y - v.y) / .42 / v.k; if (Math.hypot(dx, dz) < 46 && !(S.air && S.sp.move !== 'float')) { S.go = 0; return true } S.go = 1; if (!S.air || S.sp.move === 'float') { S.dir = Math.atan2(dx, dz); v.turn = clamp(S.dir, -1.2, 1.2) } return false }
    if (v.state === 'in') { S.feel = null; if (walk(at.x, at.y)) { v.state = 'wait'; v.t = 0; v.turn = -.35; S.dir = null } }
    else if (v.state === 'wait') {
      S.go = 0; if (v.thing === 'carried' && v.t > .35) { S.vs += 4; this.toCounter(v, this.at(v, 1)) }
      if (v.thing === 'counter') v.left -= dt; const low = v.left < PATIENCE * .35; S.feel = low ? 'sad' : 'curious'
      if (v.thing === 'counter' && !this.has(workerFor(need)) && v.t > 5) { // nobody can do it: a hint for later
        const o = v.order, spare = this.pins.length < 4 && !this.pins.some(p => ITEMS[p.item].need === need); v.thing = 'carried'; this.leave(v, false); this.say(`No slime here can do that yet: ${ITEMS[o.item].name} ${NEEDS[need].verb}. ${spare ? 'The order is on the board for later.' : 'You already have one like it on the board.'}`, 8); this.today.pinned++
        if (spare) { this.pins.push(o); this.changed = true }
      } else if (v.left <= 0 && v.thing === 'counter') { v.thing = 'carried'; this.today.lost++; this.say(`${v.name} got tired of waiting and went home.`); this.leave(v, false) }
    } else if (v.state === 'done') { S.go = 0; S.feel = 'happy'; if (v.t > 2.1) this.leave(v, true) }
    else { S.feel = v.glad ? 'happy' : 'sad'; walk(W + 260, v.y) }
    this.move(v, dt, v.turn)
  }
  finish(v: Visitor, a: Actor) {
    const order = ITEMS[v.order.item], tip = v.left > PATIENCE * .55 ? 3 : 0, pay = order.pay + tip, s = SLOTS[v.slot]; a.jobs++; this.shine(s.x, s.y - 10, 4, 34); v.state = 'done'; v.t = 0
    if (v.order.item === 'lantern' && !this.lit) { this.lit = true; this.today.firstLight = true }
    this.toss({ draw: this.thing(v), a: [s.x, s.y], b: () => this.at(v, 1), d: .6, h: 90, then: () => { v.thing = 'carried' } }); v.thing = 'air'
    for (let i = 0; i < 3; i++) this.toss({ draw: (pen, x, y, u) => coin(pen, x, y, u), a: [v.x + i * 8, v.y - 70 - i * 14], b: () => [1620 - i * 4, 655 - i * 9], d: .5 + i * .14, h: 70, then: i ? undefined : () => { this.coins += pay; this.today.earned += pay; this.today.done++; this.say(tip ? `${v.name} paid ${order.pay} coins, and 3 more for being quick.` : `${v.name} paid ${order.pay} coins.`); this.changed = true } })
  }

  stepSlime(a: Actor, dt: number, hand: { x: number; y: number } | null) {
    const S = a.S; S.push.s = S.push.x = S.push.c = 0; a.nudge -= dt; a.moodT -= dt; if (a.moodT <= 0) a.mood = null; S.go = 0; S.feel = a.mood; S.side = S.seed % 2 ? 1 : -1
    if (a.change) { // melt down, then stand up as somebody else
      const c = a.change; c.t += dt; S.feel = null; S.push.s = -.7 * sm(0, .9, c.t); S.push.x = .05 * Math.sin(S.t * 34) * sm(.2, .9, c.t)
      if (c.t > 1.1) { const N = this.make(c.to); N.yaw = S.yaw; N.y = S.y; N.s = .34; N.vs = 5; N.held = S.held; a.S = N; a.kind = c.to; a.ate = []; a.change = null; this.dress(a); this.feel(a, 'happy', 4); this.shine(a.x, a.y - 70, 9, 80); const k = KINDS[c.to]; this.say(`It is a ${k.name}! ${k.name} ${k.does}. Carry it to a work stand.`, 8); this.changed = true; this.save() }
      return this.move(a, dt, a.turn)
    }
    if (S.held) return this.move(a, dt, .2)
    if (hand) { // lean toward food held nearby
      const dx = hand.x - a.x, d = Math.hypot(dx, hand.y - (a.y - 60)); if (d < 260 && !a.work) { S.push.s = .2 * (1 - d / 260); S.push.x = .3 * clamp(dx / 120, -1, 1) * (1 - d / 300); a.go = false; a.think = Math.max(a.think, .6); S.feel = null; a.turn = clamp(dx / 160, -.8, .8); return this.move(a, dt, a.turn) }
    }
    if (a.station >= 0) { // at work
      const st = STATIONS[a.station]; a.x += (st.x - a.x) * Math.min(1, dt * 8); a.turn = .35; const w = a.work
      if (!w) {
        if (!S.feel) S.feel = this.phase === 'open' ? 'curious' : 'sleepy'; if (a.kind === 'dew' || S.air) return this.move(a, dt, a.turn)
        const v = this.visitors.filter(v => v.state === 'wait' && v.thing === 'counter' && v.t > .9 && workerFor(ITEMS[v.order.item].need) === a.kind).sort((p, q) => p.left - q.left)[0]
        if (v) { v.thing = 'air'; const s = SLOTS[v.slot], job = a.work = { item: v.order.item, c: v.order.c, f: 0, who: v, t: 0, d: 6 * (1 - Math.min(.4, a.jobs * .04)), phase: 'in' as 'in' | 'work' | 'out' }; a.mood = null; S.vs += 3; this.toss({ draw: this.thing(v), a: [s.x, s.y], b: () => this.at(a), d: .7, h: 150, then: () => { if (a.work !== job) return; job.phase = 'work'; v.thing = 'slime'; S.vs -= 5; S.sl.vy += 200 } }) }
      } else if (w.phase === 'work') {
        S.feel = null; w.t += dt; w.f = clamp(w.t / w.d, 0, 1); S.push.s = .07 * Math.sin(S.t * 7) + .04; S.push.x = .1 * Math.sin(S.t * 3.4); if (w.f >= 1) { w.phase = 'out'; w.t = 0 }
      } else if (w.phase === 'out') {
        S.feel = null; w.t += dt; S.push.s = w.t < .45 ? -.42 * sm(0, .4, w.t) : 0
        if (w.t >= .45) { const v = w.who; v.fixed = 1; a.work = null; S.vs += 6; this.feel(a, 'proud', 2.4); this.toCounter(v, this.at(a), () => this.finish(v, a)) }
      }
      return this.move(a, dt, a.turn)
    }
    // ---- at large in the yard
    a.think -= dt; if (this.sleeping && !a.mood) { S.feel = 'sleepy'; if (a.x <= YARD.x1) a.go = false }
    if (a.think < 0 && !this.sleeping) { if (a.go) a.go = false; else this.home(a); a.think = a.go ? 9 : 2 + Math.random() * 5; if (!a.go) a.turn = (Math.random() - .5) * 1.2 }
    if (a.go) { const dx = (a.tx - a.x) / a.k, dz = (a.ty - a.y) / .42 / a.k; if (Math.hypot(dx, dz) < 60 && !S.air) { a.go = false; a.think = 1.5 + Math.random() * 5; a.turn = (Math.random() - .5) } else { S.go = 1; if (!S.air) { S.dir = Math.atan2(dx, dz); a.turn = clamp(S.dir, -.9, .9) } } }
    for (const o of this.slimes) if (o !== a && !o.S.held && o.station < 0) { const dx = a.x - o.x, dz = (a.y - o.y) * 2.4, d = Math.hypot(dx, dz) || 1, m = (S.R * a.k + o.S.R * o.k) * 1.02; if (d < m) { const f = (m - d) * dt * 3; a.x += dx / d * f; a.y += dz / d * f / 2.4 } }
    this.move(a, dt, a.turn); if (!a.go || a.x < YARD.x1) a.x = clamp(a.x, YARD.x0, Math.max(YARD.x1, a.go ? a.x : YARD.x1)); a.y = clamp(a.y, YARD.y0, YARD.y1)
  }
  /** Shared by slimes and visitors: turn, take small steps of time, and cover ground. */
  move(a: { S: Slime; x: number; y: number; k: number }, dt: number, turn: number) {
    const S = a.S, e = Math.atan2(Math.sin(turn - S.yaw), Math.cos(turn - S.yaw)); S.yaw += e * Math.min(1, dt * 6); if (!(S.held) && 'station' in a) a.k += (depth(a.y) - a.k) * Math.min(1, dt * 8)
    const n = Math.max(1, Math.round(dt * 120)); for (let i = 0; i < n; i++) S.step(dt / n, (dx, dz) => { a.x += dx * a.k; a.y += dz * .42 * a.k }); a.x += S.x * a.k; S.x = 0
  }

  step(dt: number, hand: { x: number; y: number } | null) {
    this.clock += dt; this.newsT -= dt; for (const a of this.slimes) this.stepSlime(a, dt, hand)
    for (const v of this.visitors) this.stepVisitor(v, dt); this.visitors = this.visitors.filter(v => v.state !== 'out' || v.x < W + 150)
    if (this.phase === 'open') { this.spawn -= dt; if (this.queue.length) { if (this.spawn <= 0 && this.arrive()) this.spawn = 4.5 + Math.random() * 3 } else if (!this.visitors.length && !this.flights.length) { this.phase = 'evening'; this.newsT = 0; this.changed = true } }
    const F = this.flights; this.flights = []; for (const f of F) { f.t += dt; if (f.t >= f.d) f.then?.(); else this.flights.push(f) }
    for (const s of this.sparks) s.t += dt; this.sparks = this.sparks.filter(s => s.t < s.d)
  }

  /** One line of help for right now. */
  get hint(): string {
    if (this.newsT > 0) return this.news; const some = this.slimes.some(a => a.kind !== 'dew'), dews = this.slimes.filter(a => a.kind === 'dew').length
    if (this.phase === 'evening') return ''
    if (!some) return 'Drag food from the yard onto a plain slime. Three of the same kind and it changes.'
    if (this.phase === 'open') { const stuck = this.visitors.find(v => v.state === 'wait' && v.thing === 'counter' && !this.workers.some(a => a.kind === workerFor(ITEMS[v.order.item].need)) && this.has(workerFor(ITEMS[v.order.item].need))); if (stuck) return `${stuck.name} brought ${ITEMS[stuck.order.item].name}. Carry ${KINDS[workerFor(ITEMS[stuck.order.item].need)].name} to a work stand.`; return this.slimes.some(a => a.work) ? 'Poke a working slime to hurry it along.' : '' }
    if (!this.workers.length) return 'Carry a worker to one of the two work stands in the shop.'
    if (this.embers && !this.has('wick')) return dews ? 'Try the embers on a plain slime.' : 'Those embers need a plain slime. You can adopt one, or feed a busy worker until it splits.'
    const want = this.pins.find(o => o.item !== 'lantern' && !this.has(workerFor(ITEMS[o.item].need))); if (want && dews) return `The board has an order for ${ITEMS[want.item].name}. Maybe a plain slime could learn that.`
    if (dews) return 'You still have a plain slime to feed. Open the shop when you are ready.'
    return 'Open the shop when you are ready.'
  }
}

// small drawing helpers that things in flight need
const sheet = (pen: PenLike, x: number, y: number, r: number, k: number) => put(pen, x, y, r, k)
const coin = (pen: PenLike, x: number, y: number, u: number) => DRAW.coin(put(pen, x, y, u * 5, 1.1, 1.1 * Math.max(.25, Math.abs(Math.cos(u * 9)))))
