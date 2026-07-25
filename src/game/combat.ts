import {
  ElementId, ITEMS, LootDrop, MONSTERS, SLIME_TYPES, SkillDef, ZoneDef,
  effectiveness, slimeAtk, slimeMaxHp,
} from './content'
import type { Slime } from './store'

export type BattleMode = 'manual' | 'auto'

export interface BattleUnit {
  uid: string
  name: string
  side: 'ally' | 'enemy'
  hp: number
  maxHp: number
  atk: number
  spd: number
  level: number
  element: ElementId
  defElements: ElementId[]
  skill: SkillDef
  cdLeft: number
  defending: boolean
  slimeId?: string
  typeId?: string // slime type for sprite
  emoji?: string // monster sprite
  color?: string
  gold: number
  xpReward: number
  loot: LootDrop[]
}

export interface BattleRewards {
  gold: number
  xp: number
  items: Record<string, number>
}

export interface BattleState {
  zoneId: string
  mode: BattleMode
  units: BattleUnit[]
  order: string[] // uids remaining to act this round
  phase: 'active' | 'won' | 'lost'
  boss: boolean
  log: string[]
  lastActionAt: number
  rewards: BattleRewards | null
}

let uidCounter = 0
const nextUid = () => `u${++uidCounter}_${Math.floor(Math.random() * 1e6)}`

export function makeAllyUnit(s: Slime): BattleUnit {
  const t = SLIME_TYPES[s.typeId]
  const gear = s.gearId ? ITEMS[s.gearId]?.gear : undefined
  let maxHp = slimeMaxHp(s.typeId, s.level) + (gear?.hp ?? 0)
  let atk = slimeAtk(s.typeId, s.level) + (gear?.atk ?? 0)
  let spd = t.spd + (gear?.spd ?? 0)
  if (s.trait === 'sturdy') maxHp = Math.round(maxHp * 1.15)
  if (s.trait === 'brave') atk = Math.round(atk * 1.15)
  if (s.trait === 'swift') spd += 2
  return {
    uid: nextUid(), name: s.name, side: 'ally',
    hp: maxHp, maxHp,
    atk, spd, level: s.level,
    element: t.element, defElements: t.defElements,
    skill: t.skill, cdLeft: 0, defending: false,
    slimeId: s.id, typeId: s.typeId,
    gold: 0, xpReward: 0, loot: [],
  }
}

/** Rough strength rating used for expedition success odds. */
export function slimePower(s: Slime): number {
  const u = makeAllyUnit(s)
  return Math.round(u.atk * 2 + u.maxHp / 2 + u.spd + s.level * 2)
}

export function makeEnemyUnit(monsterId: string): BattleUnit {
  const m = MONSTERS[monsterId]
  return {
    uid: nextUid(), name: m.name, side: 'enemy',
    hp: m.hp, maxHp: m.hp, atk: m.atk, spd: m.spd, level: 1,
    element: m.element, defElements: m.defElements,
    skill: { name: 'Fierce Hit', mult: 1.4, element: m.element, cooldown: 3 },
    cdLeft: 1, defending: false,
    emoji: m.emoji, color: m.color,
    gold: m.gold, xpReward: m.xp, loot: m.loot,
  }
}

export function startBattle(zone: ZoneDef, team: Slime[], mode: BattleMode, boss = false): BattleState {
  const group = boss
    ? zone.boss
    : zone.encounters[Math.floor(Math.random() * zone.encounters.length)]
  const units = [...team.map(makeAllyUnit), ...group.map(makeEnemyUnit)]
  const state: BattleState = {
    zoneId: zone.id, mode, units, order: [], phase: 'active', boss,
    log: [
      boss
        ? `⚠️ The boss of ${zone.name} emerges!`
        : `Your team ventures into ${zone.name}...`,
    ],
    lastActionAt: Date.now(), rewards: null,
  }
  newRound(state)
  return state
}

function living(b: BattleState, side?: 'ally' | 'enemy'): BattleUnit[] {
  return b.units.filter((u) => u.hp > 0 && (!side || u.side === side))
}

function newRound(b: BattleState) {
  b.order = living(b)
    .sort((a, c) => c.spd - a.spd || (a.side === 'ally' ? -1 : 1))
    .map((u) => u.uid)
}

export function currentUnit(b: BattleState): BattleUnit | null {
  while (b.order.length > 0) {
    const u = b.units.find((x) => x.uid === b.order[0])
    if (u && u.hp > 0) return u
    b.order.shift()
  }
  if (b.phase === 'active') {
    newRound(b)
    const u = b.units.find((x) => x.uid === b.order[0])
    return u ?? null
  }
  return null
}

export type ActionKind = 'attack' | 'skill' | 'defend'

export function applyAction(b: BattleState, actorUid: string, kind: ActionKind, targetUid?: string) {
  const actor = b.units.find((u) => u.uid === actorUid)
  if (!actor || actor.hp <= 0 || b.phase !== 'active') return
  actor.defending = false

  if (kind === 'defend') {
    actor.defending = true
    b.log.push(`${actor.name} braces for impact.`)
  } else if (kind === 'skill' && actor.cdLeft === 0 && actor.skill.heal) {
    const allies = living(b, actor.side)
    const target = allies.reduce((low, u) => (u.hp / u.maxHp < low.hp / low.maxHp ? u : low), allies[0])
    const amount = Math.round(actor.maxHp * 0.4)
    target.hp = Math.min(target.maxHp, target.hp + amount)
    actor.cdLeft = actor.skill.cooldown
    b.log.push(`${actor.name} uses ${actor.skill.name}! ${target.name} recovers ${amount} HP. 💚`)
  } else {
    const useSkill = kind === 'skill' && actor.cdLeft === 0 && !actor.skill.heal
    const enemies = living(b, actor.side === 'ally' ? 'enemy' : 'ally')
    if (enemies.length === 0) return
    let target = enemies.find((u) => u.uid === targetUid)
    if (!target || target.hp <= 0) target = enemies[Math.floor(Math.random() * enemies.length)]

    const mult = useSkill ? actor.skill.mult : 1
    const element = useSkill ? actor.skill.element : actor.element
    const eff = effectiveness(element, target.defElements)
    const variance = 0.9 + Math.random() * 0.2
    let dmg = Math.max(1, Math.round(actor.atk * mult * eff * variance * (target.defending ? 0.5 : 1)))
    target.hp = Math.max(0, target.hp - dmg)

    const moveName = useSkill ? actor.skill.name : 'Tackle'
    let note = ''
    if (eff > 1.1) note = ' It’s super effective! ⚡'
    else if (eff < 0.9) note = ' It’s not very effective...'
    b.log.push(`${actor.name} uses ${moveName} on ${target.name} for ${dmg} damage!${note}`)
    if (target.hp <= 0) b.log.push(`${target.name} is defeated! 💥`)
    if (useSkill) actor.cdLeft = actor.skill.cooldown
  }

  // end of action: advance turn, tick this actor's cooldown at round pace
  b.order.shift()
  if (b.order.length === 0) {
    for (const u of b.units) if (u.hp > 0 && u.cdLeft > 0) u.cdLeft--
    newRound(b)
  }
  b.lastActionAt = Date.now()

  if (living(b, 'enemy').length === 0) {
    b.phase = 'won'
    b.rewards = computeRewards(b)
    b.log.push('Victory! 🎉 The team gathers the loot.')
  } else if (living(b, 'ally').length === 0) {
    b.phase = 'lost'
    b.log.push('The team is knocked out... they roll home to recover. 😵')
  }
}

function computeRewards(b: BattleState): BattleRewards {
  const rewards: BattleRewards = { gold: 0, xp: 0, items: {} }
  for (const u of b.units) {
    if (u.side !== 'enemy') continue
    rewards.gold += u.gold
    rewards.xp += u.xpReward
    for (const drop of u.loot) {
      if (Math.random() < drop.chance) {
        rewards.items[drop.item] = (rewards.items[drop.item] ?? 0) + drop.qty
      }
    }
  }
  return rewards
}

/** Pick an action for an AI-controlled unit (enemies always, allies in auto mode). */
export function aiAction(b: BattleState, actor: BattleUnit): { kind: ActionKind; targetUid?: string } {
  const foes = living(b, actor.side === 'ally' ? 'enemy' : 'ally')
  if (foes.length === 0) return { kind: 'defend' }

  if (actor.cdLeft === 0 && actor.skill.heal) {
    const allies = living(b, actor.side)
    const hurt = allies.some((u) => u.hp / u.maxHp < 0.6)
    if (hurt) return { kind: 'skill' }
  }

  // prefer target we hit hardest, finish off weak targets first
  const best = [...foes].sort((a, c) => {
    const ea = effectiveness(actor.element, a.defElements)
    const ec = effectiveness(actor.element, c.defElements)
    return ec * (1 + (1 - c.hp / c.maxHp)) - ea * (1 + (1 - a.hp / a.maxHp))
  })[0]

  if (actor.cdLeft === 0 && !actor.skill.heal) {
    return { kind: 'skill', targetUid: best.uid }
  }
  return { kind: 'attack', targetUid: best.uid }
}
