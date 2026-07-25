import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  AFFINITY_TO_EVOLVE, FeedElement, ITEMS, JOBS, JobId, RECIPES, SLIME_NAMES,
  SLIME_TYPES, ZONES, combineOutcomes, rollOutcome, xpForNextLevel,
} from './content'
import {
  BattleMode, BattleState, aiAction, applyAction, currentUnit, startBattle,
} from './combat'

export interface Slime {
  id: string
  name: string
  typeId: string
  level: number
  xp: number
  affinity: Record<FeedElement, number>
  job: JobId | null
}

export interface CraftJob {
  recipeId: string
  doneAt: number
  totalMs: number
}

interface GameState {
  gold: number
  slimes: Slime[]
  inventory: Record<string, number>
  stock: Record<string, number>
  capacity: number
  shelfSlots: number
  unlockedZones: string[]
  discovered: string[]
  salesLog: string[]
  nextSaleAt: number
  craft: CraftJob | null
  battle: BattleState | null
  lastCombineResult: string | null

  // derived helpers
  staff: (job: JobId) => Slime[]
  saleIntervalMs: () => number
  priceMult: () => number

  // actions
  buyItem: (itemId: string) => void
  buyEgg: () => void
  upgradeCapacity: () => void
  upgradeShelf: () => void
  feedSlime: (slimeId: string, itemId: string) => void
  combineSlimes: (idA: string, idB: string) => void
  clearCombineResult: () => void
  renameSlime: (slimeId: string, name: string) => void
  assignJob: (slimeId: string, job: JobId | null) => void
  stockItem: (itemId: string, qty: number) => void
  unstockItem: (itemId: string, qty: number) => void
  sellDirect: (itemId: string, qty: number) => void
  startCraft: (recipeId: string) => void
  unlockZone: (zoneId: string) => void
  beginBattle: (zoneId: string, teamIds: string[], mode: BattleMode) => void
  battleAction: (kind: 'attack' | 'skill' | 'defend', targetUid?: string) => void
  fleeBattle: () => void
  collectBattle: () => void
  tick: () => void
  resetGame: () => void
}

let idCounter = 0
const newId = () => `s${Date.now().toString(36)}_${++idCounter}_${Math.floor(Math.random() * 1e6)}`

const randomName = () => SLIME_NAMES[Math.floor(Math.random() * SLIME_NAMES.length)]

function makeSlime(typeId: string, level = 1, name?: string): Slime {
  return {
    id: newId(),
    name: name ?? randomName(),
    typeId,
    level,
    xp: 0,
    affinity: { fire: 0, aqua: 0, leaf: 0, rock: 0 },
    job: null,
  }
}

function grantXp(slime: Slime, amount: number) {
  slime.xp += amount
  while (slime.xp >= xpForNextLevel(slime.level)) {
    slime.xp -= xpForNextLevel(slime.level)
    slime.level++
  }
}

function jobPower(s: Slime): number {
  const affinityBonus = SLIME_TYPES[s.typeId].jobAffinity === s.job ? 1.5 : 1
  const goldBonus = s.typeId === 'gold' && s.job === 'clerk' ? 2 : 1
  return (1 + s.level * 0.12) * affinityBonus * goldBonus
}

const BASE_SALE_MS = 14000

function initialState() {
  return {
    gold: 120,
    slimes: [makeSlime('basic', 1, 'Blobby'), makeSlime('basic', 1, 'Squish')],
    inventory: {
      goo_jelly: 3,
      ember_pepper: 1,
      dew_berry: 1,
      sun_greens: 1,
      rock_candy: 1,
    } as Record<string, number>,
    stock: {} as Record<string, number>,
    capacity: 4,
    shelfSlots: 4,
    unlockedZones: ['meadow'],
    discovered: ['basic'],
    salesLog: ['Welcome to your Slime Shop! 🎉'],
    nextSaleAt: 0,
    craft: null as CraftJob | null,
    battle: null as BattleState | null,
    lastCombineResult: null as string | null,
  }
}

function addItems(inv: Record<string, number>, itemId: string, qty: number): Record<string, number> {
  const next = { ...inv }
  next[itemId] = (next[itemId] ?? 0) + qty
  if (next[itemId] <= 0) delete next[itemId]
  return next
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialState(),

      staff: (job) => get().slimes.filter((s) => s.job === job),

      saleIntervalMs: () => {
        const clerks = get().staff('clerk')
        const power = clerks.reduce((sum, s) => sum + jobPower(s), 0)
        return BASE_SALE_MS / (1 + 0.6 * power)
      },

      priceMult: () => {
        const cleaners = get().staff('cleaner')
        const power = cleaners.reduce((sum, s) => sum + jobPower(s), 0)
        return 1 + 0.15 * power
      },

      buyItem: (itemId) => {
        const item = ITEMS[itemId]
        if (!item?.buyPrice) return
        const { gold, inventory } = get()
        if (gold < item.buyPrice) return
        set({ gold: gold - item.buyPrice, inventory: addItems(inventory, itemId, 1) })
      },

      buyEgg: () => {
        const { gold, slimes, capacity } = get()
        const cost = 40
        if (gold < cost || slimes.length >= capacity) return
        set({ gold: gold - cost, slimes: [...slimes, makeSlime('basic')] })
      },

      upgradeCapacity: () => {
        const { gold, capacity } = get()
        const cost = capacity * 30
        if (gold < cost) return
        set({ gold: gold - cost, capacity: capacity + 1 })
      },

      upgradeShelf: () => {
        const { gold, shelfSlots } = get()
        const cost = shelfSlots * 25
        if (gold < cost) return
        set({ gold: gold - cost, shelfSlots: shelfSlots + 1 })
      },

      feedSlime: (slimeId, itemId) => {
        const item = ITEMS[itemId]
        const { inventory, slimes, discovered } = get()
        if (!item || item.kind !== 'food' || (inventory[itemId] ?? 0) <= 0) return

        const nextSlimes = slimes.map((s) => ({ ...s, affinity: { ...s.affinity } }))
        const slime = nextSlimes.find((s) => s.id === slimeId)
        if (!slime) return

        grantXp(slime, item.feedXp ?? 5)
        let nextDiscovered = discovered
        if (item.feedElement && slime.typeId === 'basic') {
          slime.affinity[item.feedElement]++
          if (slime.affinity[item.feedElement] >= AFFINITY_TO_EVOLVE) {
            slime.typeId = item.feedElement
            slime.affinity = { fire: 0, aqua: 0, leaf: 0, rock: 0 }
            if (!discovered.includes(item.feedElement)) {
              nextDiscovered = [...discovered, item.feedElement]
            }
          }
        }
        set({
          slimes: nextSlimes,
          inventory: addItems(inventory, itemId, -1),
          discovered: nextDiscovered,
        })
      },

      combineSlimes: (idA, idB) => {
        const { slimes, discovered } = get()
        if (idA === idB) return
        const a = slimes.find((s) => s.id === idA)
        const b = slimes.find((s) => s.id === idB)
        if (!a || !b || a.job || b.job) return

        const outcomes = combineOutcomes(a.typeId, b.typeId)
        const resultType = rollOutcome(outcomes)
        const level = a.typeId === b.typeId
          ? Math.max(a.level, b.level) + 1
          : Math.max(1, Math.ceil((a.level + b.level) / 2))
        const child = makeSlime(resultType, level)

        set({
          slimes: [...slimes.filter((s) => s.id !== idA && s.id !== idB), child],
          discovered: discovered.includes(resultType) ? discovered : [...discovered, resultType],
          lastCombineResult: child.id,
        })
      },

      clearCombineResult: () => set({ lastCombineResult: null }),

      renameSlime: (slimeId, name) => {
        set({
          slimes: get().slimes.map((s) => (s.id === slimeId ? { ...s, name: name.slice(0, 16) } : s)),
        })
      },

      assignJob: (slimeId, job) => {
        set({
          slimes: get().slimes.map((s) => (s.id === slimeId ? { ...s, job } : s)),
        })
      },

      stockItem: (itemId, qty) => {
        const { inventory, stock, shelfSlots } = get()
        const have = inventory[itemId] ?? 0
        const amount = Math.min(qty, have)
        if (amount <= 0) return
        const isNewSlot = !(itemId in stock)
        if (isNewSlot && Object.keys(stock).length >= shelfSlots) return
        set({
          inventory: addItems(inventory, itemId, -amount),
          stock: addItems(stock, itemId, amount),
        })
      },

      unstockItem: (itemId, qty) => {
        const { inventory, stock } = get()
        const have = stock[itemId] ?? 0
        const amount = Math.min(qty, have)
        if (amount <= 0) return
        set({
          inventory: addItems(inventory, itemId, amount),
          stock: addItems(stock, itemId, -amount),
        })
      },

      sellDirect: (itemId, qty) => {
        const { inventory, gold } = get()
        const have = inventory[itemId] ?? 0
        const amount = Math.min(qty, have)
        if (amount <= 0) return
        const price = Math.floor(ITEMS[itemId].value * 0.5) * amount
        set({
          inventory: addItems(inventory, itemId, -amount),
          gold: gold + price,
        })
      },

      startCraft: (recipeId) => {
        const { craft, inventory, staff } = get()
        if (craft) return
        if (staff('crafter').length === 0) return
        const recipe = RECIPES.find((r) => r.id === recipeId)
        if (!recipe) return
        for (const [item, qty] of Object.entries(recipe.inputs)) {
          if ((inventory[item] ?? 0) < qty) return
        }
        let inv = inventory
        for (const [item, qty] of Object.entries(recipe.inputs)) {
          inv = addItems(inv, item, -qty)
        }
        const crafters = staff('crafter')
        const power = crafters.reduce((sum, s) => sum + jobPower(s), 0)
        const matching = crafters.some((s) => SLIME_TYPES[s.typeId].element === recipe.element)
        const ms = (recipe.seconds * 1000 * (matching ? 0.6 : 1)) / (1 + 0.25 * (power - 1))
        set({ inventory: inv, craft: { recipeId, doneAt: Date.now() + ms, totalMs: ms } })
      },

      unlockZone: (zoneId) => {
        const zone = ZONES.find((z) => z.id === zoneId)
        const { gold, unlockedZones } = get()
        if (!zone || unlockedZones.includes(zoneId) || gold < zone.unlockCost) return
        set({ gold: gold - zone.unlockCost, unlockedZones: [...unlockedZones, zoneId] })
      },

      beginBattle: (zoneId, teamIds, mode) => {
        const zone = ZONES.find((z) => z.id === zoneId)
        const { slimes, unlockedZones, battle } = get()
        if (!zone || battle || !unlockedZones.includes(zoneId)) return
        const team = teamIds
          .map((id) => slimes.find((s) => s.id === id))
          .filter((s): s is Slime => !!s && !s.job)
          .slice(0, 3)
        if (team.length === 0) return
        set({ battle: startBattle(zone, team, mode) })
      },

      battleAction: (kind, targetUid) => {
        const { battle } = get()
        if (!battle || battle.phase !== 'active') return
        const b: BattleState = JSON.parse(JSON.stringify(battle))
        const actor = currentUnit(b)
        if (!actor || actor.side !== 'ally' || b.mode === 'auto') return
        applyAction(b, actor.uid, kind, targetUid)
        set({ battle: b })
      },

      fleeBattle: () => {
        const { battle } = get()
        if (!battle) return
        set({ battle: null })
      },

      collectBattle: () => {
        const { battle, gold, inventory, slimes } = get()
        if (!battle || battle.phase === 'active') return
        let nextGold = gold
        let inv = inventory
        const nextSlimes = slimes.map((s) => ({ ...s, affinity: { ...s.affinity } }))
        if (battle.phase === 'won' && battle.rewards) {
          nextGold += battle.rewards.gold
          for (const [item, qty] of Object.entries(battle.rewards.items)) {
            inv = addItems(inv, item, qty)
          }
          const teamIds = battle.units.filter((u) => u.side === 'ally').map((u) => u.slimeId)
          const share = Math.max(1, Math.round(battle.rewards.xp / Math.max(1, teamIds.length)))
          for (const s of nextSlimes) {
            if (teamIds.includes(s.id)) grantXp(s, share)
          }
        }
        set({ battle: null, gold: nextGold, inventory: inv, slimes: nextSlimes })
      },

      tick: () => {
        const state = get()
        const now = Date.now()

        // --- shop sales ---
        let { nextSaleAt, stock, gold, salesLog } = state
        const stockedIds = Object.keys(stock)
        if (stockedIds.length > 0) {
          if (nextSaleAt === 0) nextSaleAt = now + state.saleIntervalMs()
          let changed = false
          let guard = 0
          while (now >= nextSaleAt && Object.keys(stock).length > 0 && guard < 50) {
            guard++
            const ids = Object.keys(stock)
            const pick = ids[Math.floor(Math.random() * ids.length)]
            const price = Math.max(1, Math.round(ITEMS[pick].value * state.priceMult()))
            stock = addItems(stock, pick, -1)
            gold += price
            salesLog = [
              `Sold ${ITEMS[pick].icon} ${ITEMS[pick].name} for ${price}g`,
              ...salesLog,
            ].slice(0, 12)
            nextSaleAt += state.saleIntervalMs()
            changed = true
          }
          if (changed || nextSaleAt !== state.nextSaleAt) {
            set({ stock, gold, salesLog, nextSaleAt })
          }
        } else if (nextSaleAt !== 0) {
          set({ nextSaleAt: 0 })
        }

        // --- crafting ---
        const { craft } = get()
        if (craft && now >= craft.doneAt) {
          const recipe = RECIPES.find((r) => r.id === craft.recipeId)
          if (recipe) {
            const item = ITEMS[recipe.result]
            set({
              craft: null,
              inventory: addItems(get().inventory, recipe.result, 1),
              salesLog: [`Forge finished ${item.icon} ${item.name}!`, ...get().salesLog].slice(0, 12),
            })
          } else {
            set({ craft: null })
          }
        }

        // --- battle auto-advance (enemy turns + auto mode) ---
        const { battle } = get()
        if (battle && battle.phase === 'active' && now - battle.lastActionAt > 900) {
          const b: BattleState = JSON.parse(JSON.stringify(battle))
          const actor = currentUnit(b)
          if (actor && (actor.side === 'enemy' || b.mode === 'auto')) {
            const choice = aiAction(b, actor)
            applyAction(b, actor.uid, choice.kind, choice.targetUid)
            set({ battle: b })
          } else if (JSON.stringify(b.order) !== JSON.stringify(battle.order)) {
            set({ battle: b }) // currentUnit may have advanced past dead units
          }
        }
      },

      resetGame: () => set({ ...initialState() }),
    }),
    {
      name: 'slime-shop-save-v1',
      partialize: (state) =>
        Object.fromEntries(
          Object.entries(state).filter(([, v]) => typeof v !== 'function'),
        ) as GameState,
    },
  ),
)

export { JOBS }
